import { COLORS } from '../../core/Visuals.js';

/**
 * 03 THE ECHO — record movement, create an echo, let it hold a switch, pass the
 * locked door.
 *
 * Solution: walk onto the plate. Press E: the echo replays your walk from the
 * start of the stage and then holds the plate for 4 seconds. The door opens
 * while the plate is pressed, so run through it to the portal.
 */
export default {
  id: '03',
  index: 3,
  name: 'THE ECHO',
  tagline: 'Your past becomes part of the level.',
  accent: COLORS.cyan,
  echoEnabled: true,
  parTime: 28,
  parDeaths: 1,
  killY: -4.6,
  bounds: { minX: 0, maxX: 32, minY: -5.5, maxY: 11 },
  start: { x: 2.2, top: 0 },
  exit: { x: 29.6, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 11, h: 3, kind: 'solid' },
    { id: 'g1', x: 14, top: 0, w: 18, h: 3, kind: 'solid' },
  ],
  switches: [{ id: 's1', x: 16.5, top: 0, w: 2.6, group: 'door1' }],
  // stayOpen is deliberately short: the plate is 5.2 units before the door, so
  // a player who runs straight off the plate cannot reach the door before it
  // closes. Only the echo holding the plate keeps it open.
  gates: [{ id: 'd1', x: 24.6, top: 0, w: 0.9, h: 4.2, mode: 'switch', group: 'door1', stayOpen: 0.15 }],
  tutorial: {
    title: 'HOW TO ECHO',
    done: 'Done. The echo held the plate, and the door stayed open for you.',
    steps: [
      { check: 'playerOnPlate', text: 'Walk onto the glowing plate. The door ahead needs weight on it.' },
      { check: 'echoOnPlate', text: 'Press ECHO (E). An echo copies your last moves from the start of the stage.' },
      { check: 'gateOpen', text: 'Your echo replays your walk to the plate and holds it. The door opens only while it stands there.' },
      { check: 'nearExit', text: 'Run through the door before the echo fades. The golden portal is the exit.' },
    ],
  },
  hints: [
    { minX: 0.5, maxX: 10.8, text: 'Follow the steps on the left. You cannot press the plate and pass the door at the same time.' },
    { minX: 14.1, maxX: 24.2, text: 'On the plate: press ECHO. Your echo will replay your walk and hold the plate.' },
    { minX: 24.4, maxX: 28.6, text: 'Through the door. The plate only works while someone stands on it.' },
  ],
  director: {
    enabled: true,
    cooldown: 3,
    maxEvents: 2,
    events: [
      {
        id: 'echo-hint',
        when: { type: 'timeInArea', area: { minX: 14, maxX: 24 }, seconds: 6 },
        action: { type: 'hint', text: 'Stand on the plate and press E. Wait for your echo to arrive, then run.' },
      },
      {
        id: 'jump-hint',
        when: { type: 'idleJumps', count: 4 },
        action: { type: 'hint', text: 'An echo copies your last recording from the place it started.' },
      },
    ],
  },
};
