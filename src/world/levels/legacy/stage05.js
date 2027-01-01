import { COLORS } from '../../../core/Visuals.js';

/**
 * 05 RESONANCE — multiple echoes, linked switches, energy devices, a Resonance
 * chain and the exit challenge.
 *
 * Flow:
 *  A) G1: charge ED1 and ED2 (stand on a pillar ~0.9 s, or park an echo on it).
 *     Two different devices completed in a row fire an automatic pulse and
 *     give the player enough energy (50) for a Resonance pulse.
 *  B) G2: plates s1 and s2 are linked ("bridge"). Press E on s1, then walk to
 *     s2 and press E again while the first echo is already holding s1. With
 *     both plates pressed, gate d1 opens and a linked-switch Resonance fires.
 *     ED3 / ED4 behind the gate refill energy.
 *  C) G3: GravityTrap gt1 flips gravity; the player rises to the ceiling, walks
 *     it upside down, and drops safely when gravity returns.
 *     Pulse a Receiver (n1/n2) with SHIFT near x 56-60: the pulse lights
 *     n1 and/or n2, their links relay a chain pulse to the sealed receiver n3
 *     behind the gate. Three signals open d2. Walk to the portal.
 */
export default {
  id: '05',
  index: 5,
  name: 'RESONANCE',
  tagline: 'Many echoes. One chain reaction.',
  accent: COLORS.purple,
  echoEnabled: true,
  parTime: 65,
  parDeaths: 3,
  killY: -4.6,
  bounds: { minX: 0, maxX: 67, minY: -5.5, maxY: 14.5 },
  start: { x: 2.2, top: 0 },
  exit: { x: 65.7, top: 0 },
  platforms: [
    { id: 'g0', x: 0, top: 0, w: 10, h: 3, kind: 'solid' },
    { id: 'g1', x: 13, top: 0, w: 12, h: 3, kind: 'solid' },
    { id: 'g2', x: 28, top: 0, w: 20, h: 3, kind: 'solid' },
    { id: 'g3', x: 51, top: 0, w: 16, h: 3, kind: 'solid' },
    // The ceiling runs all the way to the signal gate: while gravity is flipped the
    // player can walk the ceiling, but the gate (top 6.2) closes the 0.7-unit gap,
    // so nobody can drift over the gate or off the right edge of the stage.
    { id: 'ceiling', x: 50.5, top: 9.5, w: 12, h: 2.6, kind: 'metal', accent: COLORS.gold },
  ],
  traps: [{ type: 'gravityTrap', id: 'gt1', x: 51.4, top: 0, w: 4, h: 2.6, warning: 0.5, duration: 2.6, cooldown: 1.6, affectEchoes: false }],
  switches: [
    { id: 's1', x: 29.2, top: 0, w: 2.6, group: 'bridge' },
    { id: 's2', x: 35.6, top: 0, w: 2.6, group: 'bridge' },
  ],
  gates: [
    { id: 'd1', x: 39.6, top: 0, w: 0.9, h: 4.4, mode: 'switch', group: 'bridge', stayOpen: 0.45 },
    { id: 'd2', x: 62.5, top: 0, w: 0.9, h: 6.2, mode: 'signal', gate: 'exit', required: 3 },
  ],
  devices: [
    { id: 'ed1', x: 14.6, top: 0, w: 1.4, h: 1.7, chargeTime: 0.9, cooldown: 2.2, energy: 25 },
    { id: 'ed2', x: 21.6, top: 0, w: 1.4, h: 1.7, chargeTime: 0.9, cooldown: 2.2, energy: 25 },
    { id: 'ed3', x: 41.6, top: 0, w: 1.4, h: 1.7, chargeTime: 0.9, cooldown: 2.2, energy: 25 },
    { id: 'ed4', x: 45.2, top: 0, w: 1.4, h: 1.7, chargeTime: 0.9, cooldown: 2.2, energy: 25 },
  ],
  nodes: [
    { id: 'n1', x: 58.2, y: 2.6, gate: 'exit', links: ['n2'], linkRadius: 4.4 },
    { id: 'n2', x: 60.6, y: 4.6, gate: 'exit', links: ['n3'], linkRadius: 4.4 },
    { id: 'n3', x: 64.0, y: 3.4, gate: 'exit', chainOnly: true },
  ],
  hints: [
    { minX: 0.5, maxX: 12.8, text: 'Stand on a glowing pillar — or leave an echo on it — to charge Resonance energy.' },
    { minX: 13.2, maxX: 25.2, text: 'Charge two pillars in a row for a Resonance chain. SHIFT fires a pulse near a Receiver.' },
    { minX: 28.2, maxX: 38.4, text: 'Both plates need weight: stand on one, press E, then take the other and press E again.' },
    { minX: 51.2, maxX: 61.2, text: 'Build 3 signals: pulse a Receiver and let the chain light the sealed one beyond the gate.' },
  ],
  director: {
    enabled: true,
    cooldown: 3,
    maxEvents: 3,
    events: [
      {
        id: 'energy-mercy',
        note: 'Stuck near the exit challenge without enough energy: the world hands over 25 energy.',
        when: { type: 'timeInArea', area: { minX: 51, maxX: 62 }, seconds: 9 },
        action: { type: 'chargeEnergy', amount: 25 },
      },
      {
        id: 'echo-hint',
        when: { type: 'idleJumps', count: 4, area: { minX: 28, maxX: 39 } },
        action: { type: 'hint', text: 'Press E on one plate. Then take the other and press E again.' },
      },
      {
        id: 'gravity-hint',
        when: { type: 'trapFailures', trap: 'gravityTrap', count: 1 },
        action: { type: 'hint', text: 'Upside down is still safe. Wait for gravity to return, then pulse a Receiver.' },
      },
    ],
  },
};
