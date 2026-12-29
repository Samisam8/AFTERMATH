import stage01 from './stage01.js';
import stage02 from './stage02.js';
import stage03 from './stage03.js';
import stage04 from './stage04.js';
import stage05 from './stage05.js';

/** All playable stages in order. Level data is plain JS objects — easy to edit. */
export const STAGES = Object.freeze([stage01, stage02, stage03, stage04, stage05]);

export const STAGE_COUNT = STAGES.length;

export function getStage(index) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, index))];
}

export function getStageById(id) {
  return STAGES.find((s) => s.id === id) || null;
}
