import { CSS_COLORS, clamp, formatTime } from '../core/Visuals.js';

/** Small CSS pictograms shown in the tutorial card (one idea per step, no reading needed). */
const PICTO = {
  walk: '<i class="pic pic-orb"></i><i class="pic pic-arrow"></i><i class="pic pic-plate"></i>',
  call: '<i class="pic pic-orb"></i><i class="pic pic-arrow"></i><i class="pic pic-press">ECHO</i>',
  hold: '<i class="pic pic-echo"></i><i class="pic pic-arrow"></i><i class="pic pic-plate on"></i><i class="pic pic-door open"></i>',
  run: '<i class="pic pic-orb"></i><i class="pic pic-arrow"></i><i class="pic pic-door open"></i><i class="pic pic-arrow"></i><i class="pic pic-portal"></i>',
};

/**
 * HUD — in-game overlay: stage number, score, Resonance combo badge, echo pips
 * and recorder meter, Resonance energy bar, pause button, context hint line and
 * a transient toast line. update() is called every rendered frame and only
 * touches the DOM when a displayed value actually changes.
 */
export class HUD {
  constructor({ root, bus, game }) {
    this.root = root;
    this.bus = bus;
    this.game = game;
    this.stageId = null;
    this.cache = {};
    this.areaHint = null;
    this.areaKey = null;
    this.tempHint = null;
    this.tempTimer = 0;
    this.toastTimer = 0;
    // Stage echo tutorial (stage 03): an ordered checklist shown on the left.
    this.stageDef = null;
    this.tutorial = null;
    this.tutStep = 0;
    this.tutPulse = 0;

    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.setAttribute('aria-label', 'Game HUD');
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-chip hud-stage">
          <span class="hud-stage-num" data-bind="stage-num">01</span>
          <span class="hud-stage-name" data-bind="stage-name">AWAKENING</span>
        </div>
        <div class="hud-chip hud-score">
          <span class="hud-label">SCORE</span>
          <span class="hud-score-value" data-bind="score">0</span>
          <span class="hud-combo" data-bind="combo"></span>
        </div>
        <div class="hud-spacer"></div>
        <div class="hud-chip hud-echoes">
          <span class="hud-label">ECHO</span>
          <span class="echo-pips" data-bind="echo-pips"><i class="pip pip-0"></i><i class="pip pip-1"></i><i class="pip pip-2"></i></span>
          <span class="rec-meter"><span class="rec-fill" data-bind="rec-fill"></span></span>
          <span class="rec-label" data-bind="rec-label"><i class="rec-dot"></i><span data-bind="rec-text">REC</span></span>
        </div>
        <div class="hud-chip hud-energy">
          <span class="hud-label">RESONANCE <em data-bind="energy-pct">0</em></span>
          <span class="energy-bar"><span class="energy-fill" data-bind="energy-fill"></span><i class="energy-mark"></i></span>
        </div>
        <div class="hud-chip hud-time"><span class="hud-label">TIME</span><span class="hud-time-value" data-bind="time">0:00.0</span></div>
        <button class="hud-pause" type="button" data-action="pause" aria-label="Pause game"><span></span><span></span></button>
      </div>
      <aside class="hud-tutorial" data-bind="tutorial" aria-live="polite" hidden>
        <div class="tut-head"><span class="tut-kicker" data-bind="tut-kicker">HOW TO ECHO</span><span class="tut-count" data-bind="tut-count">1 / 4</span></div>
        <p class="tut-text" data-bind="tut-text"></p>
        <div class="tut-pic" data-bind="tut-pic" aria-hidden="true"></div>
        <div class="tut-dots" data-bind="tut-dots"></div>
      </aside>
      <div class="hud-hint" data-bind="hint" aria-live="polite"></div>
      <div class="hud-toast" data-bind="toast" aria-live="polite"></div>
    `;
    root.appendChild(this.el);

    this.refs = {};
    for (const node of this.el.querySelectorAll('[data-bind]')) this.refs[node.dataset.bind] = node;
    this.pips = Array.from(this.el.querySelectorAll('.pip'));
    this.el.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action="pause"]');
      if (!btn) return;
      this.bus.emit('ui:click');
      game.pause();
    });

    this._bindBus();
  }

  _bindBus() {
    const b = this.bus;
    b.on('hint', (h) => {
      if (h.area) {
        this.areaHint = h.text || null;
        this.areaKey = h.key || null;
      } else if (h.text) {
        this.tempHint = h.text;
        this.tempTimer = h.duration ?? 5;
      } else {
        this.tempHint = null;
        this.tempTimer = 0;
      }
    });
    b.on('resonance:combo', (e) => {
      if (e.combo > 0) this.toast(`${e.label} CHAIN`, 'gold');
      else this.el.classList.remove('combo-on');
    });
    b.on('resonance:denied', (e) => this.toast(`NEED ${e.cost} ENERGY`, 'red'));
    b.on('resonance:activated', () => this.toast('RESONANCE', 'gold'));
    b.on('resonance:echoes', () => this.toast('ECHOES INTERSECT', 'purple'));
    b.on('resonance:switches', () => this.toast('LINKED SWITCHES', 'cyan'));
    b.on('resonance:sequence', () => this.toast('DEVICE SEQUENCE', 'cyan'));
    b.on('echo:created', (e) => this.toast(`ECHO ${e.colorIndex + 1} IS REPLAYING`, ['cyan', 'purple', 'orange'][e.colorIndex % 3]));
    b.on('echo:empty', () => this.toast('NOTHING TO ECHO YET', 'red'));
    b.on('echo:interact', (e) => {
      const n = (e.echoIndex ?? 0) + 1;
      const what = e.kind === 'device' ? 'CHARGES THE PILLAR' : 'HOLDS THE PLATE';
      this.toast(`ECHO ${n} ${what}`, ['cyan', 'purple', 'orange'][(e.echoIndex ?? 0) % 3]);
    });
    b.on('gate:changed', (e) => {
      if (e.open) this.toast('DOOR OPEN', 'gold');
    });
    b.on('trap:armed', () => this.toast('SOMETHING AWAKENS', 'orange'));
    b.on('decoy:triggered', () => this.toast('THE EXIT WAS A LIE', 'red'));
    b.on('gravity:changed', (e) => this.toast(e.sign < 0 ? 'GRAVITY INVERTED' : 'GRAVITY RESTORED', 'purple'));
    b.on('director:event', (e) => {
      if (e.kind !== 'hint') this.toast(e.note || 'THE WORLD SHIFTS', 'orange');
    });
  }

  toast(text, tone = 'cyan') {
    const t = this.refs.toast;
    t.textContent = text;
    t.className = `hud-toast show tone-${tone}`;
    this.toastTimer = 1.7;
    // Restart the pop animation.
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
  }

  show(stageDef) {
    this.stageId = stageDef.id;
    this.refs['stage-num'].textContent = stageDef.id;
    this.refs['stage-name'].textContent = stageDef.name;
    this.areaHint = null;
    this.areaKey = null;
    this.tempHint = null;
    this.tempTimer = 0;
    this.toastTimer = 0;
    this.refs.hint.textContent = '';
    this.refs.hint.classList.remove('show');
    this.refs.toast.className = 'hud-toast';
    this.cache = {};
    this.stageDef = stageDef;
    this.tutorial = stageDef.tutorial && Array.isArray(stageDef.tutorial.steps) && stageDef.tutorial.steps.length ? stageDef.tutorial : null;
    this.tutStep = 0;
    this.tutPulse = 0;
    this.refs['tut-kicker'].textContent = this.tutorial ? this.tutorial.title || 'HOW TO ECHO' : 'HOW TO ECHO';
    this.refs.tutorial.hidden = !this.tutorial;
    this.refs.tutorial.classList.remove('is-pulse', 'is-done');
    this._tutDoneEmitted = false;
    if (this.tutorial) this._renderTutorial(false);
    if (this.game && this.game.touch) this.game.touch.setHint('echo', false);
    this.el.classList.remove('tut-finished', 'tut-call-echo');
    this.el.classList.toggle('no-echo', !stageDef.echoEnabled);
    this.el.classList.add('is-active');
  }

  // ------------------------------------------------------------ echo tutorial

  /** Body sensor overlap test (same box math as WorldEvents). */
  _overlaps(body, zone) {
    return Math.abs(body.x - zone.x) < body.hw + zone.hw && Math.abs(body.y - zone.y) < body.hh + zone.hh;
  }

  _tutorialCheck(check, game) {
    const world = game.level && game.level.world;
    if (!world) return false;
    const player = game.player;
    switch (check) {
      case 'playerOnPlate': {
        if (!player.alive) return false;
        for (let i = 0; i < world.switches.length; i++) {
          if (this._overlaps(player.body, world.switches[i].zone)) return true;
        }
        return false;
      }
      case 'echoOnPlate': {
        const bodies = game.echoes.getBodies();
        for (let i = 0; i < world.switches.length; i++) {
          for (let b = 0; b < bodies.length; b++) {
            if (this._overlaps(bodies[b], world.switches[i].zone)) return true;
          }
        }
        return false;
      }
      case 'gateOpen':
        for (let i = 0; i < world.gates.length; i++) if (world.gates[i].open) return true;
        return false;
      case 'nearExit':
        return !!player.alive && !!this.stageDef && player.body.x >= this.stageDef.exit.x - 3;
      default:
        return false;
    }
  }

  _renderTutorial(pulse) {
    const tut = this.tutorial;
    if (!tut) return;
    const steps = tut.steps;
    const i = Math.min(this.tutStep, steps.length - 1);
    const step = steps[i];
    this.refs['tut-count'].textContent = `${i + 1} / ${steps.length}`;
    this.refs['tut-text'].textContent = step.text;
    this.refs['tut-pic'].innerHTML = PICTO[step.icon] || '';
    let dots = '';
    for (let d = 0; d < steps.length; d++) {
      dots += `<i class="tut-dot${d < this.tutStep ? ' done' : ''}${d === i && !pulse ? ' now' : ''}"></i>`;
    }
    this.refs['tut-dots'].innerHTML = dots;
    if (pulse) {
      this.refs.tutorial.classList.remove('is-pulse');
      void this.refs.tutorial.offsetWidth;
      this.refs.tutorial.classList.add('is-pulse');
    }
  }

  _updateTutorial(dt, game) {
    const tut = this.tutorial;
    if (!tut) return;
    if (this.tutStep >= tut.steps.length) {
      // All steps done: fade the card out and drop the button highlight.
      this._finishTutorial(game);
      return;
    }
    let advanced = false;
    // Advance through every step whose condition is already true (one card per frame is fine).
    while (this.tutStep < tut.steps.length && this._tutorialCheck(tut.steps[this.tutStep].check, game)) {
      this.tutStep++;
      advanced = true;
    }
    if (advanced) this._renderTutorial(true);
    if (this.tutStep >= tut.steps.length) {
      this.refs['tut-count'].textContent = `${tut.steps.length} / ${tut.steps.length}`;
      this.refs['tut-pic'].innerHTML = '<i class="pic pic-orb"></i><i class="pic pic-arrow"></i><i class="pic pic-portal"></i>';
      this.refs['tut-text'].textContent = tut.done || 'Done. The echo held the plate for you.';
      this._finishTutorial(game);
      return;
    }
    // Highlight the ECHO control while the player is waiting to press it.
    const cur = tut.steps[this.tutStep];
    const wantEcho = cur.check === 'echoOnPlate' && game.echoes.count === 0;
    if (game.touch) game.touch.setHint('echo', wantEcho);
    this.el.classList.toggle('tut-call-echo', wantEcho);
  }

  /** Fade the tutorial card out once and tell the audio layer (one soft chime). */
  _finishTutorial(game) {
    this.el.classList.add('tut-finished');
    this.refs.tutorial.classList.add('is-done');
    if (game.touch) game.touch.setHint('echo', false);
    if (!this._tutDoneEmitted) {
      this._tutDoneEmitted = true;
      this.bus.emit('tutorial:done');
    }
  }

  hide() {
    this.el.classList.remove('is-active');
  }

  _set(key, value, apply) {
    if (this.cache[key] === value) return;
    this.cache[key] = value;
    apply(value);
  }

  /** Per-frame refresh. @param {number} dt frame delta in seconds */
  update(dt, game) {
    const refs = this.refs;
    const score = game.score.score;
    this._set('score', score, (v) => {
      refs.score.textContent = v;
    });

    // Combo badge
    const combo = game.resonance.combo;
    const tier = game.resonance.comboTier;
    this._set('combo', combo + ':' + tier.name, () => {
      if (combo > 0) {
        refs.combo.textContent = tier.label;
        refs.combo.className = `hud-combo show tier-${tier.name.toLowerCase()}`;
        this.el.classList.add('combo-on');
      } else {
        refs.combo.className = 'hud-combo';
        refs.combo.textContent = '';
      }
    });

    // Echo pips + recorder meter
    const echoCount = game.echoes.count;
    const recEnabled = !!(game.stageDef && game.stageDef.echoEnabled);
    const rec = game.recorder;
    const recK = recEnabled ? clamp(rec.duration / rec.maxDuration, 0, 1) : 0;
    const recording = !!(recEnabled && rec.active);
    this._set('echo', `${echoCount}:${Math.round(recK * 60)}:${rec.full}:${recEnabled}:${recording}`, () => {
      for (let i = 0; i < this.pips.length; i++) {
        this.pips[i].className = `pip pip-${i}${i < echoCount ? ' on' : ''}`;
      }
      refs['rec-fill'].style.width = `${(recK * 100).toFixed(1)}%`;
      refs['rec-text'].textContent = !recEnabled ? 'LOCKED' : rec.full ? 'FULL' : 'REC';
      this.el.classList.toggle('rec-full', recEnabled && rec.full);
      this.el.classList.toggle('recording', recording);
    });

    // Stage echo tutorial checklist (stage 03).
    this._updateTutorial(dt, game);

    // Resonance energy
    const energy = game.resonance.energy;
    const maxE = game.resonance.maxEnergy;
    this._set('energy', energy, (v) => {
      refs['energy-fill'].style.width = `${((v / maxE) * 100).toFixed(1)}%`;
      refs['energy-pct'].textContent = `${Math.round(v)}%`;
      this.el.classList.toggle('energy-ready', v >= game.resonance.cost);
    });

    // Timer
    const timeText = formatTime(game.runTime);
    this._set('time', timeText, (v) => {
      refs.time.textContent = v;
    });

    // Hints
    if (this.tempTimer > 0) {
      this.tempTimer -= dt;
      if (this.tempTimer <= 0 && !this.areaHint) this.tempHint = null;
    }
    const hintText = this.tempTimer > 0 && this.tempHint ? this.tempHint : this.areaHint;
    this._set('hint', hintText || '', (v) => {
      refs.hint.textContent = v;
      refs.hint.classList.toggle('show', !!v);
      refs.hint.classList.toggle('director', this.tempTimer > 0 && !!this.tempHint && v === this.tempHint);
    });

    // Toast lifetime
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) refs.toast.className = 'hud-toast';
    }
  }
}

export { CSS_COLORS };
