# AFTERMATH – THE WORLD BETRAYS YOU · Testing (Prototype 0.1)

This file lists only tests that were really run, with their real results. Nothing in it is planned or assumed.

## 1. Environment

- Node v24.22.1, npm 11.19.1, Linux x86_64 (cloud sandbox).
- Browser: Chromium "headless shell" 161.0.8219.4 driven by `playwright-core` 1.66.1.
- WebGL: software rendering (ANGLE + SwiftShader), because the sandbox has no GPU. Frame rates reported here are therefore **not** representative of real hardware.
- Game served two ways: the Vite dev server (`npm run dev`) and the production build through `vite preview` (`npm run build`, port 4173). The final results below are from the **production build**.
- Fonts in the sandbox were provided by an extracted Debian sysroot; this only affected the test machine, not the project.

## 2. Production build

`npm run build` (Vite 8.4.6):

```
✓ 65 modules transformed.
dist/index.html                   1.12 kB │ gzip:   0.56 kB
dist/assets/index-DEkxXUf6.css   25.60 kB │ gzip:   6.34 kB
dist/assets/index-CdYS-6Qh.js   709.24 kB │ gzip: 180.39 kB
✓ built in 317ms
```

Exit code 0. `vite preview` answered HTTP 200 for `/`.

## 3. Automated full playthrough (production build)

Script: a Playwright bot that drives the game **only** through `InputManager.setVirtual()` (the same entry point as the touch buttons) and real DOM clicks on the game's own buttons. It starts at the main menu, presses PLAY, clears stage 01, clicks NEXT STAGE, and so on to the end of stage 05. Jumps are issued inside the page on a `requestAnimationFrame` tick so timing does not depend on the test round trip. Viewport 640 × 360 to keep the software renderer fast (25–52 fps).

Result: **all five stages cleared, zero deaths, three stars each, console clean.**

| Stage | Score | Time | Deaths | Stars | Best combo | Unlocked after | In save |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 AWAKENING | 700 | 7.97 s | 0 | 3 | – | 2 | 2 |
| 02 FIRST BETRAYAL | 700 | 7.96 s | 0 | 3 | – | 3 | 3 |
| 03 THE ECHO | 950 | 5.73 s | 0 | 3 | 2 / x2 DOUBLE | 4 | 4 |
| 04 FALSE PATH | 700 | 13.32 s | 0 | 3 | – | 5 | 5 |
| 05 RESONANCE | 20775 | 21.12 s | 0 | 3 | 7 / x8 ULTRA | 5 | 5 |

Notes from the run log:

- Stage 03: the player ran to the door and was **blocked** at x = 24.2 while the echo was still on its way; the door opened only when the echo reached the plate, then the player walked through to the portal.
- Stage 04: waited at x = 14.97 for the moving wall, crossed when its bottom was above 1.3; passed the two phantom platforms on their rhythm; the dormant fake floor stayed disarmed (`armed: false`) while the bot ran across it without jumping; waited for the second wall.
- Stage 05: pillar 1 charged (+25), pillar 2 charged (+25 plus the sequence step, energy 50), echo 1 held plate s1, echo 2 held plate s2, gate d1 opened with combo 3, pillars 3 and 4 kept energy at 100; gravity flipped at x = 54.8, the player was carried to the ceiling, stopped at the signal gate, gravity returned and the player landed at x = 62.16; one pulse lit n1, n2 and the sealed n3; gate d2 opened; portal reached.
- In an earlier run of the same script (dev server, lower frame rate) stage 05 ended with best combo 4 / MEGA x5 and score 2750, because the switch-group step fell outside the 4 s combo window. Both outcomes are valid; the combo is timing dependent by design.

## 4. Automated flow tests (production build): 50 / 50 passed

Script: separate browser contexts per section, real keyboard events (`page.keyboard`) and real mouse events on the touch buttons.

