# AFTERMATH – THE WORLD BETRAYS YOU

**SAKKA LABS · v0.3.1 — THE BETRAYAL REDESIGN** · single-player 2D side-view platformer for the browser · **always landscape**

You are a small glowing orb in a level that lies to you. Leave **echoes** of your own past moves, let them hold switches and charge pillars, and get through six stages built on **trust, doubt, false paths, memory, paradox and betrayal**. Each stage asks you to understand a rule before you run.

> **Version note.** This release is **v0.3.1 — THE BETRAYAL REDESIGN**. It follows the v0.4 BETRAYAL EXPANSION build in the repository history (the trap modules, the Troll Director options, the audio and the tests of that build are all kept). v0.3.1 replaces the ten-stage campaign with six redesigned stages and adds small deception mechanics. The ten old stage files are kept for history in `src/world/levels/legacy/` and are not loaded by the game.

- **Play (GitHub Pages):** https://samisam8.github.io/AFTERMATH/ — the game always shows a landscape picture. On a phone held upright the whole interface is rotated 90° (virtual landscape); there is no rotate-device screen.
- **Stack:** Three.js (orthographic camera), plain ES modules, Vite, custom 2D physics, Web Audio (procedural sounds), LocalStorage saves.
- **Runtime dependencies:** `three` only. **Dev dependency:** `vite` only.
- **No** backend, accounts, ads, monetization, external CDN assets or downloaded audio.

## Quick start

```bash
npm install
npm run dev       # Vite dev server, prints the local URL
npm run build     # production build into dist/
npm run preview   # serves dist/ on http://localhost:4173
```

The build uses a relative base (`base: './'`), so `dist/` runs from any sub-path (for example `https://<user>.github.io/AFTERMATH/`).

## The six stages (v0.3.1)

| # | Stage | Idea | Echo | What you must understand |
| --- | --- | --- | --- | --- |
| 01 | **TRUST** | Learn the rules: a plate opens the door beside it, a gold ring is the exit | off | Nothing in this stage lies. That is the lesson. |
| 02 | **DOUBT** | The gold ring at the end of the upper road is a **decoy exit** | off | The exit ring can lie. It drops you into the basement; the real exit is down there. |
| 03 | **FALSE PATH** | A short, bright, empty route and a longer hidden route | off | The easy path is a dead end. The lower floor, the violet plate, the gravity ride on the ceiling and the gate under the gold ceiling are the real route. |
| 04 | **MEMORY** | Two **echo-only** violet plates | on | The plate ignores your weight. Only an echo presses it. On the long runway the echo also has to hold the plate longer, so you must **wait on the plate before you press ECHO**. |
| 05 | **PARADOX** | An **echo-triggered** gravity zone early in the stage opens a gate far ahead | on | Your past walk is the key to a later door. Walking through the zone yourself does nothing. |
| 06 | **BETRAYAL** | Echo + plates + collapsing floors + gravity + a trigger gate + a hiding floor | on | Two plates on one gate (the echo holds one), two false floors, a gravity ride that opens the last gate far ahead, a floor that cracks under your landing, and a trap that waits at the exit. |

Stage 01–02 have no Echo (the HUD shows LOCKED), 03–04 introduce and repeat the echo-only plate, and **04, 05 and 06 need the Echo to finish**. Redesigned or newly added mechanics:

- **Decoy exit (`src/world/DecoyExit.js`):** a gold ring with a cyan inner ring that looks exactly like the exit portal. Touching it does not hurt: it moves the player to another place in the stage, plays a small ring effect, disappears and shows the toast **THE EXIT WAS A LIE**. The only tell is a thin red hairline that flickers inside the fake ring now and then.
- **Echo-only plate (`Switch` with `onlyEcho: true`):** ignores the player completely. It presses only while an echo body overlaps it. It is drawn violet with a small **ECHO** label.
- **Trigger gate (`Gate` with `mode: 'trigger'`):** stays closed until a named trap has fired once during this attempt, then opens for good. It is how an early action (or an echo) unlocks a later door.
- **Echo-triggered gravity zone (`GravityTrap` with `trigger: 'echo'`):** the zone fires only from an echo body, marks itself as fired, and never reacts to the player. The zone shows a violet **ECHO** label.
- **Troll Director in this campaign is hint-only:** its events in stages 03–06 can give one short text hint and nothing else. It never changes a trap timing, never arms a trap, never reveals a route. It is off in stages 01 and 02.

