import { COLORS } from '../../core/Visuals.js';

/**
 * 04 MEMORY (v0.3.1 campaign) — strategic Echo.
 *
 * Design direction: Echo is not a button that opens doors. The player plans
 * recordings.
 *
 * Room 1 (x 10.5-18): plate sE1 is violet and echo-only. Standing on it does
 * nothing. Standing on it and pressing ECHO sends the echo along the recorded
 * walk; it arrives on the plate, holds it, and gate d1 opens beside it.
 *
 * Room 2 (the runway, x 19-82): plate sE2 is also violet and echo-only. Its
 * gate d2 is 8 s of running away, but an echo holds a plate for only 4 s
 * after the recording ends. The echo repeats EVERYTHING in the recording,
 * including the time the player waited on the plate before pressing ECHO. So
 * the player has to wait about 1.5-2 s on the plate before pressing ECHO; the
 * echo then stands on the plate for that wait plus 4 s, and the gate is still
 * open when the player arrives. Pressing ECHO at once fails: the gate closes
 * about half a second before the player reaches it.
 *
 * Route: G0 -> gap -> G1 -> sE1 (press ECHO) -> d1 -> sE2 (wait, press ECHO)
 * -> long runway -> d2 -> gap -> G2 -> exit.
 */
export default {
  id: '04',
  index: 4,
  name: 'MEMORY',
  tagline: 'Your echo repeats everything. Even your patience.',
  accent: COLORS.purple,
  echoEnabled: true,
  parTime: 50,
  parDeaths: 1,
  killY: -4.6,
  bounds: { minX: 0, maxX: 98, minY: -5.5, maxY: 11 },
  start: { x: 2.2, top: 0 },
  exit: { x: 92.5, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g1', x: 10.5, top: 0, w: 71.5, h: 3, kind: 'solid' },
    { id: 'g2', x: 85, top: 0, w: 12, h: 3, kind: 'solid' },
  ],
  switches: [
    { id: 'sE1', x: 11.2, top: 0, w: 2.4, group: 'g1', onlyEcho: true, color: COLORS.purple },
    { id: 'sE2', x: 19.5, top: 0, w: 2.4, group: 'g2', onlyEcho: true, color: COLORS.purple },
  ],
  gates: [
    { id: 'd1', x: 15.2, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'g1', stayOpen: 0.5, color: COLORS.purple },
    { id: 'd2', x: 80, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'g2', stayOpen: 0.3, color: COLORS.purple },
  ],
  tutorial: {
    title: 'THE VIOLET PLATE',
    done: 'Your echo pressed the plate you could not.',
    steps: [{ check: 'echoOnPlate', icon: 'hold', text: 'Violet plates ignore you. They answer only an echo.' }],
  },
  hints: [
    { minX: 0.5, maxX: 10.3, text: 'A violet plate is ahead. It ignores your weight.' },
    { minX: 11.0, maxX: 15.1, text: 'Stand on the violet plate and press ECHO. Your echo repeats your walk and holds the plate.' },
    { minX: 15.1, maxX: 19.4, text: 'The door only stays open while the plate is held. Run through.' },
    { minX: 19.4, maxX: 30.0, text: 'An echo holds a plate for only 4 s after your recording ends. The gate ahead is far. Wait on the plate before you press ECHO.' },
    { minX: 30.0, maxX: 79.5, text: 'Keep running. The gate closes 0.3 s after your echo leaves the plate.' },
    { minX: 80.2, maxX: 98, text: 'Through the gate and over the gap. The exit is on the far side.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.2,
    maxEvents: 2,
    repeatGap: 1,
    events: [
      {
        id: 'hint-wait',
        note: 'The player stands on the runway plate for 3 s: confirm the patience rule (hint only).',
        when: { type: 'timeInArea', area: { minX: 19.4, maxX: 22.2 }, seconds: 3 },
        action: { type: 'hint', text: 'Waiting on the plate is part of the recording. Your echo copies the wait, so it stays longer.' },
      },
      {
        id: 'hint-after-death',
        note: 'After a fall on the runway, repeat the patience rule (hint only).',
        when: { type: 'deaths', count: 1, area: { minX: 18, maxX: 98 } },
        action: { type: 'hint', text: 'An echo holds a plate for 4 s after your recording ends. Wait on the plate before you press ECHO.' },
      },
    ],
  },
};
