# AFTERMATH – THE WORLD BETRAYS YOU · Testing (v0.3.1 — THE BETRAYAL REDESIGN)

This file lists only tests that were really run, with their real results. Nothing in it is planned or assumed. The current release is **v0.3.1 — THE BETRAYAL REDESIGN**; its test record is **Part 6** at the end of this file (audit of the old levels, six-stage bot, acceptance checks, corrections, gaps, deployment). Part 5 is the v0.4 BETRAYAL EXPANSION record; it follows the v0.4 build that is kept in the repository history. Earlier records stay as history:

- [`docs/TESTING-v03.md`](TESTING-v03.md) — Prototype 0.3 (virtual landscape, finished echo): sections 17–23.
- [`docs/TESTING-v02.md`](TESTING-v02.md) — Prototype 0.2 (landscape-only gate, echo clarity, mobile controls): sections 10–16. Its portrait gate and pause are superseded by 0.3.
- [`docs/TESTING-v01.md`](TESTING-v01.md) — Prototype 0.1 (first five stages): sections 1–9. Its portrait checks and touch sizes are superseded.

Environment for the v0.4 runs: Headless Chromium ("headless shell" 161.0.8219.4) driven by `playwright-core` 1.49.0, software WebGL (ANGLE + SwiftShader, no GPU in the sandbox), Node v24, production build served by `vite preview` on `127.0.0.1:4173`. The QA scripts (`qa/v04.mjs`, `qa/v04play.mjs`, `qa/play.mjs`, `qa/v03.mjs`, `qa/live.mjs`) are local and git-ignored. Frame rates in this sandbox are not representative of real hardware.

---

# PART 5 — v0.4 BETRAYAL EXPANSION tests

All of this ran on the v0.4 production build (`npm run build`, served by `vite preview` on `127.0.0.1:4173`) in headless Chromium with software WebGL, under the same environment as Part 4 (Chromium headless shell, system libraries extracted into `/tmp/sysroot`, `LD_LIBRARY_PATH` / `FONTCONFIG_FILE` / `PLAYWRIGHT_BROWSERS_PATH` set). The QA scripts are local and git-ignored (`qa/`). No game file was changed after the runs below except documentation; the only game tuning change during QA was the stage 08 proximity platform (see §28).

## 24. Trap, Director and viewport suite — `qa/v04.mjs` (76 / 76 passed, console clean)

Desktop page at 960 × 540 unless noted. Results on the final build `index-Ck2egDaQ.js`: **76 / 76 passed, console clean**.

History of that final run: the first run gave 74 / 76; both failures were the 360 × 800 case (`T20`) that read the hint and the rotation too early (fixed sleeps at that frame rate). `mobileChecks` in `qa/v04.mjs` now polls for the hint and the layout switch; the re-run passed 76 / 76 with no game code change (row 11 of §28).

**Collapsing floor (FakeFloor)**
- T1: audio unlocks on a click (`audio.ready` true). Standing on f1 in stage 06: state `warning`, body still solid, `trap:warning { trap: 'fakeFloor', id: 'f1', delay: 1 }`. Collapse happens 1.0 s later on the game clock (`trap:triggered` timestamp minus `trap:warning` timestamp). Body is non-solid while collapsing. Standing on it at collapse kills with reason "The floor gave way beneath you." (`player:died { trap: 'fakeFloor' }`); the death screen shows the same line. RETRY respawns at x 2.2 and f1 is `solid` / solid again.
- T2: stepped off onto G1 while f1 was warning: it collapsed, the player survived (0 deaths); f1 went `gone` then returned `solid` 2.83 s after the collapse (fall animation + 1.7 s respawn) and emitted one `trap:reset`.
- T3: f3 (delay 0.65 s) collapsed 0.575 s after its warning event (measured on the game clock between the `trap:warning` and `trap:triggered` timestamps; f1.delay 1.0 and f3.delay 0.65 confirm different fuses).

**Betrayal wall (MovingWall)**
- T4: teleported into mw1's path on G1 (x 19.15, stage 07) and watched for 6.5 s: the patrol wall lifted the player onto its top (max y 7.02), never crushed, 0 deaths, state `playing`. The player rides the wall and is still alive at the end.
- T5: teleported to x 30 on G2 (trigger line 29.5): both one-shot walls enter `telegraph` within one step and `trap:warning { trap: 'movingWall', id: 'mw2', telegraph: true, delay: 0.5 }` fires. mw2 stays parked (s 0, y −2.5) during the telegraph; after it, mw2 rises to `hold` with bottom 0.00 / top 5.00 and stays (permanent blocker). `trap:armed` fired for both mw2 and mw3. Sampled in-page every 8 ms, mw3 goes `telegraph > active > hold > returning > done`, ends parked (s 0, top 0), inactive. No death during the sequence.
- T6: falling out of the stage kills with `trap: 'fall'`; RETRY resets mw2 and mw3 to `idle`, unarmed, parked (mw2 y −2.5), player at x 2.2, deaths keep counting (1).

**Phantom platform (PhantomPlatform)**
- T7: pp1 (periodic) sampled for 6.5 s: saw `solid`, `warn`, `ghost`; 95 samples showed `body.solid === (state !== 'ghost')` with 0 mismatches; at least one `trap:warning { trap: 'phantomPlatform', id: 'pp1' }`; `discovered` true afterwards.
- T8: stood on pp2 (contact): `trap:warning { id: 'pp2', mode: 'stand', delay: 0.9 }`, body solid; state `ghost` + `body.solid === false` 0.87 s later; the player fell through and died with `trap: 'fall'`; RETRY restores pp2 `solid` and the player at the start. (`discovered` is false after the retry because the respawn rebuilds the level — see §29.)
- T9: pp3 (proximity): stayed `solid`, `discovered` false, `proxArmed` true while the player was at x 42; moving to x 43.6 gave `trap:warning { mode: 'proximity', delay: 0.6 }` within 0.8 s, then `ghost` with `body.solid === false`, then `solid` with `proxArmed` false and `rearmT` 1.54 counting down; it warned again while the player stayed close; the player (on the solid floor next to it) survived with 0 deaths.

