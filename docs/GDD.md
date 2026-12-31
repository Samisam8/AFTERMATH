# AFTERMATH – THE WORLD BETRAYS YOU · Game Design Document (Prototype 0.4 — BETRAYAL EXPANSION)

Studio: SAKKA LABS · Version 0.4.0 · v0.3 design sections stay as history and still apply unless a 0.4 section says otherwise.

## 1. Vision and pillars

1. **ECHO** — your past becomes part of the level. A recording of your own movement is replayed by a real, visible object that presses plates and charges pillars.
2. **BETRAYAL** — the world is deceptive but always readable. Every trap warns before it hurts, and every death has a reason line.
3. **RESONANCE** — echoes and world objects chain together. Linking receivers, plates and pillars builds a combo multiplier for score.

Design rules that hold everywhere:

- Easy to understand, hard to master, surprising but fair.
- Fast retries: death → one key or one tap → back at the start of the stage with the same score and timer.
- A death must always be explainable: trap warnings are visible and timed, falling into the void is the only "silent" death.
- **Always landscape (v0.3).** The game always shows a landscape picture. In native landscape the app fills the screen. On a phone held upright the whole interface is rotated 90° clockwise as a virtual landscape and the game keeps running: no warning screen, no pause, no hidden controls. Desktop windows that are taller than wide get the same virtual landscape.
- Multipliers change score only. There is no gambling, no betting and no real-money mechanic.

## 2. Player and movement

The player is a glowing orb with a core marker that shows the facing direction.

| Value | Number | Meaning |
| --- | --- | --- |
| Body | 0.68 × 0.84 units | collision box (half width 0.34, half height 0.42) |
| Max run speed | 7.4 u/s | ground and air |
| Ground accel / decel | 95 / 120 u/s² | no excessive sliding |
| Air accel / decel | 58 / 26 u/s² | limited air control |
| Gravity | 40 u/s² | falling uses ×1.18 (47.2) |
| Max fall speed | 23 u/s | terminal velocity |
| Jump velocity | 14.4 u/s | rise ≈ 2.59 u, flat full jump ≈ 5.1 u long |
| Double jump velocity | 12.8 u/s | adds ≈ 2.05 u; one fresh double jump per airtime |
| Jump cut | 0.45 | releasing the jump button while rising keeps 45 % of upward speed |
| Coyote time | 0.10 s | jump still allowed just after leaving a ledge |
| Jump buffer | 0.12 s | a jump pressed just before landing fires on landing |
| Fixed step | 1/120 s | logic is frame-rate independent |

A full running jump clears a 4-unit gap. Thin **soft** platforms in stage 01 are one-way: the player jumps up through them from below and lands on top.

## 3. Echo system

- **Recorder.** Always recording while playing (and the stage allows echoes) at 30 samples per second. Each sample stores position, rotation, velocity, grounded state, jumps used and a jump counter, plus interaction events (jump, double jump, land) with timestamps. Recording starts at stage start, at a respawn, and right after an echo is created. Maximum length 12 s; recordings shorter than 0.3 s are refused with a hint.
- **Create.** `E` / `Q` / touch ECHO deposits the current recording as an echo and starts a new recording. Creating an echo gives +10 Resonance energy.
- **Replay.** The echo replays the stored samples by time (linear interpolation between samples, no physics re-simulation, so it never drifts). After the last sample it **holds its final pose for 4.0 s** (`ECHO_HOLD_TIME`), then fades out. Holding on a plate keeps the plate pressed; holding on a pillar keeps charging it.
- **Limit and colours.** At most 3 live echoes. A fourth echo evicts the oldest. Colours are reassigned by order after every change: Echo 1 cyan, Echo 2 purple, Echo 3 orange.
- **What echoes do.** Echo bodies overlap switch zones, energy pillar zones and Resonance echo–echo checks. Echoes are not physical: they do not block or push the player, and gravity traps do not change their path (an optional flag can put them to sleep).
- **Reset.** Respawn, restart, stage change and returning to the menu remove every echo.

### 3.1 Reading the echo system on screen (v0.3)

