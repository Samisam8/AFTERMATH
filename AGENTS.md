# AGENTS.md — AFTERMATH: THE WORLD BETRAYS YOU

Permanent instructions for any agent or developer working on this repository.
Read this file before touching any code. It is the reference for every task.
The full original brief is in `docs/BRIEF.md` (kept verbatim). If this file and the brief ever disagree, this file is newer for technical choices and the approved design decisions in section 2.

---

## 1. Project identity and vision

- **Game:** AFTERMATH – THE WORLD BETRAYS YOU
- **Studio:** SAKKA LABS
- **Milestone:** v0.3.1 — THE BETRAYAL REDESIGN (single-player, no monetization, no multiplayer). It follows the v0.4 BETRAYAL EXPANSION build in the repository history; see section 13. "Echo Evolution" and any later version are not started.
- **Genre:** 2D side-view hybrid platformer in the browser, visually 2D, rendered with Three.js and an orthographic camera. **Always shown in landscape**: native landscape when the device is landscape, virtual landscape (the whole interface rotated 90°) when it is portrait, since 0.3.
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
- **Traps (exactly four modules, extended in 0.4):** FakeFloor (collapsing floor: configurable delay, warning, collapse, respawn option), MovingWall (betrayal wall: patrol, or one-shot blocker / pop wall with telegraph and trigger), PhantomPlatform (periodic, contact or proximity activation, discovery cue), GravityTrap (zone, proximity or director-armed reversal with clear warning and safe restore). Each trap is its own module and configured from level data.
- **Resonance:** triggered by two echoes intersecting, echoes activating linked switches, or energy devices activated in sequence. Energy meter, activation pulse, particles, combo counter, multipliers Double x2, Triple x3, Mega x5, Ultra x8. Multipliers are score only.
- **Troll Director:** rule-based, watches repeated jumps, repeated movement patterns, echo usage, trap failures, trap avoidance and time spent in an area; selects predefined level events. Never causes unavoidable deaths, never removes every safe route, never escalates difficulty continuously, never repeats the same trick in an attempt or on the very next attempt, respects each stage's designed difficulty, deterministic where tests need it. Tutorial stages have no events; `?director=0` disables it for testing.
- **Stages (v0.3.1 campaign — six redesigned stages, modular JS data in `src/world/levels/{trust,doubt,falsepath,memory,paradox,betrayal}.js`):**
  - 01 TRUST — the honest room. Teaches the environment and the expectations that later stages break. Echo off, no traps, no Director.
  - 02 DOUBT — breaks one expectation: the decoy exit at the end of the upper road moves the player to the basement, where the real exit waits. Echo off, no Director.
  - 03 FALSE PATH — a bright dead-end route and a hidden lower route (violet plate, gravity ride under the gold ceiling, purple gate). Echo off.
  - 04 MEMORY — echo-only plates; the runway needs the patience rule (wait on the plate before pressing ECHO). Echo on.
  - 05 PARADOX — an echo-triggered gravity zone near the start latches a far gate open. Echo on.
  - 06 BETRAYAL — echo plate + player plate on one gate, two false floors, a gravity ride that opens the last gate, a hiding floor under the landing zone. Echo on.
  - Echo is required to finish 04, 05 and 06. The Director is hint-only in this campaign (off in 01–02, two hints in each of 03–06). Target length 30–90 s; every stage must be completable to a real exit.
  - The ten old stages (01 AWAKENING … 10 BETRAYAL of the v0.4 build) are history only in `src/world/levels/legacy/`; they are not imported and not selectable.
