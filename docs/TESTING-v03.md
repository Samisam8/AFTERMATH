# Prototype 0.3 — tests performed (virtual landscape, finished echo, mobile and gameplay polish)

Everything in this part was run on the v0.3 code. The 0.1 and 0.2 parts (now in `docs/TESTING-v01.md` and `docs/TESTING-v02.md`) stay as history: the v0.2 portrait gate, portrait pause and touch sizes, and the 0.2 B/C/D layout numbers are superseded by sections 18–19. Movement numbers, physics, traps, Resonance rules, Director, saves and stage layouts were not changed in 0.3. The current test record is `docs/TESTING.md`.

## 17. Environment and build (v0.3)

- Node v24.22.1, npm 11.19.1, Ubuntu cloud sandbox. Chromium "headless shell" 161.0.8219.4 with `playwright-core` 1.56.1 (re-installed after a cloud runner reset), software WebGL (ANGLE + SwiftShader). No GPU, no phone, no touchscreen. Chromium libraries and fonts were again extracted to `/tmp` on the test machine only; nothing was added to the project or repo. Dependencies were installed with `npm ci` from the committed lockfile; no dependency was added or upgraded.
- All results below are from the **production build** served by `npx vite preview --host 127.0.0.1 --port 4173`. The dev server was not used for the 0.3 checks.
- `npm run build` (Vite 8.4.6), exit code 0:

```
✓ 66 modules transformed.
dist/index.html                   1.12 kB
dist/assets/index-CH_emITQ.css   30.64 kB
dist/assets/index-C452rv-t.js   723.35 kB
```

## 18. v0.3 QA script (production build): 104 / 104 passed

Script `qa/v03.mjs` (git-ignored, local only). Fresh browser contexts per scenario; real pointer (mouse) events on the on-screen buttons at their bounding-box centres; real Chrome DevTools Protocol touch events (`Input.dispatchTouchEvent` touchStart / touchEnd, one point per finger, at physical pixel positions) for the touch checks; real keyboard events for desktop; console errors captured in every section and failing the section. Viewports: 390×844 and 360×800 portrait (virtual landscape), 844×390 and 568×320 landscape (native), 1280×720 and 1024×768 desktop, plus the layout matrix below.

**Virtual landscape (390×844 and 360×800, `?touch=1`)**

- `body.virtual-landscape` is set, `body.dataset.layout = 'virtual'`, `--vland-w` / `--vland-h` are 844 / 390 and 800 / 360, `aftermath.viewport` reports `{ portrait: true, virtual: true, width: 844, height: 390 }` (and 800 / 360).
- Computed transform of `#app` is `matrix(0, 1, -1, 0, 390, 0)` (and `…, 360, 0`); the physical bounding box of `#app` is the whole viewport (0, 0, 390, 844) — no unused bar, no gap.
- No rotate overlay exists; no element with class `orientation-gate` is active; the game is not paused by orientation (menu and playing states both run normally).
- `aftermath.scene.width / height` is 844 × 390 (800 × 360); the canvas backing store is the same size times the pixel ratio (capped at 2) and its CSS box covers the whole screen; camera aspect is 2.164 (2.222), view 30.3 × 14 world units (31.1 × 14).
- Page does not scroll: `scrollWidth === innerWidth`, `scrollHeight === innerHeight`.
- Hit-test: `document.elementFromPoint` at the physical centre of every touch button (LEFT, RIGHT, JUMP, ECHO, RESO, pause) returns that button or a child of it, in the rotated layout.
- Real pointer events on the rotated buttons move the player (RIGHT / LEFT) and jump (JUMP); the simulation clock advances (not frozen).
- CDP touch events at the physical button centres: RIGHT and LEFT move the player, JUMP lifts the orb, ECHO creates an echo on stage 03, RESO fires a pulse; release stops the action.
- Multi-touch: a touch on RIGHT and a second touch on JUMP held at the same time gives `input.down('right') === true` and `input.down('jump') === true` in the same frame, the player moves and leaves the ground; lifting one finger keeps the other action.
- Console clean in all of these flows.

**Rotation and resize round trips** — `setViewportSize` 844×390 → 390×844 → 360×800 → 844×390 → 390×844: after every step the layout class (`native` / `virtual`), logical size, scene and canvas size, camera aspect and no-scroll condition are correct, the game stays in `playing` and the timer keeps running. Nothing pauses or hides.

