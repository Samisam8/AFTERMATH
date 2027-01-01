import { COLORS } from '../../core/Visuals.js';

/**
 * 06 BETRAYAL (v0.3.1 campaign) — the finale. Echo, gravity, collapsing floors
 * and a gate that opens far away, in one multi-step room.
 *
 * Phase A (x 10.5-30) — Echo, two plates, one door. Gate d1 needs plate sE1
 * (violet, echo-only) and plate sP1 (normal) pressed at the same time. The
 * player steps on sE1 and presses ECHO, runs to sP1 and waits there; when the
 * echo arrives on sE1, d1 opens, and the player steps off sP1 and runs through
 * d1 (stayOpen 1.2 s).
 *
 * Phase B (x 30-52) — traps and gravity. Gap -> two collapsing floors 3.5 wide
 * (0.85 s / 0.8 s fuses: run, do not stop) -> small floor -> gap -> floor with
 * gravity zone gt1. The player waits in the zone for the flip, rises to the
 * gold ceiling and walks right over the 9.5-unit pit.
 *
 * Phase C (x 52-84) — the delayed consequence. When gt1 fires it also opens
 * the exit gate d2 far ahead (orange-locked, trigger gate, source gt1) — the
 * player sees DOOR OPEN while floating. Gravity restores and drops the player
 * onto a collapsing floor f3 (8 wide, 1.35 s fuse: a running player clears all of it); keep running to the real floor,
 * through the already open gate d2, to the exit.
 */
export default {
  id: '06',
  index: 6,
  name: 'BETRAYAL',
  tagline: 'Everything you learned, in one room that lies.',
  accent: COLORS.red,
  echoEnabled: true,
  parTime: 70,
  parDeaths: 3,
  killY: -6,
  bounds: { minX: 0, maxX: 88, minY: -7, maxY: 13 },
  start: { x: 2.2, top: 0 },
  exit: { x: 82.5, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 8, h: 3, kind: 'solid' },
    { id: 'g1', x: 10.5, top: 0, w: 19.5, h: 3, kind: 'solid' },
    { id: 'g2b', x: 40, top: 0, w: 4, h: 3, kind: 'solid' },
    { id: 'g3', x: 46.5, top: 0, w: 6, h: 3, kind: 'solid' },
    { id: 'g4', x: 62, top: 0, w: 22, h: 3, kind: 'solid' },
    { id: 'ceiling', x: 46, top: 8.0, w: 25, h: 2.4, kind: 'metal', accent: COLORS.gold },
  ],
  switches: [
    { id: 'sE1', x: 11.0, top: 0, w: 2.4, group: 'g1', onlyEcho: true, color: COLORS.purple },
    { id: 'sP1', x: 21.5, top: 0, w: 2.4, group: 'g1', color: COLORS.purple },
  ],
  gates: [
    { id: 'd1', x: 25.2, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'g1', stayOpen: 1.2, color: COLORS.purple },
    { id: 'd2', x: 79, top: 0, w: 0.9, h: 6.0, mode: 'trigger', source: 'gt1', color: COLORS.orange },
  ],
  traps: [
    { type: 'fakeFloor', id: 'f1', x: 33, top: 0, w: 3.5, h: 0.8, delay: 0.85, respawn: 1.5 },
    { type: 'fakeFloor', id: 'f2', x: 36.5, top: 0, w: 3.5, h: 0.8, delay: 0.8, respawn: 1.5 },
    { type: 'gravityTrap', id: 'gt1', x: 47.5, top: 0, w: 3.0, h: 2.4, warning: 0.5, duration: 2.8, cooldown: 1.5, affectEchoes: false },
    { type: 'fakeFloor', id: 'f3', x: 66, top: 0, w: 8.0, h: 0.8, delay: 1.35, respawn: 1.5 },
  ],
  hints: [
    { minX: 0.5, maxX: 10.3, text: 'A violet plate ahead: echo-only. The gate needs it AND the cyan plate together.' },
    { minX: 10.4, maxX: 21.0, text: 'Press ECHO on the violet plate, then run to the cyan plate and stand on it.' },
    { minX: 21.1, maxX: 30.0, text: 'When your echo arrives, the gate opens. Step off the plate and run through.' },
    { minX: 30.1, maxX: 46.0, text: 'Collapsing floors. Keep your speed and do not stop on them.' },
    { minX: 46.0, maxX: 53.0, text: 'Wait in the orange zone. Gravity flips you to the ceiling; keep moving right on it.' },
    { minX: 53.0, maxX: 65.5, text: 'Gravity returns and drops you ahead. Something opens far away when the zone fires.' },
    { minX: 65.5, maxX: 78.8, text: 'The floor here cracks. Keep running!' },
    { minX: 79.0, maxX: 88, text: 'The exit gate is already open. Go.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.5,
    maxEvents: 2,
    repeatGap: 1,
    events: [
      {
        id: 'hint-violet',
        note: 'The player waits on the violet plate without pressing ECHO (hint only).',
        when: { type: 'timeInArea', area: { minX: 10.6, maxX: 13.8 }, seconds: 3 },
        action: { type: 'hint', text: 'This violet plate answers only an echo. Stand on it, press ECHO, then run to the cyan plate.' },
      },
      {
        id: 'hint-ceiling',
        note: 'After a fall in the pit or on the landing, explain the ceiling ride (hint only).',
        when: { type: 'deaths', count: 1, area: { minX: 44, maxX: 88 } },
        action: { type: 'hint', text: 'In reversed gravity the ceiling is the road. Keep holding right on it; gravity returns and drops you ahead.' },
      },
    ],
  },
};
