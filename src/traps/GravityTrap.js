import * as THREE from 'three';
import { boxFromTopLeft, aabbOverlap } from '../physics/Collision.js';
import { smoothstep, clamp, hexColor, COLORS, makeLabelSprite } from '../core/Visuals.js';

/**
 * GravityTrap (trap D) — reverse gravity for a short time.
 *
 * Level data: { id, x, top, w, h, warning = 0.5, duration = 3.0, cooldown = 1.6,
 * affectEchoes = false, trigger = 'zone' | 'proximity' | 'director', radius,
 * echoTrigger = false }.
 *
 * Activation (v0.4):
 *  - 'zone' (default): the player overlapping the zone triggers it.
 *  - 'proximity': the player inside the zone expanded by `radius` (default 3.2)
 *    triggers it, so the flip can happen just before the player reaches it.
 *  - 'director': the zone never triggers by itself; the troll director arms it
 *    with arm() and the next contact triggers it (it does not auto re-arm).
 *  - `echoTrigger`: an echo body overlapping the zone also triggers it (the
 *    player still takes the flip). Warning time always comes first.
 *  - 'echo' (v0.3.1): only an echo body triggers the zone; the real player can
 *    walk through it and nothing happens. A violet "ECHO" chip marks the zone.
 *
 * The trap keeps a `body` alias to its zone box so the troll director can run
 * its fairness distance checks on it.
 *
 * Sequence: idle -> warning (flashing zone, orange ring, warning sound) ->
 * active (player gravity flips to -1; jumps go "down" in world space) ->
 * cooldown -> idle. Restoring gravity is always safe: the player simply falls
 * back the normal way, and a fresh double jump is granted on every flip.
 *
 * `top` is the floor level and the trigger zone spans [x, x + w] horizontally
 * and [top, top + h] vertically (it stands on the floor, like a gate). It is
 * re-armed only after the player has left it, so it never loops.
 * `affectEchoes` puts echo timelines to sleep while gravity is flipped
 * (visual/gameplay pause). Echoes replay recorded positions, so by design
 * gravity itself does not change their path.
 */
export class GravityTrap {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.type = 'gravityTrap';
    this.left = def.x;
    this.topY = def.top;
    this.w = def.w;
    this.h = def.h;
    this.warningTime = def.warning ?? 0.5;
    this.duration = def.duration ?? 3.0;
    this.defDuration = this.duration;
    this.cooldownTime = def.cooldown ?? 1.6;
    this.affectEchoes = !!def.affectEchoes;
    this.zone = boxFromTopLeft(def.x, def.top + def.h, def.w, def.h);
    this.body = this.zone; // fairness checks use trap.body.x / y / hw / hh
    this.trigger = def.trigger === 'proximity' ? 'proximity' : def.trigger === 'director' ? 'director' : def.trigger === 'echo' ? 'echo' : 'zone';
    this.proxRadius = def.radius ?? 3.2;
    this.echoTrigger = !!def.echoTrigger;

