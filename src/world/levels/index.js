import trust from './trust.js';
import doubt from './doubt.js';
import falsePath from './falsepath.js';
import memory from './memory.js';
import paradox from './paradox.js';
import betrayal from './betrayal.js';

/**
 * The v0.3.1 campaign: six redesigned stages (01–06). Level data is plain JS
 * objects — easy to edit.
 *
 * The ten stages of the 0.4 "BETRAYAL EXPANSION" build are kept in
 * `./legacy/` as history only. They are not imported, so they are not part of
 * the bundle.
 */
export const STAGES = Object.freeze([trust, doubt, falsePath, memory, paradox, betrayal]);

export const STAGE_COUNT = STAGES.length;

export function getStage(index) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, index))];
}

export function getStageById(id) {
  return STAGES.find((s) => s.id === id) || null;
}
