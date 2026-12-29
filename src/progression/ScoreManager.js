/**
 * ScoreManager — run score, current Resonance multiplier and star rating.
 *
 * Score events (all multiplied by the current Resonance multiplier):
 *   switch pressed +50, energy device charged +25, gate opened +75, each
 *   Resonance node lit +100 x multiplier.
 * Fixed bonuses at the end of a stage (never multiplied):
 *   completion +250, +100 per star, +150 for a flawless run (0 deaths).
 *
 * Star rating:
 *   1 star  - reach the exit portal
 *   2 stars - fast (time <= stage.parTime) OR clean (deaths <= stage.parDeaths)
 *   3 stars - fast AND clean
 */
export class ScoreManager {
  constructor({ bus }) {
    this.bus = bus;
    this.score = 0;
    this.multiplier = 1;
    this.tierLabel = '-';
    this.events = [];
  }

  reset() {
    this.score = 0;
    this.multiplier = 1;
    this.tierLabel = '-';
    this.events.length = 0;
    this.bus.emit('score:changed', { score: 0, delta: 0, reason: 'reset', multiplier: 1 });
  }

  /** Set by ResonanceManager whenever the combo tier changes. */
  setMultiplier(mult, label) {
    this.multiplier = mult;
    this.tierLabel = label;
    this.bus.emit('score:multiplier', { multiplier: mult, label });
  }

  /** Add score multiplied by the current Resonance multiplier. */
  add(points, reason = '', x = 0, y = 0) {
    const total = Math.round(points * this.multiplier);
    this.score += total;
    this._log(reason, total);
    this.bus.emit('score:changed', { score: this.score, delta: total, reason, x, y, multiplier: this.multiplier });
    return total;
  }

  /** Add a fixed bonus (never multiplied). */
  addFixed(points, reason = '') {
    const total = Math.round(points);
    this.score += total;
    this._log(reason, total);
    this.bus.emit('score:changed', { score: this.score, delta: total, reason, multiplier: 1 });
    return total;
  }

  _log(reason, total) {
    this.events.push({ reason, total });
    if (this.events.length > 240) this.events.shift();
  }
}

export function parFor(stage) {
  return { time: stage.parTime ?? 60, deaths: stage.parDeaths ?? 0 };
}

/**
 * @param {{deaths:number,time:number}} run
 * @param {object} stage stage definition
 * @returns {number} 0..3
 */
export function computeStars(run, stage) {
  const par = parFor(stage);
  const fast = run.time <= par.time;
  const clean = run.deaths <= par.deaths;
  let stars = 1;
  if (fast || clean) stars = 2;
  if (fast && clean) stars = 3;
  return stars;
}

/** Fixed completion bonus for a finished stage. */
export function completionBonus(stars, deaths) {
  return 250 + stars * 100 + (deaths === 0 ? 150 : 0);
}
