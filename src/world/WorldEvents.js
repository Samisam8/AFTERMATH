import { aabbOverlap } from '../physics/Collision.js';
import { Switch } from './Switch.js';
import { EnergyDevice } from './EnergyDevice.js';
import { Gate } from './Gate.js';
import { ResonanceNode } from './ResonanceNode.js';
import { DecoyExit } from './DecoyExit.js';

/**
 * WorldEvents — connects everything that "reacts" in a stage:
 * switches, linked switch groups, energy devices, resonance nodes, gates and
 * the exit portal. It runs after the player and echoes have moved, tests which
 * bodies stand in which trigger zones, and sends the resulting changes to the
 * resonance manager, score and event bus.
 *
 * Trigger zones react to "bodies": the player's physics body while alive plus
 * every active echo body. That single rule is what lets echoes press switches
 * and charge energy devices.
 */
export class WorldEvents {
  constructor(ctx) {
    this.ctx = ctx;
    this.bus = ctx.bus;
    this.switches = [];
    this.devices = [];
    this.nodes = [];
    this.nodesById = new Map();
    this.gates = [];
    this.gatesById = new Map();
    this.decoys = [];
    /** @type {Map<string,{switches:Switch[],gates:Gate[],cx:number,cy:number,wasPressed:boolean}>} */
    this.groups = new Map();
  }

  load(def) {
    const ctx = this.ctx;

    for (const d of def.switches || []) {
      const sw = new Switch(d, ctx);
      this.switches.push(sw);
      let group = this.groups.get(sw.groupName);
      if (!group) {
        group = { switches: [], gates: [], cx: 0, cy: 0, wasPressed: false };
        this.groups.set(sw.groupName, group);
      }
      group.switches.push(sw);
    }
    for (const g of this.groups.values()) {
      let sx = 0;
      let sy = 0;
      for (const sw of g.switches) {
        sx += sw.cx;
        sy += sw.top + 0.6;
      }
      g.cx = sx / g.switches.length;
      g.cy = sy / g.switches.length;
    }

    for (const d of def.gates || []) {
      const gate = new Gate(d, ctx);
      this.gates.push(gate);
      this.gatesById.set(gate.id, gate);
      if (gate.mode === 'switch' && this.groups.has(gate.groupName)) this.groups.get(gate.groupName).gates.push(gate);
    }

    // Decoy exits (v0.3.1): golden rings that are not the exit.
    for (const d of def.decoys || []) this.decoys.push(new DecoyExit(d, ctx));

    for (const d of def.devices || []) this.devices.push(new EnergyDevice(d, ctx));

    for (const d of def.nodes || []) {
      const node = new ResonanceNode(d, ctx);
      this.nodes.push(node);
      this.nodesById.set(node.id, node);
    }
    for (const node of this.nodes) {
      if (!node.links) continue;
      for (const id of node.links) {
        const target = this.nodesById.get(id);
        if (target) node.linkTo(target);
      }
    }
  }

  getNode(id) {
    return this.nodesById.get(id) || null;
  }

  getGate(id) {
    return this.gatesById.get(id) || null;
  }

  _anyIn(bodyList, zone) {
    for (let i = 0; i < bodyList.length; i++) {
      const b = bodyList[i];
      if (aabbOverlap(b.x, b.y, b.hw, b.hh, zone.x, zone.y, zone.hw, zone.hh)) return true;
    }
    return false;
  }

