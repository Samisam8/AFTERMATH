# AFTERMATH – THE WORLD BETRAYS YOU · Roadmap

## Prototype 0.4 — delivered (BETRAYAL EXPANSION)

- **Version 0.4.0.** No rebuild, no new dependency, no change to movement numbers, physics, echo timeline, Resonance, virtual landscape or the five original stage layouts. The existing trap modules were extended; no trap module was duplicated.
- **Collapsing floor (`FakeFloor`).** Configurable fuse (`delay`), collapse, respawn option (`respawn: false` keeps it gone), growing cracks, falling embers, distinct crack/creak warning and crumble trigger sounds. A floor that falls while the player is elsewhere still kills nobody.
- **Betrayal wall (`MovingWall`).** Patrol walls unchanged, plus one-shot walls with a telegraph (amber/red flash, shake, warning sound, travel rail), a line/proximity/director trigger, a permanent `hold` (blocker) or a finite `hold` (pop wall that returns), `singleUse`, and a telegraph-based `adjustTiming`. Walls push or lift the player instead of killing them.
- **Phantom platform (`PhantomPlatform`).** New `proximity` mode (`range`, `delay`, `ghost`, `rearm`), `contact` alias for `stand`, warnings for every mode, physics/visual sync, and a persistent dashed "discovered" pattern for the rest of the attempt.
- **Gravity betrayal (`GravityTrap`).** New `proximity` trigger, `director`-armed trigger (inert until `arm()`), optional `echoTrigger`; zone and restore behaviour unchanged. Ceilings and floors in stages 09–10 are sized so a fast ceiling run lands safely.
- **Troll Director.** Observes trap avoidance (`trapAvoidance`), does not repeat the same event on the next attempt (`repeatGap`), supports `attemptMin` / `attemptMax`, requires a resting trap and a wider margin before arming/activating, and can be disabled per stage or with `?director=0`.
- **Five new stages:** `06 COLLAPSE`, `07 THE WALL`, `08 PHANTOM`, `09 GRAVITY`, `10 BETRAYAL` (all four traps + Echo plate/door in the finale). Existing unlocks now run to 10 (`TOTAL_STAGES = 10`); progress saves keep working.
- **Tests (production build, headless Chromium):** `qa/v04.mjs` **76 / 76 passed** — every new trap option, collision/death/respawn/retry, Director observations/repeat gap/fairness/disable, echo + traps, audio unlock, desktop 1280×720 and 800×450, mobile virtual landscape 390×844 and 360×800. `qa/v04play.mjs` bot: **stages 06–10 all cleared, 0 deaths, 3 stars, console clean** (times 7.09 / 13.87 / 11.87 / 12.85 / 15.04 s). Regression: `qa/play.mjs` stages 01–05 all cleared (0 deaths, 3 stars, console clean); `qa/v03.mjs` 103 / 104 and 101 / 104 on two runs — the failing checks are 400 ms timing-window checks in the software renderer, and a direct follow-up check confirmed the portrait simulation runs (~10 fps). Details in `docs/TESTING.md`; older test records are archived in `docs/TESTING-v01.md`, `TESTING-v02.md` and `TESTING-v03.md`.
- **Not started on purpose:** progression rework, cosmetics, multiplayer, 25-stage campaign.

## Known limitations of 0.4

- No human playtest; the new stages are tuned with geometry checks and the automated bot. Stage 08 (proximity phantom window) and stage 10 (echo timing) are the tightest.
- `FakeFloor.respawn: false`, `GravityTrap.echoTrigger` and event `attemptMin` / `attemptMax` are implemented but no shipped stage uses them, so no test exercises them.
- Phantom discovery ticks last one attempt (the level is rebuilt on respawn).
- Wall crush (both pushes blocked) is unchanged from 0.1 and not re-tested in 0.4.
- Software WebGL in the test sandbox runs at about 10–22 fps, so frame-accurate bots need small viewports (480×270); real-device frame rates were not measured.
- All 0.3 limitations (real devices, other browsers, safe areas, audio by ear, orientation lock on hardware) still apply.

## Prototype 0.3 — delivered (virtual landscape, finished echo, mobile polish)

