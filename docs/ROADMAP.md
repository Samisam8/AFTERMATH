# AFTERMATH – THE WORLD BETRAYS YOU · Roadmap

## Prototype 0.1 — delivered

- Five playable stages, each completable to the exit portal (01 AWAKENING, 02 FIRST BETRAYAL, 03 THE ECHO, 04 FALSE PATH, 05 RESONANCE).
- Movement: run, variable jump, double jump, coyote time, jump buffering, one-way soft platforms, fixed 120 Hz physics.
- Echo system: 30 Hz recorder, deterministic replay, 4 s hold, three live echoes with eviction and colour order, echoes press plates and charge pillars.
- Four traps: FakeFloor, MovingWall, PhantomPlatform, GravityTrap.
- Resonance: energy, pulse, combo, tiers DOUBLE / TRIPLE / MEGA / ULTRA, Receiver chains, linked plates, pillar sequences, signal gates.
- Troll Director with twelve configured events across stages 02–05 and hard fairness gates.
- Full UI, touch controls, settings, versioned saves with a no-storage fallback, procedural audio.
- GitHub Pages workflow, README, GDD, technical spec, testing notes.

## Known limitations of 0.1

- Tuned and verified with a scripted bot in headless Chromium; no human playtests and no real-phone tests yet.
- Echoes are non-physical timelines: they do not block or push the player.
- One language (English), no key rebinding, no gamepad support.
- Portrait phones are playable (two-row HUD, rotation hint) but landscape is the primary layout.
- The brief's 30–90 s stage length is a design target; real first-play times have not been measured.

## 0.2 — candidates (not started)

1. **Playtest pass.** Human playtests on desktop and phones, measure first-clear times, retune jump envelope and stage geometry, record real frame rates on low-end devices.
2. **Content.** Three to five more stages built from the same data format; new Director events using the existing action set; one stage built around the echo–echo intersection trigger.
3. **Echo depth.** Optional echo "rewind" (reset the recording without creating an echo), visible sample markers on the HUD recorder meter, echo echo-blocking as a documented playtest experiment.
4. **Accessibility.** Key rebinding, hold-to-jump toggle, colour-blind palette check, reduced-motion mode on the camera, localisation (English + Arabic) with RTL layout.
5. **Platform.** PWA manifest for install and offline play, gamepad support, pause on window blur, save export / import.
6. **Polish.** Optional ambient music loop, per-stage visual themes, replay of the best run as a ghost.
7. **Quality.** Commit the QA scripts with a pinned Playwright setup, add a small unit-test layer for physics, save migration, stars and the Director rules (plain Node, no new runtime dependency).