  /**
   * @param {number} dt
   * @param {Array} playerBodies player body while alive ([] otherwise)
   * @param {Array} echoBodies active echo bodies
   * @param {number} time gameplay clock (seconds)
   */
  update(dt, playerBodies, echoBodies, time) {
    const ctx = this.ctx;

    // --- Switches -------------------------------------------------------
    // Echo interactions are queued and emitted after the switch-group pass, so
    // the "ECHO n HOLDS THE PLATE" message always wins over the generic
    // "LINKED SWITCHES" toast when both happen in the same step.
    const echoInteractions = this._echoInteractions || (this._echoInteractions = []);
    echoInteractions.length = 0;
    for (let i = 0; i < this.switches.length; i++) {
      const sw = this.switches[i];
      // Echo-only plates ignore the real player's weight.
      const playerOn = sw.onlyEcho ? false : this._anyIn(playerBodies, sw.zone);
      let echoIndex = -1;
      for (let e = 0; e < echoBodies.length; e++) {
        const b = echoBodies[e];
        if (aabbOverlap(b.x, b.y, b.hw, b.hh, sw.zone.x, sw.zone.y, sw.zone.hw, sw.zone.hh)) {
          echoIndex = b.echoIndex ?? e;
          break;
        }
      }
      const wasActive = sw.active;
      sw.engage(playerOn || echoIndex >= 0, echoIndex >= 0, dt, echoIndex);
      if (!wasActive && sw.active && sw.byEcho) {
        echoInteractions.push({ kind: 'switch', id: sw.id, echoIndex: sw.echoIndex, x: sw.cx, y: sw.top + 0.5 });
      }
    }

    // --- Linked switch groups -> gates + linked-switch resonance ---------
    for (const [name, group] of this.groups) {
      let allEngaged = true;
      let allPressed = true;
      for (const sw of group.switches) {
        if (!sw.engaged) allEngaged = false;
        if (!sw.active) allPressed = false;
      }
      for (const gate of group.gates) gate.request(allEngaged, dt);
      if (allPressed && !group.wasPressed) {
        ctx.resonance.onSwitchGroup(name, group.cx, group.cy, group.switches.length);
      }
      group.wasPressed = allPressed;
    }
    for (let i = 0; i < echoInteractions.length; i++) ctx.bus.emit('echo:interact', echoInteractions[i]);

    // --- Trigger gates open for good once their source trap has fired -----
    const traps = ctx.traps || null;
    for (let i = 0; i < this.gates.length; i++) {
      const gate = this.gates[i];
      if (gate.mode !== 'trigger') continue;
      const trap = traps && gate.source ? traps.get(gate.source) : null;
      gate.request(!!(trap && (trap.state === 'active' || trap.firedOnce === true)), dt);
    }

    // --- Signal gates count active resonance nodes ------------------------
    for (let i = 0; i < this.gates.length; i++) {
      const gate = this.gates[i];
      if (gate.mode !== 'signal') continue;
      let count = 0;
      for (let n = 0; n < this.nodes.length; n++) {
        const node = this.nodes[n];
        if (node.active && node.gate === gate.gateId) count++;
      }
      gate.signalProgress = Math.min(1, count / gate.required);
      gate.request(count >= gate.required, dt);
    }

    // --- Energy devices (charged by player or echoes) ---------------------
    // Reuse one array per step to avoid garbage: playerBodies already is a fresh
    // array; append echo bodies into a scratch buffer.
    const scratch = this._scratch || (this._scratch = []);
    scratch.length = 0;
    for (let i = 0; i < playerBodies.length; i++) scratch.push(playerBodies[i]);
    for (let i = 0; i < echoBodies.length; i++) scratch.push(echoBodies[i]);
    for (let i = 0; i < this.devices.length; i++) this.devices[i].update(dt, scratch, time, ctx);

    // --- Visual updates ---------------------------------------------------
    for (let i = 0; i < this.switches.length; i++) this.switches[i].updateVisual(dt, time);
    for (let i = 0; i < this.devices.length; i++) this.devices[i].updateVisual(dt, time);
    for (let i = 0; i < this.nodes.length; i++) this.nodes[i].update(dt, time);
    for (let i = 0; i < this.gates.length; i++) this.gates[i].update(dt, time);

    // --- Decoy exits (a golden ring that is not the exit) -------------------
    for (let i = 0; i < this.decoys.length; i++) this.decoys[i].update(dt, time, playerBodies);

    // --- Exit portal --------------------------------------------------------
    ctx.portal.update(dt, time, ctx.player, ctx.onComplete);
  }

  dispose() {
    for (const s of this.switches) s.dispose();
    for (const d of this.devices) d.dispose();
    for (const n of this.nodes) n.dispose();
    for (const g of this.gates) g.dispose();
    for (const d of this.decoys) d.dispose();
    this.decoys.length = 0;
    this.switches.length = 0;
    this.devices.length = 0;
    this.nodes.length = 0;
    this.nodesById.clear();
    this.gates.length = 0;
    this.gatesById.clear();
    this.groups.clear();
  }
}