- **UI:** main menu (AFTERMATH logo, "THE WORLD BETRAYS YOU", PLAY, LEVELS, SETTINGS), HUD (score, stage number, echo count, resonance energy, pause), pause menu, death screen (short animation, death reason when available, RETRY, MENU), completion screen (score, time, death count, resonance combo, star rating, NEXT STAGE). Premium modern look, consistent typography, spacing and colors. Every button must work.
- **Input:** Desktop A/Left, D/Right, Space/W/Up jump, Shift Resonance, Echo on E/Q, Escape pause. Mobile: left, right, jump, echo, resonance and pause buttons with large targets, no page scroll, no zoom during play. Since 0.3 the game is always shown in landscape: in portrait the whole interface (canvas, HUD, menus, tutorial, touch controls) is rotated 90° as a virtual landscape and the game never pauses for orientation. No rotate-device overlay (see sections 10 and 11).
- **Visual/audio effects:** particle bursts, screen shake, glow pulses, trails, sound and effects settings.

## 3. Repository structure and code organization

```
index.html  package.json  vite.config.js  README.md  LICENSE  .gitignore  AGENTS.md
public/assets/{textures,audio,fonts}/
src/main.js
src/core/{Game,SceneManager,Camera,InputManager,GameState,EventBus,Visuals}.js
src/player/{Player,Movement,Abilities}.js
src/physics/{Physics2D,Collision,CollisionLayers}.js
src/echo/{EchoRecorder,EchoPlayback,EchoManager}.js
src/world/{LevelManager,Platform,WorldEvents,ExitPortal}.js   (+ levels/stage06..stage10.js since 0.4)
src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
src/resonance/{ResonanceManager,ChainReaction}.js
src/director/TrollDirector.js
src/progression/{SaveManager,ScoreManager}.js
src/ui/{MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls,ViewportGate}.js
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
- Always landscape since 0.3: on a portrait phone the interface is rotated 90° (virtual landscape, `ui/ViewportGate.js`) and the game keeps running. Do not add a rotate-device overlay, a portrait pause or hidden controls back.
- Layout inside `#app` must use container queries (`@container`) and `cqw` / `cqh` units, never `vw` / `vh` or width/height media queries, so that the layout depends only on the logical landscape box.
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
9. Test several viewport sizes: desktop landscape, phone landscape, and phone portrait in virtual landscape (rotated layout, touch hits at physical button positions, canvas size and camera aspect, no scroll).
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

## 8. Current milestone definition of done (v0.3.1 — THE BETRAYAL REDESIGN)

The old ten levels audited (bot evidence: all cleared first try with 0 deaths, 3 stars); six new stages 01 TRUST, 02 DOUBT, 03 FALSE PATH, 04 MEMORY, 05 PARADOX, 06 BETRAYAL that teach the language, break it, mislead the reasoning, make Echo strategic, make an early action change a later puzzle and combine everything; new deception mechanics (decoy exit, echo-only plate, trigger gate, echo-triggered gravity zone); Echo required in at least three stages (04, 05, 06); the Director hint-only in the campaign, off in 01–02; saves version 2 with progress reset for old saves and settings kept; movement, physics, Echo, gravity, virtual landscape, audio and the four trap modules preserved; no new dependency; production build (`npm run build`) succeeds; `qa/v031.mjs` (94 / 94) and the six-stage bot `qa/v031play.mjs` pass on the production build, including desktop and virtual landscape 390 × 844 / 360 × 800 and native touch landscape; the six documents updated; the result pushed to `main` through the GitHub tools; GitHub Actions green and the live site serving v0.3.1; final report delivered. All v0.3 criteria (virtual landscape, echo clarity, mobile controls) still hold, and the v0.4 mechanisms remain in the code as recorded in section 12.

(Prototype 0.3 definition of done, now history: virtual landscape always on, echo experience finished, mobile controls comfortable, light polish, production build and tests, six documents updated.)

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
- **HUD breakpoints (0.1, superseded by section 10):** below 1100 px the stage name and timer chip are hidden; at ≤ 640 px the HUD wrapped into two rows; a portrait rotate hint sat below the HUD rows.
- **QA hook:** `window.aftermath` exposes the game instance; URL parameters `?stage=`, `?menu=`, `?touch=` exist for testing.

---

## 10. Recorded implementation decisions (Prototype 0.2, first piece)

