import { distance } from '../physics/Collision.js';
import { easeOutCubic, clamp, COLORS } from '../core/Visuals.js';

/**
 * ChainReaction — resolves Resonance pulses against ResonanceNodes.
 *
 * A pulse is a growing ring {x, y, r0, r1, t, dur}. A node is hit when the ring
 * front reaches it and the pulse is allowed to touch it:
 *   - a player / switch / device pulse has `links = null` and can hit any node
 *     inside its radius;
 *   - a chain pulse is fired by a freshly lit node and has `links = [ids]`, so
 *     it can only touch those linked nodes (inside its own radius).
 * Every pulse of one activation shares the same `hit` set, so a node can be lit
 * once per chain and loops in the link graph end harmlessly.
 *
 * This is pure logic + ring visuals; scoring, combo and energy live in
 * ResonanceManager, and node effects live in WorldEvents via the onSignal callback.
 */
export class ChainReaction {
  constructor({ getNodes, onSignal, effects }) {
    this.getNodes = getNodes;
    this.onSignal = onSignal;
    this.effects = effects;
    /** @type {Array<object>} */
    this.pulses = [];
    this.chainCount = 0; // nodes lit in the current chain window
    this.chainWindow = 2.5;
    this.chainTimer = 0;
  }

  /**
   * Fire a pulse. Visuals are spawned immediately (with an optional delay).
   * @returns {object} the pulse record
   */
  fire(x, y, opts = {}) {
    const r0 = opts.r0 ?? 0.25;
    const radius = opts.radius ?? 7.0;
    const dur = opts.dur ?? 0.6;
    const delay = opts.delay ?? 0;
    const depth = opts.depth ?? 0;
    const pulse = {
      x,
      y,
      r0,
      r1: radius,
      radius: r0,
      t: -delay,
      dur,
      links: opts.links || null,
      depth,
      hit: opts.hit || new Set(),
      source: opts.source || 'player',
    };
    this.pulses.push(pulse);
    if (this.effects) {
      this.effects.ring(x, y, opts.color ?? COLORS.gold, {
        r0,
        r1: radius,
        dur,
        delay,
        width: depth === 0 ? 0.22 : 0.15,
        opacity: depth === 0 ? 0.95 : 0.8,
      });
    }
    return pulse;
  }

  update(dt) {
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) this.chainCount = 0;
    }
    if (this.pulses.length === 0) return;
    const nodes = this.getNodes();

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.t += dt;
      if (p.t < 0) continue;
      const k = clamp(p.t / p.dur, 0, 1);
      p.radius = p.r0 + (p.r1 - p.r0) * easeOutCubic(k);

      for (let n = 0; n < nodes.length; n++) {
        const node = nodes[n];
        if (p.hit.has(node.id)) continue;
        // Sealed receivers only answer chain pulses (pulses relayed through links).
        if (node.chainOnly && !p.links) continue;
        if (p.links && p.links.indexOf(node.id) === -1) continue;
        if (distance(node.x, node.y, p.x, p.y) > p.radius) continue;
        p.hit.add(node.id);
        if (node.active) continue; // already lit (possibly by this same chain)
        this.chainCount += 1;
        this.chainTimer = this.chainWindow;
        const chain = this.chainCount;
        this.onSignal(node, chain, p.source);
        // The newly lit node relays the pulse through its links.
        if (node.links && node.links.length > 0) {
          this.fire(node.x, node.y, {
            radius: node.linkRadius,
            dur: 0.42,
            delay: 0.1,
            source: 'chain',
            links: node.links,
            depth: p.depth + 1,
            hit: p.hit,
            r0: 0.3,
            color: COLORS.gold,
          });
        }
      }

      if (p.t >= p.dur) this.pulses.splice(i, 1);
    }
  }

  reset() {
    this.pulses.length = 0;
    this.chainCount = 0;
    this.chainTimer = 0;
  }
}
