# AFTERMATH – THE WORLD BETRAYS YOU · Technical Specification (v0.3.1 — THE BETRAYAL REDESIGN)

Sections 1–13 describe the v0.3 architecture and still apply; section 14 records the v0.4 build that is kept in the code, and **section 15 records what changed in v0.3.1 — THE BETRAYAL REDESIGN** (the current release).

## 1. Overview

A static, dependency-light browser game. One HTML page loads a single ES module (`src/main.js`) that boots `Game`. `Game` owns the state machine and the fixed-timestep loop; every other module has one job and talks to the rest through a small API or the `EventBus` on the game instance.

```
index.html
  #stage-layer  -> WebGL canvas (Three.js renderer)
  #fx-layer     -> CSS effect layers (gravity frame, damage/reward flash)
  #ui-root      -> DOM UI: menu, HUD, pause, results, touch controls
```

Runtime dependencies: `three`. Dev dependency: `vite`. No other packages.

## 2. Module map

| Area | Files | Responsibility |
| --- | --- | --- |
| Core | `core/Game.js` | state machine (menu / playing / paused / dying / dead / complete / results), input routing, fixed-step `step(dt)`, render, settings, navigation |
| | `core/GameState.js` | state name constants |
| | `core/EventBus.js` | tiny pub/sub (`on`, `off`, `emit`) |
| | `core/InputManager.js` | keyboard and virtual (touch) actions: `left, right, jump, echo, resonance`; `down()`, `consume()` edges, `setActive()` |
| | `core/SceneManager.js` | renderer, scene, resize, background, camera controller |
| | `core/Camera.js` | orthographic camera: shows 14 world units vertically, follows the player with look-ahead and bounds, shake, zoom punch, snap |
| | `core/Particles.js` | pooled additive point particles (trail, burst, shards) |
| | `core/Effects.js` | additive rings and line flashes |
| | `core/MaterialCache.js` | shared material cache per stage (disposed on unload) |
| | `core/Visuals.js` | colours, easing, neutral helpers, rounded-rect geometry builders, glow sprite texture, cached canvas label sprites (`getLabelTexture`, `makeLabelSprite`) |
| Player | `player/Movement.js` | tuning table (frozen) |
| | `player/Abilities.js` | jump state data: coyote, buffer, double jump, jump cut flag |
| | `player/Player.js` | orb visuals, `update(dt, input, physics, recorder)`, gravity sign, trail, squash and stretch |
| Physics | `physics/Physics2D.js` | `Body`, axis-separated AABB solver, one-way platforms, moving-platform carry, skin width |
| | `physics/Collision.js` | overlap and distance helpers, `boxFromTopLeft` |
| | `physics/CollisionLayers.js` | layer bits and the dynamic mask |
| Echo | `echo/EchoRecorder.js` | 30 Hz recorder with events, 12 s cap, 0.3 s minimum |
| | `echo/EchoPlayback.js` | deterministic replay + 4 s hold + fade, body for sensors, visuals |
| | `echo/EchoManager.js` | up to 3 echoes, eviction, colour order, creation feedback, fade-out poof |
| World | `world/LevelManager.js` | builds a stage from data, drives kinematics and interactions, hints, timing targets, full unload |
| | `world/Platform.js` | solid / soft / metal / moving / hidden platforms |
| | `world/WorldEvents.js` | switches, groups, gates, devices, Receivers, portal |
| | `world/Switch.js`, `world/EnergyDevice.js`, `world/ResonanceNode.js`, `world/Gate.js`, `world/ExitPortal.js`, `world/DecoyExit.js` | individual actors (`DecoyExit` is v0.3.1) |
| | `world/Background.js` | parallax grid, glow blobs, dust, drifting shapes |
| | `world/levels/*.js` | stage data: `trust, doubt, falsepath, memory, paradox, betrayal` + `index.js` (v0.3.1 campaign); `world/levels/legacy/stage01..10.js` = old ten-stage campaign, not imported |
| Traps | `traps/TrapManager.js` | creates traps, `get(id)`, `arm(id)`, `adjustTiming(id, opts)`, reset, dispose |
| | `traps/FakeFloor.js` | collapsing floor: warning (delay), collapse, respawn option, embers and growing cracks |
| | `traps/MovingWall.js` | patrol wall plus one-shot blocker / pop wall with telegraph, trigger, hold and travel rail |
| | `traps/PhantomPlatform.js` | periodic, contact (`stand`) and proximity modes, discovery ticks, re-arm |
| | `traps/GravityTrap.js` | gravity reversal zone: `zone` / `proximity` / `director` trigger, optional echo trigger |
| Resonance | `resonance/ResonanceManager.js` | energy, combo, tiers, triggers, score and energy hooks |
| | `resonance/ChainReaction.js` | pulses, ring growth, node hits, link relay |
| Director | `director/TrollDirector.js` | rule-based observation and stage-listed events |
| Progression | `progression/SaveManager.js` | versioned LocalStorage save with migration and memory fallback |
| | `progression/ScoreManager.js` | score, multiplier, star rating, completion bonus |
| Audio | `audio/AudioManager.js` | procedural Web Audio sounds bound to bus events, master gain, mute |
| UI | `ui/MainMenu.js`, `ui/HUD.js`, `ui/PauseMenu.js`, `ui/ResultsScreen.js`, `ui/TouchControls.js`, `ui/ViewportGate.js`, `ui/settingsUI.js`, `ui/dom.js` | DOM UI modules |

## 3. Game loop and fixed timestep