**Stage 03 echo experience by touch in virtual landscape (390×844)**

- Start: recording active, `player.recGroup.visible` true and `player.recLabel.visible` true, tutorial card 1 / 4 with pictogram `walk`.
- On the plate: switch active, tutorial advances to 2 / 4 with pictogram `call`; the touch ECHO button is hinted.
- Touch ECHO: Echo 1 created (`echoes.echoes.length === 1`), `echo.tag === '1'`, `echo.colorIndex === 0`, recording restarts; tutorial 3 / 4 with pictogram `hold`.
- Echo arrives and holds the plate: `switch.active && switch.byEcho`, `echo.holding`; while held, `switch.pulseT` cycles and the plate light is brighter than the resting value; toast "ECHO 1 HOLDS THE PLATE"; gate `d1` opens.
- Tutorial 4 / 4 with pictogram `run`; `tutorial:done` fires and `hud.tutStep` completes.
- Through the door to the portal → results screen → NEXT STAGE starts stage 04 in virtual landscape; pause by touch → pause overlay, timer frozen → RESUME, RESTART STAGE, LEVELS all work.
- Console clean through the whole flow.

**Menu and desktop**

- Menu at 390×844: virtual landscape, PLAY inside the physical viewport, no overflow, logo says "SAKKA LABS / PROTOTYPE 0.3"; a real touch on the rotated PLAY button starts stage 01 (`state = playing`, scene 844 × 390, touch controls visible).
- Desktop 1280×720, `?touch=0`: native layout, keyboard play (`D`, `Space`), pause / resume, echo limit: 3 live echoes, a 4th evicts the oldest (ids and colours as documented), console clean.
- Menu at 844×390: native layout, PLAY visible, no overflow, logo says PROTOTYPE 0.3.

**Layout matrix** — 844×390, 667×375 and 568×320 native; 390×844, 360×800 and 412×915 virtual; 1280×720 and 1024×768 desktop: no horizontal or vertical overflow; HUD chips, tutorial card, hint line and pause button inside the logical box; touch controls visible during play with no overlap between buttons or with HUD / tutorial / hint; every target ≥ 54 px (RESO 68 px at 844×390, 60 px at 568×320 and 667×375 heights ≤ 470 px check, 58 px at `max-width: 600px`); console clean at every size.

## 19. Regression: five-stage bot playthrough (v0.3 build)

- `qa/play.mjs` at 480 × 270, software WebGL, measured ~21.7 fps in the page: **all five stages cleared, 0 deaths, 3 stars each, console clean.** Scores 700 / 700 / 950 / 700 / 2600 (stage 05 combo timing varies between runs, as in 0.2).
- The same script at 640 × 360 delivered only ~13.3 fps in this sandbox (the 0.2 run was 25–52 fps) and the frame-accurate bot then dies on stage 01 P3. That is a limit of the software renderer in the test machine, not a gameplay change: stage layouts and movement numbers are identical to 0.2 and the bot clears every stage at 480 × 270.

## 20. Screenshots reviewed by eye (v0.3, `qa/shots/v03-*.png`, git-ignored)

- `v03-*` portrait 390×844: main menu in virtual landscape (rotated interface filling the screen), the stage-03 play view with the red REC sign above the orb, the tutorial card with pictograms, the echo number tag above the held echo, the plate pulsing in the echo colour, the results screen.
- Native 568×320 with the bigger RESO target; menu at 844×390.
- Everything reviewed looked correct: the rotated layout fills the screen, text and controls are upright relative to the logical landscape, nothing is clipped and no control overlaps another. Screenshots do not prove touch accuracy; that is covered by the hit-tests and touch events in section 18.

## 21. Corrections made while bringing the v0.3 tests to 104 / 104

| # | Item | Correction |
| --- | --- | --- |
| 17 | Script read `input.isDown()` | The hook is `input.down()` |
| 18 | Touch echo flow kept RIGHT pressed while standing on the plate and overshot it | Script releases RIGHT at `cx - 0.75` before pressing ECHO |
| 19 | Echo position compared exactly with the switch centre | Script compares echo x with the switch `cx` with tolerance 1.25 units (sensor half width) |
| 20 | Echo-limit check sampled too early in slow software rendering | Script waits for `recorder.duration >= 0.5` (game time) and for the maximum echo id before counting |

