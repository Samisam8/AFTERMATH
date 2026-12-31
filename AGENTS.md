# AGENTS.md — AFTERMATH: THE WORLD BETRAYS YOU

Permanent instructions for any agent or developer working on this repository.
Read this file before touching any code. It is the reference for every task.
The full original brief is in `docs/BRIEF.md` (kept verbatim). If this file and the brief ever disagree, this file is newer for technical choices and the approved design decisions in section 2.

---

## 1. Project identity and vision

- **Game:** AFTERMATH – THE WORLD BETRAYS YOU
- **Studio:** SAKKA LABS
- **Milestone:** Prototype 0.3 (single-player, no monetization, no multiplayer)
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
src/world/{LevelManager,Platform,WorldEvents,ExitPortal}.js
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

## 8. Current milestone definition of done (Prototype 0.3)

Always show a virtual landscape: the v0.2 rotate-device overlay and portrait pause are removed; in portrait the whole interface is rotated 90°, uses the full screen, keeps the canvas, HUD, menus, tutorial and touch controls inside the rotated area, and keeps touch input accurate. Echo experience finished: obvious recording (REC label), distinct playback (number tag), clear plate/switch cue, short pictogram tutorial, practical stage 03 example. Mobile controls comfortable without overlap, simultaneous move + jump, Echo/RESO distinct. Light polish with better jump/land/echo/plate feedback and a small chime. Production build succeeds; all tests in `docs/TESTING.md` recorded honestly; the six documents (`README`, `GDD`, `TECHNICAL_SPEC`, `TESTING`, `ROADMAP`, `AGENTS`) updated; final report delivered. All 0.1 and 0.2 criteria (five stages, echoes, traps, Resonance, Director, UI, saves, touch rework, echo clarity) still hold.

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
