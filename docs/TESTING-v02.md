# Prototype 0.2 — tests performed (landscape-only, clear echo, mobile controls)

Everything here was run on the v0.2 code. The v0.1 sections (now in `docs/TESTING-v01.md`) stay as history; the old portrait checks (H4, portrait HUD wrap) are superseded by the v0.3 virtual landscape. The current test record is `docs/TESTING.md`.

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