    this.state = 'idle'; // idle | warning | active | cooldown
    this.firedOnce = false; // latched true after the first flip (trigger gates)
    this.timer = 0;
    this.armed = this.trigger !== 'director';
    this.hint = 0;
    this.echoesSlept = false;
    this._build(ctx);
  }

  _build(ctx) {
    this.group = new THREE.Group();
    this.group.position.set(this.zone.x, this.zone.y, 0.3);

    // Soft volume tint for the trigger area.
    this.glowMat = new THREE.MeshBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(this.w, this.h), this.glowMat);
    this.glow.position.z = -0.02;
    this.group.add(this.glow);

    // Floor strip at the top edge.
    this.plateMat = new THREE.MeshBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    this.plate = new THREE.Mesh(new THREE.PlaneGeometry(this.w, 0.09), this.plateMat);
    this.plate.position.set(0, this.h / 2 - 0.045, 0.02);
    this.group.add(this.plate);

    // Upward chevrons mark the flip zone.
    this.arrowMat = new THREE.MeshBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    this.arrows = [];
    const tri = new THREE.Shape();
    tri.moveTo(0, 0.17);
    tri.lineTo(0.16, -0.08);
    tri.lineTo(-0.16, -0.08);
    tri.closePath();
    const geo = new THREE.ShapeGeometry(tri);
    const count = Math.max(2, Math.floor(this.w / 1.2));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, this.arrowMat);
      m.position.set(-this.w / 2 + ((i + 0.5) / count) * this.w, this.h * 0.3, 0.03);
      this.group.add(m);
      this.arrows.push(m);
    }

    this.echoTag = null;
    if (this.trigger === 'echo') {
      this.echoTag = makeLabelSprite('ECHO', { color: '#ffffff', bg: 'rgba(44,16,84,0.92)', border: '#a855f7', fontSize: 30, h: 48, scale: 0.36, letter: 2 });
      this.echoTag.position.set(0, this.h / 2 + 0.62, 0.06);
      this.group.add(this.echoTag);
    }

    ctx.parent.add(this.group);
  }

  _setState(next) {
    this.state = next;
  }

  /** Director action: arm a 'director' triggered zone. */
  arm() {
    if (this.armed || this.state !== 'idle') return false;
    this.armed = true;
    this.hint = 1;
    this.ctx.effects.ring(this.zone.x, this.zone.y, COLORS.orange, { r0: 0.3, r1: 2.4, dur: 0.5, width: 0.18 });
    this.ctx.bus.emit('trap:armed', { trap: 'gravityTrap', id: this.id, x: this.zone.x, y: this.zone.y });
    return true;
  }

  _echoInZone() {
    if (!this.echoTrigger && this.trigger !== 'echo') return false;
    const bodies = this.ctx.echoes.getBodies();
    const z = this.zone;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (aabbOverlap(b.x, b.y, b.hw, b.hh, z.x, z.y, z.hw, z.hh)) return true;
    }
    return false;
  }

  /** Director action: shorten (negative delta) the next flip. */
  adjustTiming({ delta = 0, factor = 1 } = {}) {
    this.duration = clamp(this.duration * factor + delta, 1.2, 5);
    this.hint = 1;
    return true;
  }

  update(dt, time) {
    const ctx = this.ctx;
    const p = ctx.player;
    const z = this.zone;
    if (this.hint > 0) this.hint = Math.max(0, this.hint - dt * 2);
    const inZone = p.alive && aabbOverlap(p.body.x, p.body.y, p.body.hw, p.body.hh, z.x, z.y, z.hw, z.hh);
    let proxIn = false;
    if (this.trigger === 'proximity' && p.alive) {
      const r = this.proxRadius;
      proxIn = Math.abs(p.body.x - z.x) <= z.hw + p.body.hw + r && Math.abs(p.body.y - z.y) <= z.hh + p.body.hh + r;
    }
    const echoIn = this._echoInZone();
    const triggered = this.trigger === 'echo' ? echoIn : this.trigger === 'proximity' ? proxIn || echoIn : inZone || echoIn;

    if (this.state === 'idle') {
      if (this.trigger !== 'director' && !triggered) this.armed = true;
      if (this.armed && triggered && p.gravitySign > 0) {
        this.armed = false;
        this._setState('warning');
        this.timer = this.warningTime;
        ctx.bus.emit('gravity:warning', { id: this.id, x: p.body.x, y: p.body.y, delay: this.warningTime });
        ctx.effects.ring(p.body.x, p.body.y, COLORS.orange, { r0: 0.3, r1: 2.0, dur: this.warningTime, width: 0.16 });
        ctx.effects.ring(this.zone.x, this.zone.y, COLORS.orange, { r0: this.w * 0.2, r1: this.w * 0.75, dur: this.warningTime, width: 0.14, opacity: 0.6 });
      }
    } else if (this.state === 'warning') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this._setState('active');
        this.firedOnce = true;
        this.timer = this.duration;
        p.setGravitySign(-1);
        if (this.affectEchoes) {
          ctx.echoes.setSleeping(true);
          this.echoesSlept = true;
        }
        ctx.bus.emit('gravity:changed', { id: this.id, sign: -1, duration: this.duration, affectEchoes: this.affectEchoes, x: p.body.x, y: p.body.y });
        ctx.effects.ring(p.body.x, p.body.y, COLORS.purple, { r0: 0.4, r1: 4.4, dur: 0.6, width: 0.24 });
        ctx.particles.burst(p.body.x, p.body.y, 24, COLORS.purple, 5.5, 0.6);
      }
    } else if (this.state === 'active') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this._setState('cooldown');
        this.timer = this.cooldownTime;
        p.setGravitySign(1);
        if (this.echoesSlept) {
          ctx.echoes.setSleeping(false);
          this.echoesSlept = false;
        }
        ctx.bus.emit('gravity:changed', { id: this.id, sign: 1, x: p.body.x, y: p.body.y });
        ctx.effects.ring(p.body.x, p.body.y, COLORS.cyan, { r0: 0.4, r1: 2.8, dur: 0.5, width: 0.18 });
        ctx.particles.burst(p.body.x, p.body.y, 12, COLORS.cyan, 3.4, 0.45);
      }
    } else if (this.state === 'cooldown') {
      this.timer -= dt;
      if (this.timer <= 0) this._setState('idle');
    }

    // --- Visuals ---
    const idlePulse = 0.5 + 0.5 * Math.sin(time * 2.4 + this.left);
    if (this.state === 'warning') {
      const blink = Math.sin(time * 36) > 0 ? 1 : 0.2;
      this.glowMat.color.copy(hexColor(COLORS.orange)).lerp(hexColor(COLORS.red), 0.5);
      this.glowMat.opacity = 0.1 + 0.16 * blink;
      this.plateMat.color.setHex(COLORS.orange);
      this.plateMat.opacity = 0.5 + 0.5 * blink;
      this.arrowMat.opacity = 0.5 + 0.5 * blink;
    } else     if (this.echoTag) {
      const live = this.trigger === 'echo' && this.armed && this.state === 'idle';
      this.echoTag.material.opacity = (live ? 0.75 + 0.25 * Math.sin(time * 4) : 0.45) * 1;
      this.echoTag.visible = this.trigger === 'echo';
    }
    if (this.state === 'active') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 7);
      this.glowMat.color.copy(hexColor(COLORS.purple));
      this.glowMat.opacity = 0.14 + 0.08 * pulse;
      this.plateMat.color.setHex(COLORS.purple);
      this.plateMat.opacity = 0.7 + 0.3 * pulse;
      this.arrowMat.opacity = 0.75;
    } else {
      this.glowMat.color.setHex(COLORS.orange);
      this.glowMat.opacity = 0.045 + 0.025 * idlePulse + 0.1 * this.hint;
      this.plateMat.color.setHex(COLORS.orange);
      this.plateMat.opacity = 0.32 + 0.2 * idlePulse + 0.4 * this.hint;
      this.arrowMat.opacity = 0.35 + 0.25 * idlePulse + 0.3 * this.hint;
    }
    // Arrows drift upward slowly to hint at the flip direction.
    const drift = (time * 0.35) % 1;
    for (let i = 0; i < this.arrows.length; i++) {
      const local = (drift + i * 0.21) % 1;
      this.arrows[i].position.y = this.h * 0.1 + local * this.h * 0.55;
      this.arrows[i].scale.setScalar(0.75 + 0.25 * Math.sin(local * Math.PI));
    }
    void smoothstep;
  }

  reset() {
    const ctx = this.ctx;
    if (this.state === 'active' || this.state === 'warning') ctx.player.setGravitySign(1);
    if (this.echoesSlept) {
      ctx.echoes.setSleeping(false);
      this.echoesSlept = false;
    }
    this.state = 'idle';
    this.timer = 0;
    this.firedOnce = false;
    this.armed = this.trigger !== 'director';
    this.duration = this.defDuration;
    this.hint = 0;
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.glowMat.dispose();
    this.plateMat.dispose();
    this.arrowMat.dispose();
    if (this.echoTag) this.echoTag.material.dispose(); // label texture is shared / cached
  }
}
