# AFTERMATH – THE WORLD BETRAYS YOU · Roadmap

## Prototype 0.2 — first piece delivered (landscape-only, clear echo, mobile controls)

- **Landscape only.** Portrait gameplay support is removed. `src/ui/OrientationGate.js` shows a full-screen "ROTATE YOUR DEVICE" overlay in portrait, tells the Game to pause and freeze the simulation, hides the HUD and the touch controls, and resumes automatically when landscape returns. On phones the first gesture asks for fullscreen and then calls `screen.orientation.lock('landscape')`; every failure is caught and the overlay is the fallback. The portrait HUD wrap, the old rotate hint and the portrait media queries are deleted.
- **Echo mechanic made clear.**
  - While the recorder runs, two white arcs and a dot orbit the player orb, and the HUD shows a pulsing red REC dot.
  - Echoes are hollow translucent bubbles with a play triangle and a time bar that drains during replay and during the 4 s hold. The player stays a solid orb with a white core and an eye marker.
  - Echo interactions have their own feedback: plate / pillar takes the echo colour, the echo pops with a ring, a two-note chime pitches per echo, and a toast names the echo ("ECHO 1 HOLDS THE PLATE", "ECHO 2 CHARGES THE PILLAR"). `WorldEvents` emits `echo:interact` after the switch-group pass so this message wins over "LINKED SWITCHES".
  - Stage 03 has a four-step tutorial card (`stage03.tutorial`, driven by the HUD) that advances on real state: on the plate → press ECHO (the ECHO chip and the touch ECHO button pulse) → the echo holds the plate → run through the door. Hint texts are shorter.
- **Mobile controls reworked.** LEFT / RIGHT bottom-left; RESO (orange, raised), ECHO (purple, play icon) and JUMP (large, gold) bottom-right. Targets are 54–96 px, clusters never overlap, pointers are tracked by `pointerId` so multi-touch does not stick, and `touchmove` / `gesturestart` are swallowed during play. The HUD drops the recorder meter below 720 px so the pause button never leaves the screen.
- **Gameplay polish.** Landing and jump rings, echo interaction chime, subtle shake on echo interaction. No new heavy effects; rings come from the existing pooled `Effects`.
- **Tests.** v0.2 QA script: 60 / 60 passed; full five-stage bot playthrough passed again (0 deaths, 3 stars each, console clean). Details in `docs/TESTING.md`.
- **Not changed on purpose:** movement numbers, physics, traps, Resonance rules, Troll Director, save format (`aftermath.save.v1`), the five stages' layouts, the palette.

## Prototype 0.1 — delivered

- Five playable stages, each completable to the exit portal (01 AWAKENING, 02 FIRST BETRAYAL, 03 THE ECHO, 04 FALSE PATH, 05 RESONANCE).
- Movement: run, variable jump, double jump, coyote time, jump buffering, one-way soft platforms, fixed 120 Hz physics.
- Echo system: 30 Hz recorder, deterministic replay, 4 s hold, three live echoes with eviction and colour order, echoes press plates and charge pillars.
- Four traps: FakeFloor, MovingWall, PhantomPlatform, GravityTrap.
- Resonance: energy, pulse, combo, tiers DOUBLE / TRIPLE / MEGA / ULTRA, Receiver chains, linked plates, pillar sequences, signal gates.
- Troll Director with twelve configured events across stages 02–05 and hard fairness gates.
- Full UI, touch controls, settings, versioned saves with a no-storage fallback, procedural audio.
- GitHub Pages workflow, README, GDD, technical spec, testing notes.

## Known limitations of 0.2

- Tuned and verified with a scripted bot in headless Chromium (software WebGL) and pressed touch buttons through pointer/mouse events at their on-screen positions. No human playtests, no real phone, no real touchscreen and no real GPU yet.
- The orientation lock is best-effort by design: browsers often refuse `screen.orientation.lock()` outside fullscreen or on desktop. The portrait overlay is the guarantee.
- Echoes are non-physical timelines: they do not block or push the player.
- One language (English), no key rebinding, no gamepad support.
- The brief's 30–90 s stage length is a design target; real first-play times have not been measured.

## 0.2 — remaining candidates

1. **Playtest pass.** Human playtests on desktop and phones in landscape, measure first-clear times, record real frame rates on low-end devices, check the rotate overlay and the orientation lock on real iOS Safari and Android Chrome.
2. **Content.** Three to five more stages built from the same data format; new Director events using the existing action set; one stage built around the echo–echo intersection trigger.
3. **Echo depth.** Optional echo "rewind" (reset the recording without creating an echo), visible sample markers on the HUD recorder meter, echo echo-blocking as a documented playtest experiment.
4. **Accessibility.** Key rebinding, hold-to-jump toggle, colour-blind palette check, reduced-motion mode on the camera, localisation (English + Arabic) with RTL layout.
5. **Platform.** PWA manifest for install and offline play, gamepad support, pause on window blur, save export / import.
6. **Polish.** Optional ambient music loop, per-stage visual themes, replay of the best run as a ghost.
7. **Quality.** Commit the QA scripts with a pinned Playwright setup, add a small unit-test layer for physics, save migration, stars and the Director rules (plain Node, no new runtime dependency).