**Gravity betrayal (GravityTrap)**
- T10: stage 09, zone plate gt1: `gravity:warning { id: 'gt1', delay: 0.5 }`, then gravity reversed 0.5 s later on the game clock (`gravity:changed { id: 'gt1', sign: -1 }`). The orb rose, landed on the ceiling underside and stood grounded at y = 5.180. Scene size and camera aspect were unchanged and all player/camera numbers stayed finite. Gravity restored (`sign: 1`) after the duration and the player landed on the floor at x 18.2, y 0.42, alive with 0 deaths. Exactly two `gravity:changed` events (sign −1, then +1), both tagged `gt1`.
- T11 (a): proximity plate gt2 in stage 09 fired while the player stood at x 40.5 on G2 (`gravity:warning { id: 'gt2' }`), flipped, restored and the player landed at x 40.5 alive; gt1 stayed `idle`.
- T11 (b): three idle jumps at x 14.5 on G1 made the Director fire `arm-gravity`; gt3 became `armed` and `trap:armed { id: 'gt3' }` fired. Stepping into gt3 at x 26 flipped gravity (`gravity:warning { id: 'gt3' }`), restored, and the player landed alive at x 26, y 0.42.

**Troll Director**
- T12 (a): stage 07 with `?director=0`: `director.enabled` false; 10 direction reversals (pacing) produced no events and no fired tricks.
- T12 (b): stage 07 normal: pacing at x 16 triggered `hint-wall` (attempt 1, firedCount 1, `director:event` emitted). After a fall death and RETRY, the same pacing on attempt 2 did **not** fire `hint-wall` (`repeatGap`). On attempt 3 the same pacing fired it again.
- T12 (c): tutorial stage 06 has no Director events; three idle jumps fired nothing.
- T13: stage 04: three idle jumps at x 36.4 on G2, right next to the dormant fake floor f1, were refused (`f1.armed` false, no `arm-floor`). Moving to x 32.5 (far from f1) and three more idle jumps fired `arm-floor` and armed f1.
- The finale bot run also logged `hint-phantom` firing from the new `trapAvoidance` condition after the player crossed the phantom platform (§25).

**Echo and traps**
- T14: stage 10: player ran to plate s1 (x 21.45), created an Echo, ran to the closed gate d1 (x ~26.3) and released the controls. An in-page sampler confirmed the gate was closed while the Echo was still travelling, and then open with the Echo alive on the plate (`switches[0].byEcho === true`, echoes ≥ 1); the player was blocked at the gate until then and did not die. Phantom and gravity trap states stayed consistent and `gt1` stayed idle.

**Audio, desktop, menu, version**
- T15: after a click `audio.ready` was true; `trapWarning` / `trapTriggered` for `fakeFloor`, `movingWall`, `phantomPlatform` and the default, plus `gravityWarning`, `gravityFlip(true/false)` and `trapArmed` all ran without an exception and the context stayed ready. (Not auditioned by ear — §29.)
- T16: desktop 1280 × 720: native layout (no `virtual-landscape`), canvas backing 1280 × 720, no scroll, aspect 16 : 9, touch controls hidden; Escape pauses. Keyboard gameplay at 800 × 450 (`?stage=6&touch=0`): holding `D` moved the player from x 2.20 to > 3.70 and `Space` lifted the orb above y 0.75.
- T17: menu shows "SAKKA LABS / PROTOTYPE 0.4"; LEVELS shows 10 stage cards `01 AWAKENING … 10 BETRAYAL`, with the later cards locked on a fresh save.
- T18: `package.json` version 0.4.0.

**Mobile virtual landscape (`hasTouch`, `isMobile`, DPR 3)**
- T19 (390 × 844, `?stage=6&touch=1`) and T20 (360 × 800): `body.virtual-landscape`, `dataset.layout = virtual`, no `.orientation-gate`, state `playing`, stage 06, `#app` rect = (0, 0, 390, 844) / (0, 0, 360, 800), computed transform `matrix(0, 1, -1, 0, 390, 0)` / `matrix(0, 1, -1, 0, 360, 0)`, canvas backing store 1688 × 780 / 1600 × 720, camera aspect 2.164 / 2.222, scene 844 × 390 / 800 × 360, no page overflow, touch controls visible, the stage-06 area hint shown. `elementFromPoint` at the physical centre of JUMP returns the JUMP button, and a real `touchscreen.tap` there lifts the orb while the game stays `playing`. Turning the viewport to 844 × 390 / 800 × 360 switches to the native layout without pausing; turning back restores virtual landscape, still playing.
- The v0.3 virtual-landscape tests (rotation of the whole interface, touch hits on every button, the stage 03 echo flow in portrait) were re-run in the v0.3 suite (§26).

## 25. New stage bot playthrough — `qa/v04play.mjs` (stages 06–10, 480 × 270, software WebGL)

The bot uses the same helpers as `qa/play.mjs` (virtual input + real button clicks, in-page frame-accurate jumps). Re-run on the final build `index-Ck2egDaQ.js`: **all five stages CLEARED, 0 deaths, 3 stars each, console clean**, times 7.09 / 13.87 / 11.87 / 12.85 / 15.04 s, scores 700 / 700 / 700 / 700 / 950, `next` null on stage 10. Log highlights from the run:

