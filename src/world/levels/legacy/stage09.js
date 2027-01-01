import { COLORS } from '../../../core/Visuals.js';

/**
 * 09 GRAVITY — gravity betrayal (trap D): reversal zones with different
 * activations, plus a director-armed sleeper plate.
 *
 * Section 1 (G1): gt1 is a zone-triggered gravity flip. Walk into the orange
 * zone, gravity reverses and the orb rises to the metal ceiling. Walk on the
 * ceiling while it lasts, then gravity restores and the orb falls back to the
 * floor. The floor runs from 13 to 34, so landing anywhere is safe.
 * Section 2 (G2): gt2 is proximity-triggered: it starts its 0.6 s warning as
 * soon as the player is within 3.2 units of the zone. Same safe flip, longer
 * ceiling run. The floor runs to 68 so nobody can be thrown into the void.
 * Sleeper plate gt3 (trigger 'director'): parked at 25.5 on G1. It stays inert
 * until the Troll Director arms it (three idle jumps on G1), then the next
 * contact flips gravity under the ceiling.
 *
 * Echo is off in this teaching stage. The Troll Director has a single event.
 */
export default {
  id: '09',
  index: 9,
  name: 'GRAVITY',
  tagline: 'Up is a suggestion. The ceiling will catch you.',
  accent: COLORS.purple,
  echoEnabled: false,
  parTime: 36,
  parDeaths: 2,
  killY: -4.6,
  bounds: { minX: 0, maxX: 70, minY: -5.5, maxY: 14.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 53, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 21, h: 3, kind: 'solid' },
    { id: 'ceiling1', x: 13.5, top: 8.0, w: 16.5, h: 2.4, kind: 'metal', accent: COLORS.gold },
    { id: 'g2', x: 37, top: 0, w: 31, h: 3, kind: 'solid' },
    { id: 'ceiling2', x: 38, top: 8.0, w: 18, h: 2.4, kind: 'metal', accent: COLORS.gold },
  ],
  traps: [
    { type: 'gravityTrap', id: 'gt1', x: 17, top: 0, w: 3.6, h: 2.4, warning: 0.5, duration: 2.6, cooldown: 1.8 },
    { type: 'gravityTrap', id: 'gt2', x: 44, top: 0, w: 3.2, h: 2.4, trigger: 'proximity', radius: 3.2, warning: 0.6, duration: 2.4, cooldown: 1.8 },
    { type: 'gravityTrap', id: 'gt3', x: 25.5, top: 0, w: 2.4, h: 2.4, trigger: 'director', warning: 0.5, duration: 2.2, cooldown: 1.8 },
  ],
  hints: [
    { minX: 0.5, maxX: 12.8, text: 'Orange zones reverse gravity. A warning flashes first. The ceiling will hold you.' },
    { minX: 13.2, maxX: 34, text: 'While gravity is reversed, walk on the ceiling. When it returns, you fall safe.' },
    { minX: 37.2, maxX: 50, text: 'This zone starts when you get close. Watch the orange arrows, then ride the ceiling.' },
    { minX: 50.2, maxX: 70, text: 'The portal is on the floor ahead.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.5,
    maxEvents: 1,
    repeatGap: 1,
    events: [
      {
        id: 'arm-gravity',
        note: 'Three idle jumps wake a hidden gravity plate on the first floor.',
        when: { type: 'idleJumps', count: 3, area: { minX: 13, maxX: 34 } },
        action: { type: 'armTrap', id: 'gt3' },
      },
    ],
  },
};
