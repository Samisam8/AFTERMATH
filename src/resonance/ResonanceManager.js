import { distance } from '../physics/Collision.js';
import { clamp, COLORS } from '../core/Visuals.js';
import { ChainReaction } from './ChainReaction.js';

/**
 * Score multiplier tiers for the Resonance combo. Multipliers affect score
 * only — there is no gambling, betting or real-money mechanic anywhere.
 *   combo 1 -> x1, combo 2 -> DOUBLE x2, combo 3 -> TRIPLE x3,
 *   combo 4 -> MEGA x5, combo 5+ -> ULTRA x8.
 */
export const MULTIPLIER_TIERS = Object.freeze([
  { min: 5, mult: 8, name: 'ULTRA', label: 'ULTRA x8' },
  { min: 4, mult: 5, name: 'MEGA', label: 'MEGA x5' },
  { min: 3, mult: 3, name: 'TRIPLE', label: 'TRIPLE x3' },
  { min: 2, mult: 2, name: 'DOUBLE', label: 'DOUBLE x2' },
  { min: 1, mult: 1, name: 'ECHO', label: 'ECHO x1' },
]);
const NO_TIER = Object.freeze({ min: 0, mult: 1, name: 'NONE', label: '-' });

export function tierFor(combo) {
  for (let i = 0; i < MULTIPLIER_TIERS.length; i++) {
    if (combo >= MULTIPLIER_TIERS[i].min) return MULTIPLIER_TIERS[i];
  }
  return NO_TIER;
}

const ENERGY_MAX = 100;
const PULSE_COST = 50;
const PULSE_RADIUS = 7.0;
const COMBO_WINDOW = 4.0;
const ECHO_PAIR_COOLDOWN = 2.0;
const DEVICE_SEQUENCE_WINDOW = 6.0;

/**
 * ResonanceManager — the energy meter, combo counter and resonance triggers.
 *
 * Energy (0..100):
 *   - energy devices that finish charging add +25 (or their configured value)
 *   - linked switches and echo intersections add a small bonus
 *   - the player's Resonance pulse costs 50
 *
 * Resonance triggers (all funnel through firePulse -> ChainReaction):
 *   1. player presses Resonance with enough energy (pulse centred on the player)
 *   2. two active echoes intersect (small automatic pulse + energy + combo)
 *   3. every switch of a linked group is pressed at the same time
 *      (automatic pulse at the group centre + energy + combo)
 *   4. two different energy devices complete within a 6 s window
 *      ("activated in sequence": automatic pulse at the last device)
 *
 * Every node lit by any pulse escalates the combo by 1 and scores
 * 100 x multiplier points for that hit. The combo drops back to zero and the
 * multiplier resets when the combo window (4 s) runs out.
 */
export class ResonanceManager {
  constructor({ bus, effects, particles, score, getNodes, onNodeHit }) {
    this.bus = bus;
    this.effects = effects;
    this.particles = particles;
    this.score = score;
    this.getNodes = getNodes;
    this.onNodeHit = onNodeHit;

    this.maxEnergy = ENERGY_MAX;
    this.cost = PULSE_COST;
    this.energy = 0;

    this.combo = 0;
    this.comboTimer = 0;
    this.comboTier = tierFor(0);
    this.time = 0;

    // Run stats (kept across retries until reset(true)).
    this.maxCombo = 0;
    this.maxMultiplier = 1;
    this.activations = 0;
    this.echoIntersections = 0;
    this.switchResonances = 0;
    this.sequences = 0;
    this.nodesLit = 0;

    this._pairCooldown = new Map();
    this._deviceSeq = [];
    this.chain = new ChainReaction({
      getNodes: () => this.getNodes(),
      onSignal: (node, chain, source) => this._onNodeSignal(node, chain, source),
      effects,
    });
  }

  // ---------------------------------------------------------------- energy

  addEnergy(amount, x = 0, y = 0, source = '') {
    const before = this.energy;
    this.energy = clamp(this.energy + amount, 0, this.maxEnergy);
    const gain = this.energy - before;
    if (gain > 0) {
      this.bus.emit('resonance:energy', { energy: this.energy, max: this.maxEnergy, gain, x, y, source });
      if (gain >= 5) this.effects.ring(x, y, COLORS.gold, { r0: 0.2, r1: 1.2, dur: 0.35, width: 0.1, opacity: 0.5 });
    }
    return gain;
  }

  spendEnergy(amount) {
    if (this.energy < amount) return false;
    this.energy -= amount;
    this.bus.emit('resonance:energy', { energy: this.energy, max: this.maxEnergy, gain: -amount, source: 'spend' });
    return true;
  }

  // ---------------------------------------------------------------- combo

  _escalate(n) {
    this.combo += n;
    this.comboTimer = COMBO_WINDOW;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const tier = tierFor(this.combo);
    this.comboTier = tier;
    if (tier.mult > this.maxMultiplier) this.maxMultiplier = tier.mult;
    if (this.score) this.score.setMultiplier(tier.mult, tier.label);
    this.bus.emit('resonance:combo', { combo: this.combo, multiplier: tier.mult, tier: tier.name, label: tier.label });
    return tier;
  }

  _resetCombo() {
    if (this.combo === 0) return;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboTier = tierFor(0);
    if (this.score) this.score.setMultiplier(1, '-');
    this.bus.emit('resonance:combo', { combo: 0, multiplier: 1, tier: 'NONE', label: '-' });
  }