- **06 COLLAPSE** — saw the f1 warning, ran across every floor, portal reached: CLEARED, score 700, time 7.08 s, 0 deaths, 3 stars; NEXT STAGE shows `07 / THE WALL`; save unlocked 7.
- **07 THE WALL** — waited for mw1's rise, jumped to G2, stopped at x 31.3: mw2 and mw3 both in `telegraph`; mw2 reached `hold` with bottom 0.00 / top 5.00; mw3 completed its cycle to `done`; then jumped the last gap and reached the portal: CLEARED, 700, 13.85 s, 0 deaths, 3 stars, unlocked 8.
- **08 PHANTOM** — crossed pp1 in a fresh solid phase; ran over pp2 (state `ghost`, `discovered` true after crossing, x 42.1); triggered pp3 at x ~43.5 and saw `warn > ghost > solid` with `rearmT` 1.6, then crossed: CLEARED, 700, 12.02 s, 0 deaths, 3 stars, unlocked 9.
- **09 GRAVITY** — gt1 flipped at x 17; landed on the ceiling at y 5.18 (x 20.14), walked to x 23.2, fell back to the floor at y 0.42 (x 23.54); jumped to G2; gt2 fired by proximity, player landed at x 46.38; sleeper gt3 stayed unarmed; portal: CLEARED, 700, 12.81 s, 0 deaths, 3 stars, unlocked 10.
- **10 BETRAYAL** — ran over f1/f2, stopped on plate s1 (x 21.57), created Echo 1, ran to the gate; the door stayed closed until the Echo arrived, then opened (echo at x 20.13, `s1` active); crossed, waited for pp1's fresh solid phase, jumped the gap, crossed f3, jumped to G3, gt1 flipped, the player landed at x 57.45 (`director` fired `hint-phantom` from trap avoidance), portal: CLEARED, score 950 (combo 2 / DOUBLE x2), time 15.02 s, 0 deaths, 3 stars, save unlocked 10. `next` is null (last stage).
- Console: clean. Frames were slow (software renderer), so in-page timers were used for the tight windows.

## 26. Regression runs on the v0.4 build

- **`qa/play.mjs` (stages 01–05, 480 × 270):** first run failed at stage 01 "land P4" because the renderer had dropped to ~15.8 fps and the bot overshot onto the portal (`state=complete`, x 56.89) before the landing check. The immediately repeated run cleared **all five stages, 0 deaths, 3 stars each, console clean** — scores 700 / 700 / 950 / 700 / 2600, times 7.88 / 8.06 / 6.04 / 13.32 / 23.42 s; stage 05 best combo 4 / MEGA; the results screen then offered `06 / COLLAPSE`. Stage layouts and movement code were not changed; this is the same frame-accurate-bot sensitivity noted in 0.3.
- **`qa/v03.mjs` (v0.3 suite, 104 checks):** two runs on the v0.4 build gave **103 / 104** and **101 / 104** (only the logo check was updated from 0.3 to 0.4). Failures: `B9` (portrait timer advance in a fixed 400 ms window), `F3` (touch flow overshoot x 18.91 vs plate centre 17.8) and `F8` (plate light 0.59 vs 0.62 threshold). A dedicated 3 s run at 390 × 844 DPR 3 measured 32 frames (~10 fps) and `runTime` 0.13 → 1.42 with `state: playing`. These are timing-window checks in the old script, not observed gameplay regressions.
- Earlier v0.1 scripts (`qa/flows.mjs`) were not re-run in 0.4; Director crush and `revealRoute` are unchanged since 0.1 and not re-tested here.

## 27. Build output (v0.4)

`npm run build` (Vite 8.4.6): `dist/index.html 1.12 kB`, `dist/assets/index-CH_emITQ.css 30.64 kB` (unchanged from 0.3), `dist/assets/index-Ck2egDaQ.js 740.63 kB` (gzip 188.45 kB; 0.3 was 723.35 kB — the increase is the new trap code and five stage data files). Runtime dependency count is still one (`three`).

## 28. Corrections made while bringing the v0.4 tests to 76 / 76

| # | Item | Cause | Correction |
| --- | --- | --- | --- |
| 1 | Stage 08 bot died on pp3 (fell at x 50.27) | The first proximity numbers (delay 0.5, rearm 1.3) gave a 1.8 s window; the bot's own screenshot delay between "solid returned" and "run" used part of it under slow rendering | **Game data changed:** stage 08 pp3 now uses delay 0.6, rearm 1.6 (2.2 s window). The bot also takes its screenshot after crossing |
| 2 | T1 / T3 / T10 delay checks failed on wall-clock polling | `page.evaluate` round trips took longer than the warning under software rendering, so the measured start was late | Tests now time `trap:warning` → `trap:triggered` / `gravity:changed` from event timestamps on the game clock |
| 3 | T4 expected a sideways push from directly under the wall centre | A rising wall pushes along its motion axis first, so the orb is lifted onto the wall's top (designed behaviour from 0.1, not a bug) | Test now samples the run and accepts lift or sideways displacement, with no death |
| 4 | T5 missed mw3's `telegraph` state | Observation loop started after the blocker had already reached its hold | An in-page 8 ms sampler now records mw3's state sequence from the trigger |
| 5 | T8 expected `discovered` to stay true after RETRY | A respawn rebuilds the level through `LevelManager.load()`, so traps are new instances | Test now checks the platform is solid again and records the per-attempt discovery limit as a known behaviour |
| 6 | T10 "both sign changes" check failed | The event list was read once after the first flip and reused after the restore | Events are re-read after the restore |
| 7 | T11 director-armed plate check failed | The test did its idle jumps at x 20, inside the gt1 zone (17–20.6), so gravity was already inverted | Idle jumps now happen at x 14.5, outside every zone |
| 8 | T14 finale echo check failed with the player dying | The bot kept RIGHT held through a screenshot while waiting at the door, then ran onto the phantom platform in its ghost phase | RIGHT is released at the door before the screenshot; the gate/echo conditions are sampled in-page |
| 9 | T16 keyboard check failed at 1280 × 720 | Software WebGL at 1280 × 720 runs at ~4 fps in this sandbox; 450 ms of holding D produced one physics step | The 1280 × 720 test keeps the layout and pause checks; keyboard movement is tested at 800 × 450 with a wait condition |
| 10 | Mobile checks threw `viewport.width: expected number` | Passed an array instead of `{width, height}` to `newContext` | Fixed in the script |
| 11 | First run on the final build: T20 hint and rotation checks failed | Fixed `sleep(900)` / `sleep(500)` waits were too short for the hint fade-in and the resize event at that frame rate | `mobileChecks` now polls for the hint and for the layout switch; re-run 76 / 76 |

