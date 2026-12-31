# AFTERMATH – THE WORLD BETRAYS YOU · Testing (Prototype 0.4 — BETRAYAL EXPANSION)

This file lists only tests that were really run, with their real results. Nothing in it is planned or assumed. The current release is v0.4; its test record is Part 5 below. The test records of earlier prototypes stay as history:

- [`docs/TESTING-v03.md`](TESTING-v03.md) — Prototype 0.3 (virtual landscape, finished echo): sections 17–23.
- [`docs/TESTING-v02.md`](TESTING-v02.md) — Prototype 0.2 (landscape-only gate, echo clarity, mobile controls): sections 10–16. Its portrait gate and pause are superseded by 0.3.
- [`docs/TESTING-v01.md`](TESTING-v01.md) — Prototype 0.1 (first five stages): sections 1–9. Its portrait checks and touch sizes are superseded.

Environment for the v0.4 runs: Headless Chromium ("headless shell" 161.0.8219.4) driven by `playwright-core` 1.49.0, software WebGL (ANGLE + SwiftShader, no GPU in the sandbox), Node v24, production build served by `vite preview` on `127.0.0.1:4173`. The QA scripts (`qa/v04.mjs`, `qa/v04play.mjs`, `qa/play.mjs`, `qa/v03.mjs`, `qa/live.mjs`) are local and git-ignored. Frame rates in this sandbox are not representative of real hardware.

---

# PART 5 — v0.4 BETRAYAL EXPANSION tests

All of this ran on the v0.4 production build (`npm run build`, served by `vite preview` on `127.0.0.1:4173`) in headless Chromium with software WebGL, under the same environment as Part 4 (Chromium headless shell, system libraries extracted into `/tmp/sysroot`, `LD_LIBRARY_PATH` / `FONTCONFIG_FILE` / `PLAYWRIGHT_BROWSERS_PATH` set). The QA scripts are local and git-ignored (`qa/`). No game file was changed after the runs below except documentation; the only game tuning change during QA was the stage 08 proximity platform (see §28).

## 24. Trap, Director and viewport suite — `qa/v04.mjs` (76 / 76 passed, console clean)

Desktop page at 960 × 540 unless noted. Results on the final build `index-Ck2egDaQ.js`: **76 / 76 passed, console clean**.

History of that final run: the first run on the final build gave 74 / 76 — both failures were the 360 × 800 mobile case (`T20`): the stage hint was read before its fade-in and the rotation check after a fixed 500 ms sleep, which was not enough at that frame rate. The same checks passed at 390 × 844 (`T19`). The `mobileChecks` helper in `qa/v04.mjs` now polls for the hint (up to 5 s) and for the layout switch after each rotation (up to 4 s) instead of using fixed sleeps; the re-run passed 76 / 76 with no game code change. Only row 11 of §28 records this.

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
- **`qa/v03.mjs` (v0.3 suite, 104 checks):** two runs on the v0.4 build gave **103 / 104** and **101 / 104** (the script's logo check was updated from 0.3 to 0.4; nothing else changed).
  - Run 1 failed only `B9 390x844: simulation keeps running in portrait (timer advances)` — `runTime 0.28 -> 0.28` in the script's fixed 400 ms window.
  - Run 2 failed `B9` again and `F3 multi-touch walk + jump reached the plate` (joint overshoot: x 18.91 vs the plate centre 17.8 — the touch flow reached the plate and the tutorial did advance to 2 / 4, the script's final x window was missed) and `F8 echo plate feedback` (plate light 0.59 vs the 0.62 threshold at the sampled moment of the pulse; toast, flash 0.89 and `echo:interact` were present).
  - Follow-up check for B9: a dedicated headless run at 390 × 844 DPR 3 held for 3 s measured 32 animation frames (~10 fps) and `runTime` 0.13 → 1.42 in virtual landscape, `state: playing`. The portrait simulation does run; the 400 ms window in the old script simply falls between frames at software-renderer speed. These are timing-window checks in the test script, not observed gameplay regressions; the same checks passed on v0.3 in the previous session's faster run.
- Earlier v0.1 scripts (`qa/flows.mjs`) were not re-run in 0.4; the Director / fake-floor / echo-limit behaviours they covered are covered by §24 and v0.3 §26 above, except Director crush and `revealRoute`, which are unchanged since 0.1 and not re-tested here.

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
