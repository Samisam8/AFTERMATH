/**
 * EchoRecorder — records the player's movement at a fixed 30 Hz interval.
 *
 * Each sample stores: time, position (x, y), rotation, velocity (vx, vy),
 * grounded state and jump state (jumpsUsed, jumpSeq). Interaction events
 * (jump, double jump, land, plus any future interaction hook) are stored with
 * their timestamps in `events` and replayed by EchoPlayback.
 *
 * The recorder runs from the moment a stage starts or an echo is created, and
 * stops on its own after `maxDuration` seconds so a recording can never grow
 * without bound (the HUD shows "FULL").
 */
export const ECHO_SAMPLE_INTERVAL = 1 / 30;

const r4 = (v) => Math.round(v * 10000) / 10000;

export class EchoRecorder {
  constructor({ maxDuration = 12, minDuration = 0.3, interval = ECHO_SAMPLE_INTERVAL } = {}) {
    this.maxDuration = maxDuration;
    this.minDuration = minDuration;
    this.interval = interval;
    this.active = false;
    this.full = false;
    this.time = 0;
    this.acc = 0;
    /** @type {Array<{t:number,x:number,y:number,rot:number,vx:number,vy:number,grounded:boolean,jumps:number,jumpSeq:number}>} */
    this.samples = [];
    /** @type {Array<{t:number,type:string,x:number,y:number}>} */
    this.events = [];
  }

  /** Begin a new recording from the player's current state. */
  start(player) {
    this.active = true;
    this.full = false;
    this.time = 0;
    this.acc = 0;
    this.samples.length = 0;
    this.events.length = 0;
    this._push(player, 0);
  }

  _push(player, t) {
    const b = player.body;
    this.samples.push({
      t: r4(t),
      x: r4(b.x),
      y: r4(b.y),
      rot: r4(player.group.rotation.z),
      vx: r4(b.vx),
      vy: r4(b.vy),
      grounded: !!b.grounded,
      jumps: player.abilities.jumpsUsed,
      jumpSeq: player.jumpSeq,
    });
  }

  /** Record one fixed step of gameplay time. */
  record(dt, player) {
    if (!this.active) return;
    this.time += dt;
    this.acc += dt;
    while (this.acc >= this.interval) {
      this.acc -= this.interval;
      this._push(player, Math.min(this.time, this.maxDuration));
      if (this.time >= this.maxDuration) break;
    }
    if (this.time >= this.maxDuration) {
      this.time = this.maxDuration;
      this.active = false;
      this.full = true;
    }
  }

  /** Record an interaction event at the current recording time. */
  event(type, data = {}) {
    if (!this.active) return;
    this.events.push({ t: r4(Math.min(this.time, this.maxDuration)), type, x: r4(data.x ?? 0), y: r4(data.y ?? 0) });
  }

  /** Recording length in seconds (clamped to maxDuration). */
  get duration() {
    return Math.min(this.time, this.maxDuration);
  }

  canCreate() {
    return this.samples.length >= 2 && this.duration >= this.minDuration;
  }

  /**
   * Stop recording and return the recording data, or null when nothing useful
   * was recorded. Does not start a new recording — the caller decides.
   */
  stop() {
    this.active = false;
    if (!this.canCreate()) return null;
    const duration = this.duration;
    // Close the timeline exactly at the recorded duration when the cap cut it.
    const last = this.samples[this.samples.length - 1];
    const samples = this.samples.slice();
    if (last.t < duration - 0.0001) samples.push({ ...last, t: r4(duration) });
    return {
      duration,
      samples,
      events: this.events.filter((e) => e.t <= duration).map((e) => ({ ...e })),
    };
  }

  reset() {
    this.active = false;
    this.full = false;
    this.time = 0;
    this.acc = 0;
    this.samples.length = 0;
    this.events.length = 0;
  }
}