Only row 1 changed game data. All other rows are corrections inside the QA scripts.

## 29. Not tested in 0.4 (honest gaps)

- **Real devices / other browsers / real touchscreen:** unchanged from 0.3 — headless Chromium with software WebGL only. Mobile checks in T19/T20 use Playwright's touch context, `elementFromPoint` and `touchscreen.tap`.
- **Sound by ear:** the new fake-floor, wall and phantom warning/trigger sounds were checked only as "the Web Audio calls run without an exception and the context stays running". Nobody listened to them.
- **Vibration:** no vibration code exists in the build (none was added in 0.4); vibration on real hardware was not tested.
- **Human playtest / difficulty:** no person played the new stages. Par times (24–60 s) and the bot times (7–15 s) are not evidence of fair human difficulty; stage 08's proximity window and stage 10's echo-timing are the tightest spots.
- **Wall crush:** the moving-wall crush branch (both pushes blocked) was not triggered in 0.4; the shipped walls push or lift the player instead.
- **Unused options:** `FakeFloor.respawn: false`, `GravityTrap.echoTrigger`, event `attemptMin` / `attemptMax` and `singleUse: false` walls are implemented and documented, but no shipped stage uses them and no test exercises them.
- **Director events not individually triggered by a test:** `mercy-wall`, `hint-ambush` (stage 07), `hint-wall` (stage 04, old stage, not re-triggered in 0.4), `mercy-collapse`, `hint-echo`, `hint-gravity` (stage 10), `hint-phantom` (stage 04 old). They use the same condition/fire code as the events that were tested (`hint-wall` stage 07, `arm-floor`, `arm-gravity`, `hint-phantom` stage 10, `mercy-fake` in earlier versions); `revealRoute` and `activatePlatform` are unchanged from 0.1 and still not exercised by a test.
- **Director `attemptMax` / `repeatGap` > 1:** only the default `repeatGap: 1` was exercised.
- **Frame rate:** software WebGL ran at ~10–22 fps depending on viewport; no real-device FPS, battery or long soak test.
- **Screenshots:** the new `qa/shots/stage06..10-*.png` captures (480 × 270) were reviewed only as automated artefacts; see §30 for what was looked at.

## 30. Review of screenshots and known issues

- `qa/shots/stage06-collapse.png`, `stage07-blocked.png`, `stage08-proximity.png`, `stage09-ceiling.png` and `stage10-door.png` were opened and looked at after the final bot run. They show the neon geometric look unchanged (dark navy background, rounded slabs, orange/purple/gold accents), the HUD, the stage hints, the echo and plate during the stage 10 door opening, the stage 09 ceiling walk with the inverted orb, and the new stage names in the HUD. No clipping or broken layout was seen in these five captures. This is a spot check, not a review of every screen.
- Known issue (minor, design choice): the phantom "discovered" tick pattern disappears after a respawn because the level is rebuilt.
- Known issue (minor): on a stage that has a blocking wall, the wall's push direction depends on where the player overlaps it; a player directly under a rising wall is lifted onto it and can ride it. No death results.

## 31. GitHub Pages deployment (v0.4)

The v0.4 work was pushed to `Samisam8/AFTERMATH` `main` in small commits through the GitHub file tools (code first, docs last). Each push to `main` starts `.github/workflows/deploy.yml`. Checked on 2026-12-31 with:

`curl -s "https://api.github.com/repos/Samisam8/AFTERMATH/actions/workflows/deploy.yml/runs?per_page=10"`

All deploy runs on `main` after the v0.4 commits ended `completed` / `success` (some runs in the middle were `cancelled`, the normal behaviour when a newer push supersedes a queued Pages deploy). The last run at the time of the check was the `docs: TECHNICAL_SPEC for Prototype 0.4 …` commit: `success`.

Live check on https://samisam8.github.io/AFTERMATH/ after that run:

- `index.html` references `assets/index-Ck2egDaQ.js` and `assets/index-CH_emITQ.css` — the same file names as the local production build (`docs/TESTING.md` §27), so Pages is serving the v0.4 build.
- The live bundle contains the strings `PROTOTYPE 0.4` and `ALL TEN STAGES CLEARED`, and `https://samisam8.github.io/AFTERMATH/assets/index-Ck2egDaQ.js` returns them.

Not done on the live site: the Playwright QA scripts (`qa/v04.mjs`, `qa/v04play.mjs`, `qa/play.mjs`, `qa/v03.mjs`) were run against the local production build on `127.0.0.1:4173`, not against the GitHub Pages URL. `qa/live.mjs` exists for a live smoke check but was not re-run in 0.4; a manual browser check of the live menu and stage 10 is still open.


