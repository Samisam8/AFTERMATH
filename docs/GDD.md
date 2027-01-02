# AFTERMATH – THE WORLD BETRAYS YOU · Game Design Document (v0.3.1 — THE BETRAYAL REDESIGN)

Studio: SAKKA LABS · Version v0.3.1 — THE BETRAYAL REDESIGN

**Reading note.** v0.3.1 follows the v0.4 BETRAYAL EXPANSION build in the repository history. Every mechanism of v0.4 is still in the code (section 4 and section 12 keep the details), but the campaign is now the **six redesigned stages** of section 7 and section 13. The ten old stage layouts in the tables below are history only (`src/world/levels/legacy/`). Sections 1–6 and 8–12 stay valid unless section 13 says otherwise.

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

**Director in the v0.3.1 campaign (hint-only).** The six new stages give the Director **only `hint` actions**. No event in `trust.js` … `betrayal.js` may change a trap timing, arm a trap, reveal a route, activate a platform or give energy, so the Director can never break or soften a scripted deception. The Director is off in 01 TRUST and 02 DOUBT. It has two hint events in each of 03 FALSE PATH (`hint-colour`: 5 s in the dead-end room; `hint-below`: 5 direction reversals on the upper road), 04 MEMORY (`hint-wait`: 3 s on the runway plate; `hint-after-death`: one death past x 18), 05 PARADOX (`hint-echo-zone`: 8 s in the area after door d1; `hint-pacing`: 4 direction reversals at the gap before G2) and 06 BETRAYAL (`hint-violet`: 3 s on the violet plate; `hint-ceiling`: one death past x 44). All v0.4 conditions and gates stay in the code for data files that use them; `?director=0` still turns it off for every stage.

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

## 7. Stages (v0.3.1 — THE BETRAYAL REDESIGN)

Target length 30–90 s for a new player. Par values drive the star rating. All six stages are short, all six can be retried at once, and every combination is introduced before it is used: the echo-only plate (04) comes before the echo-triggered zone (05), and the two-plate echo door (04) comes before the two-plate gate that needs an echo and the player together (06).

| Stage | Par time / deaths | Echo | New idea | Route (short) |
| --- | --- | --- | --- | --- |
| 01 TRUST | 18 s / 0 | off | The honest room: a plate opens the door beside it, a gold ring is the exit | G0 (0–9) → jump the 3-unit gap → G1 (12–20): stand on cyan plate s1 (13–15.4), d1 (x 17, stayOpen 0.7 s) opens → jump the gap 20–23 → G2 (23–38) → exit (34) |
| 02 DOUBT | 32 s / 0 | off | **Decoy exit**: the gold ring at the end of the upper road is a lie | G0 → jump → G1: s1 opens d1 (18.5, 0.7 s) → the gold ring at x 26.2 looks like the exit; touching it moves the player to the basement start (3, −6), no damage → Gb0 → jump → Gb1: s2 opens d2 → real exit (24.5, −6) |
| 03 FALSE PATH | 48 s / 1 | off | A bright dead-end route and a hidden lower route; violet plate, gravity ride, gold ceiling | G0 (0–8) → drop left off the edge to the lower floor (8–29, top −5) → sB (18) opens the purple gate dB (x 37, 9 s grace) → jump into the gravity zone gt1 (25.2, 3.0 s): the orb rises to the gold ceiling (26–38, underside 5.6), run right on the ceiling, gravity returns and drops you in front of the open dB → through dB to G3 (38–46) → exit (42). The short upper road (sA 12 → dA 17.4 → jump to G2 28–37) ends at the closed purple gate; the cyan gate stays open so the room never traps the player |
| 04 MEMORY | 50 s / 1 | **on** | **Echo-only plates** and the **patience rule**: the echo's 4 s hold starts when the recording ends, so wait on the plate before pressing ECHO | G0 → jump → G1: violet plate sE1 (11–13.2) ignores the player → stand on it, press ECHO; the echo walks the recorded path back to the plate and holds it; d1 (15.2, 0.5 s) opens → run through to the runway: violet plate sE2 (19.5–21.9) → wait on it (about 2.5 s in the bot run), press ECHO → the echo re-walks the runway and holds sE2; d2 (x 80, 0.3 s) opens → run 60 units, through d2, jump the gap 82–85 → G2 (85–97) → exit (92.5). Pressing ECHO at once fails: d2 closes about 0.9 s before the player arrives |
| 05 PARADOX | 45 s / 1 | **on** | **Echo-triggered gravity zone** near the start latches a far gate open | Walk through the echo-only zone gtE (4.5–7.5, violet ECHO label): nothing happens. Jump to G1, s1 opens d1 (18.4, 0.7 s), run to x ~23 and press ECHO: your echo replays your walk, walks into gtE, gravity flips (2.0 s) and the far trigger gate d2 (60.5, orange) opens for good. Gravity restores, you land on G1, jump the gap 56–59 to G2 (59–70), run through the already open d2 → exit (66) |
| 06 BETRAYAL | 70 s / 3 | **on** | One gate, two plates, one of them echo-only; two false floors; a gravity ride that opens the last gate; a floor that cracks under your landing | G0 → jump → G1 (10.5–30): violet plate sE1 (11–13.2) + cyan plate sP1 (21.5–23.9) share group `g1` with d1 (25.2, 1.2 s) — all plates of the group must be held → press ECHO on the violet plate, run to the cyan plate; when the echo arrives d1 opens; run through → jump the pit 30–33 → f1 (33–36.5, 0.85 s) → f2 (36.5–40, 0.8 s) → G2b (40–44) → jump to G3 (46.5–52.5) → wait in gt1 (47.5–50.5, 2.8 s): gravity flips, d2 (79) opens with it; run right on the ceiling (46–71), gravity restores, land ahead (over the pit 52.5–62 and on G4 62–84) → f3 (66–74, 1.35 s, wide enough for a running player) → d2 is already open → exit (82.5) |