Sections 1–9 stay as they are (the landscape-only overlay described here was replaced in 0.3, see section 11). This appendix records the v0.2 decisions (landscape-only layout, echo clarity, touch controls, polish). The five stages, movement numbers, physics, traps, Resonance rules, Troll Director, save format (`aftermath.save.v1`) and palette are unchanged.

- **Landscape only (superseded in 0.3).** Portrait gameplay was removed in 0.2. `src/ui/OrientationGate.js` checked `innerHeight > innerWidth`, toggled `body.orientation-locked` and a full-screen `.orientation-gate` overlay, and called `Game.handleOrientation(portrait)`. In portrait the Game paused a running stage (`_orientationPaused`), froze the whole simulation in `loop()` (`render(0, …)` only), and hid HUD + touch controls through CSS; landscape resumed automatically. In 0.3 the overlay, the pause and the hide logic are deleted and replaced by the virtual landscape (section 11).
- **Orientation lock is best-effort.** On the first pointer/key gesture (capture phase) the gate tries `requestFullscreen()` then `screen.orientation.lock('landscape')` only for touch play or a coarse pointer. `lockState` is `idle | pending | locked | denied | unsupported` (0.3 adds `lock-requested`); the layout never depends on it. Desktop keyboard play never requests fullscreen.
- **Echo reading aids.** Recording: two white arcs + a dot orbit the player (`Player.setRecording`), HUD shows a pulsing red REC dot. Replay: echo is hollow with a play triangle and a draining time bar. Echo interaction: plate/pillar takes the echo colour, echo flashes (`flashByIndex`), `echo:interact { kind, id, echoIndex }` is emitted after the switch-group pass (so its toast wins over LINKED SWITCHES), and a chime plays. Sensor echo bodies carry `echo: true, echoIndex`.
- **Tutorial data.** A stage may set `tutorial: { title, done, steps: [{ check, text }] }`. HUD renders the card and advances on `playerOnPlate`, `echoOnPlate`, `gateOpen`, `nearExit`. Only stage 03 uses it. While step `echoOnPlate` waits for the first echo, the HUD ECHO chip and the touch ECHO button pulse. Stage 03 hint texts were shortened; no layout changed.
- **Touch layout.** LEFT / RIGHT bottom-left; RESO (orange, raised), ECHO (purple), JUMP (gold, largest) bottom-right. Sizes 54–96 px with steps at `max-height: 470px` and `max-width: 600px`. `TouchControls` tracks pointers by `pointerId` and releases an action only when no pointer/key holds it; `touchmove` and `gesturestart` are prevented while touch mode is on and the state is `playing` or `dying`.
- **HUD breakpoints (updated).** ≤ 1100 px hides stage name and timer; ≤ 720 px (was 640 px) also hides the recorder meter/label and narrows the energy bar (fixes the pause button being pushed off screen at 641–720 px). Portrait HUD wrap and rotate hint are deleted.
- **Polish.** Small landing/jump rings from the pooled `Effects`; `echoInteract` chime in `AudioManager`. No new dependencies, no new draw-call-heavy systems.
- **QA hooks (new).** `aftermath.orientation` (`portrait`, `lockState`), `aftermath.hud.tutStep`, `aftermath.player.recording` / `recGroup.visible`. (In 0.3 `aftermath.orientation` became `aftermath.viewport`, see section 11.)

---

## 11. Recorded implementation decisions (Prototype 0.3)

Sections 1–10 stay as history. This appendix records the v0.3 decisions (virtual landscape, finished echo experience, mobile control polish, light polish). Movement numbers, physics, traps, Resonance rules, Troll Director, save format, stage layouts and palette are unchanged.

