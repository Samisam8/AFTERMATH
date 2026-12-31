/**
 * AudioManager — every sound in AFTERMATH is synthesised with the Web Audio API
 * (oscillators + filtered noise). No audio files, no paid assets.
 *
 * Audio starts only after a user gesture: unlock() is called from the first
 * pointer / key event (and from menu clicks), creates the AudioContext and
 * resumes it. Until then every sound call is a no-op.
 *
 * The manager listens to gameplay events on the EventBus, so gameplay modules
 * never touch audio directly. Settings (sfx on/off, master volume) come from
 * the save file and are applied live.
 */
export class AudioManager {
  constructor({ bus, save }) {
    this.bus = bus;
    this.save = save;
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.unlocked = false;
    this.sfxOn = true;
    this.volume = 0.8;
    this._bind();
    this.applySettings();
  }

  /** Read sound settings from the save file. */
  applySettings() {
    const s = this.save.settings;
    this.sfxOn = s.sfx !== false;
    this.volume = typeof s.master === 'number' ? s.master : 0.8;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume * 0.9, this.ctx.currentTime, 0.02);
    }
  }

  /** Call from a user gesture. Safe to call many times. */
  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume * 0.9;
      this.master.connect(this.ctx.destination);
      // 1 second of white noise, reused by every noise-based sound.
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.unlocked = true;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) {
      this.ctx = null;
      this.unlocked = false;
    }
  }

  get ready() {
    return !!(this.ctx && this.sfxOn && this.ctx.state === 'running');
  }

  // ------------------------------------------------------------- primitives

  _tone({ freq = 440, to = null, type = 'sine', dur = 0.15, gain = 0.16, attack = 0.006, delay = 0 }) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  _noiseHit({ dur = 0.2, gain = 0.14, freq = 1200, q = 0.8, type = 'bandpass', to = null, delay = 0 }) {
    if (!this.ready || !this.noise) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    if (to) filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
  }

  // ------------------------------------------------------------- named sounds

  jump() {
    this._tone({ freq: 300, to: 560, type: 'triangle', dur: 0.16, gain: 0.15 });
    this._noiseHit({ dur: 0.08, gain: 0.04, freq: 2200, q: 1.2 });
  }

  doubleJump() {
    this._tone({ freq: 460, to: 880, type: 'triangle', dur: 0.16, gain: 0.13 });
    this._tone({ freq: 920, to: 1320, type: 'sine', dur: 0.12, gain: 0.06, delay: 0.02 });
  }

  land(impact = 10) {
    const k = Math.max(0.35, Math.min(1, impact / 22));
    this._noiseHit({ dur: 0.1, gain: 0.1 * k, freq: 420, q: 0.6, type: 'lowpass' });
    this._tone({ freq: 150, to: 70, type: 'sine', dur: 0.12, gain: 0.12 * k });
  }

  echoCreated() {
    // Rising three-note shimmer.
    this._tone({ freq: 523, to: 523, type: 'triangle', dur: 0.14, gain: 0.11 });
    this._tone({ freq: 659, to: 659, type: 'triangle', dur: 0.14, gain: 0.1, delay: 0.06 });
    this._tone({ freq: 880, to: 1046, type: 'sine', dur: 0.22, gain: 0.1, delay: 0.12 });
    this._noiseHit({ dur: 0.3, gain: 0.05, freq: 2600, to: 5200, q: 1.4 });
  }

  echoStarted() {
    this._tone({ freq: 392, to: 330, type: 'sine', dur: 0.22, gain: 0.07 });
    this._noiseHit({ dur: 0.22, gain: 0.04, freq: 900, to: 1800, q: 1.0 });
  }

  echoEnded() {
    this._tone({ freq: 440, to: 220, type: 'sine', dur: 0.26, gain: 0.06 });
  }

  echoBlip() {
    this._tone({ freq: 620, to: 760, type: 'sine', dur: 0.09, gain: 0.05 });
  }

  /** An echo pressed a plate or charged a pillar: a two-note chime pitched per echo. */
  echoInteract(echoIndex = 0) {
    const base = 660 + (echoIndex % 3) * 110;
    this._tone({ freq: base, to: base * 1.5, type: 'triangle', dur: 0.14, gain: 0.1 });
    this._tone({ freq: base * 1.5, to: base * 1.5, type: 'sine', dur: 0.18, gain: 0.07, delay: 0.08 });
  }

  echoEmpty() {
    this._tone({ freq: 200, to: 150, type: 'square', dur: 0.12, gain: 0.05 });
  }

  /** Tutorial card finished: a short rising chime (v0.3). */
  tutorialDone() {
    this._tone({ freq: 660, to: 660, type: 'triangle', dur: 0.12, gain: 0.08 });
    this._tone({ freq: 880, to: 880, type: 'triangle', dur: 0.12, gain: 0.08, delay: 0.09 });
    this._tone({ freq: 1320, to: 1320, type: 'sine', dur: 0.2, gain: 0.07, delay: 0.18 });
  }

  switchOn() {
    this._tone({ freq: 587, to: 880, type: 'triangle', dur: 0.14, gain: 0.13 });
  }

  switchOff() {
    this._tone({ freq: 520, to: 392, type: 'triangle', dur: 0.12, gain: 0.08 });
  }

  deviceCharged() {
    this._tone({ freq: 330, to: 990, type: 'sawtooth', dur: 0.3, gain: 0.06 });
    this._tone({ freq: 1320, to: 1320, type: 'sine', dur: 0.2, gain: 0.1, delay: 0.24 });
  }

  gateOpen() {
    this._tone({ freq: 392, to: 392, type: 'triangle', dur: 0.18, gain: 0.12 });
    this._tone({ freq: 587, to: 784, type: 'triangle', dur: 0.32, gain: 0.12, delay: 0.1 });
    this._noiseHit({ dur: 0.35, gain: 0.05, freq: 700, to: 2400, q: 1.0 });
  }

  gateClose() {
    this._tone({ freq: 392, to: 262, type: 'triangle', dur: 0.2, gain: 0.07 });
  }

  nodeHit(chain = 1) {
    const k = 1 + Math.min(chain - 1, 6) * 0.09;
    this._tone({ freq: 784 * k, type: 'sine', dur: 0.32, gain: 0.13 });
    this._tone({ freq: 1175 * k, type: 'sine', dur: 0.26, gain: 0.08, delay: 0.03 });
    this._tone({ freq: 1568 * k, type: 'triangle', dur: 0.2, gain: 0.05, delay: 0.06 });
  }

  resonancePulse() {
    this._tone({ freq: 160, to: 520, type: 'sine', dur: 0.36, gain: 0.15 });
    this._noiseHit({ dur: 0.4, gain: 0.07, freq: 500, to: 3600, q: 1.1 });
  }

  resonanceActivated() {
    this._tone({ freq: 196, to: 784, type: 'sawtooth', dur: 0.42, gain: 0.07 });
    this._tone({ freq: 587, to: 587, type: 'sine', dur: 0.4, gain: 0.09 });
    this._tone({ freq: 880, to: 880, type: 'sine', dur: 0.4, gain: 0.07, delay: 0.04 });
    this._noiseHit({ dur: 0.5, gain: 0.08, freq: 600, to: 4800, q: 1.0 });
  }

  resonanceDenied() {
    this._tone({ freq: 150, to: 110, type: 'square', dur: 0.16, gain: 0.07 });
    this._tone({ freq: 150, to: 110, type: 'square', dur: 0.16, gain: 0.06, delay: 0.1 });
  }

  /** Warning before a trap can hurt the player. Each trap type has its own voice. */
  trapWarning(type) {
    if (type === 'fakeFloor') {
      // Dry crack + falling creak: a floor starting to give way.
      this._noiseHit({ dur: 0.09, gain: 0.11, freq: 1800, to: 500, q: 0.8 });
      this._tone({ freq: 150, to: 90, type: 'square', dur: 0.09, gain: 0.05 });
      this._noiseHit({ dur: 0.08, gain: 0.08, freq: 1400, to: 400, q: 0.9, delay: 0.14 });
      this._tone({ freq: 140, to: 80, type: 'square', dur: 0.08, gain: 0.04, delay: 0.14 });
    } else if (type === 'movingWall') {
      // Low servo rumble: a heavy slab is about to move.
      this._tone({ freq: 110, to: 160, type: 'sawtooth', dur: 0.3, gain: 0.09 });
      this._tone({ freq: 160, to: 110, type: 'sawtooth', dur: 0.3, gain: 0.08, delay: 0.22 });
      this._noiseHit({ dur: 0.4, gain: 0.05, freq: 240, q: 0.6, type: 'lowpass' });
    } else if (type === 'phantomPlatform') {
      // Airy shimmer that falls away: something solid is about to fade.
      this._tone({ freq: 880, to: 520, type: 'sine', dur: 0.22, gain: 0.09 });
      this._tone({ freq: 660, to: 390, type: 'sine', dur: 0.26, gain: 0.07, delay: 0.1 });
      this._noiseHit({ dur: 0.28, gain: 0.045, freq: 3200, to: 900, q: 1.2 });
    } else {
      this._tone({ freq: 760, type: 'square', dur: 0.07, gain: 0.07 });
      this._tone({ freq: 760, type: 'square', dur: 0.07, gain: 0.07, delay: 0.12 });
    }
  }

  /** The trap has fired. Distinct weight for each type. */
  trapTriggered(type) {
    if (type === 'movingWall') {
      this._noiseHit({ dur: 0.3, gain: 0.2, freq: 900, to: 90, q: 0.6, type: 'lowpass' });
      this._tone({ freq: 120, to: 55, type: 'square', dur: 0.3, gain: 0.12 });
    } else if (type === 'phantomPlatform') {
      this._noiseHit({ dur: 0.36, gain: 0.1, freq: 2800, to: 500, q: 1.1 });
      this._tone({ freq: 620, to: 240, type: 'sine', dur: 0.3, gain: 0.07 });
    } else {
      // fakeFloor (and default): heavy crumble.
      this._noiseHit({ dur: 0.42, gain: 0.18, freq: 2600, to: 160, q: 0.7, type: 'lowpass' });
      this._tone({ freq: 300, to: 70, type: 'sawtooth', dur: 0.38, gain: 0.1 });
    }
  }

  trapArmed() {
    this._tone({ freq: 220, to: 294, type: 'sawtooth', dur: 0.2, gain: 0.07 });
    this._tone({ freq: 294, to: 220, type: 'sawtooth', dur: 0.22, gain: 0.07, delay: 0.18 });
  }

  gravityWarning() {
    for (let i = 0; i < 3; i++) this._tone({ freq: 520 + i * 110, type: 'square', dur: 0.07, gain: 0.06, delay: i * 0.11 });
  }

  gravityFlip(up) {
    if (up) {
      this._tone({ freq: 180, to: 720, type: 'sine', dur: 0.5, gain: 0.16 });
      this._tone({ freq: 90, to: 360, type: 'sawtooth', dur: 0.5, gain: 0.06 });
      this._noiseHit({ dur: 0.5, gain: 0.08, freq: 300, to: 2600, q: 0.9 });
    } else {
      this._tone({ freq: 660, to: 160, type: 'sine', dur: 0.5, gain: 0.14 });
      this._noiseHit({ dur: 0.4, gain: 0.06, freq: 2400, to: 300, q: 0.9 });
    }
  }

  death() {
    this._tone({ freq: 420, to: 55, type: 'sawtooth', dur: 0.5, gain: 0.16 });
    this._tone({ freq: 210, to: 40, type: 'square', dur: 0.45, gain: 0.07, delay: 0.03 });
    this._noiseHit({ dur: 0.5, gain: 0.18, freq: 1800, to: 120, q: 0.6, type: 'lowpass' });
  }

  stageComplete() {
    const notes = [523, 659, 784, 1046];
    for (let i = 0; i < notes.length; i++) this._tone({ freq: notes[i], type: 'triangle', dur: 0.3, gain: 0.13, delay: i * 0.1 });
    this._tone({ freq: 1046, type: 'sine', dur: 0.7, gain: 0.07, delay: 0.42 });
    this._tone({ freq: 1318, type: 'sine', dur: 0.7, gain: 0.05, delay: 0.46 });
  }

  stageStart() {
    this._tone({ freq: 330, to: 330, type: 'triangle', dur: 0.14, gain: 0.09 });
    this._tone({ freq: 494, to: 494, type: 'triangle', dur: 0.22, gain: 0.09, delay: 0.1 });
  }

  directorEvent() {
    this._tone({ freq: 233, to: 311, type: 'sawtooth', dur: 0.16, gain: 0.06 });
    this._tone({ freq: 311, to: 233, type: 'sawtooth', dur: 0.2, gain: 0.06, delay: 0.15 });
  }

  uiClick() {
    this._tone({ freq: 880, to: 660, type: 'sine', dur: 0.06, gain: 0.08 });
  }

  uiBack() {
    this._tone({ freq: 520, to: 390, type: 'sine', dur: 0.08, gain: 0.07 });
  }

  // ------------------------------------------------------------- wiring

  _bind() {
    const b = this.bus;
    b.on('ui:click', () => this.uiClick());
    b.on('ui:back', () => this.uiBack());
    b.on('player:jump', (e) => (e.kind === 'double' ? this.doubleJump() : this.jump()));
    b.on('player:landed', (e) => this.land(e.impact || 8));
    b.on('player:died', () => this.death());
    b.on('echo:created', () => this.echoCreated());
    b.on('echo:started', () => this.echoStarted());
    b.on('echo:ended', () => this.echoEnded());
    b.on('echo:event', (e) => {
      if (e.type === 'jump' || e.type === 'double') this.echoBlip();
    });
    b.on('echo:empty', () => this.echoEmpty());
    b.on('echo:interact', (e) => this.echoInteract(e.echoIndex ?? 0));
    b.on('tutorial:done', () => this.tutorialDone());
    b.on('switch:changed', (e) => (e.active ? this.switchOn() : this.switchOff()));
    b.on('device:charged', () => this.deviceCharged());
    b.on('gate:changed', (e) => (e.open ? this.gateOpen() : this.gateClose()));
    b.on('node:hit', (e) => this.nodeHit(e.chain || 1));
    b.on('resonance:pulse', (e) => {
      if (e.source === 'chain') return; // chain pulses are voiced by nodeHit
      this.resonancePulse();
    });
    b.on('resonance:activated', () => this.resonanceActivated());
    b.on('resonance:denied', () => this.resonanceDenied());
    b.on('trap:warning', (e) => this.trapWarning(e && e.trap));
    b.on('trap:triggered', (e) => this.trapTriggered(e && e.trap));
    b.on('trap:armed', () => this.trapArmed());
    b.on('trap:discovered', () => this.echoBlip());
    b.on('gravity:warning', () => this.gravityWarning());
    b.on('gravity:changed', (e) => this.gravityFlip(e.sign < 0));
    b.on('stage:completed', () => this.stageComplete());
    b.on('stage:started', (e) => {
      if (e.freshRun) this.stageStart();
    });
    b.on('director:event', () => this.directorEvent());
    b.on('settings:changed', () => this.applySettings());
  }
}