| ID | Test | Result |
| --- | --- | --- |
| A1 | `?stage=1` starts stage 01 directly at x = 2.2 | PASS |
| A2 | `D` key moves the player right (x 2.2 → 6.07 in 0.7 s at ~11 fps) | PASS |
| A3 | `Space` makes the player leave the ground (y 0.42 → 2.18) | PASS |
| A4 | Web Audio context is created after a key gesture and is `running` | PASS |
| A5 | `Esc` pauses: pause overlay shown, timer frozen for 0.45 s | PASS |
| A6 | `Esc` again resumes | PASS |
| A7 | Pause → RESTART STAGE resets position and timer | PASS |
| A8 | Pause → MAIN MENU returns to the menu | PASS |
| A9 | No console errors in section A | PASS |
| B1 | FakeFloor (f1) warns, collapses and kills the player; death screen shows "The floor gave way beneath you." | PASS |
| B2 | `R` retries after death (back at start, deaths counter kept) | PASS |
| B3 | RETRY button on the death screen works (second fake floor, deaths = 2) | PASS |
| B4 | Troll Director fires `mercy-fake` after two fake-floor failures; f1 delay 0.75 → 1.0 s | PASS |
| B5 | No console errors in section B | PASS |
| C1 | Echo limit: 1, 2, 3 echoes; a 4th evicts the oldest (ids 1,2,3 → 2,3,4) | PASS |
| C2 | No console errors in section C | PASS |
| D1 | Three in-place jumps on G2 in stage 04 make the Director fire `arm-floor` and arm f1 | PASS |
| D2 | No console errors in section D | PASS |
| E1 | `?menu=settings` opens the settings view with SOUND, VOLUME, SCREEN SHAKE, PARTICLES | PASS |
| E2 | Toggling SOUND and PARTICLES and moving VOLUME to 0.45 is applied and written to `aftermath.save.v1` | PASS |
| E3 | Settings survive a page reload; audio reports `sfxOn: false` | PASS |
| E4 | Reaching the portal shows the results screen | PASS |
| E5 | Unlocked stage 02 persists after reload; PLAY shows "STAGE 02 / FIRST BETRAYAL" | PASS |
| E6 | Levels view: stage 01 cleared with best score, 02 open, 03–05 locked | PASS |
| E7 | Clicking a locked stage card does nothing | PASS |
| E8 | Clicking an unlocked stage card starts that stage | PASS |
| E9 | No console errors in section E | PASS |
| F1 | With `localStorage` replaced by a throwing getter the game boots, `save.available` is false, and the settings note says storage is unavailable | PASS |
| F2 | The game still plays and settings still change with storage disabled | PASS |
| F3 | No console errors in section F | PASS |
| G1 | `?touch=1` adds `touch-mode` and creates 5 touch buttons during play | PASS |
| G2 | Touch controls are visible while playing (display not none, opacity 1) | PASS |
| G3 | Touch targets: left 66 px, right 66 px, echo 62 px, reso 56 px, jump 80 px | PASS |
| G4 | Holding the touch RIGHT button with the mouse moves the player (x 2.2 → 6.38) | PASS |
| G5 | Touch JUMP makes the player jump (y 0.42 → 2.52) | PASS |
| G6 | Touch ECHO creates an echo on stage 03 | PASS |
| G7 | No console errors in section G | PASS |
| H1 | Menu fits 1280×720, 844×390, 390×844 and 1024×768 with no scroll and PLAY visible (4 checks) | PASS ×4 |
| H2 | Stage 01 HUD fits each of the four viewports: no scroll, every chip and the pause button on screen (4 checks) | PASS ×4 |
| H3 | No console errors at each of the four viewports (4 checks) | PASS ×4 |
| H4 | Portrait phone 390×844 with `?touch=1`: playing, touch controls shown, rotate hint visible, no horizontal scroll | PASS |

## 5. Screenshots reviewed by eye

Screenshots were taken by the test scripts and looked at:

- Main menu 1280×720 and 844×390; level select with progress; death screen; results screen (stage 05); settings (not reviewed by eye).
- In play: stage 01 at the start (1280×720), stage 03 echo creation and gate open, stage 04 before the phantom platforms, stage 05 chain reaction with door open, touch controls in landscape 844×390 and in portrait 390×844.
- Visual problems found this way and fixed: the HUD bar overflowed to the right in portrait (now wraps into two rows) and overflowed between 981 px and ~1040 px wide (the stage name and timer now drop below 1100 px instead of 980 px). The rotate hint moved below the two HUD rows.

## 6. Bugs found by these tests and fixed