Layout numbers live in `src/world/levels/{trust,doubt,falsepath,memory,paradox,betrayal}.js` (left edge `x`, surface `top`, width `w`, thickness `h`; y grows upward). Every jump was checked against the movement envelope (full jump ≈ 5.1 u long, +2.59 u high; double jump adds ≈ 2.05 u). Gates use `h ≥ 6.0` so a double jump cannot clear them. The FALSE PATH ceiling starts above the gate column and a solid **lintel** (x 37, 5.0–12.0) closes the column above the open gate, so a ceiling rider cannot float past the exit alcove.

### 7.1 Legacy table (v0.4 ten-stage campaign, kept for history only)

These ten stages are audited in `docs/TESTING.md` §32 and are kept in `src/world/levels/legacy/`. They are **not** loaded by the game.

| Stage | Par time | Par deaths | Old idea |
| --- | --- | --- | --- |
| 01 AWAKENING | 22 s | 0 | move, jump, double jump, one-way soft platforms |
| 02 FIRST BETRAYAL | 26 s | 1 | FakeFloor bridge, warnings, hidden stone |
| 03 THE ECHO | 28 s | 1 | echo holds a pressure plate for a locked door |
| 04 FALSE PATH | 38 s | 2 | MovingWall, PhantomPlatform, dormant FakeFloor |
| 05 RESONANCE | 65 s | 3 | pillars, linked plates, gravity flip, Receiver chain |
| 06 COLLAPSE | 24 s | 1 | collapsing floors with different fuses |
| 07 THE WALL | 32 s | 2 | telegraphs, a blocker wall and a pop wall |
| 08 PHANTOM | 30 s | 2 | periodic, contact and proximity phantoms |
| 09 GRAVITY | 36 s | 2 | zone, proximity and director-armed gravity plates |
| 10 BETRAYAL | 60 s | 4 | all four trap types plus the Echo |

## 8. Scoring, stars, results

- Score events (multiplied by the current Resonance multiplier): plate pressed +50, pillar charged +25, gate opened +75, Receiver lit +100.
- Completion bonuses (never multiplied): +250 for finishing, +100 per star, +150 for 0 deaths.
- Stars: 1 for reaching the portal; 2 for being fast (time ≤ par time) **or** clean (deaths ≤ par deaths); 3 for both.
- The results screen shows score, time, deaths, best combo with its tier name, the three stars and NEW BEST markers; the last stage adds a short finale line.
- The save keeps the best score, best time, best stars, fewest deaths and best combo per stage, and unlocks the next stage on the first clear.