- **Recording.** While the recorder runs, the player orb is wrapped in two white arcs and a dot that orbit it, a red **REC** sign floats above the orb, and the HUD ECHO chip shows a pulsing red dot with the label REC. When the recorder is full the label turns orange and blinks FULL. Stages without echoes show LOCKED.
- **Replay.** An echo is a hollow, translucent bubble in its echo colour (cyan, purple, orange) with a white play triangle in the centre, a small time bar underneath and a numbered tag (`1`, `2`, `3`) above it in the echo colour. The bar is full while the echo replays its timeline and drains during the 4 s hold. The player is a solid orb with a white core and an eye marker, so the two never look alike.
- **Echo interaction.** When an echo activates the world, the world answers in the echo colour: the plate or pillar turns to the echo's colour, a white ring pops at the object, the echo flashes with a ring and particles, a two-note chime plays (pitched per echo) and the HUD toast names the echo ("ECHO 1 HOLDS THE PLATE", "ECHO 2 CHARGES THE PILLAR"). While an echo holds a plate, the plate blinks brighter and pulses a ring and a few particles in the echo colour every 0.55 s, so it is clear the plate is being held from elsewhere. When an echo finishes it vanishes with a particle poof and a ring in its colour. Events: `switch:changed` (`byEcho`, `echoIndex`), `device:charged` (`byEcho`, `echoIndex`), `echo:interact` (`kind`, `id`, `echoIndex`).
- **Stage 03 tutorial.** A card on the left ("HOW TO ECHO", n / 4, progress dots, one small pictogram per step) shows short steps that advance from real game state:
  1. *Stand on the glowing plate.* — pictogram: orb → plate (player overlaps the plate zone)
  2. *Press ECHO. Your echo repeats your walk.* — pictogram: orb → ECHO (an echo overlaps the plate) — while waiting, the HUD ECHO chip and the touch ECHO button pulse purple.
  3. *Your echo holds the plate. The door is open.* — pictogram: echo → plate + door (a gate is open)
  4. *Run through the door!* — pictogram: orb → door → portal (player is near the exit portal)
  When all steps are done the card shows *Solved. The echo did the waiting. You did the running.* with an orb → portal pictogram, a soft rising chime plays and the card fades out. The stage also keeps short area hints at the bottom.

## 4. Traps (four modules, extended in 0.4 — BETRAYAL EXPANSION)

The four trap modules from 0.1 are reused, not duplicated. Every 0.4 field is optional, so the 0.1–0.3 stage data keeps working unchanged.

| Trap (module) | Behaviour in 0.4 | Readability | Fairness rule |
| --- | --- | --- | --- |
| **Collapsing Floor** (`FakeFloor`) | Solid until the player stands on it, warns for `delay` seconds, collapses (non-solid), respawns after `respawn` seconds (`respawn: false` keeps it gone until a retry). Kills only if the player is still standing on it when it gives way. Dormant floors stay solid until the Director arms them. | Orange strip breathes; during the warning it turns into a fast red blink, the slab shakes, cracks grow across it and small embers fall from the edges. | Warning is at least 0.25 s; shipped fuses are 0.65–1.0 s. A full run (7.4 u/s) crosses a 4.5-unit floor in ~0.65 s, so a running player always makes it and only a stop is punished. |
| **Betrayal Wall** (`MovingWall`) | Three roles from one module: **patrol** (v0.1 sweep with a pause at each end, pushes along its motion then sideways, crushes only if both are blocked); **blocker** (`oneShot: true`, `hold` omitted = stays): parked until triggered, then rises to close a path, e.g. the gap behind the player; **pop wall** (`hold: 2.0`): rises ahead, holds, then sinks back and stays parked (`singleUse`). One-shot walls trigger from a player x-line, proximity or the Director; every activation has a telegraph (`telegraph`, default 0.45 s). | Red outline, orange chevrons in the travel direction. During the telegraph the outline and chevrons flash amber/red and the slab shakes. A thin orange rail marks the complete travel path of every one-shot wall, so the player can see where it comes from before it moves. | A one-shot wall never moves during its telegraph. Blockers are placed where progress does not depend on them; pop walls return, so nothing can soft-lock. A wall that catches the player lifts or pushes them instead of killing. |
| **Phantom Platform** (`PhantomPlatform`) | `periodic` (solid `solid` s, blink, `ghost` s), `stand`/`contact` (flickers `delay` s after the player stands on it, then `ghost` s), and new `proximity` (warns and fades when the player comes within `range` units of its edge, returns solid, re-arms after `rearm` s while the player is still close, or at once after the player leaves). | Purple; orange blink before it fades; dashed ticks while intangible. After the first warning the platform is `discovered` and keeps a faint dashed tick pattern and warmer strip even while solid, as a memory aid for the rest of the attempt. | Collision state always matches the visual state (`body.solid = state !== 'ghost'`). It never returns while the player overlaps it. |
| **Gravity Betrayal** (`GravityTrap`) | Reversal zone standing on the floor (`top` = floor, `h` = height up). Activation `zone` (overlap), `proximity` (within `radius` of the zone, default 3.2), or `director` (inert until the Director arms it, then contact triggers it once). Optional `echoTrigger` lets an echo body start the flip. Sequence: warning -> `duration` s of reversed gravity (jumps go to the ceiling, fresh double jump) -> restore -> cooldown. | Orange zone tint with drifting up arrows; fast blink in the warning; purple while active; HUD toast GRAVITY INVERTED / GRAVITY RESTORED; ring and particle burst on each flip. | Restoring gravity never kills; ceilings and floors in stages 09 and 10 are sized so a fast ceiling run lands safely. A zone triggers only while gravity is normal and re-arms only after the player leaves it (never for `director` zones). |