| # | Symptom | Cause | Fix |
| --- | --- | --- | --- |
| 1 | Loading any stage failed with "Cannot read properties of undefined (reading 'get')" | `LevelManager` never put its `MaterialCache` into the context that `Platform` reads | `ctx.materials = this.materials` on load, cleared on unload |
| 2 | Running onto a fake floor snapped the player to its left face and dropped them | Float rounding made "standing on top" look like a vertical overlap in the horizontal sweep | Skin width (0.002) on the wall and ceiling overlap tests in `Physics2D` |
| 3 | Stage 03 could be finished without an echo: the player ran past the closed door | Level geometry: the door was too close to the plate and the grace timer too long. The gate slab was also built below the floor because `top` was read as the slab top | Door moved to x 24.6, `stayOpen` 0.15 s; `Gate` now treats `top` as the floor level and spans `[top, top + h]` |
| 4 | Gravity trap never fired | Its zone was built as `[top - h, top]`, i.e. under the floor | `GravityTrap` zone spans `[top, top + h]` (floor level convention) |
| 5 | Receiver pulses spent energy but lit nothing | `ResonanceManager._onNodeSignal` never set `node.active` (`node.signal()` was never called) | `_onNodeSignal` calls `node.signal()` first |
| 6 | Director `armTrap` threw "this.traps.arm is not a function" every step | The trap accessor given to the Director only had `get` | Added `arm` |
| 7 | Mercy events based on trap failures could never fire | `resetAttempt()` cleared the failure counters on every respawn | Deaths and trap failures now carry over between attempts of one stage run; they reset on a new run |
| 8 | Stage 01 tutorial jumps were too strict (a 2.0-unit ledge needed a jump from a 0.16-unit window) | Level geometry did not match the jump envelope | Stage 01 redesigned: wider soft one-way platforms, gaps and heights re-checked against the envelope; hint text updated |
| 9 | Stage 04 lost the player after the first phantom platform | Level geometry did not match the jump envelope | Stage 04 layout retuned (pp1 spans from the G1 edge, pp2 wider and solid for 2.4 s, G2/G3/f1/mw2 repositioned) |
| 10 | Stage 05: the player could be carried past the end of the ceiling | Ceiling ended at 67 | Ceiling now spans 50.5–62.5 and the signal gate (top 6.2) closes the gap, so an upside-down player stops at the gate and falls onto G3 |
| 11 | HUD cut off in portrait; portrait touch layout | Fixed-width HUD row | HUD wraps to two rows at ≤ 640 px; rotate hint moved down |
| 12 | HUD overflowed on 1024×768 | Breakpoint that hides stage name and timer was 980 px | Breakpoint raised to 1100 px |

## 7. Not tested (honest gaps)

- **Real hardware.** No test on a physical phone, tablet, GPU machine, Safari, Firefox or Edge. Only Chromium with software WebGL was available.
- **Sound by ear.** The audio tests confirm that the `AudioContext` is created after a gesture and runs, and that the sound toggle reaches the audio manager. Nobody listened to the sounds.
- **Human play feel.** All completions were done by a scripted bot. No person played the stages. Stage lengths (the brief targets 30–90 s) were estimated from a first-time route, not measured with real players; the bot's times are much shorter than a human's.
- **Long sessions / memory growth.** No soak test. Draw calls were measured once per stage at the start (19–26) and on the menu (5).
- **Screen readers and keyboard-only menu navigation.** Buttons are real `<button>` elements with labels and focus is moved to the primary button of overlays, but no screen-reader test was run.
- **Director events not covered by a test:** `reveal-hidden`, `hint-rhythm`, `echo-hint`, `jump-hint`, `mercy-wall`, `mercy-phantom`, `hint-wall`, `energy-mercy`, `gravity-hint`. They use the same condition and fire code as the events that were tested (`mercy-fake`, `arm-floor`), but they were not each triggered in a test. The `revealRoute` and `activatePlatform` actions are implemented and were not exercised by a test (no stage data uses `activatePlatform`).
- **Echo–echo intersection Resonance trigger** (+8 energy, small pulse) is implemented and was not triggered in a test, because no tested route made two echoes touch within 0.75 units.
- **Frame-rate independence** was reasoned from the fixed-timestep design and observed indirectly (the same script passed at ~52 fps and at ~25 fps), not measured with a dedicated jitter test.

## 8. GitHub Pages deployment (checked)