The old stages can be seen in `src/world/levels/legacy/` (`stage01.js` … `stage10.js`, plus a short README). They are not imported by the game and cannot be selected in the menu.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or `←` / `→` | left / right buttons (bottom-left) |
| Jump (hold = higher, press again in mid-air = double jump) | `Space`, `W` or `↑` | JUMP (bottom-right) |
| Create an echo | `E` or `Q` | ECHO |
| Resonance pulse (costs 50 energy) | `Shift` | RESO |
| Pause / resume | `Esc` or `P` | pause button (top-right) |
| Retry on the death screen | `R` or `Enter` | RETRY |

Touch mode turns on by itself on touch devices. Add `?touch=1` to force it on a desktop, or `?touch=0` to force it off. Add `?director=0` to turn the Troll Director off for every stage (testing and practice). `?stage=1` … `?stage=6` starts a stage directly.

**Virtual landscape (since v0.3).** There is no rotate-device overlay and no portrait pause. In native landscape the app fills the screen. When the device is physically portrait, `src/ui/ViewportGate.js` gives the app the logical landscape size (width = Hp, height = Wp) and CSS rotates the whole interface (`#app`: canvas, HUD, menus, tutorial, touch controls) 90° clockwise. The renderer and camera aspect follow the logical size and the browser hit-tests touches through the CSS transform. Layout rules use container queries and `cqw` / `cqh` on `#app`, so 390 × 844 and 360 × 800 phones get the same landscape layout as an 844 × 390 phone. Hold the phone turned counter-clockwise (top of the game = right edge of the phone) to read it upright.

## Systems kept from earlier builds

- **Movement and physics (v0.1, unchanged):** run 7.4 u/s, accel 95 / decel 120 on ground (58 / 26 in air), gravity 40 (fall ×1.18), jump 14.4, double jump 12.8, jump cut 0.45, coyote time 0.10 s, jump buffer 0.12 s, fixed 120 Hz physics.
- **Echo system:** the recorder runs from the stage start, from a respawn and from the last echo (30 samples/s, 12 s cap, 0.3 s minimum). `E` deposits the recording as an echo and starts a new one. The echo replays the path, then **holds its final pose for 4 s** and fades for 0.6 s. Up to three echoes live; the fourth evicts the oldest. Echoes are sensors: they press plates, charge pillars and join Resonance, and they never block the player.
- **Traps (extended in v0.4, still the same four modules):** collapsing floor (`FakeFloor`), betrayal wall (`MovingWall`), phantom platform (`PhantomPlatform`), gravity betrayal (`GravityTrap`). The new campaign uses three of them: `FakeFloor` (06), `GravityTrap` (03, 05, 06) and the redesigned trigger gate and echo plate. Every option from v0.4 (telegraphs, blockers, pop walls, proximity phantoms, director-armed traps, discovery ticks, embers, cracks) is still in the code for data files that use it.
- **Resonance:** energy 0–100, pulse (50 energy, radius 7), combo tiers DOUBLE x2 / TRIPLE x3 / MEGA x5 / ULTRA x8 (score only), receivers and chains. The six v0.3.1 stages use plates and gates only; Resonance numbers are unchanged.
- **Troll Director:** rule-based, deterministic, capped per attempt, never fires while dead or airborne. `?director=0` disables it for every stage.
- **UI:** main menu, level select (six cards with stars and best runs), settings, HUD, pause menu, death screen (reason and instant retry), results screen (score, time, deaths, best combo, stars, NEXT STAGE) and the finale line `ALL SIX STAGES CLEARED. THE WORLD HAS NOTHING LEFT TO BETRAY. FOR NOW.` after stage 06.
- **Saves:** LocalStorage key `aftermath.save.v1`, now **version 2** (`TOTAL_STAGES = 6`). A version 0 or 1 save keeps its settings and resets stage progress to stage 1, because the old ten-stage progress does not map onto the new six stages.
- **Procedural audio:** Web Audio API, starts after the first key press or tap; jumps, landings, echo create/end, plates, gates, fake-floor crack/crumble, gravity warning/flip/restore, death, completion and UI clicks.

