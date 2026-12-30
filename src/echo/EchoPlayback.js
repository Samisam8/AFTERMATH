import * as THREE from 'three';
import { ECHO_COLORS, ECHO_CSS, clamp, lerp, hexColor, makeGlowSprite, makeLabelSprite } from '../core/Visuals.js';

export const ECHO_HOLD_TIME = 4.0; // seconds an echo lingers at the end of its path
export const ECHO_HW = 0.4;
export const ECHO_HH = 0.45;

/**
 * EchoPlayback — replays one recording deterministically.
 *
 * Playback never runs physics: position, rotation, velocity and grounded state are
 * sampled from the recorded timeline by time, so the echo cannot drift away from
 * what the player actually did. Recorded events fire when the timeline passes them.
 *
 * Timeline: [0, duration] -> replay, then a `holdTime` linger at the final pose
 * (so an echo that ended on a pressure plate keeps pressing it), then it fades out.
 * Echoes have a body {x, y, hw, hh} that the world tests against switches, energy
 * devices and zones, and against other echoes for Resonance intersections.
 */
export class EchoPlayback {
  constructor(id, data, colorIndex, parent, effects, particles) {
    this.id = id;
    this.data = data;
    this.duration = data.duration;
    this.samples = data.samples;
    this.events = data.events;
    this.holdTime = ECHO_HOLD_TIME;
    this.colorIndex = 0;
    this.color = ECHO_COLORS[0];
    this.t = 0;
    this.started = false;
    this.holding = false;
    this.holdT = 0;
    this.done = false;
    this.sampleIndex = 0;
    this.eventIndex = 0;
    this.trailTimer = 0;
    this.alpha = 0;
    this.sleeping = false; // echoes sleep while gravity is flipped, if the trap asks
    this.x = this.samples[0].x;
    this.y = this.samples[0].y;
    this.vx = 0;
    this.vy = 0;
    this.rotation = this.samples[0].rot;
    this.grounded = this.samples[0].grounded;
    // Sensor body for switches / energy pillars. `echo: true` and `echoIndex` let
    // those actors know an echo (not the player) is doing the interaction.
    this.body = { x: this.x, y: this.y, hw: ECHO_HW, hh: ECHO_HH, echo: true, echoIndex: 0 };
    this.flash = 0; // set to 1 when the echo activates a world object
    this.effects = effects;
    this.particles = particles;
    this._buildVisuals(parent);
    this.setColorIndex(colorIndex);
  }