- Workflow `Deploy to GitHub Pages` (`.github/workflows/deploy.yml`) runs on every push to `main`. An early run failed only because `src/player/` and `src/physics/` were pushed after the files that import them. After those files were pushed, runs 24–26 all finished with conclusion `success`.
- `https://samisam8.github.io/AFTERMATH/` answered HTTP 200. Its HTML loads `assets/index-CdYS-6Qh.js` (709,248 bytes) and `assets/index-DEkxXUf6.css` (25,600 bytes), the same file names and sizes as the local production build that the tests in sections 3–4 ran against.
- The live URL was opened in a Chromium browser tab. The page loaded with no console errors (only WebGL performance warnings from software rendering), the main menu was active, the canvas was drawn (5 draw calls), and a click on PLAY started stage 01 in state `playing` with the HUD visible and the player at x = 2.2, y = 0.42. A screenshot of that state was reviewed. The full five-stage run and the 50 flow checks were run against the identical local build, not against the live URL.

## 9. How to repeat the tests

The QA scripts are not part of the repository (the `qa/` folder is git-ignored because it hard-codes a local Playwright path). To repeat them:

1. `npm run build && npm run preview` (or `npm run dev`).
2. Have `playwright-core` and a Chromium build available, and point the scripts at the server URL.
3. Manual checks that mirror the scripted ones:
   - `/?touch=0` → PLAY → clear stage 01.
   - `/?stage=3` → stand on the plate, press `E`, run right, confirm the door is closed until the echo arrives.
   - `/?stage=4` → jump three times in place on the second solid floor and watch the fake floor drop appear.
   - `/?stage=2` → stand still on the orange-strip floor twice: the third attempt has a longer warning.
   - `/?touch=1` in a phone-sized viewport → use the on-screen buttons.
   - `/?menu=settings` → change options, reload, confirm they persist.

---

# Prototype 0.2 — tests performed (landscape-only, clear echo, mobile controls)

Everything here was run on the v0.2 code. The v0.1 sections above stay as history; the old portrait checks (H4, portrait HUD wrap) are superseded by section 12.

## 10. Environment and build (v0.2)

- Node v24.22.1, npm 11.19.1, Ubuntu 24.04 cloud sandbox. Chromium "headless shell" 161.0.8219.4 + `playwright-core` 1.66.1, software WebGL (ANGLE + SwiftShader). No GPU, no phone, no touchscreen. Chromium libraries and fonts were extracted from Ubuntu `.deb` files into `/tmp` on the test machine only; nothing was added to the project or repo.
- Tests ran against the production build served by `npx vite preview --host 127.0.0.1 --port 4173` after `npm run build`.
- `npm run build` (Vite 8.4.6): `66 modules transformed`, `index.html 1.12 kB`, `index-DRANzF9O.css 29.93 kB` (gzip 7.24), `index-Cy6XN53s.js 720.35 kB` (gzip 183.37), exit code 0. JS +11 kB and CSS +4.3 kB vs 0.1; no new dependencies (`three` runtime, `vite` dev only).

## 11. v0.2 QA script (production build): 60 / 60 passed

Script `qa/v02.mjs` (git-ignored). Fresh browser contexts; real pointer (mouse) presses on the on-screen buttons at their bounding-box centres; real keyboard events; viewport resizes to simulate rotation; every section fails on any console error.

