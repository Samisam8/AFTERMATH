/**
 * TrollDirector — a small rule-based "troll" that watches how the player plays
 * and fires predefined stage events when it spots a pattern.
 *
 * It observes (read-only):
 *   - repeated jumps in place ("idleJumps")
 *   - repeated movement patterns ("pacing": reversing direction in one area)
 *   - echo usage ("echoesCreated", "echoSwitchPresses")
 *   - trap failures and deaths ("trapFailures", "deaths")
 *   - time spent in an area ("timeInArea")
 *   - trap avoidance ("trapAvoidance"): how many times the player has been close
 *     to a trap while it was warning and then moved away alive (v0.4)
 *
 * It can only choose events that the STAGE DATA lists in `stage.director.events`,
 * so each stage keeps its own designed difficulty (stage 1 has no director at all).
 * Supported actions: hint, revealRoute (hidden platform), activatePlatform
 * (dormant moving platform / one-shot wall / dormant trap), changePlatformTiming
 * (trap or moving platform), armTrap (activate a dormant echo-sensitive trap),
 * chargeEnergy.
 *
 * Stage / test controls (v0.4):
 *   - `director.enabled: false` or no `director` block disables the director for
 *     tutorial stages; `?director=0` on the URL disables it for every stage (QA
 *     and testing); `setDisabled(true)` does the same from code.
 *   - `director.maxEvents` caps the events per attempt, `director.repeatGap`
 *     (default 1 = never on two attempts in a row) keeps the same surprise from
 *     repeating too often, and an event may set `attemptMin` / `attemptMax` to
 *     limit it to a range of attempts.
 *
 * Fairness rules, enforced in code:
 *   - never fires while the player is dead, on menu screens or during a cooldown
 *   - armTrap / activatePlatform (trap) is refused while the player is airborne,
 *     within a safety margin of the trap, or while the trap is not in a resting
 *     state (solid / idle); every trap still gives its own warning before it can
 *     hurt the player
 *   - no action can disable a platform, remove a route or make a safe spot lethal
 *   - no trick is ever repeated in the same attempt (`usedTricks`), and the run
 *     is capped at `maxEvents` firings (no continuous difficulty increase)
 *   - deterministic: events are evaluated in data order, no randomness is used
 *
 * On respawn the attempt counter grows and the per-attempt state resets
 * (idle jumps, pacing, area timers, used tricks, fired list), so every retry
 * is a clean, reproducible sequence. Only the failure counters (deaths and
 * trap failures) carry over between attempts of the same stage run: that is
 * what lets mercy events such as "after two wall deaths the wall slows down"
 * ever trigger. They are cleared when a new stage run starts (load()).
 */
export class TrollDirector {
  constructor({ bus, traps, level, player, resonance }) {
    this.bus = bus;
    this.traps = traps;
    this.level = level;
    this.player = player;
    this.resonance = resonance;

    this.stage = null;
    this.enabled = false;
    this.events = [];
    this.cooldownTime = 2.5;
    this.maxEvents = 4;
    this.repeatGap = 1;
    this.disabled = false;

    this.cooldown = 0;
    this.time = 0;
    this.attempt = 0;
    this.firedCount = 0;
    this.usedTricks = new Set();
    /** @type {Map<string, number>} trick id -> attempt number it last fired on */
    this.lastFiredAttempt = new Map();
    this.threats = new Map();
    this.trapAccess = null;
    /** @type {Array<{id:string,kind:string,time:number}>} */
    this.fired = [];
    this.stats = this._blankStats();
    this.areaTimers = new Map();

    this._bind();
  }

  /** Global off switch for testing / tutorials (Game reads ?director=0). */
  setDisabled(flag) {
    this.disabled = !!flag;
    if (this.disabled) {
      this.enabled = false;
      this.events = [];
    }
  }

  _blankStats() {
    return {
      idleJumps: 0,
      idleJumpTimer: 0,
      deaths: 0,
      trapFailures: {},
      trapAvoids: 0,
      trapAvoidsByType: {},
      echoesCreated: 0,
      echoSwitchPresses: 0,
      paceCount: 0,
      paceDir: 0,
      paceAnchor: null,
      paceTravel: 0,
    };
  }