- **Virtual landscape instead of an overlay.** `src/ui/ViewportGate.js` replaces `src/ui/OrientationGate.js` (deleted; `Game.handleOrientation`, `_orientationPaused` and the `loop()` portrait freeze are removed). `ViewportGate.refresh()` reads `innerWidth` / `innerHeight`, sets `portrait = innerHeight > innerWidth`, writes logical size `width = portrait ? innerHeight : innerWidth`, `height = portrait ? innerWidth : innerHeight` into `--vland-w` / `--vland-h` on `<html>`, toggles `body.virtual-landscape` and `body.dataset.layout` (`virtual` / `native`), and calls `game.onViewportChange()` (which only calls `scene.resize()`). Events: `resize`, `orientationchange`, `visualViewport.resize`, `screen.orientation.change`, throttled to one refresh per animation frame. No Screen Orientation API dependency.
- **CSS rotation.** `body.virtual-landscape #app { inset: auto; top: 0; left: 0; width: var(--vland-w); height: var(--vland-h); transform-origin: 0 0; transform: translateX(var(--vland-h)) rotate(90deg); }` maps logical (x, y) to physical (Wp − y, x): the rotated app covers the whole physical screen, its top edge is the physical right edge. Native landscape keeps `#app { position: fixed; inset: 0; }`.
- **Logical layout rules.** `#app { container-type: size; }`. Every width/height `@media` rule in `styles/{main,menu,game}.css` is a `@container` rule and every `vw` / `vh` is `cqw` / `cqh`; only `prefers-reduced-motion` stays a media query. Do not add `vw` / `vh` or viewport media queries to layout CSS again; they break virtual landscape because the physical viewport is the wrong box.
- **Canvas, camera, input.** `SceneManager.resize()` uses `#stage-layer` client size (`#app` client size), so renderer, canvas and camera aspect are the logical landscape values with no scaling or distortion. Touch input needs no coordinate mapping: `InputManager` is action based and the browser hit-tests pointer events through the CSS transform; `TouchControls` still tracks pointers by `pointerId` and prevents `touchmove` / `gesturestart` while playing, which also blocks scroll and zoom in virtual landscape.
- **Orientation lock is optional.** `tryLock()` is unchanged in spirit: first gesture (capture phase), touch or coarse pointer only, `requestFullscreen()` then `screen.orientation.lock('landscape')`, `lockState` `pending | locked | denied | unsupported | lock-requested`. If the lock succeeds the device turns to native landscape and `refresh()` switches back to the native layout.
- **Echo reading aids added.** In-world red `REC` label sprite above the orb (`Player.recLabel`) next to the orbiting arcs and HUD dot; numbered tag per echo (`EchoPlayback.tag`, 1 / 2 / 3, echo colour); held plate blinks brighter and pulses a ring + 3 particles in the echo colour every 0.55 s (`Switch.pulseT`, `active && byEcho`); finished echo fades with a ring + particle poof (`EchoManager.update`); `switch:changed` active triggers a tiny shake (0.045); tutorial chime `AudioManager.tutorialDone()` on `tutorial:done`. Canvas label sprites share cached textures through `Visuals.getLabelTexture` / `makeLabelSprite` (no image assets); colours live in `Visuals.ECHO_CSS`.
- **Tutorial data (extended).** `tutorial.steps[]` gains an optional `icon` (`walk` | `call` | `hold` | `run`) drawn as a CSS pictogram (`.tut-pic`, `HUD.PICTO`). Stage 03 uses four short imperative lines; the `done` line gets an orb → portal pictogram. Card layout is inside `#app` and uses container units.
- **Touch sizes (updated).** Left / Right 76 px, JUMP 96 px, ECHO 76 px, RESO 68 px (raised 28 px); `@container (max-height: 470px)`: 68 / 88 / 68 / 60 (raised 22); `@container (max-width: 600px)`: 60 / 78 / 62 / 58 (raised 18). Minimum target 54 px.
- **Version and QA hooks.** Version labels read 0.3.0 (`package.json`, `src/main.js`, `MainMenu.js`). `aftermath.viewport` = `{ portrait, virtual, width, height, lockState, refresh }`; `aftermath.player.recLabel.visible`; `echo.tag`, `echo.colorIndex`, `echo.holding`, `echo.done`; `body.dataset.layout`. URL parameters unchanged.
- **Testing tools.** The Playwright-based QA scripts (`qa/v03.mjs`, `qa/play.mjs`) stay git-ignored and local; results are recorded in `docs/TESTING.md` (104 / 104 checks on the production build, five-stage bot cleared).
---