  _buildVisuals(parent) {
    this.group = new THREE.Group();
    this.group.position.z = 1.6;

    this.glow = makeGlowSprite(ECHO_COLORS[0], 2.1, 0.34);
    this.group.add(this.glow);

    this.ringMat = new THREE.MeshBasicMaterial({
      color: ECHO_COLORS[0],
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.43, 32), this.ringMat);
    this.group.add(this.ring);

    this.bodyMat = new THREE.MeshBasicMaterial({ color: ECHO_COLORS[0], transparent: true, opacity: 0.2, depthWrite: false });
    this.bodyMesh = new THREE.Mesh(new THREE.CircleGeometry(0.33, 28), this.bodyMat);
    this.group.add(this.bodyMesh);

    // A play triangle in the hole: echoes are recordings that are being replayed.
    // The real player is a solid orb with a white core; an echo is hollow,
    // translucent and wears this "replay" mark plus a draining time bar below.
    const tri = new THREE.Shape();
    tri.moveTo(0.17, 0);
    tri.lineTo(-0.11, 0.15);
    tri.lineTo(-0.11, -0.15);
    tri.closePath();
    this.tickMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.tick = new THREE.Mesh(new THREE.ShapeGeometry(tri), this.tickMat);
    this.tick.position.z = 0.02;
    this.group.add(this.tick);

    // Draining time bar under the echo: shows replay progress and the 4 s hold.
    this.timerMat = new THREE.MeshBasicMaterial({
      color: ECHO_COLORS[0],
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const barGeo = new THREE.PlaneGeometry(1.0, 0.07);
    barGeo.translate(0.5, 0, 0); // left edge is the pivot, so the bar drains to the left
    this.timer = new THREE.Mesh(barGeo, this.timerMat);
    this.timer.position.set(-0.5, -0.8, 0.02);
    this.group.add(this.timer);

    // Numbered tag above the echo ("1", "2", "3") in the echo colour, so the
    // toast "ECHO 1 HOLDS THE PLATE" has a clear owner on screen (v0.3).
    this.tag = makeLabelSprite('1', { color: '#06111f', bg: ECHO_CSS[0], border: '#ffffff', fontSize: 38, h: 56, scale: 0.42, weight: 900, letter: 0 });
    this.tag.position.set(0, 1.05, 0.05);
    this.group.add(this.tag);

    parent.add(this.group);
  }

  /** Recolor (Echo 1 cyan, Echo 2 purple, Echo 3 orange). */
  setColorIndex(index) {
    this.colorIndex = index;
    this.color = ECHO_COLORS[index % ECHO_COLORS.length];
    this.ringMat.color.copy(hexColor(this.color));
    this.bodyMat.color.copy(hexColor(this.color));
    this.glow.material.color.copy(hexColor(this.color));
    this.timerMat.color.copy(hexColor(this.color));
    this.body.echoIndex = index;
    const n = (index % 3) + 1;
    const tag = makeLabelSprite(String(n), { color: '#06111f', bg: ECHO_CSS[index % 3], border: '#ffffff', fontSize: 38, h: 56, scale: 0.42, weight: 900, letter: 0 });
    // Textures are cached per (number, colour); only the temporary material goes.
    this.tag.material.map = tag.material.map;
    this.tag.material.needsUpdate = true;
    this.tag.scale.copy(tag.scale);
    tag.material.dispose();
  }

  /** The echo just pressed a plate or charged a pillar: pop its ring. */
  activateFlash() {
    this.flash = 1;
  }

  /** Creation feedback: a bright ring and a particle burst at the echo's origin. */
  playCreationFeedback(bus) {
    const s = this.samples[0];
    if (this.effects) this.effects.ring(s.x, s.y, this.color, { r0: 0.25, r1: 2.3, dur: 0.55, width: 0.18 });
    if (this.particles) {
      this.particles.burst(s.x, s.y, 16, this.color, 4.2, 0.55);
      this.particles.burst(s.x, s.y, 6, 0xffffff, 2.2, 0.35);
    }
    if (bus) bus.emit('echo:spawn', { id: this.id, x: s.x, y: s.y, color: this.color, colorIndex: this.colorIndex });
  }

  /** Advance the timeline by one fixed step. */
  update(dt, bus) {
    if (this.done) return;
    if (!this.started) {
      this.started = true;
      bus.emit('echo:started', { id: this.id, color: this.color, duration: this.duration });
    }
    if (this.sleeping) return;

    if (!this.holding) {
      this.t += dt;
      if (this.t >= this.duration) {
        this.t = this.duration;
        this.holding = true;
        this.holdT = 0;
      }
    } else {
      this.holdT += dt;
      if (this.holdT >= this.holdTime) {
        this.done = true;
        return;
      }
    }

    this._sampleTimeline();
    this._dispatchEvents(bus);

    // Trail in the echo's color.
    this.trailTimer -= dt;
    if (this.trailTimer <= 0 && this.particles) {
      this.trailTimer = 0.05;
      this.particles.emit(this.x + (Math.random() - 0.5) * 0.2, this.y + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5 + 0.2, this.color, 0.4, 0, 2.2);
    }
  }

  _sampleTimeline() {
    const s = this.samples;
    const n = s.length;
    const t = this.t;
    // Advance the sample cursor monotonically (the timeline only moves forward).
    while (this.sampleIndex < n - 2 && s[this.sampleIndex + 1].t <= t) this.sampleIndex++;
    const a = s[this.sampleIndex];
    const b = s[Math.min(this.sampleIndex + 1, n - 1)];
    let k = 0;
    if (b !== a && b.t > a.t) k = clamp((t - a.t) / (b.t - a.t), 0, 1);
    this.x = lerp(a.x, b.x, k);
    this.y = lerp(a.y, b.y, k);
    this.rotation = lerp(a.rot, b.rot, k);
    this.vx = lerp(a.vx, b.vx, k);
    this.vy = lerp(a.vy, b.vy, k);
    this.grounded = k < 0.5 ? a.grounded : b.grounded;
    this.body.x = this.x;
    this.body.y = this.y;
  }

  _dispatchEvents(bus) {
    const ev = this.events;
    while (this.eventIndex < ev.length && ev[this.eventIndex].t <= this.t) {
      const e = ev[this.eventIndex++];
      bus.emit('echo:event', { id: this.id, type: e.type, x: e.x, y: e.y, color: this.color });
      if (e.type === 'jump' || e.type === 'double') {
        if (this.particles) this.particles.burst(e.x, e.y - 0.4, 6, this.color, 2.4, 0.32, { dirY: -1, spread: 1.0 });
        if (this.effects) this.effects.ring(e.x, e.y - 0.3, this.color, { r0: 0.15, r1: 0.9, dur: 0.3, width: 0.1, opacity: 0.6 });
      }
    }
  }

  /** Presentation update, called once per rendered frame. */
  renderVisual(dt, time) {
    if (this.done) return;
    // Fade in quickly, fade out during the last 0.7 s of the hold.
    let target = 1;
    if (this.t < 0.15) target = this.t / 0.15;
    if (this.holding) target = clamp((this.holdTime - this.holdT) / 0.7, 0, 1);
    this.alpha += (target - this.alpha) * Math.min(1, dt * 14);
    const a = this.alpha;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + this.id * 1.7);
    this.group.position.set(this.x, this.y, 1.6);
    this.group.rotation.z = this.rotation * 0.5;
    this.flash = Math.max(0, this.flash - dt * 3.2);
    const f = this.flash;
    this.ringMat.opacity = (0.55 + 0.25 * pulse + 0.4 * f) * a;
    this.bodyMat.opacity = (0.16 + 0.06 * pulse + 0.2 * f) * a;
    this.glow.material.opacity = (0.26 + 0.1 * pulse + 0.3 * f) * a;
    this.tickMat.opacity = (0.72 + 0.2 * pulse + 0.1 * f) * a;
    this.timerMat.opacity = (0.6 + 0.3 * pulse) * a;
    this.tag.material.opacity = (0.82 + 0.18 * pulse) * a;
    this.tag.position.y = 1.05 + 0.05 * pulse;
    this.ring.scale.setScalar(1 + 0.05 * pulse + 0.35 * f);
    this.ring.rotation.z = time * 1.1;
    // Time bar: full while replaying, then drains during the 4 s hold.
    let rem = 1;
    if (this.holding) rem = clamp((this.holdTime - this.holdT) / this.holdTime, 0, 1);
    else if (this.duration > 0) rem = clamp(1 - this.t / this.duration, 0, 1);
    this.timer.scale.x = Math.max(0.02, rem);
    this.group.visible = a > 0.01;
  }

  destroy() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.ring.geometry.dispose();
    this.ringMat.dispose();
    this.bodyMesh.geometry.dispose();
    this.bodyMat.dispose();
    this.tick.geometry.dispose();
    this.tickMat.dispose();
    this.timer.geometry.dispose();
    this.timerMat.dispose();
    if (this.tag) this.tag.material.dispose(); // the label texture is shared/cached
    this.glow.material.dispose();
  }
}