`Game.loop(now)` runs on `requestAnimationFrame`:

- Frame delta is clamped to 0.1 s.
- In `PLAYING`, `DYING` and `COMPLETE` the accumulator feeds fixed steps of `FIXED_DT = 1/120 s`, at most `MAX_STEPS = 8` per frame; extra backlog is dropped.
- `PAUSED`, `DEAD`, `RESULTS` and `MENU` do not advance the simulation.

One `step(dt)` in `PLAYING`, in order:

1. `gameTime += dt`, `runTime += dt`; consume one-shot `echo` and `resonance` presses.
2. `level.updateKinematics(dt)` — moving platforms, moving walls (may push the player).
3. `player.update(dt, input, physics, recorder)` — horizontal accel/brake, jump state machine, gravity, `physics.moveBody`, landing.
4. `echoes.update(dt)` — replay timelines, hold, expiry.
5. `level.updateInteractions(dt, time)` — switches and groups, signal gates, energy devices, traps, hints, exit portal, then `resonance.update(dt, activeEchoes)` (echo–echo intersections, chain pulses).
6. `director.update(dt)`.
7. Kill plane (`y < stage.killY`) and `recorder.record(dt, player)`.

`_damage()` switches to `DYING` for 0.7 s, then `DEAD` with the death panel. `_onPortal()` switches to `COMPLETE` for 0.95 s of celebration, then `RESULTS`.

**No portrait freeze (v0.3).** The v0.2 portrait branch is gone: `loop()` runs the simulation in every orientation, and `startStage()` / `pause()` have no orientation logic. A portrait device simply gets the virtual landscape layout (section 10.1) and the game keeps playing. `Game.onViewportChange()` is called by `ViewportGate` when the viewport size or orientation changes; it only calls `scene.resize()` and resets the frame clock.

Rendering (`render(dt, time)`) is presentation only: particles, effects, echo visuals, player visuals, platform visuals, camera, background, `scene.render()`, HUD update.

## 4. Physics

- Bodies are centre-based AABBs: `{x, y, hw, hh, vx, vy, layer, mask}`. A pair collides when both `(p.mask & body.layer)` and `(body.mask & p.layer)` are non-zero.
- Layers: `WORLD 1`, `PLATFORM 2`, `TRAP 4`, `GATE 8`, `PLAYER 16`, `ECHO 32`, `ZONE 64`. Dynamic bodies use `DYNAMIC_MASK = WORLD | PLATFORM | TRAP | GATE`.
- `moveBody(body, dt)` resolves X first, then Y. If the body stands on a moving platform (`body.ground`), the platform's per-step delta is added first. Contacts zero the velocity component and set `touchDown / touchUp / hitWall / ground`.
- **One-way platforms** (`oneWay: true`, used by the thin soft platforms of stage 01) are skipped by the horizontal sweep; the vertical sweep catches them only when the body moves down and its previous bottom was above the platform top (`prevY - hh >= top - 0.03`).
- **Skin width.** Wall and ceiling overlap tests use `SKIN = 0.002` less than the exact half-extent sum. Without it, a body resting exactly on a platform touches it at `|dy| === hh + p.hh`, and float rounding (for example `top 1.2 - h/2 0.4 = 0.7999999999999999`) could make that touch look like an overlap, so the horizontal sweep would snap the body to the platform's side face.
- `isFree(body, x, y, exclude)` answers "can this body stand here" and is used by the moving-wall push logic and the Director.
- Kill plane: `player.body.y < stage.killY` → death reason "You fell into the void."
- Placing the player at a spawn (`Player.placeAt`) probes down up to 1.2 units for a floor.

## 5. Echo timeline

`EchoRecorder` keeps `{t, x, y, rot, vx, vy, grounded, jumps, jumpSeq}` samples every `1/30 s` plus `events` (`jump`, `double`, `land`). `stop()` returns `{samples, events, duration}` (or `null` when shorter than `minDuration`).

`EchoPlayback` stores the data and advances a clock by `dt`. Position and rotation are linearly interpolated between the two samples around the clock. When the clock passes `duration`, the echo enters the hold phase for `ECHO_HOLD_TIME = 4.0 s` at the final pose, then fades for 0.6 s and is removed by `EchoManager`. The echo exposes a sensor `body` (`{x, y, hw: 0.4, hh: 0.45, echo: true, echoIndex}`) used by switch zones, energy pillar zones and Resonance echo–echo distance checks; `echo: true` and `echoIndex` (updated by `setColorIndex`) tell a sensor that an echo, not the player, is acting. Echoes never enter the physics solver.

**Echo visuals (v0.3).** The echo mesh is a hollow ring + faint body disc + glow + a white play triangle (`ShapeGeometry`) at the centre + a `1.0 × 0.07` time bar whose left edge is the pivot (`geometry.translate(0.5, 0, 0)`) + a numbered tag sprite (`EchoPlayback.tag`, `makeLabelSprite('1' | '2' | '3', { bg: ECHO_CSS[i] })`) floating at y = 1.05. `renderVisual` sets `timer.scale.x` to the remaining fraction of the timeline (replay) or of the 4 s hold, spins the ring, and fades the tag with the echo. `activateFlash()` sets `flash = 1` (decays at 3.2 / s) which scales and brightens the ring; `EchoManager.flashByIndex(colorIndex)` calls it and emits a ring + particles in the echo colour. When an echo reaches `done`, `EchoManager.update` emits a colour particle burst and a ring at its last position before disposing it. The player gains a recording mark (`Player.recGroup`: two arcs + a dot) and an in-world red `REC` label sprite (`Player.recLabel`, `makeLabelSprite('REC', …)`, y follows `gravitySign`, opacity blinks), both driven by `setRecording(flag)` each rendered frame and by `Game.render`: playing + `echoEnabled` + `recorder.active`. `getLabelTexture` caches one canvas texture per (text, colour, size) key, so the labels are created once and reused; there are no image assets.

