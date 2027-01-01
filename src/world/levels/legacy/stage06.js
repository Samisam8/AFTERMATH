import { COLORS } from '../../../core/Visuals.js';

/**
 * 06 COLLAPSE — collapsing floors (trap A) taught step by step.
 *
 * Section 1: one long collapsing floor with a generous 1.0 s fuse.
 * Section 2: two floors in a row, each with its own fuse (0.65 s / 0.9 s):
 *            a running player always crosses in time, stopping does not.
 * Section 3: a floor with a shorter fuse (1.8 s respawn is not used here) and
 *            a last one before the portal. Every floor resets after it falls,
 *            so a slow, careful player can wait for it and try again.
 *
 * The Troll Director is off for this tutorial stage (no `director` block).
 * Numbers: a full run is 7.4 u/s, so the player crosses a 3.5-unit floor in
 * about 0.5 s and a 4.5-unit floor in about 0.65 s.
 */
export default {
  id: '06',
  index: 6,
  name: 'COLLAPSE',
  tagline: 'Solid ground is a promise. Read the cracks.',
  accent: COLORS.orange,
  echoEnabled: false,
  parTime: 24,
  parDeaths: 1,
  killY: -4.6,
  bounds: { minX: 0, maxX: 56, minY: -5.5, maxY: 10.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 52.5, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 19, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g2', x: 34, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g3', x: 46, top: 0, w: 10, h: 3, kind: 'solid' },
  ],
  traps: [
    // Section 1 — long fuse, wide floor: the first warning is impossible to miss.
    { type: 'fakeFloor', id: 'f1', x: 10, top: 0, w: 4.5, h: 0.8, delay: 1.0, respawn: 1.8 },
    // Section 2 — two floors in a row with different delays.
    { type: 'fakeFloor', id: 'f2', x: 14.5, top: 0, w: 4.5, h: 0.8, delay: 0.75, respawn: 1.7 },
    { type: 'fakeFloor', id: 'f3', x: 27, top: 0, w: 3.5, h: 0.8, delay: 0.65, respawn: 1.6 },
    { type: 'fakeFloor', id: 'f4', x: 30.5, top: 0, w: 3.5, h: 0.8, delay: 0.9, respawn: 1.6 },
    // Section 3 — one more before the exit.
    { type: 'fakeFloor', id: 'f5', x: 42, top: 0, w: 4.0, h: 0.8, delay: 0.85, respawn: 1.8 },
  ],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'Some floors crack before they fall. When the strip turns red, keep running.' },
    { minX: 19.2, maxX: 26.8, text: 'Every collapsing floor has its own fuse. Short fuses punish a stop, not a run.' },
    { minX: 34.2, maxX: 41.8, text: 'A fallen floor returns after a moment. If you fall short, wait and try again.' },
    { minX: 46.2, maxX: 56, text: 'Last floor. The portal is just ahead.' },
  ],
};
