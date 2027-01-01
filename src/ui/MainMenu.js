import { STAGES } from '../world/levels/index.js';
import { formatTime } from '../core/Visuals.js';
import { bindSettingsPanel, settingsRowsHTML } from './settingsUI.js';
import { escapeHtml } from './dom.js';

const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.4 6.1 20.6l1.2-6.6L2.4 9.4l6.7-.9z"/></svg>';

function starsHTML(stars, total = 3) {
  let html = '<span class="stars stars-small">';
  for (let i = 0; i < total; i++) html += `<span class="star ${i < stars ? 'on' : ''}">${STAR_SVG}</span>`;
  return html + '</span>';
}

/**
 * MainMenu — one DOM section with three views: main, levels, settings.
 * Every button is wired: PLAY continues at the highest unlocked stage,
 * LEVELS opens stage select, SETTINGS edits the saved options.
 */
export class MainMenu {
  constructor({ root, bus, game }) {
    this.root = root;
    this.bus = bus;
    this.game = game;
    this.view = 'main';
    this.resetArmedUntil = 0;

    this.el = document.createElement('section');
    this.el.className = 'screen menu-screen';
    this.el.setAttribute('aria-label', 'Main menu');
    this.el.innerHTML = `
      <div class="menu-content">
        <header class="menu-header">
          <div class="logo-mark" aria-hidden="true"><span class="orbit orbit-a"></span><span class="orbit orbit-b"></span><span class="core"></span></div>
          <h1 class="logo-title">AFTERMATH</h1>
          <p class="logo-sub">THE WORLD BETRAYS YOU</p>
          <p class="logo-studio">SAKKA LABS <span class="dot">/</span> v0.3.1 — THE BETRAYAL REDESIGN</p>
        </header>

        <div class="menu-view is-active" data-view="main">
          <button class="btn btn-primary btn-hero" data-action="play">
            <span class="btn-label">PLAY</span>
            <span class="btn-sub" data-bind="play-sub">STAGE 01 / AWAKENING</span>
          </button>
          <div class="menu-row">
            <button class="btn" data-action="levels">LEVELS</button>
            <button class="btn" data-action="settings">SETTINGS</button>
          </div>
          <p class="menu-note">A / D move &nbsp;·&nbsp; SPACE jump &nbsp;·&nbsp; E echo &nbsp;·&nbsp; SHIFT resonance</p>
        </div>

        <div class="menu-view" data-view="levels">
          <div class="view-head">
            <h2>STAGES</h2>
            <button class="btn btn-ghost" data-action="back">BACK</button>
          </div>
          <div class="level-list" data-bind="level-list"></div>
        </div>

        <div class="menu-view" data-view="settings">
          <div class="view-head">
            <h2>SETTINGS</h2>
            <button class="btn btn-ghost" data-action="back">BACK</button>
          </div>
          <div class="settings-panel">
            ${settingsRowsHTML()}
            <div class="setting-row setting-danger">
              <span class="setting-name">PROGRESS</span>
              <button class="btn btn-small btn-danger" data-action="reset-progress">RESET PROGRESS</button>
            </div>
            <p class="settings-note" data-bind="storage-note"></p>
          </div>
        </div>
      </div>
      <footer class="menu-footer">ECHO <span class="dot">/</span> BETRAYAL <span class="dot">/</span> RESONANCE</footer>
    `;
    root.appendChild(this.el);
    this.views = Array.from(this.el.querySelectorAll('.menu-view'));
    this.levelList = this.el.querySelector('[data-bind="level-list"]');
    this.playSub = this.el.querySelector('[data-bind="play-sub"]');
    this.settingsPanel = this.el.querySelector('.settings-panel');
    this.settingsApi = bindSettingsPanel(this.settingsPanel, game, bus);

    this.el.addEventListener('click', (event) => this._onClick(event));
  }

  _onClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'stage') {
      const index = Number(target.dataset.stage);
      if (!this.game.save.isUnlocked(index + 1)) {
        this.bus.emit('ui:back');
        target.classList.remove('shake');
        void target.offsetWidth;
        target.classList.add('shake');
        return;
      }
      this.bus.emit('ui:click');
      this.game.startStage(index);
      return;
    }
    if (action === 'reset-progress') {
      const now = performance.now();
      if (now < this.resetArmedUntil) {
        this.resetArmedUntil = 0;
        target.textContent = 'RESET PROGRESS';
        target.classList.remove('armed');
        this.game.resetProgress();
        this.bus.emit('ui:click');
        this.refresh();
      } else {
        this.resetArmedUntil = now + 3500;
        target.textContent = 'CONFIRM RESET';
        target.classList.add('armed');
        this.bus.emit('ui:click');
      }
      return;
    }
    if (action === 'back') {
      this.bus.emit('ui:back');
      this.setView('main');
      return;
    }
    this.bus.emit('ui:click');
    if (action === 'play') this.game.playContinue();
    else if (action === 'levels') {
      this.setView('levels');
      this.refresh();
    } else if (action === 'settings') {
      this.setView('settings');
      this.settingsApi.sync();
    }
  }

  setView(view) {
    this.view = view;
    for (const v of this.views) v.classList.toggle('is-active', v.dataset.view === view);
    if (view === 'settings') this.settingsApi.sync();
  }

  show(view = 'main') {
    this.refresh();
    this.setView(view);
    this.el.classList.add('is-active');
  }

  hide() {
    this.el.classList.remove('is-active');
  }

  /** Refresh dynamic text: PLAY stage, level cards, settings inputs. */
  refresh() {
    const save = this.game.save;
    const nextIndex = Math.max(0, Math.min(STAGES.length - 1, (save.data.unlocked || 1) - 1));
    const next = STAGES[nextIndex];
    this.playSub.textContent = `STAGE ${next.id} / ${next.name}`;

    let html = '';
    for (let i = 0; i < STAGES.length; i++) {
      const stage = STAGES[i];
      const unlocked = save.isUnlocked(i + 1);
      const rec = save.getStage(stage.id);
      const stars = rec ? rec.stars : 0;
      html += `
        <button class="level-card ${unlocked ? '' : 'is-locked'} ${rec && rec.completed ? 'is-clear' : ''}" data-action="stage" data-stage="${i}" ${unlocked ? '' : 'aria-disabled="true"'}>
          <span class="level-num">${stage.id}</span>
          <span class="level-info">
            <span class="level-name">${escapeHtml(stage.name)}</span>
            <span class="level-tag">${unlocked ? escapeHtml(stage.tagline) : 'Clear the previous stage to unlock.'}</span>
          </span>
          <span class="level-meta">
            ${starsHTML(stars)}
            <span class="level-best">${rec && rec.completed ? `BEST ${rec.bestScore} / ${formatTime(rec.bestTime ?? 0)}` : unlocked ? 'NOT CLEARED' : 'LOCKED'}</span>
          </span>
        </button>`;
    }
    this.levelList.innerHTML = html;
    this.resetArmedUntil = 0;
    const resetBtn = this.settingsPanel.querySelector('[data-action="reset-progress"]');
    if (resetBtn) {
      resetBtn.textContent = 'RESET PROGRESS';
      resetBtn.classList.remove('armed');
    }
    this.settingsApi.sync();
  }
}