  _bind() {
    this.bus.on('player:jump', () => {
      if (!this.enabled) return;
      // In-place jump: little horizontal speed, or just reversed direction.
      if (Math.abs(this.player.body.vx) < 1.6) {
        this.stats.idleJumps++;
        this.stats.idleJumpTimer = 2.6;
      }
    });
    this.bus.on('player:died', (e) => {
      if (!this.enabled) return;
      this.stats.deaths++;
      const key = (e && e.trap) || 'fall';
      this.stats.trapFailures[key] = (this.stats.trapFailures[key] || 0) + 1;
    });
    this.bus.on('echo:created', () => {
      if (this.enabled) this.stats.echoesCreated++;
    });
    this.bus.on('switch:changed', (e) => {
      if (this.enabled && e.active && e.byEcho) this.stats.echoSwitchPresses++;
    });
  }

  /** Load a stage's director configuration. Call before each attempt. */
  load(stage) {
    this.stage = stage || null;
    const cfg = stage && stage.director;
    this.enabled = !this.disabled && !!(cfg && cfg.enabled && Array.isArray(cfg.events) && cfg.events.length > 0);
    this.events = this.enabled ? cfg.events : [];
    this.cooldownTime = (cfg && cfg.cooldown) ?? 2.5;
    this.maxEvents = (cfg && cfg.maxEvents) ?? 4;
    this.repeatGap = (cfg && cfg.repeatGap) ?? 1;
    this.attempt = 0;
    this.time = 0;
    this.lastFiredAttempt.clear();
    this.threats.clear();
    this.stats = this._blankStats(); // new run: failure counters start at zero
    this.resetAttempt();
  }

  /** Reset per-attempt state (respawn / retry). Deaths and trap failures carry over. */
  resetAttempt() {
    this.attempt++;
    this.time = 0;
    this.cooldown = this.enabled ? 1.2 : 0;
    this.firedCount = 0;
    this.fired.length = 0;
    this.usedTricks.clear();
    const keepDeaths = this.stats ? this.stats.deaths : 0;
    const keepFailures = this.stats ? this.stats.trapFailures : {};
    this.stats = this._blankStats();
    this.stats.deaths = keepDeaths;
    this.stats.trapFailures = keepFailures;
    this.areaTimers.clear();
    this.threats.clear();
    const b = this.player.body;
    this.stats.paceAnchor = b.x;
    this.stats.paceDir = 0;
  }

  unload() {
    this.enabled = false;
    this.stage = null;
    this.events = [];
  }

  _inArea(area, x) {
    if (!area) return true;
    return x >= area.minX && x <= area.maxX;
  }

  update(dt) {
    if (!this.enabled || !this.stage) return;
    this.time += dt;
    if (this.cooldown > 0) this.cooldown -= dt;
    const s = this.stats;
    const p = this.player;

    if (s.idleJumpTimer > 0) {
      s.idleJumpTimer -= dt;
      if (s.idleJumpTimer <= 0) s.idleJumps = 0;
    }

    // Trap avoidance: watch traps that are warning right now. If the player is
    // close to one and then gets away alive, that counts as a dodge.
    this._trackAvoidance(dt);

    // Repeated movement pattern: reversing direction again and again near one spot.
    if (p.alive && p.body.grounded) {
      const vx = p.body.vx;
      const dir = vx > 1 ? 1 : vx < -1 ? -1 : 0;
      if (dir !== 0) {
        if (s.paceDir === 0) {
          s.paceDir = dir;
          s.paceAnchor = p.body.x;
        } else if (dir !== s.paceDir) {
          if (Math.abs(p.body.x - s.paceAnchor) <= 5) s.paceCount += 1;
          s.paceDir = dir;
        }
        if (Math.abs(p.body.x - s.paceAnchor) > 6) {
          s.paceCount = 0;
          s.paceAnchor = p.body.x;
        }
      }
    }

    // Time in area, tracked per event that asks for it.
    for (let i = 0; i < this.events.length; i++) {
      const ev = this.events[i];
      if (!ev.when || ev.when.type !== 'timeInArea') continue;
      let t = this.areaTimers.get(ev.id) || 0;
      if (p.alive && this._inArea(ev.when.area, p.body.x)) t += dt;
      else t = 0;
      this.areaTimers.set(ev.id, t);
    }

    if (this.cooldown > 0 || !p.alive || this.firedCount >= this.maxEvents) return;

    for (let i = 0; i < this.events.length; i++) {
      const ev = this.events[i];
      if (this.usedTricks.has(ev.id)) continue;
      if (!this._attemptAllowed(ev)) continue;
      if (!this._repeatAllowed(ev)) continue;
      if (!this._conditionMet(ev)) continue;
      if (!this._safeToFire(ev.action)) continue;
      if (this._fire(ev)) break; // one event per step; cooldown spaces them out
    }
  }

