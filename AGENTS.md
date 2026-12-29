# AGENTS.md — AFTERMATH: THE WORLD BETRAYS YOU

Permanent instructions for any agent or developer working on this repository.
Read this file before touching any code. It is the reference for every task.
The full original brief is in `docs/BRIEF.md` (kept verbatim). If this file and the brief ever disagree, this file is newer for technical choices and the approved design decisions in section 2.

---

## 1. Project identity and vision

- **Game:** AFTERMATH – THE WORLD BETRAYS YOU
- **Studio:** SAKKA LABS
- **Milestone:** Prototype 0.1 (single-player, no monetization, no multiplayer)
- **Genre:** 2D side-view hybrid platformer in the browser, visually 2D, rendered with Three.js and an orthographic camera.
- **Core mechanic:** the player creates **echoes** of their own past movements. Echoes replay those recorded paths and interact with the world (platforms, switches, triggers, energy devices, resonance chains).
- **Pillars:**
  1. **ECHO** — your past becomes part of the level.
  2. **BETRAYAL** — the environment is deceptive and unpredictable, inspired by the spirit of Level Devil, never copying its levels, art, characters or assets.
  3. **RESONANCE** — multiple echoes and world objects create chain reactions.
- **Design philosophy:** easy to understand, hard to master, surprising but fair, fast retries, satisfying movement, excellent on mobile and desktop.

## 2. Approved technical and design decisions

- **Stack:** Three.js (orthographic camera), JavaScript ES Modules, Vite, HTML5, CSS3, Web Audio API, LocalStorage, GitHub.
- **Physics:** custom lightweight 2D physics inside `src/physics/`. Fixed timestep. No large physics engine.
- **Audio:** procedural sounds through the Web Audio API only; no paid or downloaded audio required. Audio starts only after a user gesture.
- **Saves:** LocalStorage, versioned save data with migration path, safe fallback when storage is unavailable.
- **Hosting:** static build (Vite) deployable to GitHub Pages.
- **Visual identity:** NEON GEOMETRIC MINIMALISM. Background `#080B16`, cyan `#27E5FF`, purple `#A855F7`, orange `#FF9F43`, danger red `#FF465D`, reward gold `#FFD166`.
- **Player:** small glowing geometric orb with a distinctive core, cyan glow, subtle particle trail, smooth motion animation.
- **Echo colors:** Echo 1 cyan, Echo 2 purple, Echo 3 orange. Maximum three active echoes.
- **Movement feel:** responsive, no input lag, no excessive sliding, fixed-timestep physics. Jump buffering, coyote time, variable jump height. Double jump, gravity, ground detection, wall collision, landing effects, death and respawn.
- **Echo system:** real gameplay objects, not decorative ghosts. EchoRecorder records position, rotation, velocity, grounded state, jump state and interaction events at a fixed interval. EchoPlayback replays deterministically from recorded data and recorded interaction events (no drift from physics differences). EchoManager owns the three timelines, shows creation feedback and removes finished echoes.
- **Traps (exactly four types in 0.1):** FakeFloor (delayed collapse after subtle warning), MovingWall (predictable horizontal or vertical movement, never a permanent trap), PhantomPlatform (solid-looking, becomes intangible under readable conditions), GravityTrap (temporary reverse gravity with clear warning, safe restore). Each trap is its own module and configured from level data.
- **Resonance:** triggered by two echoes intersecting, echoes activating linked switches, or energy devices activated in sequence. Energy meter, activation pulse, particles, combo counter, multipliers Double x2, Triple x3, Mega x5, Ultra x8. Multipliers are score only.
- **Troll Director:** rule-based, watches repeated jumps, repeated movement patterns, echo usage, trap failures and time spent in an area; selects predefined level events. Never causes unavoidable deaths, never removes every safe route, never escalates difficulty continuously, never repeats the same trick, respects each stage's designed difficulty, deterministic where tests need it.
- **Stages (five, each intentionally different, modular JS or JSON data):**
  - 01 AWAKENING — movement, jumping, double jump, basic platforms, exit portal, no hard traps.
  - 02 FIRST BETRAYAL — fake floors, warning indicators, safe retry.
  - 03 THE ECHO — record movement, create an echo, press a switch with it, open a locked door.
  - 04 FALSE PATH — moving walls, phantom platforms, unexpected but fair traps.
  - 05 RESONANCE — multiple echoes, switches, energy devices, basic resonance chain reactions, exit challenge.
  - Target stage length 30–90 seconds. Every stage must be completable to a real exit.