- **A — Desktop 1280×720:** `?stage=1&touch=0` starts playing with no overlay, touch UI off, HUD on, no tutorial; `D` moves (x 2.20 → 4.10); `Space` jumps (peak y 2.65); console clean. `?stage=3`: in-world recording ring on (`recGroup.visible`), HUD `.recording` and label REC; tutorial card at 1 / 4 with "Walk onto the glowing plate…"; console clean.
- **B — Mobile landscape 844×390, `?touch=1`:** controls visible, playing, no overflow; all 5 buttons inside the viewport, no pair overlaps (left 68×68, right 68×68, RESO 56×56, ECHO 68×68, JUMP 88×88); every target ≥ 54 px; touch RIGHT moves (x 2.20 → 5.90), LEFT moves back (→ 2.32), JUMP leaves the ground (y 0.42 → peak 1.47); console clean.
- **C/D — Portrait gate and rotation:** at 390×844 the full-screen rotate overlay is active, `body.orientation-locked`, no overflow; the game auto-pauses (`state = paused`, `_orientationPaused = true`, pause overlay shown) and freezes (runTime 0.467 after 0.5 s); HUD and touch controls are `visibility: hidden`; back at 844×390 the overlay hides, play resumes automatically and the timer runs again (0.858 → 1.275). A second portrait → landscape round trip pauses and resumes again. `?stage=3&touch=1` opened at 390×844 waits paused behind the overlay and starts automatically when turned to landscape (tutorial + controls visible). Console clean in all these flows.
- **E/F/G — Echo clarity on stage 03 (touch):** at start recording on, tutorial 1 / 4; on the plate the player presses it, tutorial advances to 2 / 4 "Press ECHO (E)…", `.touch-echo.is-hint` and `.hud.tut-call-echo` are on; tapping ECHO creates Echo 1, restarts the recording, emits `echo:created`; the echo mesh carries a play-triangle `ShapeGeometry` and a time bar; stepping off the plate releases it (player x 14.60, switch off); the echo replays the walk and holds the plate (`switch.active && byEcho`, `echo.holding`, echo x 17.74, `echoIndex 0`); on arrival `echo:interact {kind:'switch', echoIndex:0}`, echo `flash` 0.79 and toast "ECHO 1 HOLDS THE PLATE"; gate d1 opens; tutorial advances to 4 / 4 "Run through the door…".
- **H — Level transition:** running through the echo-held door reaches the portal → results screen "THE ECHO" with NEXT STAGE → stage 04 starts cleanly (touch controls on, tutorial card hidden).
- **E5/I — Touch RESO, pause, restart, levels:** RESO spends 50 energy and fires one player pulse (60 → 10). Touch pause button pauses, shows the pause menu, freezes the timer and hides the touch controls; RESUME returns to play; Pause → RESTART STAGE resets timer and position (t 0.17, x 2.20); Pause → LEVELS opens the level select (stage 04 unlocked); tapping an unlocked level card starts it. Console clean.
- **J — Desktop stage 04 1280×720:** `Escape` pauses and resumes; echo limit holds with 3 live echoes, the 4th evicts the oldest (ids 2,3,4; colours 0,1,2); console clean.
- **K — Layout matrix** 844×390, 667×375, 568×320 (touch) and 1280×720, 1024×768 (desktop): no overflow X/Y; HUD chips, tutorial, hint and pause button inside the viewport; on touch sizes controls visible, no overlap between buttons or with HUD / tutorial / hint, all targets ≥ 54 px (minimum 54 at 568×320); console clean. Menu 844×390: PLAY visible, no overflow, overlay hidden, logo reads PROTOTYPE 0.2.

**Orientation lock (separate script, production build):** touch mode 844×390 — before any gesture `orientation.lockState = 'idle'`; after one press of the on-screen JUMP button `lockState = 'locked'` and `document.fullscreenElement` was set (headless Chromium accepted fullscreen + `screen.orientation.lock('landscape')`). Desktop `?touch=0` — after a `D` key press `lockState` stayed `'idle'` and no fullscreen was requested. Real phones were not available, so lock behaviour on iOS Safari / Android Chrome is unverified; the overlay does not depend on the lock.

## 12. Regression: five-stage playthrough and the v0.1 flow script (v0.2 build)

- `qa/play.mjs` at 640×360 (the script needs a small viewport because the sandbox has no GPU; at 1280×720 the software renderer runs at ~9 fps and its scripted jumps miss): **all five stages cleared, 0 deaths, 3 stars each, console clean.** Scores 700 / 700 / 950 / 700 / 2750; times 7.99 / 7.98 / 5.76 / 13.32 / 21.69 s; stage 03 best combo 2 / x2 DOUBLE (door blocked until the echo arrived); stage 04 dormant fake floor stayed disarmed; stage 05 one pulse lit n1, n2, n3, best combo 4 / x5 MEGA. (The stage 05 combo varies between 4 / MEGA and 7 / ULTRA across runs; the combo window is timing based.)
- `qa/flows.mjs` (v0.1 script): **44 PASS, 0 FAIL** in sections A–G (keyboard, pause/restart/menu, audio unlock, FakeFloor death + retry + Director `mercy-fake`, echo limit and eviction, Director `arm-floor`, settings persistence, reload, no-storage fallback, touch controls) and H at 1280×720 and 844×390. The script then timed out trying to click PLAY on the 390×844 portrait menu because the rotate overlay intercepts pointer events — the intended v0.2 behaviour — so its old H4 portrait check is obsolete.

## 13. Screenshots reviewed by eye (v0.2, `qa/shots/v02-*.png`, git-ignored)