These were corrections in the QA script's own expectations and timing. No game-logic change was made during the final QA run; the only later edit to a game file was a comment in `styles/game.css`.

## 22. Not tested in 0.3 (honest gaps)

- **Real devices.** No physical phone, tablet or touchscreen was used. Touch input was sent as real pointer events and CDP touch events at the physical button positions, including through the 90° rotation; real fingers, palm rejection and multi-finger lifts beyond two touches were not tested.
- **Other browsers.** Safari (iOS and macOS), Firefox and Edge were not run. CSS container queries, `cqw`/`cqh`, transforms and pointer capture are standard in current versions, but that is not a test.
- **Address bar, safe area, fullscreen.** Headless Chromium has no collapsing address bar and safe-area insets are 0; notches and the real amount of visible height in mobile browsers were not measured.
- **Orientation lock on real hardware.** Lock behaviour on Android Chrome and iOS Safari is unverified; the layout does not depend on it (virtual landscape works with or without a grant). If a browser grants the lock, the device turns to native landscape and the layout switches back automatically by code path, but that switch after a lock was not observed on a device.
- **Sharpness on high-DPI phones.** The pixel ratio is capped at 2 (canvas backing store 1688 × 780 at 390 × 844, DPR 3); it was not viewed on a real screen.
- **Sound by ear.** The new tutorial-done chime and all other sounds were only checked as "audio context runs"; nobody listened to them.
- **Human play feel.** No person played the rotated layout; how natural holding the phone rotated feels was not measured. The rotated view puts the top of the game at the right edge of the phone.
- **Frame rate on real hardware.** Software WebGL ran at ~13–22 fps in the sandbox; real-device FPS was not measured. No soak test, no battery test.
- All other gaps of 0.2 still apply (Director events not individually triggered, echo–echo intersection not triggered by a test, no screen-reader test, stage length not measured with real players).

## 23. GitHub Pages deployment (v0.3)

- Workflow `Deploy to GitHub Pages`: the runs for the v0.3 code commits finished `success` — #42–#49 (`d167979`, `6aa38c2`, `3f4be42`, `b5687fa`, `84a1c95`, `ebd7c4f`, `69ac961`, `93f43cb`), and the documentation runs #50 (`41f329a`, README + ROADMAP), #51 (`5d7ccf8`, GDD), #52 (`ec157fc`, TECHNICAL_SPEC). Run #53 (`f3629ff`, AGENTS.md) was queued at the last poll before this file was written; the run for this file was polled after the push. Runs: https://github.com/Samisam8/AFTERMATH/actions/workflows/deploy.yml.
- `https://samisam8.github.io/AFTERMATH/` answered HTTP 200 and its HTML loads `assets/index-C452rv-t.js` and `assets/index-CH_emITQ.css` — the same asset names as the local production build the section 18–19 tests ran against.
- Live script `qa/live.mjs` (28 / 28 passed, headless Chromium, touch context, software WebGL, console captured):
  - **Landscape 844×390:** native layout (`portrait: false`, `virtual: false`), canvas backing store 1688 × 780 (CSS box 844 × 390, device pixel ratio 3 capped at 2), camera aspect 2.164, menu logo reads "SAKKA LABS / PROTOTYPE 0.3"; clicking PLAY starts stage 01 (`playing`, touch controls visible); console clean.
  - **Portrait 390×844 (opened directly):** `body.virtual-landscape`, no gate overlay, state `menu` (not paused), computed transform `matrix(0, 1, -1, 0, 390, 0)`, physical `#app` rect (0, 0, 390, 844), canvas 1688 × 780 with CSS box (0, 0, 390, 844), aspect 2.164, no scroll. `elementFromPoint` at the physical centre of PLAY returns the button; a real touch tap on it starts stage 01 with the virtual landscape still active and the touch controls visible; `elementFromPoint` at the physical centre of JUMP returns the JUMP button; a real touch tap on JUMP lifts the orb (y 0.42 → 0.91) while the timer runs. Console clean.
  - **Portrait 360×800:** the same checks pass: transform `matrix(0, 1, -1, 0, 360, 0)`, rect (0, 0, 360, 800), canvas backing 1600 × 720 (CSS 360 × 800), aspect 2.222, touch PLAY → playing, JUMP hit-test and lift 0.42 → 0.91, console clean.
- The 104-check QA suite and the five-stage bot ran against the identical local production build, not against the live URL.