## 9. UI flows

- **Main menu:** logo, tagline, studio line, PLAY (continues at the highest unlocked stage), LEVELS, SETTINGS, control reminder.
- **Levels (v0.3.1):** six cards with number, name, tagline, stars and best score/time; locked cards shake and do nothing.
- **Settings:** SOUND, VOLUME slider, SCREEN SHAKE, PARTICLES, RESET PROGRESS (two-step confirm) and a storage note. The same panel is embedded in the pause menu.
- **HUD:** stage chip, score chip with combo badge (for example TRIPLE x3), echo pips and recorder meter with a pulsing REC dot (LOCKED when the stage has no echoes), Resonance energy bar with the 50 % pulse mark, timer, pause button, context hint line, tutorial card on stages that define one, and a transient toast line (ECHO 1 IS REPLAYING, ECHO 1 HOLDS THE PLATE, LINKED SWITCHES, DOOR OPEN, GRAVITY INVERTED …). Below 720 px logical width the recorder meter and label are dropped so the bar always fits; below 1100 px the stage name and timer are hidden.
- **Pause:** RESUME, RESTART STAGE, LEVELS, MAIN MENU, live settings, mini stats.
- **Death screen:** BETRAYED, the death reason, death count, RETRY (`R` / `Enter`) and MAIN MENU.
- **Results:** stars, four cells, NEXT STAGE (hidden after stage 06, which shows the finale line `ALL SIX STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.`), REPLAY, LEVELS, MAIN MENU.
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

## 12. Betrayal Expansion design notes (v0.4 build in repository history — mechanisms kept, campaign replaced in v0.3.1)

- **Teaching order.** Each new mechanic gets its own short stage that introduces it alone, then a finale that combines them: 06 Collapsing Floor → 07 Betrayal Wall → 08 Phantom Platform → 09 Gravity Betrayal → 10 all four + the Echo. Stages 06 and 08 have no Director events; 07 and 09 have small, gentle sets; 10 has the full set capped at three events.
- **Read, then react.** Every dangerous moment has a warning in three channels where possible: shape/colour animation in the world, sound, and HUD text (area hints, toasts). Nothing in the new stages kills without at least a 0.45 s visible and audible telegraph.
- **No dead ends.** Blocker walls only close the way back; pop walls always sink back; phantom platforms always return; collapsing floors respawn; gravity zones always restore. A player who hesitates is delayed, not stuck.
- **Echo in the finale.** Stage 10 uses the existing echo-plate-door loop from stage 03 as the mid-level gate, so the finale needs the Echo as well as trap reading.
- **Replay value.** Every new stage is short (par times 24–60 s), has 3-star scoring on time and deaths, and the bot clears each in 7–15 s on a clean run.
- **Mobile performance.** No new per-frame allocations in the hot path: the new trap state machines are plain fields; telegraph and discovery visuals reuse the geometry created in each trap's constructor; floor embers use the existing pooled particle system.


## 13. v0.3.1 — THE BETRAYAL REDESIGN design notes

**Why the campaign was redesigned.** The v0.4 audit (see `docs/TESTING.md` §32) ran a scripted bot on all ten old stages: every stage was cleared with **0 deaths and 3 stars in 5.7–22.1 s**, first try, console clean. The stages were readable, fair and well tuned, but a fixed input script solved them: the puzzles were "wait, then move", not "understand, then choose". The redesign keeps everything that works and changes what the player has to think about.

**The six-stage arc.**