  // ---------------------------------------------------------------- pulses

  /** @returns {object} the pulse record from ChainReaction */
  firePulse(x, y, { radius = PULSE_RADIUS, dur = 0.6, source = 'player', color = COLORS.gold, links = null } = {}) {
    const pulse = this.chain.fire(x, y, { radius, dur, source, color, links });
    this.bus.emit('resonance:pulse', { x, y, radius, source });
    return pulse;
  }

  /** Player pressed Resonance. Spends 50 energy and fires a pulse at the player. */
  tryActivate(x, y) {
    if (this.energy < this.cost) {
      this.bus.emit('resonance:denied', { energy: this.energy, cost: this.cost, x, y });
      return false;
    }
    this.spendEnergy(this.cost);
    this.activations++;
    this.firePulse(x, y, { radius: PULSE_RADIUS, dur: 0.6, source: 'player', color: COLORS.gold });
    this.bus.emit('resonance:activated', { x, y, energy: this.energy });
    return true;
  }

  /** Two echoes touched. Automatic small pulse at their midpoint. */
  _echoIntersect(a, b, x, y) {
    this.echoIntersections++;
    this.firePulse(x, y, { radius: 2.6, dur: 0.4, source: 'echoes', color: COLORS.purple });
    this.addEnergy(8, x, y, 'echoes');
    this._escalate(1);
    this.bus.emit('resonance:echoes', { a: a.id, b: b.id, x, y });
  }

  /** Every switch of a linked group is pressed at once. */
  onSwitchGroup(name, x, y, switchCount) {
    this.switchResonances++;
    this.firePulse(x, y, { radius: 2.8, dur: 0.45, source: 'switches', color: COLORS.cyan });
    this.addEnergy(10, x, y, 'switches');
    this._escalate(1);
    this.bus.emit('resonance:switches', { group: name, x, y, count: switchCount });
  }

  /** An energy device finished charging. */
  onDeviceCharged(device) {
    const dx = device.cx;
    const dy = device.top + device.h * 0.6;
    this.addEnergy(device.energyValue, dx, dy, device.id);

    const seq = this._deviceSeq;
    seq.push({ id: device.id, t: this.time });
    while (seq.length > 0 && this.time - seq[0].t > DEVICE_SEQUENCE_WINDOW) seq.shift();
    let hasOther = false;
    for (let i = 0; i < seq.length - 1; i++) {
      if (seq[i].id !== device.id) {
        hasOther = true;
        break;
      }
    }
    if (hasOther) {
      this.sequences++;
      this.firePulse(dx, dy, { radius: 2.8, dur: 0.45, source: 'devices', color: COLORS.cyan });
      this._escalate(1);
      this.bus.emit('resonance:sequence', { id: device.id, x: dx, y: dy });
      seq.length = 0;
    }
  }

  /** Called by ChainReaction when a node is lit for the first time in a chain. */
  _onNodeSignal(node, chain, source) {
    // Light the node itself first: node.active is what signal gates count and
    // what stops the same node from being lit twice in one chain.
    if (typeof node.signal === 'function' && node.signal() === false) return false;
    this.nodesLit++;
    const tier = this._escalate(1);
    const points = 100 * tier.mult;
    if (this.score) this.score.add(points, 'node', node.x, node.y);
    if (this.onNodeHit) this.onNodeHit(node, chain, points, tier, source);
    this.particles.burst(node.x, node.y, 16 + chain * 4, COLORS.gold, 4.2 + chain * 0.6, 0.55);
    this.effects.ring(node.x, node.y, COLORS.gold, { r0: 0.5, r1: 1.9 + chain * 0.25, dur: 0.4, width: 0.16 });
    return true;
  }

  // ---------------------------------------------------------------- update

  /**
   * @param {number} dt fixed step
   * @param {Array} activeEchoes EchoPlayback instances that are started and awake
   */
  update(dt, activeEchoes) {
    this.time += dt;

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this._resetCombo();
    }

    // Trigger 2: two echoes intersecting.
    const n = activeEchoes.length;
    for (let i = 0; i < n; i++) {
      const a = activeEchoes[i];
      for (let j = i + 1; j < n; j++) {
        const b = activeEchoes[j];
        if (distance(a.x, a.y, b.x, b.y) > 0.75) continue;
        const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
        if (this.time < (this._pairCooldown.get(key) || 0)) continue;
        this._pairCooldown.set(key, this.time + ECHO_PAIR_COOLDOWN);
        this._echoIntersect(a, b, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    }

    this.chain.update(dt);
  }

  /**
   * Reset for a respawn (full = false) or for a brand new stage run (full = true).
   */
  reset(full = true) {
    this.energy = 0;
    this._resetCombo();
    this.chain.reset();
    this._deviceSeq.length = 0;
    this.time = 0;
    if (full) {
      this.maxCombo = 0;
      this.maxMultiplier = 1;
      this.activations = 0;
      this.echoIntersections = 0;
      this.switchResonances = 0;
      this.sequences = 0;
      this.nodesLit = 0;
    }
    this._pairCooldown.clear();
    this.bus.emit('resonance:energy', { energy: 0, max: this.maxEnergy, gain: 0, source: 'reset' });
  }
}
