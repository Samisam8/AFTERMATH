import * as THREE from 'three';
import { Movement } from './Movement.js';
import { Abilities } from './Abilities.js';
import { Body } from '../physics/Physics2D.js';
import { CollisionLayers, DYNAMIC_MASK } from '../physics/CollisionLayers.js';
import { COLORS, clamp, approach, makeGlowSprite, makeLabelSprite } from '../core/Visuals.js';

export const PLAYER_HW = 0.34;
export const PLAYER_HH = 0.42;

/**
 * Player — the glowing orb.
 *
 * update() is gameplay (fixed step): reads input, runs the jump state machine,
 * applies horizontal / vertical motion and hands movement to Physics2D.
 * render() is presentation (every frame): squash & stretch, lean, core pulse, trail.
 *
 * `gravitySign` is +1 for normal gravity and -1 while a GravityTrap is active;
 * it flips jump direction, fall acceleration and the orb's orientation.
 */
export class Player {
  constructor(parent, particles, bus) {
    this.particles = particles;
    this.bus = bus;
    this.body = new Body({
      x: 0,
      y: 0,
      hw: PLAYER_HW,
      hh: PLAYER_HH,
      layer: CollisionLayers.PLAYER,
      mask: DYNAMIC_MASK,
      kind: 'dynamic',
    });
    this.abilities = new Abilities();
    this.gravitySign = 1;
    this.alive = false;
    this.facing = 1;
    this.jumpSeq = 0; // increments on every jump (recorded by the echo system)
    this.trailTimer = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.recording = false; // true while the echo recorder is capturing this orb
    this._buildVisuals(parent);
  }