- **UI:** main menu (AFTERMATH logo, "THE WORLD BETRAYS YOU", PLAY, LEVELS, SETTINGS), HUD (score, stage number, echo count, resonance energy, pause), pause menu, death screen (short animation, death reason when available, RETRY, MENU), completion screen (score, time, death count, resonance combo, star rating, NEXT STAGE). Premium modern look, consistent typography, spacing and colors. Every button must work.
- **Input:** Desktop A/Left, D/Right, Space/W/Up jump, Shift Resonance, Escape pause. Mobile: left, right, jump, resonance, pause buttons with large targets, no page scroll, no zoom during play, landscape-first, responsive to aspect ratios, rotation hint without blocking portrait play.
- **Visual/audio effects:** particle bursts, screen shake, glow pulses, trails, sound and effects settings.

## 3. Repository structure and code organization

```
index.html  package.json  vite.config.js  README.md  LICENSE  .gitignore  AGENTS.md
public/assets/{textures,audio,fonts}/
src/main.js
src/core/{Game,SceneManager,Camera,InputManager,GameState,EventBus}.js
src/player/{Player,Movement,Abilities}.js
src/physics/{Physics2D,Collision,CollisionLayers}.js
src/echo/{EchoRecorder,EchoPlayback,EchoManager}.js
src/world/{LevelManager,Platform,WorldEvents,ExitPortal}.js
src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
src/resonance/{ResonanceManager,ChainReaction}.js
src/director/TrollDirector.js
src/progression/{SaveManager,ScoreManager}.js
src/ui/{MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls}.js
src/audio/AudioManager.js
styles/{main,menu,game}.css
docs/{GDD,TECHNICAL_SPEC,ROADMAP,TESTING,BRIEF}.md
```

Rules:
- Keep modules separated; one responsibility per file; no giant monolithic script.
- ES modules only; no broken imports; consistent formatting and clear naming.
- Rendering, physics, gameplay logic and UI stay separated.
- Delta-time used correctly; fixed timestep for physics so behavior is frame-rate independent.
- Reuse geometry and materials, limit draw calls, avoid per-frame allocations, clean up finished echoes, particles and listeners.
- No console errors, no unhandled promise rejections.
- Document complex systems in code comments and in `docs/TECHNICAL_SPEC.md`.

## 4. Performance and device compatibility

- Target 60 FPS on capable devices, stable 30 FPS on weaker phones.
- Low memory, small initial download, fast load, minimal dependencies.
- Handle many aspect ratios; never crop gameplay-critical elements.
- Landscape-first on phones, playable in portrait with a rotation hint.
- No external CDN assets, no paid assets, no external services.

## 5. Testing and quality assurance

Before calling a milestone complete:
1. `npm install`, run the dev server, run the production build, fix every build error.
2. Test all five stages from start to real exit.
3. Test keyboard controls and touch controls.
4. Test echo recording, playback, collisions and switch activation.
5. Test each of the four traps.
6. Test resonance chains and score multipliers.
7. Test pause, death, instant retry, results, level select.
8. Test LocalStorage persistence and the no-storage fallback.
9. Test several viewport sizes including a phone in landscape.
10. Check the browser console is clean.
11. Record every test actually performed, and every known issue, in `docs/TESTING.md`.

Never claim a feature was tested, fixed, committed or pushed unless it actually was. Use real browser testing tools when available.

## 6. Forbidden

- No Phaser, no React, no game engine other than Three.js rendering.
- No large physics engine unless a strong technical reason is documented.
- No placeholder graphics, fake buttons, TODO-only critical systems, emoji-based interfaces.
- No gambling, betting, loot boxes, real-money mechanics, ads or monetization.
- No multiplayer, no accounts, no backend, no unnecessary external services.
- No copying Level Devil levels, art, characters or assets.
- No unnecessary dependencies.
- No new gameplay systems, modes or features outside this file without an approved decision recorded here.
- No rewriting or deleting unrelated existing files.
- No claiming completion without a successful production build.

## 7. Documentation is part of every change