## 12. Recorded implementation decisions (Prototype 0.4 — BETRAYAL EXPANSION)

Sections 1–11 stay as history. This appendix records the v0.4 decisions. Movement numbers, physics, echo timeline, Resonance rules, save format (`aftermath.save.v1`), virtual landscape and the five original stage layouts are unchanged. Version labels read 0.4.0 / PROTOTYPE 0.4.

- **No new trap modules.** The four modules were extended; every new field is optional so 0.1–0.3 stage data behaves exactly as before. `TrapManager.arm(id)` calls `arm()` first, then `activate()`; all four modules now answer the Director (`MovingWall.arm()` and `GravityTrap.arm()` were added).
- **FakeFloor (collapsing floor).** `respawn: false | 0` keeps the floor gone until retry (`timer = Infinity`). Warning adds growing cracks (`cracks.scale.y` 0.55 → 1) and pooled embers every 0.09 s. Kill rule unchanged: only a player still standing on it at collapse dies.
- **MovingWall (betrayal wall).** `oneShot`, `telegraph` (default 0.45 s), `hold` (default Infinity; `null` also means Infinity), `singleUse`, `trigger` (`{ type: 'line', x, dir? }` or `{ type: 'proximity', dist }`). States: `idle → telegraph → active → hold → returning → done|idle`. One-shot walls park at `s = 0`; sweep time = `clamp(period/2 − pause, 0.2, 4)`. Patrol walls keep the old code path but `activate()/arm()` now go through the telegraph. A rail line marks the path of every one-shot wall. `adjustTiming` changes the telegraph for one-shot walls, the period for patrol walls. State fields `state`, `armed`, `active`, `s` are the QA hooks.
- **PhantomPlatform.** `mode: 'proximity'` with `range` (3.0), `rearm` (1.0); `'contact'` is an alias of `'stand'`. Every transition into `warn` emits `trap:warning { trap, id, x, y, delay, mode }`; `_setState` sets `discovered = true`. Discovery adds faint dashed ticks + a warmer strip while solid; it survives `reset()` but a respawn rebuilds the level, so it is per attempt. `body.solid = state !== 'ghost'` always.
- **GravityTrap.** `trigger: 'zone' | 'proximity' | 'director'`, `radius` (3.2), `echoTrigger` (false). `this.body = this.zone` (uniform Director fairness checks). `director` zones start unarmed and never auto re-arm; `arm()` arms them once. Echo bodies may trigger the zone only with `echoTrigger`.
- **Troll Director.** New stat `trapAvoids` / `trapAvoidsByType` (close to a warning trap within 2.6 units, then away alive), condition `trapAvoidance { trap?, count?, area? }`; `lastFiredAttempt` + `repeatGap` (default 1 = not on the next attempt); optional `attemptMin` / `attemptMax`; `setDisabled(flag)`; safety: `armTrap` needs a grounded player, a resting trap (`solid` / `idle`) and a 1.6-unit margin, `activatePlatform` (trap) needs a grounded player, a resting trap and a 2.0-unit margin. `trapAccess` gains `list()`. Events fired on a trap id also tag `lastFiredAttempt`.
- **Game / events.** `?director=0` (or `off`) disables the Director for all stages. `trap:triggered` shakes 0.30 / 0.34 s for fake floors and walls (0.20 for others); `trap:warning` on a wall telegraph punches zoom by 0.008. `AudioManager` switches warning/trigger sounds on `event.trap` (crack + creak / crumble for fakeFloor, servo rumble / thud for movingWall, falling shimmer / whoosh for phantomPlatform; gravity keeps its own sounds).
- **Stages and progression.** `stage06.js` … `stage10.js` added to `STAGES`; `STAGE_COUNT` is 10. `SaveManager.TOTAL_STAGES = 10` (unlocked clamps to 10; existing saves migrate with the same fields). `ResultsScreen` finale line now says ALL TEN STAGES. Tutorial stages 06 and 08 have no `director` block.
- **Numbers worth remembering.** Stage 07: mw1 = stage 04 mw1 numbers (x 18.5); mw2 blocker x 24.6, w 1.2, h 5, range 2.5, period 1.4, pause 0.1, line 29.5, telegraph 0.5, `hold: null`; mw3 pop wall x 36.5, w 1.0, h 4.2, range 2.1, period 1.8, pause 0, line 29.5, telegraph 0.6, hold 2.0. Stage 08 pp3: x 46–50.5, range 3.0, delay 0.6, ghost 1.4, rearm 1.6 (raised from 0.5 / 1.3 after the first bot run proved the window too tight in software rendering). Stage 09 gt3: x 25.5, trigger director, duration 2.2. Gravity ceilings: stage 09 ceiling1 top 8.0 (underside 5.6, ceiling walk y = 5.18), ceiling2 x 38–56; floor G2 37–68. Stage 10 ceiling x 50.5–64 top 8.2; floor G3 50–80.
- **Physics convention reminder.** Platform `top` is the TOP surface and the body grows downward (`top − h … top`); gravity traps and gates use `top` = floor level and `h` = height upward. The inverted player walks on a ceiling's underside (`top − h − 0.42`), not on its top.
- **QA tools.** `qa/v04.mjs` (76 checks) and `qa/v04play.mjs` (stages 06–10 bot) are local and git-ignored like the other QA scripts; results are in `docs/TESTING.md` §24–31.