### 4.1 Trap audio and screen feedback (0.4)

- FakeFloor warning: dry crack + low creak (noise hit and square blips); collapse: heavy crumble.
- MovingWall telegraph: low servo rumble; when it fires: heavy thud.
- PhantomPlatform warning: airy falling shimmer; fade: soft whoosh.
- GravityTrap keeps its three rising blips and up/down sweep.
- Screen shake: `trap:triggered` shakes harder for fake floors and walls (0.30 / 0.34 s); a wall telegraph adds a small camera zoom punch (0.008).
- Sound settings, volume, vibration-free feedback and the 0.1–0.3 traps are unchanged.

## 5. Resonance

- **Energy** 0–100. Sources: energy pillar completed +25 (or the pillar's `energy`), echo created +10, two linked plates pressed together +10, two echoes intersect +8, Director `chargeEnergy` +25.
- **Pulse.** `Shift` / touch RESO spends 50 energy and fires a ring of radius 7.0 from the player (0.6 s). The ring grows with an ease-out curve and lights every Receiver it reaches.
- **Combo.** Every lit Receiver increases the combo by 1 and scores `100 × multiplier`. Echo intersection, linked switch group and a two-pillar sequence also add +1 each. The combo falls back to 0 when 4 s pass without a new step. Tiers: 1 → x1, 2 → **DOUBLE x2**, 3 → **TRIPLE x3**, 4 → **MEGA x5**, 5+ → **ULTRA x8**.
- **Chain reactions.** A lit Receiver relays its own smaller pulse (0.42 s, radius `linkRadius`) to the Receivers listed in its `links`. A pulse only lights each node once per chain, so link loops end harmlessly. A `chainOnly` Receiver ("sealed") ignores player, switch and device pulses and answers only chain pulses.
- **Signal gates** open when `required` Receivers tagged with the gate name are active, and stay open for the rest of the attempt. **Switch gates** open while every plate in their group is pressed, with a short grace period (`stayOpen` + 0.12 s plate linger) to hide the hand-over between player and echo.

## 6. Troll Director

A rule-based watcher. It observes: jumps in place, pacing (reversing direction repeatedly in one area), echoes created, echo switch presses, deaths and trap failures, time spent in an area, and (0.4) **trap avoidance**: being close to a trap while it is warning and then moving away alive counts as one dodge (`trapAvoids`, also per trap type). For each stage it can only fire the events listed in that stage's data, in data order, with a cooldown, a cap (`maxEvents`) and no repetition of the same trick within one attempt. In 0.4 the same surprise is also not repeated on the very next attempt (`repeatGap`, default 1: an event that fired on attempt N is skipped on attempts N+1..N+repeatGap and allowed again after that), and an event may limit itself to a range of attempts with `attemptMin` / `attemptMax`.

Actions available to the stage data: `hint`, `revealRoute` (hidden platform), `activatePlatform` (dormant moving platform or one-shot wall), `changePlatformTiming` (trap or moving platform, id or list of ids), `armTrap` (arm a dormant trap or one-shot wall), `chargeEnergy`.

Fairness gates in code: never fires while dead, never during cooldown, `armTrap` is refused while the player is airborne, within a 1.6-unit margin of the trap, or while the trap is not resting (`solid` / `idle`); `activatePlatform` on a trap needs the player on the ground and at least 2.0 units away; `chargeEnergy` only when energy ≤ 45; `revealRoute` only for a hidden platform; `changePlatformTiming` only for a real timing target. Every trap still warns before it can hurt the player, so no Director action can create an unavoidable death. Deaths and trap failures carry over between attempts of the same stage run, so mercy events can trigger; everything else (including avoidance counts, pacing and area timers) resets on each respawn.

Disable / limit controls for tutorial and testing levels: a stage with no `director` block or `director: { enabled: false }` has no Director (stages 01, 06, 08); `?director=0` on the URL turns the Director off for every stage; `aftermath.director.setDisabled(true)` does the same from code.

Events shipped (0.1–0.3):

| Stage | Event | Trigger | Action |
| --- | --- | --- | --- |
| 02 | `mercy-fake` | 2 fake-floor failures | +0.25 s warning on f1–f5 |
| 02 | `reveal-hidden` | 3.2 s in area 10–22 | reveal hidden stepping stone |
| 02 | `hint-rhythm` | 3 idle jumps in 22–30 | hint |
| 03 | `echo-hint` | 6 s in area 14–24 | hint |
| 03 | `jump-hint` | 4 idle jumps anywhere | hint |
| 04 | `mercy-wall` | 2 moving-wall failures | mw1 period × 1.3 |
| 04 | `mercy-phantom` | 5 s in area 20–30 | pp2 solid phase +0.35 s |
| 04 | `arm-floor` | 3 idle jumps in 31–37 | arm dormant fake floor f1 |
| 04 | `hint-wall` | 4 direction reversals in 13–20 | hint |
| 05 | `energy-mercy` | 9 s in area 51–62 with energy ≤ 45 | +25 energy |
| 05 | `echo-hint` | 4 idle jumps in 28–39 | hint |
| 05 | `gravity-hint` | 1 gravity-trap failure | hint |

Events shipped in 0.4:

| Stage | Event | Trigger | Action |
| --- | --- | --- | --- |
| 07 | `mercy-wall` | 2 moving-wall failures | mw1 period × 1.3 |
| 07 | `hint-wall` | 4 direction reversals in 13–24 | hint |
| 07 | `hint-ambush` | 2 moving-wall dodges | hint |
| 09 | `arm-gravity` | 3 idle jumps in 13–34 | arm the sleeper gravity plate gt3 |
| 10 | `mercy-collapse` | 2 fake-floor failures | +0.2 s fuse on f1–f3 |
| 10 | `hint-echo` | 2 idle jumps in 18–26.4 | hint |
| 10 | `hint-gravity` | 1 gravity-trap failure | hint |
| 10 | `hint-phantom` | 1 phantom-platform dodge | hint |

## 7. Stages

Target length 30–90 s for a new player. Par values drive the star rating.

| Stage | Par time | Par deaths | New idea | Route (short) |
| --- | --- | --- | --- | --- |
| 01 AWAKENING | 22 s | 0 | move, jump, double jump, one-way soft platforms | G0 → gap → G1 → jump up through P1 (top 2) → double jump to P2 (top 5) → P3 → P4 (top 4) → G3 → portal |
| 02 FIRST BETRAYAL | 26 s | 1 | FakeFloor bridge, warnings, hidden stone | jump f1, land on f2, jump over f3 → G1 → jump to f4, run onto G2 → full jump over f5 → G3 → portal |
| 03 THE ECHO | 28 s | 1 | echo holds a pressure plate for a locked door | jump to G1 → stand on plate s1 → press E → run to the closed door d1 → echo arrives and holds s1 → door opens → portal |
| 04 FALSE PATH | 38 s | 2 | MovingWall, PhantomPlatform, dormant FakeFloor | wait for mw1 to rise → cross → pp1 (vanishes 0.5 s after landing: keep moving) → pp2 (periodic, run it in rhythm) → G2 → f1 (dormant unless armed) → wait for mw2 → portal |
| 05 RESONANCE | 65 s | 3 | pillars, linked plates, gravity flip, Receiver chain | charge ED1 + ED2 (releases a sequence pulse and fills energy to 50) → press E on s1, press E on s2 → linked plates open d1 and add combo → ED3, ED4 → jump into the gravity zone, walk the ceiling to the gate, fall when gravity returns → pulse near x 60: n1 and n2 light, n2 relays to the sealed n3 → 3 signals open d2 → portal |
| 06 COLLAPSE | 24 s | 1 | collapsing floors with different fuses | run f1 (1.0 s) → f2 (0.75 s) → G1 → f3 (0.65 s) → f4 (0.9 s) → G2 → f5 (0.85 s) → G3 → portal. Keep running; a fallen floor returns after ~1.7 s |
| 07 THE WALL | 32 s | 2 | telegraphs, a blocker wall and a pop wall | wait for mw1 (patrol) to rise → jump to G2 → at x 29.5 two walls wake up: mw2 closes the gap behind you for good, mw3 pops up ahead (0.6 s telegraph, 0.9 s rise, 2.0 s hold, sinks back) → jump the last gap → portal |
| 08 PHANTOM | 30 s | 2 | periodic, contact and proximity phantoms | let pp1 (periodic 2.8 / 1.0 s) reach a fresh solid phase and run it → jump to G2 → run over pp2 (contact, 0.9 s fuse) without stopping → stop before pp3 (proximity, range 3): it warns, fades, returns; cross in the 1.6 s solid + 0.6 s warning window → portal |
| 09 GRAVITY | 36 s | 2 | zone, proximity and director-armed gravity plates | step into gt1: warning, rise, walk the ceiling, fall back safe → jump to G2 → gt2 starts when you get close: ride the ceiling and land → portal. Three idle jumps on G1 make the Director arm the sleeper plate gt3 |
| 10 BETRAYAL | 60 s | 4 | all four trap types plus the Echo | f1, f2 (keep running) → stand on plate s1, press E, run to closed gate d1 → the echo holds s1 and the door opens → wait for pp1's fresh solid phase, cross, jump the gap → G2a → f3 → G2b → jump to G3 → gt1 flips gravity, ride the ceiling and land by the portal (x 61) |

Layout numbers live in `src/world/levels/stage0*.js` (left edge `x`, surface `top`, width `w`, thickness `h`; y grows upward). Every jump was checked against the movement envelope above (full jump ≈ 5.1 u long, +2.59 u high; double jump adds ≈ 2.05 u; a 1.0 u drop extends the jump to ≈ 5.5 u).

## 8. Scoring, stars, results

- Score events (multiplied by the current Resonance multiplier): plate pressed +50, pillar charged +25, gate opened +75, Receiver lit +100.
- Completion bonuses (never multiplied): +250 for finishing, +100 per star, +150 for 0 deaths.
- Stars: 1 for reaching the portal; 2 for being fast (time ≤ par time) **or** clean (deaths ≤ par deaths); 3 for both.
- The results screen shows score, time, deaths, best combo with its tier name, the three stars and NEW BEST markers; the last stage adds a short finale line.
- The save keeps the best score, best time, best stars, fewest deaths and best combo per stage, and unlocks the next stage on the first clear.

## 9. UI flows

- **Main menu:** logo, tagline, studio line, PLAY (continues at the highest unlocked stage), LEVELS, SETTINGS, control reminder.
- **Levels:** ten cards with number, name, tagline, stars and best score/time; locked cards shake and do nothing.
- **Settings:** SOUND, VOLUME slider, SCREEN SHAKE, PARTICLES, RESET PROGRESS (two-step confirm) and a storage note. The same panel is embedded in the pause menu.
- **HUD:** stage chip, score chip with combo badge (for example TRIPLE x3), echo pips and recorder meter with a pulsing REC dot (LOCKED when the stage has no echoes), Resonance energy bar with the 50 % pulse mark, timer, pause button, context hint line, tutorial card on stages that define one, and a transient toast line (ECHO 1 IS REPLAYING, ECHO 1 HOLDS THE PLATE, LINKED SWITCHES, DOOR OPEN, GRAVITY INVERTED …). Below 720 px logical width the recorder meter and label are dropped so the bar always fits; below 1100 px the stage name and timer are hidden.
- **Pause:** RESUME, RESTART STAGE, LEVELS, MAIN MENU, live settings, mini stats.
- **Death screen:** BETRAYED, the death reason, death count, RETRY (`R` / `Enter`) and MAIN MENU.
- **Results:** stars, four cells, NEXT STAGE (hidden after stage 10, which shows the finale line), REPLAY, LEVELS, MAIN MENU.
- **Virtual landscape (v0.3):** there is no warning overlay. In portrait the whole interface is rotated 90° clockwise and fills the screen; the top of the game sits at the right edge of the phone, so the player turns the phone counter-clockwise to read it upright. Menus, HUD, tutorial and touch controls are all inside the rotated area.

## 10. Art direction and audio

- Neon geometric minimalism. Background `#080B16`, cyan `#27E5FF`, purple `#A855F7`, orange `#FF9F43`, danger red `#FF465D`, reward gold `#FFD166`.
- Rounded neon-outline slabs for platforms, parallax grid and drifting dust in the background, additive glow rings for pulses, particles for jumps, landings, trap events and pulses.
- Typography is system fonts only (no downloaded fonts). No emoji in the interface; icons are CSS/SVG shapes; the in-world REC and echo number labels are small canvas-drawn sprites.
- Sound is fully procedural (oscillators and filtered noise): jump, double jump, land, echo create/end, plate, pillar, gate, pulse, Receiver hit, fake-floor warning (crack + creak) and collapse (crumble), wall telegraph (servo rumble) and firewall trigger (thud), phantom warning (falling shimmer) and fade (whoosh), gravity warning and flip, death, completion, tutorial-done chime, UI clicks. Audio starts only after the first key press or tap. SOUND toggles all effects; VOLUME is the master gain.

## 11. Accessibility and mobile

- Keyboard and touch share one input layer, so both paths use the same gameplay code.
- **Virtual landscape (v0.3).** The game always plays in landscape. On a physically portrait phone the interface is rotated 90° clockwise and covers the full screen; the game never pauses for orientation. Layout uses container queries on the rotated app box, so spacing and HUD breakpoints depend on the logical landscape size, not the physical viewport.
- **Orientation lock (optional).** On touch devices the first gesture asks for fullscreen and calls `screen.orientation.lock('landscape')` when the API exists. The result is never assumed: refused or unsupported locks simply leave the game in virtual landscape. Desktop keyboard play never requests fullscreen.
- **Touch layout (landscape logical box).** LEFT / RIGHT bottom-left (60–76 px). Right cluster: RESO (orange, 58–68 px, raised 18–28 px), ECHO (purple, play icon, 62–76 px), JUMP (gold, largest, 78–96 px, right edge). Sizes step down at ≤ 470 px height and at ≤ 600 px width. Clusters never overlap at 568 × 320 or wider; every target is at least 54 px. The same layout is used in native and virtual landscape.
- Every touch button uses pointer events with per-pointer tracking (multi-touch safe) and `touch-action: none`; `touchmove` and `gesturestart` are prevented while playing, so the page does not scroll or zoom.
- Screen shake and particles can be turned off; audio can be muted completely.
- Reduced-motion preferences are respected where the CSS supports them (short transitions, no large camera moves on menu screens).

## 12. Betrayal Expansion design notes (v0.4)

- **Teaching order.** Each new mechanic gets its own short stage that introduces it alone, then a finale that combines them: 06 Collapsing Floor → 07 Betrayal Wall → 08 Phantom Platform → 09 Gravity Betrayal → 10 all four + the Echo. Stages 06 and 08 have no Director events; 07 and 09 have small, gentle sets; 10 has the full set capped at three events.
- **Read, then react.** Every dangerous moment has a warning in three channels where possible: shape/colour animation in the world, sound, and HUD text (area hints, toasts). Nothing in the new stages kills without at least a 0.45 s visible and audible telegraph.
- **No dead ends.** Blocker walls only close the way back; pop walls always sink back; phantom platforms always return; collapsing floors respawn; gravity zones always restore. A player who hesitates is delayed, not stuck.
- **Echo in the finale.** Stage 10 uses the existing echo-plate-door loop from stage 03 as the mid-level gate, so the finale needs the Echo as well as trap reading.
- **Replay value.** Every new stage is short (par times 24–60 s), has 3-star scoring on time and deaths, and the bot clears each in 7–15 s on a clean run.
- **Mobile performance.** No new per-frame allocations in the hot path: the new trap state machines are plain fields; telegraph and discovery visuals reuse the geometry created in each trap's constructor; floor embers use the existing pooled particle system.
