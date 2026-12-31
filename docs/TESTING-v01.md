# AFTERMATH – THE WORLD BETRAYS YOU · Testing archive — Prototype 0.1

History. The current test record is `docs/TESTING.md` (Prototype 0.4); this file keeps the v0.1 sections as they were written.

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