---

## 13. Recorded implementation decisions (v0.3.1 — THE BETRAYAL REDESIGN)

Sections 1–12 stay as history. This appendix records the v0.3.1 decisions. It follows the v0.4 build in the repository history: every v0.4 module, trap option, Director action, audio cue and test stays in the code, and the campaign is replaced.

- **Version and title.** `package.json` `0.3.1`; menu `logo-studio` text `SAKKA LABS / v0.3.1 — THE BETRAYAL REDESIGN`; `src/main.js` header comment; `ResultsScreen` finale `ALL SIX STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.`. Do not start "Echo Evolution" or any later version line.
- **Campaign files.** `src/world/levels/{trust,doubt,falsepath,memory,paradox,betrayal}.js`, ids `'01'` … `'06'`, imported by `levels/index.js` (`STAGE_COUNT` 6). Echo on only for 04, 05, 06 (`echoEnabled`). The old ten files moved to `src/world/levels/legacy/stage01..10.js` with the import path fixed to `../../../core/Visuals.js` and `legacy/README.md`; nothing imports them.
- **Decoy exit.** `src/world/DecoyExit.js`; level data `decoys: [{ id, x, top, to: { x, top } }]`. Touch → `player.placeAt(to.x, to.top, physics)`, `camera.snapTo(...)`, `decoy:triggered`, ring effect, fade, `active = false`; one-shot, never lethal. Thin red hairline flicker as the tell. HUD toast `THE EXIT WAS A LIE` (red). `WorldEvents.decoys` loads, updates and disposes them.
- **Echo-only plate.** `Switch.onlyEcho` + `color`; ignores the player body, engages only when `echoIndex >= 0`. Violet pad with an **ECHO** label sprite. No `active` re-arming logic changed for normal plates.
- **Trigger gate.** `Gate` `color`, `mode: 'trigger'`, `source`, `latched`. `WorldEvents` (trigger pass, before the switch-group pass) keeps the gate open while `trap.state === 'active' || trap.firedOnce`. `LevelManager` sets `ctx.traps` before `world.load` and nulls it on unload.
- **Echo-triggered gravity zone.** `GravityTrap` `trigger: 'echo'` (fires only from echo bodies) and `firedOnce` (set when the zone fires, cleared only with the trap/stage). Violet **ECHO** label above the zone. Zone `armed` stays as in v0.4.
- **Director in the campaign.** Hint-only: `trust.js` and `doubt.js` `{ enabled: false, events: [] }`; `falsepath.js`, `memory.js`, `paradox.js`, `betrayal.js` `enabled: true, maxEvents: 2` with two `{ type: 'hint', text }` events each. `TrollDirector.js` logic is unchanged from v0.4.
- **Save.** `SAVE_VERSION = 2`, `TOTAL_STAGES = 6`. `migrate()`: when `raw.version < 2`, keep `settings`, reset `unlocked = 1`, `completed = {}`, `stages = {}`, set `oldCampaign: true`, store version 2. The LocalStorage key stays `aftermath.save.v1`.
- **Numbers worth remembering.** 01: g0 0–9, g1 12–20 (s1 13–15.4 cyan, d1 x 17 h 6 stayOpen 0.7), g2 23–38, exit 34, par 18 s / 0 deaths. 02: g0 0–9, g1 12–29 (s1 13, d1 18.5 h 6 stayOpen 0.7), decoy1 x 26.2 → (3, −6), basement gb0 0–9, gb1 12–28 (s2 13, d2 18.5 h 6 stayOpen 0.7), exit 24.5 top −6, killY −12, par 32 / 0. 03: g0 0–8, g1 11–25 (sA 12 cyan, dA 17.4 h 6 stayOpen 999), g2 28–37, dB x 37 h 6.2 purple group with sB 18 on the lower floor 8–29 top −5, far edge 29 top −5, gt1 x 25.2 top −5 w 3 h 2.4 duration 3.0, ceiling 26–38 top 8.0 h 2.4, lintel x 37 top 12 w 1.0 h 7.0, g3 38–46, exit 42, dB stayOpen 9.0, par 48 / 1. 04: g0 0–8, g1 10.5–82, g2 85–97, exit 92.5, sE1 11.2 w 2.2 onlyEcho, d1 15.2 h 6 stayOpen 0.5, sE2 19.5 w 2.4 onlyEcho, d2 80 h 6 stayOpen 0.3, tutorial `THE VIOLET PLATE` (one step `echoOnPlate`), par 50 / 1. 05: g0 0–10, g1 13–56, g2 59–70, exit 66, gtE x 4.5 w 3 duration 2.0 trigger echo, s1 14, d1 18.4 h 6 stayOpen 0.7, d2 60.5 h 6 trigger source gtE, ceiling 0.5–56 top 8.0, par 45 / 1. 06: g0 0–8, g1 10.5–30, g2b 40–44, g3 46.5–52.5, g4 62–84, ceiling 46–71 top 8.0, sE1 11 w 2.4 onlyEcho group g1, sP1 21.5 w 2.4 group g1, d1 25.2 h 6 stayOpen 1.2, f1 33 w 3.5 delay 0.85, f2 36.5 w 3.5 delay 0.8, gt1 47.5 w 3 duration 2.8 warning 0.5 cooldown 1.5, f3 66 w 8 delay 1.35, d2 79 h 6 trigger source gt1, exit 82.5, killY −6, par 70 / 3.
- **Echo hold math (MEMORY runway).** Echo hold = recording duration `d` at the moment ECHO is pressed + 4.0 s + fade 0.6 s. `d` includes the wait on the plate. Gate closes `d + 4.0 + stayOpen` after the press. With the runway plate at 20.7 and d2 at 80 the run is ≈ 8.0 s, `t_a2` ≈ 3.0 s, so waiting W s gives a close time of ≈ 7.3 + W s: W = 0 fails, W = 2.5 passes with ≈ 1.6 s margin.
- **QA tools.** `qa/v031play.mjs` (six-stage bot) and `qa/v031.mjs` (94 checks) are local and git-ignored; results in `docs/TESTING.md` Part 6. Older `qa/v04*.mjs` and `qa/play.mjs` were used for the audit of the old stages on the v0.4 build.