  /** Attempt range guard: `attemptMin` / `attemptMax` on an event. */
  _attemptAllowed(ev) {
    if (ev.attemptMin != null && this.attempt < ev.attemptMin) return false;
    if (ev.attemptMax != null && this.attempt > ev.attemptMax) return false;
    return true;
  }

  /** Do not fire the same surprise again within `repeatGap` attempts. */
  _repeatAllowed(ev) {
    const last = this.lastFiredAttempt.get(ev.id);
    if (last == null) return true;
    return this.attempt - last > this.repeatGap;
  }

  _trackAvoidance(dt) {
    const traps = this.traps;
    if (!traps) return;
    const list = traps.list ? traps.list() : null;
    if (!list) return;
    const p = this.player;
    const s = this.stats;
    const NEAR = 2.6;
    for (let i = list.length - 1; i >= 0; i--) {
      const trap = list[i];
      const b = trap.body;
      if (!b) continue;
      const dx = Math.abs(p.body.x - b.x) - b.hw;
      const dy = Math.abs(p.body.y - b.y) - b.hh;
      const close = dx <= NEAR && dy <= NEAR;
      const warning = trap.state === 'warning' || trap.state === 'warn' || trap.state === 'telegraph';
      if (close && warning && p.alive) {
        this.threats.set(trap.id, { trap, x: p.body.x, y: p.body.y });
      } else if (this.threats.has(trap.id)) {
        if (!close && p.alive) {
          s.trapAvoids++;
          s.trapAvoidsByType[trap.type] = (s.trapAvoidsByType[trap.type] || 0) + 1;
          this.threats.delete(trap.id);
        } else if (!p.alive) {
          this.threats.delete(trap.id);
        }
      }
    }
    void dt;
  }

  _conditionMet(ev) {
    const when = ev.when || {};
    const s = this.stats;
    const p = this.player;
    switch (when.type) {
      case 'idleJumps':
        return s.idleJumps >= (when.count ?? 3) && p.body.grounded && this._inArea(when.area, p.body.x);
      case 'timeInArea':
        return (this.areaTimers.get(ev.id) || 0) >= (when.seconds ?? 5) && p.body.grounded;
      case 'trapFailures':
        return (s.trapFailures[when.trap] || 0) >= (when.count ?? 2);
      case 'deaths':
        return s.deaths >= (when.count ?? 1) && this._inArea(when.area, p.body.x);
      case 'echoesCreated':
        return s.echoesCreated >= (when.count ?? 1);
      case 'echoSwitchPresses':
        return s.echoSwitchPresses >= (when.count ?? 1);
      case 'pacing':
        return s.paceCount >= (when.count ?? 3) && this._inArea(when.area, p.body.x);
      case 'trapAvoidance': {
        const n = when.trap ? s.trapAvoidsByType[when.trap] || 0 : s.trapAvoids;
        return n >= (when.count ?? 1) && this._inArea(when.area, p.body.x);
      }
      default:
        return false;
    }
  }