## 6. World triggers

- **Switch:** zone above the pad (`hw = w/2 - 0.04`, `hh = 0.5`). `active` while any body (player or echo) overlaps; `engaged = active` plus a 0.12 s linger. `WorldEvents` finds which echo overlaps (`echoIndex`) and passes it to `engage(active, byEcho, dt, echoIndex)`. When a switch turns active because of an echo, the pad turns in the echo colour, a white ring pops, and an `echo:interact { kind: 'switch', id, echoIndex }` record is queued. The queue is emitted after the switch-group pass so the echo message is the last HUD toast of that step. An energy pillar does the same on completion (`echo:interact { kind: 'device', id, echoIndex }`) and tints its core in the echo colour while an echo charges it. `HUD` listens to `echo:interact` for the toast, `Game` calls `echoes.flashByIndex`, `AudioManager` plays `echoInteract(echoIndex)` (base pitch 660 + 110 × echoIndex). Any plate going down also triggers a small screen shake (`Game` on `switch:changed` active, 0.045 / 0.12 s). While a plate is `active && byEcho`, `Switch.updateVisual` blinks its light brighter (`0.72 + 0.28·sin(10t)`) and every 0.55 s emits a ring plus 3 particles in the echo colour (`pulseT`).
- **Switch groups:** a gate with `mode: 'switch'` and a matching `group` opens while every switch in its group is engaged. `stayOpen` is a grace timer; the slab's physics body is removed from collision while open and restored when closed. When all switches become `active` at the same time, `resonance.onSwitchGroup()` fires (+10 energy, small pulse, combo +1).
- **Signal gates:** `mode: 'signal'` with `gate` and `required`. Open while at least `required` Receivers with that `gate` tag are active. They stay open for the rest of the attempt.
- **Energy pillar:** zone `w/2 + 0.18` wide and 0.95 high above the floor. Any body charges it at `1 / chargeTime` per second; when complete it emits `energy` (default 25), starts its cooldown, scores +25 and tells `resonance.onDeviceCharged()`. Two different pillars completed within 6 s fire a sequence pulse (+1 combo, +10 energy effectively from the pillar but combo via the sequence).
- **Exit portal:** overlap with the player triggers `onComplete` once.
- **Gate geometry convention:** level data gives the floor level in `top` and the height in `h`; the slab spans `[top, top + h]`. **GravityTrap** uses the same convention for its trigger zone.

## 7. Resonance chain algorithm

`ChainReaction` stores pulses `{x, y, r0, r1, t, dur, links, depth, hit:Set, source}`. `update(dt)` advances `t`; radius is `r0 + (r1 - r0) * easeOutCubic(clamp(t / dur))`. For each node not yet in `p.hit`:

- `chainOnly` nodes are skipped unless the pulse has `links`.
- A pulse with `links` only touches nodes listed in `links`.
- A hit needs `distance(node, pulse) <= radius`. The node is added to `p.hit`. If it is already `active`, nothing else happens.

Otherwise the node is lit (`node.signal()`), `chainCount` increases (window 2.5 s), and `ResonanceManager._onNodeSignal` escalates the combo (+1 → multiplier tier), adds `100 × multiplier` score, spawns particles and a ring, and emits `node:hit`. If the node has `links`, a child pulse is fired at the node with `delay 0.1 s`, `dur 0.42 s`, `radius = linkRadius`, `links = node.links`, `depth + 1` and the **same `hit` set**, which is what makes loops terminate. Visual rings are spawned by `Effects`.

`ResonanceManager.update` also checks all pairs of active echoes: distance ≤ 0.75 triggers `_echoIntersect` (+8 energy, +1 combo, 2 s cooldown per pair).

## 8. Troll Director

`update(dt)` accumulates `time`, counts down the cooldown, ages the idle-jump window (2.6 s), tracks pacing reversals (direction flips within 5 units of an anchor; reset after moving more than 6 units) and per-event area timers for `timeInArea`. Stats come from bus events: `player:jump` (in-place when `|vx| < 1.6`), `player:died` (deaths and `trapFailures[trap]`), `echo:created`, `switch:changed` (echo presses).

When `cooldown <= 0`, the player is alive and `firedCount < maxEvents`, events are tested in data order. The first event whose condition is met, that was not used in this attempt and whose action passes `_safeToFire()` fires. `_fire()` performs the action through `level.getPlatform`, `level.adjustTiming`, `traps.get` / `traps.arm`, `resonance.addEnergy` or a hint event, then marks it used, counts it, pushes to `fired` and sets the cooldown.

`load(stage)` (new stage run) clears stats. `resetAttempt()` (respawn) clears used tricks, fired list, pacing, area timers and idle jumps, keeps `deaths` and `trapFailures`, and sets a 1.2 s respawn cooldown. No randomness is used anywhere.

`Game` passes `trapAccess = { get(id), arm(id), list() }` that always resolves against the current `LevelManager.traps`, because the trap manager is rebuilt on every stage load.