## Project structure

```
index.html  package.json  vite.config.js  README.md  LICENSE  AGENTS.md  .gitignore
.github/workflows/deploy.yml          GitHub Pages build + deploy
public/favicon.svg  public/assets/{textures,audio,fonts}/
styles/{main,menu,game}.css
src/main.js
src/core/{Game,GameState,SceneManager,Camera,InputManager,EventBus,Particles,Effects,MaterialCache,Visuals}.js
src/player/{Player,Movement,Abilities}.js
src/physics/{Physics2D,Collision,CollisionLayers}.js
src/echo/{EchoRecorder,EchoPlayback,EchoManager}.js
src/world/{LevelManager,Platform,WorldEvents,Switch,EnergyDevice,ResonanceNode,Gate,ExitPortal,DecoyExit,Background}.js
src/world/levels/{index,trust,doubt,falsepath,memory,paradox,betrayal}.js
src/world/levels/legacy/{README,stage01..stage10}.js     (history only, not loaded)
src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
src/resonance/{ResonanceManager,ChainReaction}.js
src/director/TrollDirector.js
src/progression/{SaveManager,ScoreManager}.js
src/audio/AudioManager.js
src/ui/{dom,settingsUI,MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls,ViewportGate}.js
docs/{BRIEF,GDD,TECHNICAL_SPEC,ROADMAP,TESTING}.md
```

## Documentation

- [`docs/BRIEF.md`](docs/BRIEF.md) — the original brief, kept verbatim.
- [`AGENTS.md`](AGENTS.md) — permanent project rules and the recorded implementation decisions (v0.1 → v0.3.1 in section 13).
- [`docs/GDD.md`](docs/GDD.md) — game design: rules, numbers, the six stages and their solutions, scoring, UI.
- [`docs/TECHNICAL_SPEC.md`](docs/TECHNICAL_SPEC.md) — architecture, virtual landscape, physics, echo timeline, Director, save format, the v0.3.1 modules (section 15).
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — what each version delivers and what is next.
- [`docs/TESTING.md`](docs/TESTING.md) — the audit of the old levels, every test run on v0.3.1, bugs found and fixed, known gaps.

## Known limitations (v0.3.1)

- The six stages were tuned and cleared by automated bots in headless Chromium with software WebGL. **No human playtest** has measured how hard or how fair they feel to a person.
- The tests run against the local production build. Real GPUs, real phones, other browsers and a real touchscreen were not tested; touch input was sent as real CDP touch events at the physical button positions, including through the 90° rotation.
- The Director is hint-only in the new campaign. The v0.4 Director actions (`armTrap`, `changePlatformTiming`, `revealRoute`, `activatePlatform`, `chargeEnergy`) are still in the code but no v0.3.1 stage uses them.
- The Resonance chain (receivers, pulses, device sequences) is unchanged and working in code, but the six new stages do not contain receivers or energy pillars, so a player will not meet it in the campaign.
- Echoes are non-physical timelines: they do not block or push the player.
- Sound is synthesised and was verified only as "the audio calls run without an exception"; nobody auditioned it by ear in this environment.
- One language (English), no key rebinding, no gamepad support. Progress lives in this browser's LocalStorage only.
- The old ten stages are in `src/world/levels/legacy/` and are not reachable from the UI.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: it installs with `npm ci`, builds with `npm run build`, uploads `dist/` and deploys it with GitHub Pages. In the repository settings, **Pages → Build and deployment → Source** must be **GitHub Actions**.

Manual alternative: `npm run build`, then publish the contents of `dist/` on any static host.

## Credits

Design and code: SAKKA LABS. v0.3.1 — THE BETRAYAL REDESIGN (follows the v0.4 BETRAYAL EXPANSION build in history). Built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). Inspired by the spirit of "the level lies to you" platformers; no levels, art, characters or assets were copied from any existing game. MIT licence (see `LICENSE`).