- **Virtual landscape.** The v0.2 rotate-device overlay is gone. `src/ui/ViewportGate.js` replaces `OrientationGate.js`: it measures the real viewport and, in portrait, sets `--vland-w` / `--vland-h` (logical landscape size = Hp × Wp) and `body.virtual-landscape`. CSS rotates `#app` 90° clockwise and moves it to the top-left corner, so the rotated app covers the whole physical screen with no unused bars. The Game never pauses, freezes or hides anything in portrait; `onViewportChange()` only resizes the scene. `SceneManager.resize()` reads `#app`'s client size, so the WebGL drawing buffer, canvas and camera aspect are the logical landscape values. `#app` is a CSS size container: all width/height `@media` rules became `@container` rules and `vw` / `vh` lengths became `cqw` / `cqh`, so the layout depends on the logical landscape box only. Touch input needs no coordinate math because the input layer is action based and the browser hit-tests pointer events through the CSS transform; this was verified with real pointer and CDP touch events at the physical button positions. The Screen Orientation API is still used only as an optional best-effort fullscreen + landscape lock.
- **Echo experience finished.**
  - Recording: red **REC** label sprite above the orb (`Player.recLabel`) plus the v0.2 orbiting ring and HUD REC dot.
  - Playback: every echo gets a numbered tag (`1` / `2` / `3`) in its colour (`EchoPlayback.tag`), next to the hollow bubble, play triangle and draining time bar.
  - Echo-plate feedback: a plate held by an echo blinks brighter and pulses a ring + particles in the echo colour every 0.55 s (`Switch.updateVisual`); a finished echo vanishes with a colour particle poof and ring (`EchoManager.update`); a plate going down gives a tiny screen shake.
  - Tutorial: stage 03 steps are now four short lines with an `icon` field; the HUD draws a CSS pictogram per step (`.tut-pic`) and emits `tutorial:done`, which plays a short rising chime.
- **Mobile controls.** RESO grew to 68 px (60 at ≤ 470 px height, 58 at ≤ 600 px width) and remains raised in the thumb arc; ECHO stays purple with the play icon; all targets are ≥ 54 px and never overlap in native or virtual landscape.
- **Polish.** Small `switch:changed` shake, tutorial-done chime. No new dependencies, no heavy effects, movement numbers and physics untouched.
- **Tests.** v0.3 QA script (`qa/v03.mjs`, not committed because it needs a local Playwright install): 104 / 104 passed on the production build. It covers portrait 390 × 844 and 360 × 800 virtual landscape, touch accuracy through the rotation, multi-touch move + jump, the full stage 03 echo flow played by touch in virtual landscape, native landscape, desktop, pause / restart / transitions, RESO and a layout matrix. Five-stage bot playthrough at 480 × 270: all stages cleared, 0 deaths, 3 stars each, console clean. Details in `docs/TESTING.md`.
- **Not changed on purpose:** movement numbers, physics, traps, Resonance rules, Troll Director, save format (`aftermath.save.v1`), the five stages' layouts, the palette.

## Prototype 0.2 — delivered (clear echo, mobile controls, landscape-only)

- **Echo mechanic made clear.**
  - While the recorder runs, two white arcs and a dot orbit the player orb, and the HUD shows a pulsing red REC dot.
  - Echoes are hollow translucent bubbles with a play triangle and a time bar that drains during replay and during the 4 s hold. The player stays a solid orb with a white core and an eye marker.
  - Echo interactions have their own feedback: plate / pillar takes the echo colour, the echo pops with a ring, a two-note chime pitches per echo, and a toast names the echo ("ECHO 1 HOLDS THE PLATE", "ECHO 2 CHARGES THE PILLAR"). `WorldEvents` emits `echo:interact` after the switch-group pass so this message wins over "LINKED SWITCHES".
  - Stage 03 has a four-step tutorial card (`stage03.tutorial`, driven by the HUD) that advances on real state: on the plate → press ECHO (the ECHO chip and the touch ECHO button pulse) → the echo holds the plate → run through the door.
