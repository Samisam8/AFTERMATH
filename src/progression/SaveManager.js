/**
 * SaveManager — versioned LocalStorage persistence with a safe in-memory fallback.
 *
 * Saved data (version 2 — v0.3.1 six-stage campaign):
 * {
 *   version: 2,
 *   unlocked: 1..6,                                   // highest unlocked stage index
 *   completed: { "01": true, ... },
 *   stages: { "01": { completed, bestScore, bestTime, stars, deaths, maxCombo }, ... },
 *   settings: { sfx: true, master: 0.8, screenShake: true, particles: true },
 *   updatedAt: <ms timestamp>
 * }
 *
 * When localStorage is unavailable (private mode, disabled storage, quota) the
 * manager keeps the same data in memory for the session and `available` is false.
 * Unknown or corrupted data is replaced by defaults instead of throwing.
 * migrate() is the single place to add future format upgrades.
 *
 * Version note (v0.3.1): the campaign changed from ten stages (01–10) to six
 * redesigned stages (01–06). A version-1 save keeps its settings but its stage
 * progress is dropped, because the old stage ids mean different levels now.
 */
export const SAVE_KEY = 'aftermath.save.v1';
export const SAVE_VERSION = 2;
export const TOTAL_STAGES = 6;

function defaults() {
  return {
    version: SAVE_VERSION,
    unlocked: 1,
    completed: {},
    stages: {},
    settings: { sfx: true, master: 0.8, screenShake: true, particles: true },
    updatedAt: 0,
  };
}

export class SaveManager {
  /**
   * @param {Storage|null|undefined} storage pass undefined to auto-detect, null to force memory-only
   */
  constructor(storage) {
    this.storage = storage === undefined ? SaveManager.detectStorage() : storage;
    this.available = !!this.storage;
    this.data = this.load();
  }

  static detectStorage() {
    try {
      const s = window.localStorage;
      const probe = '__aftermath_probe__';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return s;
    } catch (err) {
      return null;
    }
  }

  /** Upgrade any older / partial save to the current format. Never throws. */
  migrate(raw) {
    const base = defaults();
    if (!raw || typeof raw !== 'object') return base;
    // Unknown future version: start fresh rather than corrupting it.
    if (typeof raw.version === 'number' && raw.version > SAVE_VERSION) return base;
    // v0 (no version field) and v1 share the same shape; fill in anything missing.
    const settings = { ...base.settings, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) };
    settings.sfx = settings.sfx !== false;
    settings.screenShake = settings.screenShake !== false;
    settings.particles = settings.particles !== false;
    const master = Number(settings.master);
    settings.master = Number.isFinite(master) ? Math.max(0, Math.min(1, master)) : 0.8;

    // v0 / v1 = the old ten-stage campaign: keep settings, reset progress.
    const oldCampaign = !(typeof raw.version === 'number' && raw.version >= 2);
    const stages = {};
    if (!oldCampaign && raw.stages && typeof raw.stages === 'object') {
      for (const id of Object.keys(raw.stages)) {
        const s = raw.stages[id];
        if (!s || typeof s !== 'object') continue;
        stages[id] = {
          completed: !!s.completed,
          bestScore: Number(s.bestScore) || 0,
          bestTime: Number.isFinite(Number(s.bestTime)) && s.bestTime !== null ? Number(s.bestTime) : null,
          stars: Math.max(0, Math.min(3, Math.round(Number(s.stars) || 0))),
          deaths: Number.isFinite(Number(s.deaths)) && s.deaths !== null ? Number(s.deaths) : null,
          maxCombo: Number(s.maxCombo) || 0,
        };
      }
    }
    let unlocked = Math.round(Number(raw.unlocked) || 1);
    unlocked = Math.max(1, Math.min(TOTAL_STAGES, unlocked));
    const completed = oldCampaign || !raw.completed || typeof raw.completed !== 'object' ? {} : { ...raw.completed };
    return { version: SAVE_VERSION, unlocked: oldCampaign ? 1 : unlocked, completed, stages, settings, updatedAt: Number(raw.updatedAt) || 0 };
  }

  load() {
    if (!this.storage) return defaults();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaults();
      return this.migrate(JSON.parse(raw));
    } catch (err) {
      return defaults();
    }
  }

  save() {
    this.data.updatedAt = Date.now();
    if (!this.storage) return false;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch (err) {
      // Quota exceeded or storage revoked: continue in memory.
      this.available = false;
      this.storage = null;
      return false;
    }
  }

  get settings() {
    return this.data.settings;
  }

  updateSettings(patch) {
    Object.assign(this.data.settings, patch);
    this.save();
    return this.data.settings;
  }

  isUnlocked(stageIndex) {
    return stageIndex <= this.data.unlocked;
  }

  getStage(id) {
    return this.data.stages[id] || null;
  }

  /**
   * Store a completed run. Only improvements are written.
   * @returns {{firstClear:boolean,newBestScore:boolean,newBestTime:boolean,newStars:boolean,unlockedNext:boolean}}
   */
  recordResult(stageId, result) {
    const prev = this.data.stages[stageId] || { completed: false, bestScore: 0, bestTime: null, stars: 0, deaths: null, maxCombo: 0 };
    const next = {
      completed: true,
      bestScore: Math.max(prev.bestScore || 0, result.score),
      bestTime: prev.bestTime == null ? result.time : Math.min(prev.bestTime, result.time),
      stars: Math.max(prev.stars || 0, result.stars),
      deaths: prev.deaths == null ? result.deaths : Math.min(prev.deaths, result.deaths),
      maxCombo: Math.max(prev.maxCombo || 0, result.maxCombo || 0),
    };
    const out = {
      firstClear: !prev.completed,
      newBestScore: result.score > (prev.bestScore || 0),
      newBestTime: prev.bestTime == null || result.time < prev.bestTime,
      newStars: result.stars > (prev.stars || 0),
      unlockedNext: false,
    };
    this.data.stages[stageId] = next;
    this.data.completed[stageId] = true;
    const nextIndex = Math.min(TOTAL_STAGES, (Number(stageId) || 1) + 1);
    if (nextIndex > this.data.unlocked) {
      this.data.unlocked = nextIndex;
      out.unlockedNext = true;
    }
    this.save();
    return out;
  }

  /** Clear progress but keep the player's settings. */
  resetProgress() {
    const settings = { ...this.data.settings };
    this.data = defaults();
    this.data.settings = settings;
    this.save();
  }
}