**Director in 0.4.** `_trackAvoidance()` walks every trap each step: while a trap is in a warning state (`warning` / `warn` / `telegraph`) and the player is within 2.6 units of its box, the trap id is stored in `threats`; when the player then leaves that radius alive, `stats.trapAvoids` and `stats.trapAvoidsByType[trap.type]` increase. Condition type `trapAvoidance { trap?, count?, area? }` reads them. `lastFiredAttempt` (Map id -> attempt) records on which attempt an event last fired; `_repeatAllowed()` skips an event while `attempt - lastFiredAttempt < = repeatGap` (default 1, so never on the next attempt), and `_attemptAllowed()` applies optional `attemptMin` / `attemptMax`. `setDisabled(flag)` is the global off switch used by `?director=0`. Safety checks use `trap.body || trap.zone` (gravity traps alias `body` to `zone`), require a resting state (`solid` / `idle`) for `armTrap` and `activatePlatform` (trap), a grounded player, and a safety margin (1.6 units for `armTrap`, 2.0 for `activatePlatform`).

## 9. Save data

LocalStorage key `aftermath.save.v1` (the key name did not change; **the stored version is 2 since v0.3.1** — see section 15.4):

```json
{
  "version": 1,
  "unlocked": 1,  // 1..10 (TOTAL_STAGES = 10 in 0.4; 6 and version 2 in v0.3.1)
  "completed": { "01": true },
  "stages": { "01": { "completed": true, "bestScore": 700, "bestTime": 7.9, "stars": 3, "deaths": 0, "maxCombo": 0 } },
  "settings": { "sfx": true, "master": 0.8, "screenShake": true, "particles": true },
  "updatedAt": 0
}
```

`SaveManager.detectStorage()` probes LocalStorage with a write/remove; any exception yields `null` and `available = false` (memory-only session). `migrate(raw)` fills missing fields, clamps ranges, drops stages with a future version number and is the single place for future upgrades. `save()` catches quota or revoked-storage errors and falls back to memory. `recordResult()` only writes improvements and unlocks the next stage. `resetProgress()` keeps settings.

## 10. Audio

`AudioManager` creates the `AudioContext` lazily on the first `pointerdown` or `keydown` (`unlock()`), so nothing plays before a user gesture. Sounds are generated with oscillators, gain envelopes and a cached noise buffer: jump, double jump, land, echo create, echo blip, echo end, switch, device charge, gate, pulse, node hit, fake-floor warning and collapse, wall telegraph (servo rumble) and firewall trigger (thud), phantom warning and fade, gravity warning, gravity flip and restore, death, completion, tutorial-done chime, UI click, denied pulse. Since 0.4 `trap:warning` and `trap:triggered` carry the trap type and `AudioManager` switches the sound on `event.trap` (fakeFloor / movingWall / phantomPlatform; anything else uses the old default). All are connected through one master gain (`master`, 0–1) and muted by the SOUND toggle (`sfx`). Settings changes are applied live and persisted.

## 10.1 Virtual landscape and ViewportGate (v0.3)

`ui/ViewportGate.js` replaces `ui/OrientationGate.js` (deleted). It is created in `Game._buildUI` and initialised in `Game.init` after touch mode is set.

- **Measurement.** `refresh()` reads `window.innerWidth` / `window.innerHeight` (rounded, at least 1). `portrait = innerHeight > innerWidth`. Logical landscape size: `width = portrait ? innerHeight : innerWidth`, `height = portrait ? innerWidth : innerHeight`. It writes `--vland-w` / `--vland-h` on `<html>`, toggles `body.virtual-landscape` and sets `body.dataset.layout` to `virtual` or `native`. When the layout changed it calls `game.onViewportChange({ portrait, width, height })`, which calls `scene.resize()`.
- **Events.** `resize`, `orientationchange`, `visualViewport.resize` and `screen.orientation.change` all schedule one `refresh()` per animation frame (`_scheduleRefresh`), so rotating the device or resizing the window updates the layout live without depending on the Screen Orientation API.
- **CSS rotation.** `body.virtual-landscape #app { inset: auto; top: 0; left: 0; width: var(--vland-w); height: var(--vland-h); transform-origin: 0 0; transform: translateX(var(--vland-h)) rotate(90deg); }`. The logical point (x, y) therefore lands on physical pixel (Wp − y, x): the app is rotated 90° clockwise, its top edge is the physical right edge of the phone, and the rotated box covers the whole physical viewport. In native landscape `#app` keeps `position: fixed; inset: 0`. There is no overlay, no warning and no unused bar.
- **Logical layout.** `#app` is a CSS size container (`container-type: size`). All width/height `@media` rules in `styles/{main,menu,game}.css` are `@container` rules, and `vw` / `vh` lengths became `cqw` / `cqh`. The layout, HUD breakpoints, menu sizes and touch sizes therefore depend on the logical landscape box only: a 390 × 844 phone produces the same 844 × 390 layout as an 844 × 390 phone. `prefers-reduced-motion` stays a media query.
- **Canvas and camera.** `SceneManager.resize()` uses `this.container.clientWidth` / `clientHeight` (the `#stage-layer` inside `#app`), so the drawing buffer and canvas are `width × height` of the logical box and `cameraCtl.setAspect(w / h)` is the landscape aspect (for example 844 / 390 = 2.164 on a 390 × 844 phone). The CSS transform scales nothing, so there is no distortion. The orthographic camera keeps 14 world units vertically and at least 16 horizontally.
- **Input.** `InputManager` is action based: `TouchControls` calls `setVirtual(action, bool)` from `pointerdown` / `pointerup` on the button that received the event. The browser hit-tests pointer events through the CSS transform, so the event target is the rotated button, with the correct `pointerId`; no code maps screen coordinates. `TouchControls` still tracks pointers by id, captures them and swallows `touchmove` / `gesturestart` while playing, so scrolling and zoom are blocked in both layouts. `#app`, `html` and `body` all have `overflow: hidden`; the QA run confirms `scrollWidth === innerWidth` and `scrollHeight === innerHeight` in virtual landscape.
- **Optional lock.** `tryLock()` still runs once on the first `pointerdown` / `keydown` (capture phase). It returns immediately when `screen.orientation.lock` is missing (`lockState = 'unsupported'`) or when neither touch mode nor a coarse pointer is present (desktop stays windowed). Otherwise it requests fullscreen on `document.documentElement`, then calls `screen.orientation.lock('landscape')`. Results: `pending`, `locked`, `denied`, `unsupported`, `lock-requested`. Nothing in the layout depends on it; if the browser grants the lock the device turns to native landscape and `refresh()` switches the layout back to `native`.
- **Touch sizes.** Defaults: LEFT / RIGHT 76 px, JUMP 96 px, ECHO 76 px, RESO 68 px (raised 28 px). `@container (max-height: 470px)`: 68 / 88 / 68 / 60 px (raised 22 px). `@container (max-width: 600px)`: 60 / 78 / 62 / 58 px (raised 18 px). Every target is at least 54 px and clusters never overlap.
- **HUD breakpoints.** `@container (max-width: 1100px)` hides stage name and timer; `@container (max-width: 720px)` also hides the recorder meter/label and narrows the energy bar so the pause button stays on screen.