- `v02-portrait-gate.png` (390×844): full-screen rotate overlay, phone outline, title and text, no game visible.
- `v02-tutorial-step2.png` (844×390): tutorial 2 / 4, ECHO button circled in purple, orb on the plate.
- `v02-echo-holds-plate.png` (844×390): tutorial 4 / 4, toast "ECHO 1 HOLDS THE PLATE", solid cyan player orb next to the hollow echo with play triangle and time bar, HUD REC dot, touch cluster.
- `v02-layout-568x320.png`, `v02-layout-667x375.png`: compact layout, all buttons separate and readable.
- `v02-desktop-stage03.png`, `v02-touch-landscape.png`, `v02-menu-844x390.png`, `v02-levels.png`.
- `v02-results.png` was captured mid-fade of the results panel; `v02-results-settled.png` (0.9 s after `state = results`) shows the complete panel: stars, four cells, NEXT STAGE. Not a bug.

## 14. Bugs found in 0.2 testing and fixed

| # | Symptom | Cause | Fix |
| --- | --- | --- | --- |
| 13 | Echo toast "ECHO 1 HOLDS THE PLATE" was replaced by "LINKED SWITCHES" in the same frame | `echo:interact` was emitted inside the switch loop, before the switch-group pass | `WorldEvents` queues echo switch interactions and emits them after the group pass |
| 14 | At 641–720 px width (for example 667×375) the pause button was pushed off the right edge | Recorder meter/label only dropped at ≤ 640 px | Compact HUD rule moved to ≤ 720 px (hides meter/label, tighter chips, 72 px energy bar) |
| 15 | RESO touch button was 50 px on narrow landscape screens | `max-width: 600px` rule used 50 px | Raised to 54 px |
| 16 | First tap on an on-screen button did not request the orientation lock | `TouchControls` stops propagation on pointerdown, so the window listener never ran | `OrientationGate` listens for the first gesture in the capture phase |

## 15. Not tested in 0.2 (honest gaps)

- **Real phones / touchscreens.** Buttons were pressed with pointer (mouse) events in headless Chromium with `hasTouch`. Multi-touch with real fingers was not tested; per-pointer logic ran with one pointer at a time (plus keyboard Space while holding a button).
- **Real browsers for orientation.** Safari, Firefox, Edge and real-device orientation-lock permissions were not tested.
- **Sound by ear** and **human play feel** remain untested as in 0.1. Safe-area insets (notches) are 0 in the test browser and were not simulated.
- The full five-stage bot playthrough passed only at 640×360 because of software-rendering speed.

## 16. GitHub Pages deployment (v0.2)

- Workflow `Deploy to GitHub Pages` (`.github/workflows/deploy.yml`): every run for the v0.2 commits finished with conclusion `success` — #28–#37 for the code and style commits (`14366e2` … `837eb97`) and #38–#39 for the GDD and technical spec (`8fefc72`, `8d984b6`). Run #40 (AGENTS.md) and the run created by this TESTING commit were polled after the push and also finished `success`. Runs are listed at https://github.com/Samisam8/AFTERMATH/actions/workflows/deploy.yml.
- `https://samisam8.github.io/AFTERMATH/` answered HTTP 200 and its HTML loaded `assets/index-Cy6XN53s.js` (720,353 bytes) and `assets/index-DRANzF9O.css`, the same asset names as the local production build the section 11–12 tests ran against.
- The live URL was opened in headless Chromium (touch/mobile context, software WebGL), console captured:
  - **Landscape 844×390, `?touch=1`:** menu logo reads "SAKKA LABS / PROTOTYPE 0.2"; overlay hidden; clicking PLAY starts stage 01 (`state = playing`), touch controls visible, no overflow; the first tap requested fullscreen (`document.fullscreenElement` set). Rotating the viewport to 390×844 shows the overlay ("ROTATE YOUR DEVICE"), pauses the game (`state = paused`, `_orientationPaused = true`), hides the HUD and the touch controls, and the timer stays frozen (`runTime` unchanged over 0.4 s). Rotating back to 844×390 hides the overlay, returns to `playing` and the timer runs again. Console clean.
  - **Opened directly in portrait 390×844, `?touch=1`:** overlay active on the menu, no overflow, console clean.
  - **`?stage=3&touch=1` at 844×390:** `playing`, tutorial card visible at 1 / 4 ("Walk onto the glowing plate. The door ahead needs weight on it."), recording ring and HUD REC state on, console clean.
- The section 11–12 scripted suites (60 / 60 QA checks, five-stage bot run, v0.1 flow script) ran against the identical local production build, not against the live URL.
