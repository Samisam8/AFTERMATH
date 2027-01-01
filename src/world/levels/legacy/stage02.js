import { COLORS } from '../../../core/Visuals.js';

/**
 * 02 FIRST BETRAYAL — fake floors with readable warnings and safe retry.
 * Fake floors are 4 units wide with a 0.75 s delay, so a full-speed run always
 * crosses one in time; hesitating or stopping is what gets punished.
 */
export default {
  id: '02',
  index: 2,
  name: 'FIRST BETRAYAL',
  tagline: 'The floor looks solid. It is not always what it seems.',
  accent: COLORS.orange,
  echoEnabled: false,
  parTime: 26,
  parDeaths: 1,
  killY: -4.6,
  bounds: { minX: 0, maxX: 62, minY: -5.5, maxY: 10.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 58, top: 1.2 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 22, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g2', x: 36.2, top: 1.2, w: 5.3, h: 3, kind: 'solid' },
    { id: 'g3', x: 45.7, top: 1.2, w: 16.3, h: 3, kind: 'solid' },
    { id: 'hidden-mid', x: 15.8, top: 0, w: 1.4, h: 0.6, kind: 'hidden' },
  ],
  traps: [
    { type: 'fakeFloor', id: 'f1', x: 10, top: 0, w: 4, h: 0.8, delay: 0.75 },
    { type: 'fakeFloor', id: 'f2', x: 14, top: 0, w: 4, h: 0.8, delay: 0.75 },
    { type: 'fakeFloor', id: 'f3', x: 18, top: 0, w: 4, h: 0.8, delay: 0.75 },
    { type: 'fakeFloor', id: 'f4', x: 33, top: 1.2, w: 3.2, h: 0.8, delay: 0.6 },
    { type: 'fakeFloor', id: 'f5', x: 41.5, top: 1.2, w: 4.2, h: 0.8, delay: 0.8 },
  ],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'Some floors only pretend to be solid. Watch for the orange glow.' },
    { minX: 22.2, maxX: 29.8, text: 'When a floor starts to shake, do not stop on it.' },
    { minX: 36.4, maxX: 41.4, text: 'Keep your speed. A running player is hard to betray.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.5,
    maxEvents: 3,
    events: [
      {
        id: 'mercy-fake',
        note: 'The world gives the collapsing floors a longer warning after two betrayals.',
        when: { type: 'trapFailures', trap: 'fakeFloor', count: 2 },
        action: { type: 'changePlatformTiming', id: ['f1', 'f2', 'f3', 'f4', 'f5'], delta: 0.25 },
      },
      {
        id: 'reveal-hidden',
        note: 'A hidden stepping stone appears on the first bridge for players who stall there.',
        when: { type: 'timeInArea', area: { minX: 10, maxX: 22 }, seconds: 3.2 },
        action: { type: 'revealRoute', id: 'hidden-mid' },
      },
      {
        id: 'hint-rhythm',
        when: { type: 'idleJumps', count: 3, area: { minX: 22, maxX: 30 } },
        action: { type: 'hint', text: 'Jumping in place will not help here. Find the rhythm and run.' },
      },
    ],
  },
};