  /** Fairness gate: refuse any action that could be unfair right now. */
  _safeToFire(action) {
    if (!action) return false;
    const p = this.player;
    if (!p.alive) return false;
    switch (action.type) {
      case 'hint':
        return true;
      case 'revealRoute': {
        const plat = this.level.getPlatform(action.id);
        return !!plat && plat.hidden && !plat.revealed;
      }
      case 'activatePlatform': {
        if (action.kind === 'trap') {
          const trap = this.traps.get(action.id);
          if (!trap || trap.active !== false) return false;
          if (trap.state && trap.state !== 'idle' && trap.state !== 'solid') return false;
          if (!p.body.grounded) return false;
          if (trap.body) {
            const r = trap.body;
            const margin = 2.0;
            const nearX = Math.abs(p.body.x - r.x) < r.hw + p.body.hw + margin;
            const nearY = Math.abs(p.body.y - r.y) < r.hh + p.body.hh + margin;
            if (nearX && nearY) return false;
          }
          return true;
        }
        const plat = this.level.getPlatform(action.id);
        return !!plat && !!plat.move && !plat.active;
      }
      case 'changePlatformTiming':
        return this.level.hasTimingTarget(action.id);
      case 'armTrap': {
        // Never arm a trap under, on or right beside the player; only on the ground,
        // and only while the trap is resting (idle / solid), never mid-sequence.
        const trap = this.traps.get(action.id);
        if (!trap || !p.body.grounded) return false;
        if (trap.armed === true || trap.active === true) return false;
        if (trap.state && trap.state !== 'solid' && trap.state !== 'idle') return false;
        const r = trap.body || trap.zone;
        if (!r) return false;
        const margin = action.margin ?? 1.6;
        const nearX = Math.abs(p.body.x - r.x) < r.hw + p.body.hw + margin;
        const nearY = Math.abs(p.body.y - r.y) < r.hh + p.body.hh + margin;
        return !(nearX && nearY);
      }
      case 'chargeEnergy':
        return this.resonance.energy <= 45;
      default:
        return false;
    }
  }

  _fire(ev) {
    const a = ev.action;
    const p = this.player;
    let x = p.body.x;
    let y = p.body.y;
    let ok = false;

    switch (a.type) {
      case 'hint':
        this.bus.emit('hint', { text: a.text, director: true, duration: 5.5 });
        ok = true;
        break;
      case 'revealRoute': {
        const plat = this.level.getPlatform(a.id);
        if (plat) {
          ok = plat.reveal();
          x = plat.body.x;
          y = plat.body.y;
        }
        break;
      }
      case 'activatePlatform': {
        if (a.kind === 'trap') {
          const trap = this.traps.get(a.id);
          if (trap) {
            const r = trap.body || trap.zone;
            if (r) {
              x = r.x;
              y = r.y;
            }
          }
          ok = this.traps.arm(a.id);
        } else {
          const plat = this.level.getPlatform(a.id);
          if (plat) {
            ok = plat.activate();
            x = plat.body.x;
            y = plat.body.y;
          }
        }
        break;
      }
      case 'changePlatformTiming':
        ok = this.level.adjustTiming(a.id, { factor: a.factor ?? 1, delta: a.delta ?? 0 });
        break;
      case 'armTrap': {
        const trap = this.traps.get(a.id);
        if (trap) {
          const r = trap.body || trap.zone;
          if (r) {
            x = r.x;
            y = r.y;
          }
        }
        ok = this.traps.arm(a.id);
        break;
      }
      case 'chargeEnergy':
        ok = this.resonance.addEnergy(a.amount ?? 25, p.body.x, p.body.y, 'director') > 0;
        break;
      default:
        ok = false;
    }

    if (!ok) return false;
    this.usedTricks.add(ev.id);
    this.lastFiredAttempt.set(ev.id, this.attempt);
    this.firedCount++;
    this.fired.push({ id: ev.id, kind: a.type, time: this.time });
    this.cooldown = this.cooldownTime;
    this.bus.emit('director:event', { id: ev.id, kind: a.type, text: a.text || null, note: ev.note || null, x, y });
    return true;
  }
}