---

# PART 6 — v0.3.1 THE BETRAYAL REDESIGN tests

Environment: headless Chromium (`chromium-headless-shell` 1.56.1 through `playwright-core` 1.56.1), software WebGL (ANGLE + SwiftShader), Node v24, production build (`npm run build`) served from `dist/` by a small static server on `http://127.0.0.1:4180/`. The QA scripts (`qa/v031.mjs`, `qa/v031play.mjs`, and the older `qa/v04*.mjs`, `qa/play.mjs`) are local and git-ignored. Frame rate in this sandbox is 5–10 fps at 1280 × 720 and ~15–22 fps at 480 × 270; it is not representative of real hardware.

Audit build: the v0.4 production build `index-Ck2egDaQ.js` (ten old stages). v0.3.1 build: `dist/assets/index-DWWQ7wzv.js` (739.09 kB, gzip 187.93 kB) and `index-CH_emITQ.css` (30.64 kB). The suites were first run on an earlier build of the same sources, `index-XrsXUVX2.js` (738.97 kB, gzip 187.87 kB); after the final small source change they were re-run on `index-DWWQ7wzv.js`, which is the bundle served by GitHub Pages (see §33, §34 and §40).

## 32. Audit of the ten old levels (bot evidence)

Method: two scripted bots on the v0.4 production build, one run each (no parallel browser, so the software renderer keeps its frame rate). `qa/v04play.mjs` played stages 06–10 (`/tmp/audit-v04play.log`), `qa/play.mjs` played stages 01–05 (`/tmp/audit-play.log`, the first parallel run failed stage 01 at ~10 fps and was repeated alone). Both bots hold RIGHT, press JUMP at fixed x positions and click the real NEXT button. They do **not** read the level or react to anything except the fixed schedule. "Completable without understanding" is therefore directly observed: a fixed input script finishes the stage.

| Stage (old) | Idea | Bot result (time, score) | Completable without understanding |
| --- | --- | --- | --- |
| 01 AWAKENING | move, jump, four soft platforms | CLEARED, 0 deaths, 3 stars, 8.03 s, 700 | Yes (fixed script) |
| 02 FIRST BETRAYAL | collapsing-floor bridge, hidden stone | CLEARED, 0 deaths, 3 stars, 7.98 s, 700 | Yes |
| 03 THE ECHO | echo holds a plate for a locked door | CLEARED, 0 deaths, 3 stars, 5.68 s, 950 | Yes (tutorial gives every step) |
| 04 FALSE PATH | patrol wall, phantom platforms, dormant floor | CLEARED, 0 deaths, 3 stars, 13.32 s, 700 | Yes |
| 05 RESONANCE | pillars, linked plates, gravity, receivers | CLEARED, 0 deaths, 3 stars, 22.14 s, 2600 | Yes |
| 06 COLLAPSE | five collapsing floors | CLEARED, 0 deaths, 3 stars, 7.06 s, 700 | Yes |
| 07 THE WALL | patrol wall, blocker wall, pop wall | CLEARED, 0 deaths, 3 stars, 13.92 s, 700 | Yes |
| 08 PHANTOM | periodic, contact, proximity phantoms | CLEARED, 0 deaths, 3 stars, 11.58 s, 700 | Yes |
| 09 GRAVITY | zone plate, proximity plate, sleeper plate | CLEARED, 0 deaths, 3 stars, 12.78 s, 700 | Yes |
| 10 BETRAYAL | all four traps plus one echo plate | CLEARED, 0 deaths, 3 stars, 15.06 s, 950; Director `hint-phantom`, combo 2 / x2 | Yes |

Audit conclusion (from these numbers, not from opinion): every old stage was cleared **first try, with 0 deaths and 3 stars, in 5.7–22.1 s** by a fixed input script with no feedback. Echo appeared in three stages but always as "stand on the plate and press E", which the tutorial line already told the player. No stage needed the player to *understand* anything; the stages were short, readable reaction tests. Checked by bot: completion, deaths, stars, time, score, console. Not checked by bot: how a human reads each surprise (reasoning only).

## 33. Six-stage bot playthrough — `qa/v031play.mjs` (all six cleared, 0 deaths, 3 stars each, console clean)

The bot plays through the real game loop at 480 × 270: input through `InputManager.setVirtual()`, real clicks on NEXT; jumps are frame-accurate in-page checks. Log: `/tmp/qa-v031play.log`. Final run:

| Stage | Bot actions | Time | Score | Deaths | Stars | Director fired | Save after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 TRUST | run, jump 8.6, run through the open d1, jump 19.5, portal | 4.61 s | 825 | 0 | 3 | off | version 2, unlocked 2 |
| 02 DOUBT | run, jump 8.6, turned at the decoy ring (x 26.2) and moved to the basement (3, −5.58), run, jump 8.6, portal | 6.76 s | 950 | 0 | 3 | off | unlocked 3 |
| 03 FALSE PATH | drop off the left edge to the lower floor (x 10.85, y −4.58), sB at 19.2, step into gt1, gravity flips, on the ceiling at (28.82, 5.18) with dB open, gravity restores, land, through dB, portal | 8.60 s | 825 | 0 | 3 | off | unlocked 4 |
| 04 MEMORY | jump, stand on sE1 (12.4), ECHO, echo holds sE1 and d1 opens after 1.53 s, run to sE2 (20.7), **wait 2.5 s**, ECHO, echo reaches sE2 3.05 s after the press, player reaches the gate 7.95 s after the press with d2 still open, through d2, jump 81.5, portal | 18.39 s | 1000 | 0 | 3 | `hint-wait` | unlocked 5 |
| 05 PARADOX | walk through gtE (nothing: gtE idle, d2 closed), jump 9.4, stop at 23.2, ECHO: gtE fires, gravity −1, d2 opens, gravity restores (y 0.42, d2 open), jump 55.4, through d2, portal | 13.50 s | 1025 | 0 | 3 | `hint-echo-zone` | unlocked 6 |
| 06 BETRAYAL | jump 7.5, sE1 at 12.2, ECHO, sP1 at 22.7, echo on sE1 + player on sP1 → d1 opens, through d1, jump 29.4, across f1/f2 (both `warning` at x 40.24), jump 43.5, into gt1 at 48.8, gravity −1 at 49.44 with d2 open (`firedOnce` true), on the ceiling, landed at x 72.7 on f3 (66–74), ran across it, d2 already open, portal | 12.66 s | 950 | 0 | 3 | none (not triggered) | unlocked 6 |