## 10.2 Touch input handling (v0.2, works in virtual landscape)

`TouchControls` keeps `Map<pointerId, {action, btn}>`. `pointerdown` on a `[data-touch]` button (only when touch mode is on) prevents the default, captures the pointer, stores the mapping, adds `.is-down` and calls `InputManager.setVirtual(action, true)`. `pointerup`, `pointercancel` and `lostpointercapture` remove that pointer and release the action only if no other pointer (or held key) still uses it. `releaseAll()` clears the map, every virtual action and every `.is-down`. `window.blur` and `visibilitychange` release everything. A document-level `touchmove` listener calls `preventDefault()` while touch mode is on and `body.dataset.state` is `playing` or `dying`; `gesturestart` is prevented in the same states. `setHint(action, flag)` toggles `.is-hint` (used by the stage 03 tutorial on ECHO). Because the whole control layer lives inside the rotated `#app`, the same code serves native and virtual landscape.

## 10.3 Echo tutorial data (v0.2, short pictogram steps in v0.3)

A stage may define `tutorial: { title, done, steps: [{ check, icon, text }] }`. `HUD.show(stageDef)` stores it, renders the card (`aside.hud-tutorial`, step count, text, pictogram, dots) and `HUD._updateTutorial(dt, game)` checks the current step in `update()`. Checks: `playerOnPlate` (player body overlaps any switch zone), `echoOnPlate` (any echo body overlaps any switch zone), `gateOpen` (any gate is open), `nearExit` (player x ≥ exit.x − 3). Steps advance in order and never go back; when all are done the card shows the `done` line with an orb → portal pictogram, emits `tutorial:done` once (played by `AudioManager.tutorialDone()`) and fades (`is-done`). Only stage 03 defines a tutorial, so other stages show no card. `icon` selects one of four CSS pictograms defined in `HUD.js` (`PICTO`: `walk`, `call`, `hold`, `run`) built from `styles/game.css` `.tut-pic` / `.pic-*` shapes: orb → plate, orb → ECHO pill, echo → plate + door, orb → door → portal.

## 11. Rendering and performance

- Single WebGL renderer, antialias on, pixel ratio capped at 2, orthographic camera. World objects are `MeshBasicMaterial` (no lights) with additive glow sprites and line loops; geometry and materials are shared per stage through `MaterialCache` and disposed in `LevelManager.unload()`.
- Z layers: background −9…−3, level 0…1.3, effects 1.5, echoes 1.6, player 2.
- Draw calls measured in the test run: 19–26 per frame in play (stage 01–05), 5 on the menu.
- Particles are a single pooled `Points` object (800 particles); trails, bursts and shards reuse the pool.
- Echoes, rings and particles are removed when finished; stage unload disposes every geometry and material and clears the physics world. Label sprites share cached canvas textures, so the v0.3 labels add no per-frame allocations.
- No per-frame allocations in the hot loops beyond small sensor arrays reused per step (`_playerBodies`, scratch array in `WorldEvents`).
- v0.4 adds no per-frame allocations: the new trap state machines are plain fields, the telegraph/discovery visuals reuse geometry built in each trap's constructor, and collapsing-floor embers use the existing pooled particle system. One-shot walls add one two-point `THREE.Line` rail each.

## 12. QA hooks

