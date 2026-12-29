# AFTERMATH – THE WORLD BETRAYS YOU

**SAKKA LABS · Prototype 0.1** · single-player 2D side-view platformer for the browser

You are a small glowing orb in a level that lies to you. Leave **echoes** of your own past moves, let them hold switches and charge pillars, survive four kinds of betrayal, and build a **Resonance** chain to open the way out.

- **Play (GitHub Pages):** https://samisam8.github.io/AFTERMATH/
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

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or `←` / `→` | left / right buttons (bottom-left) |
| Jump (hold = higher, press again in mid-air = double jump) | `Space`, `W` or `↑` | JUMP (bottom-right) |
| Create an echo | `E` or `Q` | ECHO |
| Resonance pulse (costs 50 energy) | `Shift` | RESO |
| Pause / resume | `Esc` or `P` | pause button (top-right) |
| Retry on the death screen | `R` or `Enter` | RETRY |

Touch mode turns on by itself on touch devices. Add `?touch=1` to force it on a desktop, or `?touch=0` to force it off.

## Features (Prototype 0.1)

- **Five stages**, each with its own idea, its own par time and a real exit portal: `01 AWAKENING`, `02 FIRST BETRAYAL`, `03 THE ECHO`, `04 FALSE PATH`, `05 RESONANCE`.
- **Movement:** acceleration and braking, variable jump height, double jump, coyote time (0.10 s), jump buffering (0.12 s), fixed 120 Hz physics.
- **Echo system:** the recorder always records since the stage start, the last respawn or the last echo. Press **E** to deposit the recording as an echo and start a new one. The echo replays that path exactly, then **holds its final pose for 4 s**. Up to **three echoes** are live (the fourth evicts the oldest). Echo colours by order: cyan, purple, orange. Echoes stand on pressure plates, charge energy pillars and take part in Resonance.
- **Four trap types:** FakeFloor (warning, then collapse), MovingWall (readable rhythm, pushes instead of trapping), PhantomPlatform (periodic or "vanishes after you stand on it"), GravityTrap (warning, then temporary reversed gravity, safe restore).
- **Resonance:** energy meter, pulse, combo timer, tiers **DOUBLE x2 / TRIPLE x3 / MEGA x5 / ULTRA x8** (score only), chain reactions between linked receivers, signal gates.
- **Troll Director:** a small rule-based system that reacts to repeated jumps, pacing, time spent in an area and trap failures with the events listed in the stage data (hints, gentler timing, arming a dormant trap, revealing a hidden stepping stone, giving energy). It never repeats a trick in one attempt, never fires while you are dead or airborne, and never arms a trap under or next to you.
- **Full UI:** main menu, level select with stars and best runs, settings (sound, volume, screen shake, particles), HUD, pause menu, death screen with reason and instant retry, results screen with score, time, deaths, best combo, stars and NEXT STAGE.
- **Saves:** progress and settings in LocalStorage (`aftermath.save.v1`, versioned with a migration function), with a safe in-memory fallback when storage is unavailable.
- **Touch controls** with large targets, no page scroll or zoom during play, landscape-first, portrait playable with a rotation hint.
- **Procedural audio** (Web Audio API, starts after the first key press or tap) with independent sound and volume settings.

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
src/world/{LevelManager,Platform,WorldEvents,Footer,Switch,EnergyDevice,ResonanceNode,Gate,ExitPortal,Background}.js   (see note below)
src/world/levels/{index,stage01,stage02,stage03,stage04,stage05}.js
src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
src/resonance/{ResonanceManager,ChainReaction}.js
src/director/TrollDirector.js
src/progression/{SaveManager,ScoreManager}.js
src/audio/AudioManager.js
src/ui/{dom,settingsUI,MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls}.js
docs/{BRIEF,GDD,TECHNICAL_SPEC,ROADMAP,TESTING}.md
```

`src/world/` contains `LevelManager.js`, `Platform.js`, `WorldEvents.js`, `ExitPortal.js`, `Background.js`, `Switch.js`, `EnergyDevice.js`, `ResonanceNode.js` and `Gate.js` (there is no `Footer.js`; that name in the line above is a typo kept out of the real tree).

## Documentation

- [`docs/BRIEF.md`](docs/BRIEF.md) — the original brief, kept verbatim.
- [`AGENTS.md`](AGENTS.md) — permanent project rules and the recorded implementation decisions.
- [`docs/GDD.md`](docs/GDD.md) — game design: rules, numbers, stages, solutions, scoring, UI.
- [`docs/TECHNICAL_SPEC.md`](docs/TECHNICAL_SPEC.md) — architecture, physics, echo timeline, Resonance chain, Director, save format, rendering.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — what 0.1 delivers, what it does not, and what comes next.
- [`docs/TESTING.md`](docs/TESTING.md) — every test actually run, its result, bugs found and fixed, known issues.

## Known limitations

- Automated browser tests ran in headless Chromium with software WebGL. Real GPUs, phones and other browsers were not tested. See `docs/TESTING.md`.
- Sound is synthesised and was verified only as "audio context runs"; nobody auditioned the sounds by ear in the test environment.
- Echoes replay a recorded position timeline; they are not physical bodies, so they do not block or push the player.
- No gamepad support, no key rebinding, no localisation (English only).
- Progress lives in this browser's LocalStorage only (no export or import).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: it installs with `npm ci`, builds with `npm run build`, uploads `dist/` and deploys it with GitHub Pages. In the repository settings, **Pages → Build and deployment → Source** must be **GitHub Actions**.

Manual alternative: `npm run build`, then publish the contents of `dist/` on any static host.

## Credits

Design and code: SAKKA LABS. Prototype 0.1. Built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). Inspired by the spirit of "the level lies to you" platformers; no levels, art, characters or assets were copied from any existing game. MIT licence (see `LICENSE`).