- **Mobile controls reworked.** LEFT / RIGHT bottom-left; RESO (orange, raised), ECHO (purple, play icon) and JUMP (large, gold) bottom-right. Targets are 54–96 px, clusters never overlap, pointers are tracked by `pointerId` so multi-touch does not stick, and `touchmove` / `gesturestart` are swallowed during play.
- **Landscape-only gate (superseded in 0.3).** In v0.2 portrait showed a rotate overlay and paused play. v0.3 replaced that with the virtual landscape; the overlay and its pause/hide code are removed.
- **Gameplay polish.** Landing and jump rings, echo interaction chime, subtle shake on echo interaction.
- **Tests.** v0.2 QA script: 60 / 60 passed; full five-stage bot playthrough passed again (0 deaths, 3 stars each, console clean).

## Prototype 0.1 — delivered

- Five playable stages, each completable to the exit portal (01 AWAKENING, 02 FIRST BETRAYAL, 03 THE ECHO, 04 FALSE PATH, 05 RESONANCE).
- Movement: run, variable jump, double jump, coyote time, jump buffering, one-way soft platforms, fixed 120 Hz physics.
- Echo system: 30 Hz recorder, deterministic replay, 4 s hold, three live echoes with eviction and colour order, echoes press plates and charge pillars.
- Four traps: FakeFloor, MovingWall, PhantomPlatform, GravityTrap.
- Resonance: energy, pulse, combo, tiers DOUBLE / TRIPLE / MEGA / ULTRA, Receiver chains, linked plates, pillar sequences, signal gates.
- Troll Director with twelve configured events across stages 02–05 and hard fairness gates.
- Full UI, touch controls, settings, versioned saves with a no-storage fallback, procedural audio.
- GitHub Pages workflow, README, GDD, technical spec, testing notes.

## Known limitations of 0.3

- Verified in headless Chromium with software WebGL. No real phone, no real touchscreen, no real GPU, no human playtest, and no Safari / Firefox / Edge run. Touch input was sent as real pointer events and CDP touch events at the physical button positions, including through the 90° rotation.
- Portrait phones: the game is rotated 90° clockwise, so the phone must be turned counter-clockwise to read it upright. In headless Chromium the browser chrome never auto-hides; real-device address bars and safe-area cutouts were not measured.
- The orientation lock is still best-effort (needs fullscreen and browser support). The virtual landscape works without it, so a locked portrait phone simply stays in virtual landscape.
- Echoes are non-physical timelines: they do not block or push the player.
- One language (English), no key rebinding, no gamepad support.
- The brief's 30–90 s stage length is a design target; real first-play times have not been measured. The headless software renderer used for automated tests ran at about 13–22 fps, so the frame-accurate five-stage bot needs a small viewport (480 × 270) to finish reliably in this environment.

## 0.4 — next candidates (not started)

1. **Progression and cosmetics** are the next planned update (not started in 0.4).
2. **Playtest the five new stages** and tune the fuses/timings; optionally use `respawn: false`, `echoTrigger` and `attemptMin`/`attemptMax` in new events.
3. **Real-device pass** (0.3 item 1) and **playtest pass** (0.3 item 2) are still open.
4. **More content** built from the same data format; a wall gallery stage that uses wall crush deliberately with a safe escape; gravity + echo puzzles using `echoTrigger`.

## 0.3 — remaining candidates (historical)

1. **Real-device pass.** Play on Android Chrome and iOS Safari in portrait and landscape: check the rotated canvas sharpness, the address bar hiding, safe-area insets and the optional orientation lock on real hardware.
2. **Playtest pass.** Measure first-clear times, record real frame rates on low-end phones, check whether the rotated controls feel natural or whether an in-game "turn the phone" hint should appear once on first launch.
3. **Content.** Three to five more stages built from the same data format; new Director events using the existing action set; one stage built around the echo–echo intersection trigger.
4. **Echo depth.** Optional echo "rewind" (reset the recording without creating an echo), visible sample markers on the HUD recorder meter, echo blocking as a documented playtest experiment.
5. **Accessibility.** Key rebinding, hold-to-jump toggle, colour-blind palette check, reduced-motion mode on the camera, localisation (English + Arabic) with RTL layout.
6. **Platform.** PWA manifest for install and offline play, gamepad support, pause on window blur, save export / import.
7. **Polish.** Optional ambient music loop, per-stage visual themes, replay of the best run as a ghost.
8. **Quality.** Commit the QA scripts with a pinned Playwright setup, add a small unit-test layer for physics, save migration, stars and the Director rules (plain Node, no new runtime dependency).