- `window.aftermath` is the `Game` instance (used by the automated tests in `docs/TESTING.md`). `aftermath.viewport` exposes `portrait`, `virtual`, `width`, `height`, `lockState`, `refresh()`; `aftermath.hud.tutStep` exposes the tutorial progress; `aftermath.player.recording`, `aftermath.player.recGroup.visible` and `aftermath.player.recLabel.visible` expose the recording mark; each echo exposes `tag`, `colorIndex`, `holding`, `done`. `document.body.classList.contains('virtual-landscape')` and `document.body.dataset.layout` (`virtual` / `native`) show the active layout.
- URL parameters: `?stage=1..6` starts that stage directly in v0.3.1 (the old ten-stage build used `1..10`); `?menu=levels` or `?menu=settings` opens that menu view; `?touch=1` / `?touch=0` forces touch mode on or off; `?director=0` (or `off`) disables the Troll Director for every stage.
- `aftermath.director` exposes `enabled`, `events`, `attempt`, `fired`, `firedCount`, `repeatGap`, `stats` (`trapAvoids`, `trapAvoidsByType`, `trapFailures`, `deaths`, ...) and `setDisabled(flag)`. Trap instances expose `state`, `armed`, `active`, `s` (moving wall sweep 0..1), `cycleT`, `discovered`, `proxArmed`, `rearmT` for QA.
- `InputManager.setVirtual(action, bool)` is the same entry point the touch buttons use, so scripted input exercises the real gameplay path.

## 13. Build and deployment

