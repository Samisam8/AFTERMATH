import { COLORS } from '../../../core/Visuals.js';

/**
 * 08 PHANTOM — phantom platforms (trap C) with their three activations.
 *
 * Section 1: pp1 is periodic (solid 2.8 s, ghost 1.0 s). Run across in one go.
 * Section 2: pp2 is contact-triggered (stand): it flickers for 0.9 s after you
 *            land, then ghosts for 1.5 s. A full run crosses its 4.5 units in
 *            about 0.6 s.
 * Section 3: pp3 is proximity-triggered: it flickers and ghosts as soon as the
 *            player comes within 3 units of its edge, returns solid, and fires
 *            again after 1.6 s if the player is still close. Wait for it to
 *            become solid again and cross during the window (1.6 s solid +
 *            0.6 s warning = 2.2 s before it fades again).
 *
 * Every phantom platform gets a persistent dashed tick pattern after the first
 * time it warns, so the player can recognise it on the next visit.
 * The Troll Director is off for this tutorial stage.
 */
export default {
  id: '08',
  index: 8,
  name: 'PHANTOM',
  tagline: 'It looks solid. It is only waiting for you.',
  accent: COLORS.purple,
  echoEnabled: false,
  parTime: 30,
  parDeaths: 2,
  killY: -4.6,
  bounds: { minX: 0, maxX: 62, minY: -5.5, maxY: 10.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 57, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 5, h: 3, kind: 'solid' },
    { id: 'g2', x: 26.5, top: 0, w: 5.5, h: 3, kind: 'solid' },
    { id: 'g3', x: 36.5, top: 0, w: 9.5, h: 3, kind: 'solid' },
    { id: 'g4', x: 50.5, top: 0, w: 10.5, h: 3, kind: 'solid' },
  ],
  traps: [
    { type: 'phantomPlatform', id: 'pp1', x: 18, top: 0, w: 5.5, h: 0.8, mode: 'periodic', solid: 2.8, ghost: 1.0, phase: 0 },
    { type: 'phantomPlatform', id: 'pp2', x: 32, top: 0, w: 4.5, h: 0.8, mode: 'stand', delay: 0.9, ghost: 1.5 },
    { type: 'phantomPlatform', id: 'pp3', x: 46, top: 0, w: 4.5, h: 0.8, mode: 'proximity', range: 3.0, delay: 0.6, ghost: 1.4, rearm: 1.6 },
  ],
  hints: [
    { minX: 0.5, maxX: 12.8, text: 'Phantom platforms blink before they fade. Do not stop on them.' },
    { minX: 13.2, maxX: 23.4, text: 'This one follows its own rhythm: solid, blink, gone, back again.' },
    { minX: 26.7, maxX: 32, text: 'This one fades when you step on it. The flicker is your countdown.' },
    { minX: 36.7, maxX: 45.8, text: 'This one fades when you come close. Let it vanish, wait for solid, then go.' },
    { minX: 50.7, maxX: 62, text: 'The portal is close. Do not trust a calm floor.' },
  ],
};