- Results screens: each stage shows its own name; after stage 06 there is no NEXT button and the finale line `ALL SIX STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.` is shown.
- Console: clean (no error and no warning in the whole run).

**Re-run on the final build `index-DWWQ7wzv.js`** (the same bundle that GitHub Pages serves; log `/tmp/qa-v031play-final.log`, 480 × 270): **all six stages CLEARED, 0 deaths, 3 stars each, console clean**. Times 4.61 / 6.79 / 8.64 / 18.57 / 13.53 / 12.71 s, scores 825 / 950 / 825 / 1000 / 1025 / 950, save version 2 with unlocked 6; the finale line was shown after stage 06. Director fired `hint-wait` (stage 04, echo arrived 3.07 s after the press, d2 open when the player arrived at x 79.63) and no other event. The numbers differ from the table above only by frame timing in the software renderer.

## 34. Acceptance checks — `qa/v031.mjs` (94 / 94 passed, console clean)

Log: `/tmp/qa-v031.log`. Run at 1280 × 720 for game logic, 390 × 844 / 360 × 800 / 844 × 390 for touch. Every check names what it observed; a failed check prints the game state.

**A. Menu, campaign list, save (5 checks).** Logo line `SAKKA LABS / v0.3.1 — THE BETRAYAL REDESIGN`; fresh save version 2, unlocked 1; LEVELS shows **exactly six cards** `TRUST | DOUBT | FALSE PATH | MEMORY | PARADOX | BETRAYAL`, only stage 01 unlocked; a hand-written version-1 save (`unlocked: 10`, stages 01 and 07 completed, `sfx: false, master: 0.3`) reloads as version 2, `unlocked: 1`, zero completed stages, settings kept (`sfx` false, master 0.3).

**B. TRUST: honest rules, death, retry, pause, restart (13 checks).** Stage starts as TRUST; Director off; HUD shows no REC (echo off) and pressing ECHO creates no echo and shows the "asleep" hint; d1 closed before the plate; s1 opens d1 and the gate stays open right after release and closes after the 0.7 s grace when nobody holds it; walking into the first gap without jumping kills: `state dead`, death title BETRAYED, reason "You fell into the void.", RETRY present, deaths 1; `R` retries at once at the start with deaths kept and the timer kept; `Escape` pauses; RESTART STAGE gives deaths 0 at the start.

**C. DOUBT: decoy exit (11 checks).** Decoy active and Director off at start; jumping the first gap reaches the upper road; touching the decoy leaves the player **alive at 0 deaths in the basement (x < 6, y < −5)**, decoy inactive, toast exactly `THE EXIT WAS A LIE`; the real exit sits behind gate d2 (closed) and plate s2; the basement plate opens the gate and the real exit completes the stage; the results screen shows DOUBT and NEXT `03 / FALSE PATH`; NEXT starts stage 03. Bypass attempt: a scripted double jump over the decoy to reach the right edge did **not** complete the stage and never reached the basement exit (the player fell and died). Console clean.

**D. FALSE PATH: dead end, no soft-lock (7 checks).** Start: dB closed, sB unpressed. Cyan plate sA opens dA only (dB stays closed). Jumping the gap into the empty upper room G2 and pushing on dB for 3.5 s: not complete, x < 36.8, dB closed. The cyan gate dA is still open after that time (changed from 3.0 s to 999 s during QA, see §37). Walking and jumping back out of the room reaches the cyan plate area alive.

**E. MEMORY: echo-only plate, tutorial, patience rule, retry (13 checks).** Start: echo on, REC label and ring visible, tutorial card visible with kicker `THE VIOLET PLATE`. The player stands on sE1 and waits: sE1 stays inactive and d1 stays closed (not a weight plate). ECHO creates echo 1 and restarts the recorder. The echo re-walks the path and holds sE1, d1 opens, toast `ECHO 1 HOLDS THE PLATE`; the tutorial completes (`tutStep` 1, class `tut-finished`). The echo fades after its 4 s hold: plate released, d1 closed, no echoes left. **Patience rule:** on the runway, pressing ECHO straight away (no wait) ends with **d2 closed when the player arrives at x 79.4**, and pushing on the closed gate for 0.8 s does not open it or pass it. RESTART resets the stage (start, no echoes, recorder running, deaths 0). Console clean.

**F. PARADOX: echo-triggered gravity zone and latched trigger gate (9 checks).** Start: echo on, d2 closed, gtE idle. The player walks through gtE: no flip, gtE idle, `firedOnce` false, d2 closed. After d1 the recorder is longer than 2 s and d2 is still closed. ECHO: the echo wakes gtE; `firedOnce` true, gravity −1, **d2 open**; gravity restores with the player on the floor (y 0.42) and d2 stays open while gtE is no longer active. Bypass attempt on a fresh attempt without ECHO: the gap before G2 can be jumped, the player pushes on the closed d2 for 1.2 s and stays at x < 60.2, not complete, d2 closed. Console clean.

