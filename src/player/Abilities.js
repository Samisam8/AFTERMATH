import { Movement } from './Movement.js';

/**
 * Abilities — jump state machine data for the player:
 * coyote time, jump buffering, double jump charge and variable jump height.
 * Kept free of rendering and physics so the rules are easy to read and test.
 */
export class Abilities {
  constructor() {
    this.reset();
  }

  reset() {
    this.coyote = 0; // seconds of coyote time left
    this.buffer = 0; // seconds of buffered jump input left
    this.doubleJump = true; // double jump available?
    this.jumping = true; // true while rising from a jump whose button is still held
    this.jumpsUsed = 0; // 0 on ground, 1 after ground jump, 2 after double jump
  }

  /** Called every step the player stands on a surface. */
  onGrounded() {
    this.coyote = Movement.COYOTE_TIME;
    this.doubleJump = true;
    this.jumpsUsed = 0;
  }

  tickTimers(dt) {
    if (this.coyote > 0) this.coyote = Math.max(0, this.coyote - dt);
    if (this.buffer > 0) this.buffer = Math.max(0, this.buffer - dt);
  }

  /** Register a jump press into the buffer. */
  pressJump() {
    this.buffer = Movement.JUMP_BUFFER;
  }

  /** Gravity flip: the player gets a fresh double jump so a flip never strands them. */
  onGravityFlip() {
    this.doubleJump = true;
    this.coyote = 0;
    this.jumping = false;
  }
}