- `vite.config.js`: `base: './'`, output `dist/`.
- `.github/workflows/deploy.yml`: on push to `main` (or manual dispatch) → `npm ci`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` (`dist/`), `actions/deploy-pages`. Permissions: `contents: read`, `pages: write`, `id-token: write`. Pages source must be set to **GitHub Actions**.

## 14. Betrayal Expansion (v0.4)

Version 0.4.0. No new dependency, no new trap module, no change to movement, physics, echo timeline, Resonance rules or virtual landscape. The five new stages are plain data files (`stage06.js` … `stage10.js`) registered in `world/levels/index.js`; `SaveManager.TOTAL_STAGES` is now 10 and `ResultsScreen` shows its finale line after stage 10.

### 14.1 FakeFloor (collapsing floor)

- Data: `{ id, x, top, w, h, delay = 0.5, lethal = true, dormant = false, respawn = 1.7 }`. New: `respawn: false` (or `0`) makes `respawnEnabled = false`: after the fall animation the floor stays `gone` with `timer = Infinity` until `reset()` on a retry.
- States: `solid` → `warning` (`delay` s) → `collapsing` (body `solid = false`; `FALL_TIME = 0.85` s) → `gone` (`respawn` s) → `solid`. The kill check stays: the player dies only if `p.body.ground === this.body` at the moment of collapse, so leaving the floor in time is always safe.
- Warning visuals: the strip blinks red, the slab shakes, `cracks.scale.y` grows from 0.55 to 1 with the warning progress, and one ember particle is emitted every 0.09 s from the surface through the shared pooled `Particles`. Events: `trap:warning { trap: 'fakeFloor', id, x, y, delay }`, `trap:triggered`, `trap:reset`.
- `adjustTiming` still clamps the fuse to 0.25–1.1 s.

### 14.2 MovingWall (betrayal wall)

- Data additions: `oneShot = false`, `telegraph = 0.45`, `hold = Infinity`, `singleUse = true`, `trigger = { type: 'line', x, dir? } | { type: 'proximity', dist }`.
- Patrol walls (`oneShot` false) use exactly the 0.1–0.3 code path: `active = !dormant`, `_computeS(dt)` smoothstep sweep, `_applyPosition` pushes the player and crushes only if both pushes are blocked. `activate()` and `arm()` both call `_startTelegraph()`; when `dormant` is set the wall stands still until armed, and now shows a telegraph before it moves.
- One-shot walls start parked at `s = 0` (centre − range), `state = 'idle'`, `active = false`, `armed = false`. `updateKinematics` runs the state machine:
  - `idle`: if `triggerArmed` and the trigger is met (line: player on the given side; proximity: player within `dist` horizontally and `dist + 2.5` vertically), call `_startTelegraph()`.
  - `telegraph` (`telegraphTime` s): body does not move; `update()` flashes the outline and chevrons amber/red and shakes the sprite around the body. Emits `trap:armed` and `trap:warning { trap: 'movingWall', telegraph: true, delay }`.
  - `active`: `s = smoothstep(sweepT / sweepTime)` with `sweepTime = clamp(period / 2 - pause, 0.2, 4)`. At `s = 1` it enters `hold` for `hold` seconds (`Infinity` = permanent blocker; set via `hold: Infinity` default or `hold: null`), or with `hold: 0` goes straight to `returning`.
  - `returning`: `s = 1 - smoothstep(...)`. At `s = 0` the wall parks, `active = false`, `armed = false`, `state = singleUse ? 'done' : 'idle'`.
- Teleports are never used for the push: the same `_pushBody` runs on every moving step, so a rising wall lifts the player onto its top or pushes them sideways; a closing wall cannot kill without both sides being blocked by other geometry. A thin orange `Line` rail spans the full travel path at z = 0.6 for every one-shot wall.
- `adjustTiming` on a one-shot wall stretches its telegraph (0.25–1.4 s); on a patrol wall it changes the period as before. `reset()` restores parked/idle state and `triggerArmed = true`.

### 14.3 PhantomPlatform (phantom platform)

- Data additions: `mode: 'proximity'`, `range = 3.0`, `rearm = 1.0` (`mode: 'contact'` is accepted as an alias of `'stand'`).
- `proximity` loop: `_near(range)` tests the player's horizontal distance from the platform edge and a vertical band of 4.5 units. While `solid` and near, a ready platform (`proxArmed`) enters `warn` for `delay` s; `warn` → `ghost` for `ghost` s; `ghost` → `solid` once the player no longer overlaps (`rearmT = rearm`); the timer counts down only while the player stays near, and reaching zero sets `proxArmed = true` again. Leaving the range resets `proxArmed = true` at once.
- `_setState(next, warnDelay)` now emits `trap:warning { trap, id, x, y, delay, mode }` for every transition into `warn` (periodic, stand and proximity), sets `discovered = true` on `warn` and `ghost`, and keeps the physics body in sync (`body.solid = next !== 'ghost'`).
- `_updateVisual`: after discovery the dashed `ghostTicks` line stays visible (`ghostTicks.visible = ghostOp > 0.004`, opacity 0.11 ± 0.05 while solid) and the strip is slightly brighter, so a phantom platform can be recognised on the next visit. `discovered` survives `reset()`; a respawn rebuilds the level through `LevelManager.load()`, so it is per attempt.

### 14.4 GravityTrap (gravity betrayal)

- Data additions: `trigger = 'zone' | 'proximity' | 'director'`, `radius = 3.2`, `echoTrigger = false`. `this.body = this.zone` so the Director's fairness code can use the zone box uniformly.
- `triggered` = zone/proximity overlap by the player (proximity expands the zone by `radius`), or an echo body overlapping the zone when `echoTrigger` is on. `idle` starts the sequence when `armed && triggered && gravitySign > 0`.
- `armed` starts `true` for `zone` and `proximity` and `false` for `director`; it is re-armed when the player is no longer triggering, except for `director` zones, which `arm()` sets once (the next contact consumes it). `arm()` emits `trap:armed`. The existing `warning → active → cooldown → idle` sequence, `affectEchoes` sleep option, gravity restore and jump reset are unchanged.

### 14.5 Game, traps and events (0.4)

- `Game.init` reads `?director=0|off` and calls `director.setDisabled(true)`.
- `Game` shakes harder on `trap:triggered` for fake floors and walls (0.30 / 0.34 s) and gives a wall telegraph a small zoom punch on `trap:warning` (0.008). `trap:warning` / `trap:triggered` consumers (`AudioManager`) receive `event.trap`.
- `TrapManager` is unchanged apart from docs: `arm(id)` calls `arm()` first, then `activate()`, so all four modules answer the Director.
- All trap state machines allocate nothing per step; the only new geometry is the optional rail line for one-shot walls (created and disposed with the trap).

### 14.6 Stages added (data)

| Stage | Traps (ids) | Director | Echo |
| --- | --- | --- | --- |
| 06 COLLAPSE | fakeFloor f1 (10–14.5, 1.0 s), f2 (14.5–19, 0.75 s), f3 (27–30.5, 0.65 s), f4 (30.5–34, 0.9 s), f5 (42–46, 0.85 s) | none | off |
| 07 THE WALL | movingWall mw1 (patrol x 18.5, y 2.1, range 2, period 3.8, pause 0.9), mw2 (blocker, x 24.6, h 5, range 2.5, line 29.5, telegraph 0.5, permanent), mw3 (pop, x 36.5, h 4.2, range 2.1, line 29.5, telegraph 0.6, hold 2.0) | 3 events, max 2 | off |
| 08 PHANTOM | phantomPlatform pp1 (18–23.5, periodic 2.8 / 1.0), pp2 (32–36.5, stand, delay 0.9, ghost 1.5), pp3 (46–50.5, proximity, range 3, delay 0.6, ghost 1.4, rearm 1.6) | none | off |
| 09 GRAVITY | gravityTrap gt1 (x 17, zone, duration 2.6), gt2 (x 44, proximity, radius 3.2, duration 2.4), gt3 (x 25.5, director, duration 2.2) | 1 event (`arm-gravity`), max 1 | off |
| 10 BETRAYAL | fakeFloor f1, f2, f3; phantomPlatform pp1 (periodic 2.8 / 1.1); gravityTrap gt1 (zone, duration 2.4); plate s1 + switch gate d1 (stayOpen 0.45) | 4 events, max 3 | on |

Floors under gravity sections are longer than the ceilings above them (stage 09: G2 37–68, ceiling2 38–56; stage 10: G3 50–80, ceiling 50.5–64) so a player who keeps running on the ceiling is still over safe ground when gravity restores. Kill plane and bounds are unchanged in style (`killY: -4.6`).


## 15. v0.3.1 — THE BETRAYAL REDESIGN

Version 0.3.1. No rebuild, no Three.js replacement, no new dependency (still `three` + dev `vite`). Movement, physics, the echo timeline, Resonance, the virtual landscape, audio and the trap modules from v0.4 are untouched. Every new field is optional, so the v0.4 stage data in `legacy/` still loads if it is imported again.

### 15.1 Campaign swap and legacy folder

- `src/world/levels/index.js` imports only `trust.js`, `doubt.js`, `falsepath.js`, `memory.js`, `paradox.js`, `betrayal.js` (ids `'01'` … `'06'`, index 1..6). `STAGE_COUNT` is 6.
- The ten old files moved to `src/world/levels/legacy/stage01.js` … `stage10.js` (import path fixed to `../../../core/Visuals.js`) plus `legacy/README.md`. They are not imported anywhere.
- Main menu `logo-studio` text: `SAKKA LABS / v0.3.1 — THE BETRAYAL REDESIGN`. `package.json` version `0.3.1`. `ResultsScreen` finale: `ALL SIX STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.`

### 15.2 New mechanics (small extensions, no new trap module)

| Module | Addition | Notes |
| --- | --- | --- |
| `world/DecoyExit.js` (new, ~90 lines) | Gold ring actor with the same look as `ExitPortal`. Data: `decoys: [{ id, x, top, to: { x, top } }]` | `update(dt, playerBody, physics, camera)`: when the player overlaps the ring and it is still active: `player.placeAt(to.x, to.top, physics)`, `camera.snapTo(...)`, `bus.emit('decoy:triggered', { id, x, y })`, ring effect, fade out, `active = false`. A thin red hairline inside the ring flickers (`tell`). No collision body, no death. `WorldEvents` loads them into `this.decoys` and disposes them with the stage; `HUD` listens to `decoy:triggered` for the red toast `THE EXIT WAS A LIE` |
| `world/Switch.js` | `onlyEcho`, `color` | When `onlyEcho` is true the switch ignores the player body and engages only when an echo body overlaps `zone` (`echoIndex >= 0`). Violet **ECHO** label sprite above the pad (`makeLabelSprite('ECHO', …)`), colour from `color` (default `COLORS.purple`) |
| `world/Gate.js` | `color`, `mode: 'trigger'`, `source`, `latched` | `mode: 'trigger'` with `source: <trap id>`: `WorldEvents` reads `ctx.traps.get(source)` each step and keeps the gate open while `trap.state === 'active' || trap.firedOnce` (it latches, so the gate stays open after the trap returns to idle). Colour tints the slab and frame (default `COLORS.orange`) |
| `traps/GravityTrap.js` | `trigger: 'echo'`, `firedOnce` | `trigger: 'echo'` fires only from echo bodies (`body.echo === true`), never from the player. `firedOnce` is set when the zone fires and never cleared during the attempt; a `firedOnce` zone does not fire a second time. Violet **ECHO** label above the zone |
| `world/WorldEvents.js` | `decoys` array (load / update / dispose); trigger-gate pass reading `ctx.traps` | The trigger-gate pass runs before the switch-group pass. `ctx.traps` is set by `LevelManager` before `world.load` and nulled on unload |
| `world/LevelManager.js` | `ctx.traps` wiring; `hints[]` accept optional `minY` / `maxY` | Hint lookup can be limited to a y band (not used by the six v0.3.1 stages but available for data) |

Nothing here changes the v0.4 trap behaviour: `FakeFloor`, `MovingWall`, `PhantomPlatform` and the old `GravityTrap` options work as documented in section 14.

### 15.3 Director in the v0.3.1 campaign

The six stage files configure the Director with `hint` actions only (`trust` and `doubt`: `enabled: false`; `falsepath`, `memory`, `paradox`, `betrayal`: `maxEvents: 2`, two hint events each — see `docs/GDD.md` §6). The hint overlay (`#hud-hint` line) shows no lock of its own; the Director writes through `director:event { kind: 'hint', text }` exactly as before. The code still supports all v0.4 actions, and no gate in `TrollDirector` was changed in v0.3.1.