**G. BETRAYAL: two plates, one gate, no bypass (8 checks).** Start: echo on, d1 and d2 closed. sE1 ignores the player. ECHO pressed on the violet plate, the player steps off and waits: the echo holds sE1 alone and **d1 stays closed**. Running to sP1 (22.7): both plates held, d1 opens; the player runs through to x ≥ 26.2. Bypass attempt on a fresh attempt without ECHO: the player holds sP1, pushes on d1 and is blocked at x 24.86 (25.2 − 0.34), d1 closed, not complete. Console clean.

**H. Director review (5 checks).** Director off in TRUST and DOUBT (`enabled: false`, no events). In FALSE PATH, MEMORY, PARADOX and BETRAYAL every event's action type is `hint` (no timing change, no arm, no reveal). `?director=0` turns it off. On the MEMORY runway plate the `hint-wait` event fires with `kind: 'hint'` and the stage rules are unchanged: d2 closed, `stayOpen` 0.3, sE2 `onlyEcho` true. Console clean.

**I. Mobile virtual landscape, 390 × 844 and 360 × 800 (8 checks each).** `body.virtual-landscape`, `dataset.layout = virtual`, logical size 844 × 390 / 800 × 360, app transform `matrix(0, 1, -1, 0, 390/360, 0)`, app rect fills the physical screen, no scroll, `viewport` `portrait: true, virtual: true`, canvas backing store 844 × 390 / 800 × 360, camera aspect 2.164 / 2.222; menu shows the v0.3.1 title; PLAY is inside the physical viewport and `elementFromPoint` at its centre returns the button; a real `touchscreen.tap` there starts stage 01 as TRUST; RIGHT and JUMP are hit-testable at their physical centres and at least 54 px wide; a real CDP `touchStart` held on RIGHT (through the rotation) moves the player by more than 1.5 units and `touchEnd` stops it (|vx| < 0.01, position unchanged after release); console clean. Screenshots saved: `qa/shots/v031-virtual-390x844.png`, `v031-virtual-360x800.png`.

**J. Native touch landscape, 844 × 390 (2 checks).** `dataset.layout = native`, stage 01 runs, no horizontal scroll, console clean.

## 35. Director in the campaign

Checked in H (§34) and by reading the six stage files: `director.enabled` false in `trust.js` and `doubt.js`; each of `falsepath.js`, `memory.js`, `paradox.js`, `betrayal.js` has `maxEvents: 2` and exactly two events whose action is `{ type: 'hint', text }`. The Director code (`TrollDirector.js`) was not changed in v0.3.1 apart from what was already recorded for the v0.4 build. Hints fired during the bot run: `hint-wait` (stage 04), `hint-echo-zone` (stage 05). No other event fired in the clean run.

## 36. Build output (v0.3.1)

`npm run build` (Vite 8.4.6): `dist/assets/index-DWWQ7wzv.js 739.09 kB` (gzip 187.93 kB; the v0.4 build was 740.63 kB), `dist/assets/index-CH_emITQ.css 30.64 kB`, `dist/index.html 1.12 kB`. A rebuild from the pushed sources gives the same file name and the same SHA-1 (`5fe4320c…`) as the live GitHub Pages bundle. Runtime dependency count is still one (`three`). `package.json` version `0.3.1`.

## 37. Corrections made while bringing the v0.3.1 tests to green

| # | Item | Cause | Correction |
| --- | --- | --- | --- |
| 1 | Bot died at x 22.77 in TRUST | The bot script forgot the second gap jump (20–23). Game data was correct | Bot jumps at 19.5 |
| 2 | FALSE PATH: the bot passed the open purple gate and fell into the void at x 65 | The gate column above the open slab was empty: on the ceiling the player slipped under the lintel (bottom 6.2, ceiling underside 5.6) and floated past the alcove when gravity returned | **Game data changed:** added a solid lintel (`x 37, top 12, h 7.0` → 5.0 … 12.0) that closes the column above the gate, and raised the purple gate's `stayOpen` from 5.5 to 9.0 s. The ceiling rider is now stopped at x 36.66 and lands in front of the open gate |
| 3 | FALSE PATH: a player could be trapped in the empty room G2 (gate dA closed at 3 s behind them; check D6) | `dA` had `stayOpen: 3.0` and the plate is outside the room | **Game data changed:** `dA.stayOpen = 999` (stays open once pressed). D6/D7 check the way back is always open |
| 4 | MEMORY: pressing ECHO at once was only ≈ 0.2 s short of the gate | The gate was 7.4 s of running from the plate | **Game data changed:** d2 moved from 76 to 80 (g1 to 82, gap 82–85, g2 85–97, exit 92.5), so an immediate press fails by ≈ 0.9 s and a 2.5 s wait gives ≈ 1.6 s margin. Check E10 proves the immediate press fails |
| 5 | BETRAYAL: the landing after the ceiling ride fell past f3 (x 64–69); the delayed consequence did not happen | The landing x (measured 72.7) is set by the ride; f3 was too small and too far left | **Game data changed:** f3 is now 66–74 with a 1.35 s fuse (running across 8 units takes 1.08 s), g4 is 62–84, d2 at 79, exit 82.5. The bot lands on f3 |
| 6 | Check G: "both plates" test pressed ECHO at the cyan plate and then could not walk back left through the closed d1 | The test order was wrong; the game was right | Check now presses ECHO on the violet plate first, steps off, waits for the echo, then runs to the cyan plate |
| 7 | Check D7 / G4: `stopAt()` only works when moving right | A test helper that waits for `x >= n` ran while walking left | Leftward moves use an explicit `x <= n` wait; `stopAt()` now always releases RIGHT, even after a timeout |
| 8 | Checks failed with `gravity: undefined` | The probe read `game.gravitySign`; the field is `player.gravitySign` | Probe fixed |
| 9 | Check title/overlay reads returned `PAUSED` / not complete | Several `.panel-title` nodes exist (pause, death, results); the check read the first one, and fixed sleeps were too short at 5–10 fps | Scoped queries to `.results-screen.is-active` and polled for the state instead of sleeping |
| 10 | Mobile touch check failed at first (x moved 0.73 in 450 ms, kept moving 0.25 s after release) | Wall-clock sleeps are unreliable at software-renderer speed in the rotated layout | Check I7 now polls the player position and velocity: move > 1.5 units while held, abs(vx) < 0.01 after release, no movement in the next 300 ms |
| 11 | Check I1 read `--vland-w` as `844px` and compared with `844` | Computed style returns px | Compare `parseFloat` |

