import { COLORS } from '../../core/Visuals.js';

/**
 * 05 PARADOX (v0.3.1 campaign) — your past self is the trigger.
 *
 * Design direction: an earlier action of the player affects the present
 * puzzle in an unexpected but logical way.
 *
 * The orange gravity zone gtE at the very start has a violet ECHO chip: it
 * only reacts to an echo. The player walks through it at the start and nothing
 * happens. Later, the exit gate d2 (orange lock, trigger mode, source gtE) is
 * closed, and nothing nearby can open it. The only way is for an echo to walk
 * through gtE. Echoes repeat the recording from the place the last recording
 * started (the stage start or the last ECHO press), so the player must create
 * an echo whose recorded walk includes the zone: simply do not press ECHO
 * before the zone, then press ECHO after the first door. The echo repeats the
 * walk from the start, the zone wakes, gravity flips (the gold ceiling is
 * there to catch the player), gtE fires once and d2 latches open for good.
 *
 * Route: G0 (walk through gtE, nothing happens) -> gap -> G1 -> plate s1 ->
 * gate d1 -> press ECHO after the gate -> echo repeats the walk through gtE ->
 * gravity flips and restores -> walk to G2 -> open gate d2 -> exit.
 */
export default {
  id: '05',
  index: 5,
  name: 'PARADOX',
  tagline: 'The zone ignored you. It will not ignore your past.',
  accent: COLORS.orange,
  echoEnabled: true,
  parTime: 45,
  parDeaths: 1,
  killY: -4.6,
  bounds: { minX: 0, maxX: 73, minY: -5.5, maxY: 13 },
  start: { x: 2.2, top: 0 },
  exit: { x: 66, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 43, h: 3, kind: 'solid' },
    { id: 'g2', x: 59, top: 0, w: 11, h: 3, kind: 'solid' },
    // The ceiling catches the player wherever the echo wakes the zone.
    { id: 'ceiling', x: 0.5, top: 8.0, w: 55.5, h: 2.4, kind: 'metal', accent: COLORS.gold },
  ],
  switches: [{ id: 's1', x: 14, top: 0, w: 2.4, group: 'g1' }],
  gates: [
    { id: 'd1', x: 18.4, top: 0, w: 0.9, h: 6.0, mode: 'switch', group: 'g1', stayOpen: 0.7 },
    // Trigger gate: latches open the first time gtE fires. Orange lock = zone.
    { id: 'd2', x: 60.5, top: 0, w: 0.9, h: 6.0, mode: 'trigger', source: 'gtE', color: COLORS.orange },
  ],
  traps: [{ type: 'gravityTrap', id: 'gtE', x: 4.5, top: 0, w: 3.0, h: 2.4, trigger: 'echo', warning: 0.5, duration: 2.0, cooldown: 1.5, affectEchoes: false }],
  hints: [
    { minX: 0.5, maxX: 9.8, text: 'Orange zones reverse gravity. This one has a violet ECHO chip: it only answers an echo.' },
    { minX: 13.2, maxX: 18.3, text: 'The plate opens the door. Straight ahead, far away, stands an orange-locked gate.' },
    { minX: 19.0, maxX: 58.8, text: 'Nothing you did at the start woke that zone. But your echo repeats what you did.' },
    { minX: 59.0, maxX: 73, text: 'The gate is open. The exit is yours.' },
  ],
  director: {
    enabled: true,
    cooldown: 2.5,
    maxEvents: 2,
    repeatGap: 1,
    events: [
      {
        id: 'hint-echo-zone',
        note: 'The player lingers before the locked gate: explain the echo rule (hint only).',
        when: { type: 'timeInArea', area: { minX: 19, maxX: 60 }, seconds: 8 },
        action: { type: 'hint', text: 'Press ECHO and let your past self walk through the start zone again.' },
      },
      {
        id: 'hint-pacing',
        note: 'Pacing in front of the closed gate (hint only).',
        when: { type: 'pacing', count: 4, area: { minX: 56, maxX: 62 } },
        action: { type: 'hint', text: 'Your echo repeats the recording since the level start. That recording walked through the orange zone.' },
      },
    ],
  },
};
