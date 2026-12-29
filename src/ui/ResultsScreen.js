import { STAGES } from '../world/levels/index.js';
import { formatTime } from '../core/Visuals.js';
import { escapeHtml } from './dom.js';

const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.4 6.1 20.6l1.2-6.6L2.4 9.4l6.7-.9z"/></svg>';

function starsRow(stars) {
  let html = `<div class="stars stars-big" role="img" aria-label="${stars} of 3 stars">`;
  for (let i = 0; i < 3; i++) html += `<span class="star ${i < stars ? 'on' : ''}" style="--i:${i}">${STAR_SVG}</span>`;
  return html + '</div>';
}

/**
 * ResultsScreen — one overlay with two modes:
 *  - death: short "BETRAYED" panel with the death reason, RETRY and MAIN MENU
 *  - complete: score, time, deaths, best combo, star rating, NEXT STAGE / REPLAY
 */
export class ResultsScreen {
  constructor({ root, bus, game }) {
    this.root = root;
    this.bus = bus;
    this.game = game;
    this.mode = null;

    this.el = document.createElement('div');
    this.el.className = 'overlay results-screen';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    root.appendChild(this.el);

    this.el.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      this.bus.emit('ui:click');
      if (action === 'retry') this.game.retry();
      else if (action === 'next') this.game.nextStage();
      else if (action === 'replay') this.game.replayStage();
      else if (action === 'levels') this.game.toMenu('levels');
      else if (action === 'menu') this.game.toMenu('main');
    });
  }

  /** Death screen. */
  showDeath({ stageLabel, reason, deaths }) {
    this.mode = 'death';
    this.el.className = 'overlay results-screen mode-death is-active';
    this.el.setAttribute('aria-label', 'Death screen');
    this.el.innerHTML = `
      <div class="panel death-panel">
        <div class="death-glyph" aria-hidden="true"><span class="dg-ring"></span><span class="dg-shard s1"></span><span class="dg-shard s2"></span><span class="dg-shard s3"></span></div>
        <p class="eyebrow">${escapeHtml(stageLabel)}</p>
        <h2 class="panel-title danger">BETRAYED</h2>
        <p class="death-reason">${escapeHtml(reason || 'The world had other plans.')}</p>
        <p class="death-meta">Deaths this run: <b>${deaths}</b></p>
        <div class="panel-actions">
          <button class="btn btn-primary" type="button" data-action="retry"><span class="btn-label">RETRY</span><span class="btn-sub">R or ENTER</span></button>
          <button class="btn" type="button" data-action="menu">MAIN MENU</button>
        </div>
      </div>
    `;
    this._focusPrimary();
  }

  /** Stage completion screen. */
  showComplete(result) {
    this.mode = 'complete';
    const stage = STAGES[result.stageIndex];
    const next = STAGES[result.stageIndex + 1] || null;
    const best = result.best || {};
    this.el.className = 'overlay results-screen mode-complete is-active';
    this.el.setAttribute('aria-label', 'Stage complete');
    this.el.innerHTML = `
      <div class="panel results-panel">
        <p class="eyebrow">STAGE ${escapeHtml(result.stageId)} COMPLETE</p>
        <h2 class="panel-title gold">${escapeHtml(result.name)}</h2>
        ${starsRow(result.stars)}
        <div class="result-grid">
          <div class="result-cell">
            <span>SCORE</span>
            <b data-bind="final-score">${result.score}</b>
            <em>${best.newBestScore ? 'NEW BEST' : `BEST ${this.game.save.getStage(result.stageId)?.bestScore ?? result.score}`}</em>
          </div>
          <div class="result-cell">
            <span>TIME</span>
            <b>${formatTime(result.time)}</b>
            <em>${best.newBestTime ? 'NEW BEST' : `PAR ${formatTime(stage.parTime)}`}</em>
          </div>
          <div class="result-cell">
            <span>DEATHS</span>
            <b>${result.deaths}</b>
            <em>${result.deaths <= stage.parDeaths ? 'CLEAN ENOUGH' : `PAR ${stage.parDeaths}`}</em>
          </div>
          <div class="result-cell">
            <span>BEST COMBO</span>
            <b>${result.maxCombo > 0 ? `${result.maxCombo} / x${result.maxMultiplier}` : '-'}</b>
            <em>${result.maxCombo >= 5 ? 'ULTRA' : result.maxCombo === 4 ? 'MEGA' : result.maxCombo === 3 ? 'TRIPLE' : result.maxCombo === 2 ? 'DOUBLE' : 'RESONANCE'}</em>
          </div>
        </div>
        ${result.lastStage ? '<p class="results-finale">ALL FIVE STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.</p>' : ''}
        <div class="panel-actions">
          ${
            next
              ? `<button class="btn btn-primary" type="button" data-action="next"><span class="btn-label">NEXT STAGE</span><span class="btn-sub">${escapeHtml(next.id)} / ${escapeHtml(next.name)}</span></button>`
              : ''
          }
          <div class="menu-row">
            <button class="btn" type="button" data-action="replay">REPLAY</button>
            <button class="btn" type="button" data-action="levels">LEVELS</button>
            <button class="btn" type="button" data-action="menu">MAIN MENU</button>
          </div>
        </div>
      </div>
    `;
    this._focusPrimary();
  }

  _focusPrimary() {
    const primary = this.el.querySelector('.btn-primary') || this.el.querySelector('.btn');
    if (primary) primary.focus({ preventScroll: true });
  }

  hide() {
    this.mode = null;
    this.el.className = 'overlay results-screen';
    this.el.innerHTML = '';
  }
}
