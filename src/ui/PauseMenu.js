import { formatTime } from '../core/Visuals.js';
import { bindSettingsPanel, settingsRowsHTML } from './settingsUI.js';

/**
 * PauseMenu — modal overlay shown while the simulation is frozen.
 * RESUME, RESTART STAGE, LEVELS, MAIN MENU and live settings all work.
 */
export class PauseMenu {
  constructor({ root, bus, game }) {
    this.root = root;
    this.bus = bus;
    this.game = game;

    this.el = document.createElement('div');
    this.el.className = 'overlay pause-screen';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Pause menu');
    this.el.innerHTML = `
      <div class="panel pause-panel">
        <p class="eyebrow" data-bind="stage">STAGE 01 / AWAKENING</p>
        <h2 class="panel-title">PAUSED</h2>
        <div class="mini-stats">
          <div><span>SCORE</span><b data-bind="score">0</b></div>
          <div><span>TIME</span><b data-bind="time">0:00.0</b></div>
          <div><span>DEATHS</span><b data-bind="deaths">0</b></div>
        </div>
        <div class="panel-actions">
          <button class="btn btn-primary" type="button" data-action="resume"><span class="btn-label">RESUME</span><span class="btn-sub">ESC</span></button>
          <button class="btn" type="button" data-action="restart">RESTART STAGE</button>
          <div class="menu-row">
            <button class="btn" type="button" data-action="levels">LEVELS</button>
            <button class="btn" type="button" data-action="menu">MAIN MENU</button>
          </div>
        </div>
        <div class="settings-panel settings-compact">
          ${settingsRowsHTML()}
          <p class="settings-note" data-bind="storage-note"></p>
        </div>
        <p class="pause-controls">A / D move &nbsp;·&nbsp; SPACE jump &nbsp;·&nbsp; E echo &nbsp;·&nbsp; SHIFT resonance &nbsp;·&nbsp; ESC pause</p>
      </div>
    `;
    root.appendChild(this.el);
    this.refs = {};
    for (const node of this.el.querySelectorAll('[data-bind]')) this.refs[node.dataset.bind] = node;
    this.settingsApi = bindSettingsPanel(this.el.querySelector('.settings-panel'), game, bus);

    this.el.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'resume') {
        this.bus.emit('ui:click');
        game.resume();
      } else if (action === 'restart') {
        this.bus.emit('ui:click');
        game.restartStage();
      } else if (action === 'levels') {
        this.bus.emit('ui:click');
        game.toMenu('levels');
      } else if (action === 'menu') {
        this.bus.emit('ui:click');
        game.toMenu('main');
      }
    });
  }

  show({ stageLabel, score, time, deaths }) {
    this.refs.stage.textContent = stageLabel;
    this.refs.score.textContent = score;
    this.refs.time.textContent = formatTime(time);
    this.refs.deaths.textContent = deaths;
    this.settingsApi.sync();
    this.el.classList.add('is-active');
    const resume = this.el.querySelector('[data-action="resume"]');
    if (resume) resume.focus({ preventScroll: true });
  }

  hide() {
    this.el.classList.remove('is-active');
  }
}
