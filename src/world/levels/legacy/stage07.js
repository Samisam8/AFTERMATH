import { COLORS } from '../../../core/Visuals.js';

/**
 * 07 THE WALL — betrayal walls (trap B) taught step by step.
 *
 * Section 1: mw1 is a classic patrol wall in a gap (same numbers as stage 04
 *            mw1). Wait for it to rise, then pass.
 * Section 2: after the player lands on G2 (x >= 29.5) two one-shot walls wake up:
 *            - mw2 is a permanent blocker that rises in the gap behind the
 *              player: the safe way back closes. It can never kill anyone
 *              because it rises where the player already is not.
 *            - mw3 pops out of the floor ahead with a 0.6 s telegraph, rises
 *              in 0.9 s, holds for 2.0 s and sinks back. It never traps the
 *              stage: if it catches the player it lifts them onto its top,
 *              and if the player waits it returns and stays parked.
 *            A thin orange rail marks each one-shot wall's full travel path.
 * Section 3: exit on the last ground.
 *
 * A full run is 7.4 u/s: from the trigger (29.5) the player reaches mw3
 * (36.5) in ~0.95 s, while mw3 only starts to move at 0.6 s.
 */
export default {
  id: '07',
  index: 7,
  name: 'THE WALL',
  tagline: 'The way back is not always the way it was.',
  accent: COLORS.orange,
  echoEnabled: false,
  parTime: 32,
  parDeaths: 2,
  killY: -4.6,
  bounds: { minX: 0, maxX: 58, minY: -5.5, maxY: 12 },
  start: { x: 2.2, top: 0 },
  exit: { x: 52.5, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 11, h: 3, kind: 'solid' },
    { id: 'g2', x: 27, top: 0, w: 17, h: 3, kind: 'solid' },
    { id: 'g3', x: 47, top: 0, w: 11, h: 3, kind: 'solid' },
  ],
  traps: [
    // mw1: same numbers as stage 04 mw1 — open once its bottom is above 1.25.
    { type: 'movingWall', id: 'mw1', x: 18.5, y: 2.1, w: 1.1, h: 5, axis: 'y', range: 2, period: 3.8, pause: 0.9, phase: 0 },
    // mw2: rises in the gap behind the player after landing on G2 (permanent block).
    {
      type: 'movingWall',
      id: 'mw2',
      x: 24.6,
      y: 0,
      w: 1.2,
      h: 5,
      axis: 'y',
      range: 2.5,
      period: 1.4,
      pause: 0.1,
      oneShot: true,
      trigger: { type: 'line', x: 29.5 },
      telegraph: 0.5,
      hold: null,
    },
    // mw3: pops up ahead, holds 2.0 s, then sinks back and stays parked.
    {
      type: 'movingWall',
      id: 'mw3',
      x: 36.5,
      y: 0,
      w: 1.0,
      h: 4.2,
      axis: 'y',
      range: 2.1,
      period: 1.8,
      pause: 0,
      oneShot: true,
      trigger: { type: 'line', x: 29.5 },
      telegraph: 0.6,
      hold: 2.0,
    },
  ],
  hints: [
    { minX: 0.5, maxX: 12.8, text: 'A wall with orange arrows is moving. Watch its rhythm before you pass.' },
    { minX: 13.2, maxX: 26.8, text: 'Wait for the wall to rise. It pauses at the top before it drops.' },
    { minX: 27.2, maxX: 44.8, text: 'A flashing wall is about to move. Step back, or be quick and pass it.' },
    { minX: 47.2, maxX: 58, text: 'The way back is closed. The portal is ahead.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.6,
    maxEvents: 2,
    repeatGap: 1,
    events: [
      {
        id: 'mercy-wall',
        note: 'After two wall deaths the first wall slows down.',
        when: { type: 'trapFailures', trap: 'movingWall', count: 2 },
        action: { type: 'changePlatformTiming', id: 'mw1', factor: 1.3 },
      },
      {
        id: 'hint-wall',
        when: { type: 'pacing', count: 4, area: { minX: 13, maxX: 24 } },
        action: { type: 'hint', text: 'The wall is slow on purpose. Up, pause, down. Run through when it is high.' },
      },
      {
        id: 'hint-ambush',
        when: { type: 'trapAvoidance', trap: 'movingWall', count: 2 },
        action: { type: 'hint', text: 'A flashing wall is winding up. You have a moment before it moves.' },
      },
    ],
  },
};