Whenever a technical or design decision changes, update in the same change:
- `AGENTS.md` (this file),
- `docs/GDD.md` for design decisions,
- `docs/TECHNICAL_SPEC.md` for technical decisions,
- `docs/ROADMAP.md` for scope changes,
- `docs/TESTING.md` for tests,
- `README.md` for setup, controls and features.

If a feature is too complex for the current milestone, ship a working minimal version and document the limitation honestly in `docs/ROADMAP.md` and `README.md`.

## 8. Current milestone definition of done (Prototype 0.1)

Repository organized; project starts; production build succeeds; player moves and jumps; five stages completable; echoes record, replay and activate switches; four trap types function; resonance creates real gameplay interactions; Troll Director triggers configured events; UI works; desktop and mobile input work; progress saves locally; no known critical runtime errors; documentation updated; final report delivered.

---

## 9. Recorded implementation decisions (Prototype 0.1)

Sections 1–8 above are unchanged. This appendix records the decisions that were fixed while building and testing 0.1, as required by section 7.

- **Movement envelope (final numbers):** run 7.4 u/s, accel 95 / decel 120 on ground (58 / 26 in air), gravity 40 (fall ×1.18), jump 14.4, double jump 12.8, jump cut 0.45, coyote 0.10 s, buffer 0.12 s, fixed step 1/120 s. A full running jump is ≈ 5.1 units long and rises 2.59; a double jump adds ≈ 2.05. Stage geometry is built against this envelope.
- **One-way soft platforms:** thin `kind: 'soft'` platforms may set `oneWay: true`. The player jumps up through them from below and lands on top. Stage 01 uses this; other stages use solid platforms and traps.
- **Echo rules:** recording is continuous (30 Hz, max 12 s, min 0.3 s) and restarts on stage start, respawn and echo creation. Creating an echo gives +10 energy. An echo replays its timeline, then holds its final pose for 4.0 s and fades for 0.6 s. Three echoes maximum; a fourth evicts the oldest. Echo bodies are sensor-only (they never enter the physics solver).
- **Resonance numbers:** energy 0–100, pulse cost 50, radius 7.0, combo window 4 s; echo intersection +1 combo / +8 energy, linked switch group +1 / +10, device sequence +1 (two different pillars within 6 s), node lit +100 × tier. Tiers: 2 → DOUBLE x2, 3 → TRIPLE x3, 4 → MEGA x5, 5+ → ULTRA x8. `chainOnly` receivers answer only chain pulses.
- **Gate and gravity-zone geometry:** for gates and GravityTrap, level data `top` is the floor level and `h` is the height upward (the box spans `[top, top + h]`). A switch gate's `stayOpen` is short (0.15 s in stage 03) so a player cannot run from the plate through the door without an echo holding it.
- **Troll Director:** deaths and trap failures carry over between attempts of one stage run (cleared by `load()`); idle jumps, pacing, area timers, used tricks and the fired list reset on every respawn, with a 1.2 s respawn cooldown. `armTrap` refuses when the player is airborne or within 1.4 units of the trap's body.
- **Physics fix:** `Physics2D` uses a 0.002 skin width in the wall and ceiling overlap tests so a body resting exactly on a platform is never treated as overlapping it.
- **Stage data (final):** stage 01 route uses G1 15–26 and one-way P1 23–33 (top 2), P2 31.5–36 (top 5), P3 37–41.5 (top 5), P4 42.8–47.4 (top 4); stage 03 door d1 at x 24.6, exit 29.6; stage 04 mw1 (period 3.8, pause 0.9), pp1 20–25.4 (stand, delay 0.5), pp2 26.6–30.6 (periodic 2.4 / 1.1), f1 37–40.6 (delay 0.7, dormant), mw2 at 45.5 (period 3.2, pause 0.65), G2 31–37, G3 40.6–56; stage 05 ceiling 50.5–62.5 so the inverted player stops at gate d2 (top 6.2) and falls onto G3.
- **HUD breakpoints:** below 1100 px the stage name and timer chip are hidden; at ≤ 640 px the HUD wraps into two rows; the portrait rotate hint sits below the HUD rows.
- **QA hook:** `window.aftermath` exposes the game instance; URL parameters `?stage=`, `?menu=`, `?touch=` exist for testing.