### 15.4 Save format (version 2)

- `SaveManager.SAVE_VERSION = 2`, `TOTAL_STAGES = 6`. `unlocked` is clamped to `1..6`.
- `migrate(raw)`: missing fields are filled as before. When `raw.version < 2` the stage progress (`unlocked`, `completed`, `stages`) is reset (`unlocked = 1`, `completed = {}`, `stages = {}`) and a flag `oldCampaign: true` records that the save came from the old campaign; `settings` are kept unchanged. The stored `version` becomes 2. A save with `oldCampaign` is treated as a normal fresh save from then on.

### 15.5 Level data conventions used by the six stages

- Platform `top` is the top surface, `h` grows down. Gate and `GravityTrap` `top` is the floor level, `h` grows up (`h ≥ 6.0` blocks a double jump: rise 4.64 u).
- Ceiling: `top` 8.0, `h` 2.4 → underside at 5.6; the inverted player's centre is `ceiling top − h − 0.42 = 5.18`.
- FALSE PATH `lintel` platform: `x 37, top 12, w 1.0, h 7.0` → spans y 5.0 … 12.0, overlapping the ceiling and reaching below its underside, so the open gate column is still blocked above the gate slab (`h 6.2` = 0 … 6.2).
- MEMORY runway numbers: d2 at x 80, exit 92.5, g1 10.5–82, gap 82–85, g2 85–97. Echo hold = `d + 4.0 s` where `d` = recording duration when ECHO is pressed (it includes the wait on the plate). Run from the plate (x ≈ 20.7) to the gate ≈ 8.0 s. With recording `t_a2 + W` (t_a2 ≈ 3.0 s from the start to the second plate, W = waiting time) the gate closes at `t_a2 + W + 4.0 + 0.3` s after the press: W = 0 fails by ≈ 0.9 s, W = 2.5 s passes with ≈ 1.6 s margin.
- BETRAYAL numbers: d1 25.2 (h 6.0, group `g1` = sE1 + sP1, stayOpen 1.2); f1 33–36.5 delay 0.85; f2 36.5–40 delay 0.8; pit 30–33 and 44–46.5; gt1 47.5–50.5 (warning 0.5, duration 2.8); ceiling 46–71 (top 8.0, h 2.4); g4 62–84; f3 66–74 delay 1.35 (a running player crosses all 8 units in 1.08 s); d2 79 (`trigger`, source `gt1`); exit 82.5.

### 15.6 QA

`qa/v031play.mjs` (bot, six stages) and `qa/v031.mjs` (94 checks) are local and git-ignored like the earlier QA scripts. The bot drives the game through `InputManager.setVirtual()` and real DOM clicks only; the checks read game state through `window.aftermath`. Results and gaps: `docs/TESTING.md` Part 6.