Rows 2–5 changed game data; the rest are QA-script corrections. No correction weakened a check: where a level was too forgiving (rows 3, 4, 5) the **level** was changed, not the check.

## 38. Not tested in v0.3.1 (honest gaps)

- **Human playtest:** none. First-clear times, deaths and the *feeling* of the six stages are unknown. The bot times (4.6–18.4 s) are not a difficulty measure.
- **Difficulty claim:** "harder through reasoning" is supported by (a) the audit showing a fixed script cleared every old stage, (b) the new stages failing when the key action is missing (E10, F2, F8, G4, G7, D5) and (c) the need for the right order (wait before ECHO, echo before the far gate). It is not measured on people.
- **Real devices, other browsers, real touchscreens, real GPUs:** not tested (software WebGL only, as in 0.3 and 0.4).
- **Sound by ear:** not auditioned; only "no exception, audio context running".
- **Screenshots:** five v0.3.1 captures were opened and looked at (`v031-stage03-ceiling.png`, `v031-stage04-gate.png`, `v031-stage06-ceiling.png`, `v031-virtual-390x844.png`, `v031-death.png`). No clipping or broken layout was seen. The rest were not reviewed visually.
- **Stage 03 FALSE PATH without the Echo** was checked in pieces (dead-end room, no soft-lock), not in one continuous bot run; the full route is covered by §33.
- **Director hints not individually triggered:** `hint-colour`, `hint-below`, `hint-after-death`, `hint-pacing`, `hint-violet`, `hint-ceiling`. They use the same code as `hint-wait` and `hint-echo-zone`; the action types are checked in H2.
- **Long sessions / memory:** not tested. **Multi-touch in virtual landscape in v0.3.1:** not re-run in this version (v0.3 covered it in the earlier build; touch moved the orb and buttons hit-test in §34 I).
- **Old stages via the legacy folder:** the files were moved and their import path fixed, but they are not imported, so no test runs them. They remain as history only.

## 39. Review of screenshots and known issues (v0.3.1)

- The five screenshots listed in §38 showed the neon look, the HUD, stage numbers and names of the new campaign and no layout error.
- Known issue (minor): the first hint line of TRUST says "Move with A / D or the arrow keys..." even in touch mode. Touch players see the on-screen buttons, so this is cosmetic.
- Known issue (by design): in 06 BETRAYAL the landing after the ceiling ride depends on how long the player runs on the ceiling; a player who leaves the ceiling too early falls into the pit 52.5–62 and dies with the void reason, and can retry at once.
- Known issue (by design): in 04 MEMORY, pressing ECHO on the runway without waiting gives a too-short hold; pressing it again after the wait starts a fresh recording, which is the intended recovery.
- Known issue (minor): the Director hint line and the area hint line share the bottom hint area; a Director hint replaces the area hint until it expires.

## 40. GitHub Pages deployment (v0.3.1)

The v0.3.1 work was pushed to `Samisam8/AFTERMATH` `main` in small commits through the GitHub file tools (mechanics, campaign data, UI, legacy folder, docs). The legacy move was done with one commit that adds the copies under `src/world/levels/legacy/` and deletes the old paths. Checked on 2027-01-02 with the Actions API:

`curl -s "https://api.github.com/repos/Samisam8/AFTERMATH/actions/workflows/deploy.yml/runs?per_page=5"`

Run 89 (head `aaeb5ae`, `Docs: TECHNICAL_SPEC for v0.3.1 …`, the last code+doc commit at the time of the check) ended `completed` / `success`; the runs before it (87, 88) were also `success`.

Live check on https://samisam8.github.io/AFTERMATH/ after that run:

- `index.html` references `assets/index-DWWQ7wzv.js` and `assets/index-CH_emITQ.css`, the same file names as the local production build (§36).
- The live bundle `https://samisam8.github.io/AFTERMATH/assets/index-DWWQ7wzv.js` is byte-identical to the local `dist/assets/index-DWWQ7wzv.js` (same SHA-1) and contains `v0.3.1`, `THE BETRAYAL REDESIGN`, the six stage names (`TRUST`, `DOUBT`, `FALSE PATH`, `MEMORY`, `PARADOX`, `BETRAYAL`), `THE EXIT WAS A LIE` and `ALL SIX STAGES CLEARED`.

Not done on the live site: the Playwright QA scripts were run against the local production build served on `127.0.0.1:4180`, which is the same bundle the live site serves, not against the GitHub Pages URL itself. A manual browser check of the live menu and the six stages is still open.