1. **TRUST** teaches the language: a plate opens the door beside it, a gold ring is the exit, the floor is solid. Nothing lies here, so the player starts with a rule set they trust.
2. **DOUBT** breaks exactly one rule: the exit ring at the end of the upper road is a decoy. It does not kill; it moves the player to the basement, where the real exit waits behind a second plate and door. The lesson is "the obvious exit can lie".
3. **FALSE PATH** misleads reasoning rather than reflexes. The upper road is short and bright, and it is a dead end. The lower floor is not marked, the violet plate is at the far side, the gravity zone flips the orb onto the gold ceiling and the ceiling ride ends in front of a gate which only the violet plate opened. The cyan gate stays open after it is pressed so the empty room can never soft-lock a player.
4. **MEMORY** makes the Echo strategic. The violet plate ignores the player; only an echo presses it. The second room adds the **patience rule**: an echo holds a plate for 4 s after the recording ends, so standing on the plate before pressing ECHO makes the hold longer. Pressing ECHO at once closes the gate about 0.9 s before the player reaches it; waiting about 2.5 s gives about 1.6 s of margin.
5. **PARADOX** makes an earlier action change a later puzzle. The echo-triggered gravity zone near the start cannot be woken by the player. When the echo replays the walk into it, gravity flips once (2 s) and the far trigger gate opens and latches. The player meets the consequence about 35 units later.
6. **BETRAYAL** combines them: an echo-only plate and a player plate on the same gate, two false floors, a gravity ride that opens the last gate, a hiding floor (f3) under the landing zone and a door that is already open when the player arrives. It uses the Echo as a thinking tool, not as a key.

**Deception mechanics added in v0.3.1.**

| Mechanic | Module / option | Player-visible tell | Fairness |
| --- | --- | --- | --- |
| Decoy exit | `world/DecoyExit.js`; level data `decoys[]` (`id, x, top, to: {x, top}`) | Gold ring identical to the portal, except a thin red hairline flickers inside it now and then; touching it shows the red toast **THE EXIT WAS A LIE** | Never damages: it teleports the player onto a safe floor and disappears (one-shot) |
| Echo-only plate | `Switch` field `onlyEcho: true`, `color` (violet), violet **ECHO** label sprite | Violet pad with an ECHO label; it does nothing when the player stands on it | The tutorial card, the hint line and the label say clearly that only an echo presses it |
| Trigger gate | `Gate` `mode: 'trigger'`, `source: <trap id>`, latched | Orange slab and an orange frame; opens once its source has fired | Once open it stays open for the rest of the attempt |
| Echo-triggered gravity zone | `GravityTrap` `trigger: 'echo'`, `firedOnce`; violet **ECHO** label | Violet zone with an ECHO label; the real player walks through with no effect | Fires once and restores gravity safely; it never kills |

**Echo puzzles in v0.3.1 (three stages need the Echo).**

- **04 MEMORY, room 1:** an echo-only plate before a normal gate. The recording starts at the stage start, so the echo walks from the start to the plate and holds it for 4 s; the player runs through the open gate. The echo fades, the plate releases and the gate closes again, which shows the rule before the runway.
- **04 MEMORY, runway:** the same rule at 60 units of running distance. An immediate ECHO press fails (the hold ends about 0.9 s before arrival); waiting on the plate before pressing extends the recorded hold by exactly that wait. The bot waited 2.5 s, the echo arrived 3.05 s after the press, and d2 was still open 7.95 s after the press when the player reached it.
- **05 PARADOX:** the echo must be recorded walking **through** the echo-only zone. The zone's ECHO label and the hint line tell the player it answers an echo only. The echo walks through, gravity flips, the far gate latches open. Walking through the zone yourself does nothing.
- **06 BETRAYAL:** two plates in group `g1` must be held at the same time; sE1 is echo-only and sP1 is a normal plate. The echo stands on the violet plate, the player stands on the cyan plate, and d1 opens. The player then leaves the plate and runs through before the echo fades (stayOpen 1.2 s). A player who never uses the Echo is blocked at d1 (verified, §34 G7).

**Director policy.** In the new campaign the Director is hint-only and off in 01–02. This keeps the designed deception unchanged by the helper system: no timing change, no armed trap, no revealed route. The hints repeat rules the stage already shows (the patience rule in MEMORY, the colour rule in FALSE PATH, the echo rule in PARADOX) and fire at most a few times per attempt.

**Save and progression.** `SAVE_VERSION = 2`, `TOTAL_STAGES = 6`. v0 and v1 saves keep their settings and reset progress to stage 1, because ten-stage progress does not map onto six stages. `unlocked` is 1..6.

**Fair retries.** Every death has a reason line, `R` / `Enter` / RETRY restarts the attempt at once with the same timer and score; RESTART STAGE from pause gives a fresh run. Deaths in the new stages come only from falling into the void (02, 03, 04, 06) or standing on a collapsing floor when it gives way (06, f1–f3).
