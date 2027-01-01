import { COLORS } from '../../core/Visuals.js';

/**
 * 03 FALSE PATH (v0.3.1 campaign) — two routes, one wrong.
 *
 * Design direction: misleading routes. The bright upper road has a cyan plate
 * and a big cyan gate; it ends in an empty dead end. The real exit is in the
 * far-right alcove behind a PURPLE gate. Locks and plates share a colour, so
 * the player must find the purple plate. It sits on the dark lower floor that
 * is reached by dropping into the gap between the start and the upper floor —
 * a drop that looks like a pit. The only way back up to the upper landing (G2)
 * is a gravity zone under the gold ceiling: the "dangerous" path is the right
 * one.
 *
 * Route: G0 -> drop into the gap (x 8-11) -> lower floor (top -5) -> purple
 * plate sB -> walk into gravity zone gt1 -> flip, rise to the ceiling (26-38),
 * walk right, gravity restores, drop onto G2 (28-37) in front of the open
 * purple gate dB -> exit alcove G3 -> portal.
 *
 * The cyan detour (plate sA, gate dA, room 18.4-25) is a complete dead end
 * that can be walked into and out of (dA stays open 3 s); it never traps the
 * player.
 */
export default {
  id: '03',
  index: 3,
  name: 'FALSE PATH',
  tagline: 'Two ways forward. One of them only looks like a way.',
  accent: COLORS.purple,
  echoEnabled: false,
  parTime: 48,
  parDeaths: 1,
  killY: -10,
  bounds: { minX: 0, maxX: 48, minY: -11, maxY: 12 },
  start: { x: 2.2, top: 0 },
  exit: { x: 42, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g1', x: 11, top: 0, w: 14, h: 3, kind: 'solid' },
    { id: 'g2', x: 28, top: 0, w: 9, h: 3, kind: 'solid' },
    { id: 'g3', x: 38, top: 0, w: 8, h: 3, kind: 'solid' },
    // Gold ceiling for the lower route (26-38).
    { id: 'ceiling', x: 26, top: 8.0, w: 12, h: 2.4, kind: 'metal', accent: COLORS.gold },
    // Gate frame: a solid lintel above the purple gate (y 6.2-12). Together with
    // the closed gate it fills the whole column, and while the gate is open it
    // still stops a player who floats past the end of the ceiling.
    { id: 'lintel', x: 37, top: 12, w: 1.0, h: 7.0, kind: 'solid' },
    // Dark lower floor (the drop under the first gap lands here).
    { id: 'glow', x: 8, top: -5, w: 21, h: 3, kind: 'solid' },
  ],
  switches: [
    { id: 'sA', x: 12, top: 0, w: 2.4, group: 'cyan', color: COLORS.cyan },
    { id: 'sB', x: 18, top: -5, w: 2.4, group: 'purple', color: COLORS.purple },
  ],
  gates: [
    { id: 'dA', x: 17.4, top: 0, w: 1.0, h: 6.0, mode: 'switch', group: 'cyan', stayOpen: 999, color: COLORS.cyan }, // stays open once pressed: the empty room beyond it must never trap the player
    { id: 'dB', x: 37, top: 0, w: 1.0, h: 6.2, mode: 'switch', group: 'purple', stayOpen: 9.0, color: COLORS.purple },
  ],
  traps: [{ type: 'gravityTrap', id: 'gt1', x: 25.2, top: -5, w: 3.0, h: 2.4, warning: 0.5, duration: 3.0, cooldown: 1.5, affectEchoes: false }],
  // Hints can also be limited by height (minY / maxY) so the upper road and the
  // lower floor can each have their own line.
  hints: [
    { minX: 0.5, maxX: 7.9, text: 'Locks match the colour of the plate that opens them. Look before you jump.' },
    { minX: 8.2, maxX: 11.2, minY: -9, maxY: -1, text: 'A lower floor. Follow it to the right.' },
    { minX: 11.2, maxX: 26.4, minY: -1, text: 'The cyan gate is open. Does anything in there look like an exit?' },
    { minX: 8.2, maxX: 18.0, minY: -9, maxY: -1, text: 'A violet plate. It matches the violet lock on the far right.' },
    { minX: 18.0, maxX: 25.0, minY: -9, maxY: -1, text: 'A violet plate. It matches the violet lock on the far right.' },
    { minX: 25.0, maxX: 36.6, minY: -9, maxY: -1, text: 'The zone flips gravity. Wait for it, then ride the ceiling to the right.' },
    { minX: 38.2, maxX: 46, text: 'That is the way out.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.5,
    maxEvents: 2,
    repeatGap: 1,
    events: [
      {
        id: 'hint-colour',
        note: 'Stuck in the empty cyan room: the Director points out the colour rule (hint only).',
        when: { type: 'timeInArea', area: { minX: 18.6, maxX: 25.4 }, seconds: 5 },
        action: { type: 'hint', text: 'A purple lock does not answer a cyan plate. The purple plate is somewhere else.' },
      },
      {
        id: 'hint-below',
        note: 'Pacing on the upper road: the Director points down (hint only).',
        when: { type: 'pacing', count: 5, area: { minX: 11, maxX: 25 } },
        action: { type: 'hint', text: 'The upper room is a dead end. Look down at the gap you jumped over.' },
      },
    ],
  },
};