  _buildVisuals(parent) {
    this.group = new THREE.Group();
    this.group.position.z = 2;

    this.glow = makeGlowSprite(COLORS.cyan, 2.6, 0.5);
    this.group.add(this.glow);

    this.ringMat = new THREE.MeshBasicMaterial({
      color: COLORS.cyan,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.45, 36), this.ringMat);
    this.group.add(this.ring);

    this.bodyMat = new THREE.MeshBasicMaterial({ color: 0x0a2434, transparent: true, opacity: 0.94 });
    this.bodyMesh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), this.bodyMat);
    this.group.add(this.bodyMesh);

    this.coreMat = new THREE.MeshBasicMaterial({ color: 0xdbfbff });
    this.core = new THREE.Mesh(new THREE.CircleGeometry(0.135, 24), this.coreMat);
    this.group.add(this.core);

    // Small triangle "eye" that points where the orb faces — the distinctive core marker.
    const tri = new THREE.Shape();
    tri.moveTo(0.07, 0);
    tri.lineTo(-0.085, 0.08);
    tri.lineTo(-0.085, -0.08);
    tri.closePath();
    this.markerMat = new THREE.MeshBasicMaterial({
      color: COLORS.cyan,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.marker = new THREE.Mesh(new THREE.ShapeGeometry(tri), this.markerMat);
    this.marker.position.set(0.17, 0, 0.01);
    this.group.add(this.marker);

    // Recording marker: two bright arcs that orbit the orb while the recorder is
    // capturing. It is the in-world "you are being recorded" sign, matching the
    // pulsing REC dot on the HUD.
    this.recMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.recGroup = new THREE.Group();
    const arc1 = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.67, 28, 1, 0.25, 1.15), this.recMat);
    const arc2 = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.67, 28, 1, Math.PI + 0.25, 1.15), this.recMat);
    const recDot = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), this.recMat);
    recDot.position.set(0.86, 0, 0);
    this.recGroup.add(arc1, arc2, recDot);
    this.recGroup.visible = false;
    this.group.add(this.recGroup);

    // In-world REC sign above the orb while the recorder captures (v0.3).
    this.recLabel = makeLabelSprite('REC', { color: '#ffffff', bg: 'rgba(122,14,32,0.92)', border: '#ff465d', fontSize: 34, h: 56, scale: 0.4, letter: 2 });
    this.recLabel.position.set(0, 1.05, 0.05);
    this.recLabel.visible = false;
    this.group.add(this.recLabel);

    this.group.visible = false;
    parent.add(this.group);
  }

  /** Shown by Game every frame: true while the recorder is capturing this orb. */
  setRecording(flag) {
    this.recording = !!flag;
  }

  /**
   * Place the player on the ground at (x, feetY) and reset motion.
   * Snaps down up to ~1.2 units to find the floor.
   */
  placeAt(x, feetY, physics) {
    const b = this.body;
    b.x = x;
    b.y = feetY + PLAYER_HH;
    b.vx = 0;
    b.vy = 0;
    b.grounded = false;
    b.ground = null;
    for (let i = 0; i < 20; i++) {
      const p = physics.overlapsAt(b, b.x, b.y - 0.03, null);
      if (p) {
        b.y = p.y + p.hh + PLAYER_HH;
        b.ground = p;
        b.grounded = true;
        break;
      }
      b.y -= 0.06;
    }
    this.abilities.reset();
    this.abilities.onGrounded();
    this.alive = true;
    this.facing = 1;
    this.gravitySign = 1;
    this.scaleX = 1;
    this.scaleY = 1;
    this.group.visible = true;
    this.group.position.set(b.x, b.y, 2);
    this.group.rotation.z = 0;
  }

  /** Called by GravityTrap through the trap manager. */
  setGravitySign(sign) {
    if (sign === this.gravitySign) return;
    this.gravitySign = sign;
    this.abilities.onGravityFlip();
  }

  /** Physics + rules for one fixed step. */
  update(dt, input, physics, recorder) {
    if (!this.alive) return;
    const b = this.body;
    const sign = this.gravitySign;
    const ab = this.abilities;

    // --- Horizontal: accelerate toward the target, decelerate to a stop ---
    const move = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    const accel = b.grounded
      ? move !== 0
        ? Movement.ACCEL_GROUND
        : Movement.DECEL_GROUND
      : move !== 0
        ? Movement.ACCEL_AIR
        : Movement.DECEL_AIR;
    b.vx = approach(b.vx, move * Movement.MAX_RUN, accel * dt);
    if (move !== 0) this.facing = move;

    // --- Jump state machine ---
    if (input.consume('jump')) ab.pressJump();
    ab.tickTimers(dt);

    if (ab.buffer > 0) {
      if (ab.coyote > 0) {
        b.vy = Movement.JUMP_VEL * sign;
        ab.coyote = 0;
        ab.buffer = 0;
        ab.jumping = true;
        ab.jumpsUsed = 1;
        ab.doubleJump = true;
        this.jumpSeq++;
        this._onJump('jump', recorder);
      } else if (ab.doubleJump) {
        b.vy = Movement.DOUBLE_JUMP_VEL * sign;
        ab.doubleJump = false;
        ab.buffer = 0;
        ab.jumping = true;
        ab.jumpsUsed = 2;
        this.jumpSeq++;
        this._onJump('double', recorder);
      }
    }

    // Variable jump height: release while rising cuts the jump once.
    if (ab.jumping && !input.down('jump') && b.vy * sign > 0) {
      b.vy *= Movement.JUMP_CUT;
      ab.jumping = false;
    }

    // --- Gravity ---
    const rising = b.vy * sign > 0;
    b.vy -= Movement.GRAVITY * sign * (rising ? 1 : Movement.FALL_GRAVITY_MULT) * dt;
    if (b.vy * sign < -Movement.MAX_FALL) b.vy = -Movement.MAX_FALL * sign;

    // --- Integrate + collide (fixed timestep, axis separated) ---
    const wasGrounded = b.grounded;
    const fallSpeed = Math.abs(b.vy);
    physics.moveBody(b, dt);
    b.grounded = sign > 0 ? b.touchDown : b.touchUp;
    if (b.grounded) ab.onGrounded();
    if (!wasGrounded && b.grounded) this._onLand(fallSpeed, recorder);

    // Subtle particle trail.
    this.trailTimer -= dt;
    if (this.trailTimer <= 0 && this.particles) {
      this.trailTimer = 0.035;
      this.particles.trail(b.x - b.vx * 0.02, b.y - b.vy * 0.012, this.gravitySign < 0 ? COLORS.purple : COLORS.cyan);
    }
  }

  _onJump(kind, recorder) {
    const b = this.body;
    this.scaleY = 1.18;
    this.scaleX = 0.84;
    if (recorder) recorder.event(kind, { x: b.x, y: b.y });
    if (this.particles) {
      this.particles.burst(b.x, b.y - PLAYER_HH * this.gravitySign, kind === 'double' ? 10 : 6, kind === 'double' ? COLORS.purple : COLORS.cyan, 3.2, 0.35, {
        dirX: 0,
        dirY: -this.gravitySign,
        spread: 1.1,
      });
    }
    if (this.bus) this.bus.emit('player:jump', { kind, x: b.x, y: b.y });
  }

  _onLand(impact, recorder) {
    const b = this.body;
    const k = clamp(impact / 22, 0.25, 1);
    this.scaleY = 1 - 0.24 * k;
    this.scaleX = 1 + 0.26 * k;
    if (recorder) recorder.event('land', { x: b.x, y: b.y });
    if (this.particles) {
      this.particles.burst(b.x, b.y - PLAYER_HH * this.gravitySign, Math.round(4 + 8 * k), COLORS.cyan, 2.6 * k + 1, 0.32, {
        dirX: 0,
        dirY: this.gravitySign,
        spread: 1.25,
      });
    }
    if (this.bus) this.bus.emit('player:landed', { x: b.x, y: b.y, impact });
  }

  /** Presentation update, called once per rendered frame. */
  render(dt, time) {
    if (!this.alive) {
      this.group.visible = false;
      return;
    }
    const b = this.body;
    this.group.visible = true;
    this.scaleX = approach(this.scaleX, 1, dt * 7);
    this.scaleY = approach(this.scaleY, 1, dt * 7);
    this.group.position.set(b.x, b.y, 2);
    const lean = clamp(b.vx / Movement.MAX_RUN, -1, 1) * 0.14;
    this.group.rotation.z = (this.gravitySign < 0 ? Math.PI : 0) + lean * this.gravitySign;
    this.group.scale.set(this.scaleX, this.scaleY, 1);
    this.core.scale.setScalar(1 + 0.1 * Math.sin(time * 7));
    this.marker.position.x = 0.17 * this.facing;
    this.marker.scale.x = this.facing;
    this.ring.scale.setScalar(1 + 0.04 * Math.sin(time * 5.5));
    this.glow.material.opacity = 0.48 + 0.08 * Math.sin(time * 5);
    this.recGroup.visible = this.recording;
    this.recLabel.visible = this.recording;
    if (this.recording) {
      const blink = 0.5 + 0.5 * Math.sin(time * 9);
      this.recMat.opacity = 0.45 + 0.5 * blink;
      this.recGroup.rotation.z = time * 2.2;
      this.recGroup.scale.setScalar(1 + 0.04 * blink);
      this.recLabel.position.y = 1.05 * this.gravitySign;
      this.recLabel.material.opacity = 0.62 + 0.38 * blink;
    }
  }

  hide() {
    this.alive = false;
    this.group.visible = false;
  }
}
