# AFTERMATH – THE WORLD BETRAYS YOU

**SAKKA LABS · Prototype 0.2** · single-player 2D side-view platformer for the browser · **landscape only**

You are a small glowing orb in a level that lies to you. Leave **echoes** of your own past moves, let them hold switches and charge pillars, survive four kinds of betrayal, and build a **Resonance** chain to open the way out.

- **Play (GitHub Pages):** https://samisam8.github.io/AFTERMATH/ — turn your phone sideways; portrait shows a rotate overlay.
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

**Landscape only (v0.2).** The game is built for landscape orientation. In portrait, a full-screen "ROTATE YOUR DEVICE" overlay covers the screen, play pauses automatically and the controls are hidden. Turning the device back to landscape hides the overlay and resumes play. On phones the game asks the browser for a landscape orientation lock (Screen Orientation API) on the first tap, after requesting fullscreen; this is best-effort and the overlay is the fallback when the browser refuses.

## Features (Prototype 0.2)

- **Five stages**, each with its own idea, its own par time and a real exit portal: `01 AWAKENING`, `02 FIRST BETRAYAL`, `03 THE ECHO`, `04 FALSE PATH`, `05 RESONANCE`.
- **Landscape-only layout (new in 0.2):** no portrait play. A rotate-device overlay, automatic pause and auto-resume on rotation, a landscape HUD and a landscape touch layout for every phone size.
- **Clear echo mechanic (new in 0.2):** a white recording ring orbits the orb while the recorder runs (plus the pulsing REC dot on the HUD). An echo is a hollow, translucent bubble with a play triangle and a draining time bar, so it never looks like the player. When an echo presses a plate or charges a pillar, the plate / pillar turns in the echo colour, the echo pops with a ring, a chime plays and a toast names the echo (for example "ECHO 1 HOLDS THE PLATE"). Stage 03 has a four-step tutorial card on the left that advances by itself as you play.
- **Movement:** acceleration and braking, variable jump height, double jump, coyote time (0.10 s), jump buffering (0.12 s), fixed 120 Hz physics.
- **Echo system:** the recorder always records since the stage start, the last respawn or the last echo. Press **E** to deposit the recording as an echo and start a new one. The echo replays that path exactly, then **holds its final pose for 4 s**. Up to **three echoes** are live (the fourth evicts the oldest). Echo colours by order: cyan, purple, orange. Echoes stand on pressure plates, charge energy pillars and take part in Resonance.
- **Four trap types:** FakeFloor (warning, then collapse), MovingWall (readable rhythm, pushes instead of trapping), PhantomPlatform (periodic or "vanishes after you stand on it"), GravityTrap (warning, then temporary reversed gravity, safe restore).
- **Resonance:** energy meter, pulse, combo timer, tiers **DOUBLE x2 / TRIPLE x3 / MEGA x5 / ULTRA x8** (score only), chain reactions between linked receivers, signal gates.
- **Troll Director:** a small rule-based system that reacts to repeated jumps, pacing, time spent in an area and trap failures with the events listed in the stage data (hints, gentler timing, arming a dormant trap, revealing a hidden stepping stone, giving energy). It never repeats a trick in one attempt, never fires while you are dead or airborne, and never arms a trap under or next to you.
- **Full UI:** main menu, level select with stars and best runs, settings (sound, volume, screen shake, particles), HUD, pause menu, death screen with reason and instant retry, results screen with score, time, deaths, best combo, stars and NEXT STAGE.
- **Saves:** progress and settings in LocalStorage (`aftermath.save.v1`, versioned with a migration function), with a safe in-memory fallback when storage is unavailable.
- **Touch controls (reworked in 0.2):** LEFT / RIGHT bottom-left; RESO (orange, raised), ECHO (purple) and JUMP (large, gold) bottom-right. Targets are 54–96 px, clusters never overlap, every pointer is tracked by id so multi-touch does not stick, and browser scroll / zoom gestures are swallowed during play.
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
src/world/{LevelManager,Platform,WorldEvents,Switch,EnergyDevice,ResonanceNode,Gate,ExitPortal,Background}.js
src/world/levels/{index,stage01,stage02,stage03,stage04,stage05}.js
src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
src/resonance/{ResonanceManager,ChainReaction}.js
src/director/TrollDirector.js
src/progression/{SaveManager,ScoreManager}.js
src/audio/AudioManager.js
src/ui/{dom,settingsUI,MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls,OrientationGate}.js
docs/{BRIEF,GDD,TECHNICAL_SPEC,ROADMAP,TESTING}.md
```

## Documentation

- [`docs/BRIEF.md`](docs/BRIEF.md) — the original brief, kept verbatim.
- [`AGENTS.md`](AGENTS.md) — permanent project rules and the recorded implementation decisions.
- [`docs/GDD.md`](docs/GDD.md) — game design: rules, numbers, stages, solutions, scoring, UI.
- [`docs/TECHNICAL_SPEC.md`](docs/TECHNICAL_SPEC.md) — architecture, physics, echo timeline, Resonance chain, Director, save format, rendering.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — what 0.1 delivers, what it does not, and what comes next.
- [`docs/TESTING.md`](docs/TESTING.md) — every test actually run, its result, bugs found and fixed, known issues.

## Known limitations

- Automated browser tests ran in headless Chromium with software WebGL. Real GPUs, phones and other browsers were not tested, and no real touchscreen was used (touch buttons were pressed with pointer/mouse events at their on-screen positions). See `docs/TESTING.md`.
- Orientation locking is best-effort: it depends on the browser and usually needs fullscreen. Where the lock is refused or unsupported, the portrait overlay still blocks play until the device is turned to landscape.
- Sound is synthesised and was verified only as "audio context runs"; nobody auditioned the sounds by ear in the test environment.
- Echoes replay a recorded position timeline; they are not physical bodies, so they do not block or push the player.
- No gamepad support, no key rebinding, no localisation (English only).
- Progress lives in this browser's LocalStorage only (no export or import).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: it installs with `npm ci`, builds with `npm run build`, uploads `dist/` and deploys it with GitHub Pages. In the repository settings, **Pages → Build and deployment → Source** must be **GitHub Actions**.

Manual alternative: `npm run build`, then publish the contents of `dist/` on any static host.

## Credits

Design and code: SAKKA LABS. Prototype 0.2. Built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). Inspired by the spirit of "the level lies to you" platformers; no levels, art, characters or assets were copied from any existing game. MIT licence (see `LICENSE`).
