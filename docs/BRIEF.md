# AFTERMATH – THE WORLD BETRAYS YOU
## SAKKA LABS | PROTOTYPE 0.1 — Master development brief

You are a senior indie game team (game designer, Three.js dev, JS architect, 2D physics dev, UI/UX designer, technical artist, QA, performance engineer). Build the complete playable, polished Prototype 0.1 of a browser game called **AFTERMATH – THE WORLD BETRAYS YOU**, studio **SAKKA LABS**. Implement everything, run it, test it, fix bugs, document. Do not stop at scaffolding, at a plan, or at placeholders.

## Vision
2D side-view hybrid platformer. Original mechanic: the player creates **echoes** of their previous movements; echoes replay recorded paths and interact with the world. The environment is deceptive and full of unexpected traps inspired by the spirit of Level Devil (never copy its levels, art, characters or assets). The player uses past movements, manipulates the environment, avoids traps, reaches the exit.
Pillars: ECHO (your past becomes part of the level), BETRAYAL (the environment is unpredictable), RESONANCE (multiple echoes + world objects create chain reactions).
Design: easy to understand, hard to master, surprising but fair, fast retries, satisfying movement, great on mobile and desktop.

## Stack
Three.js with an **orthographic camera** (visually 2D), JavaScript ES Modules, Vite, HTML5, CSS3, Web Audio API, LocalStorage, GitHub.
Custom lightweight 2D physics (no big physics engine). **No Phaser. No React.** Few dependencies.

## Repository
New standalone repo (GitHub account Samisam8, create it as `AFTERMATH` or `aftermath` and push the completed work; say plainly whether the push succeeded). Structure (may improve, keep modules separate):

```
AFTERMATH/
  index.html package.json vite.config.js README.md LICENSE .gitignore
  public/assets/{textures,audio,fonts}/
  src/main.js
  src/core/{Game,SceneManager,Camera,InputManager,GameState,EventBus}.js
  src/player/{Player,Movement,Abilities}.js
  src/physics/{Physics2D,Collision,CollisionLayers}.js
  src/echo/{EchoRecorder,EchoPlayback,EchoManager}.js
  src/world/{LevelManager,Platform,WorldEvents,ExitPortal}.js
  src/traps/{TrapManager,FakeFloor,MovingWall,PhantomPlatform,GravityTrap}.js
  src/resonance/{ResonanceManager,ChainReaction}.js
  src/director/TrollDirector.js
  src/progression/{SaveManager,ScoreManager}.js
  src/ui/{MainMenu,HUD,PauseMenu,ResultsScreen,TouchControls}.js
  src/audio/AudioManager.js
  styles/{main,menu,game}.css
  docs/{GDD,TECHNICAL_SPEC,ROADMAP,TESTING}.md
```

## Visual identity — NEON GEOMETRIC MINIMALISM
Palette: background #080B16, cyan #27E5FF, purple #A855F7, orange #FF9F43, danger red #FF465D, reward gold #FFD166.
Player: small glowing geometric orb with a distinctive core, smooth motion animation, cyan glow, subtle particle trail.
Echoes: Echo 1 cyan, Echo 2 purple, Echo 3 orange.
Platforms: clean geometric shapes, rounded edges, subtle neon outlines, strong contrast.
Environment: dark atmospheric background, multiple parallax layers, floating geometric particles, subtle animated lighting.
Avoid: placeholder graphics, heavy bloom, clutter, complex 3D models, emoji interfaces. Use procedural geometry and effects in Three.js. No paid assets.

## Gameplay
Playable prototype with **five connected tutorial stages**, 30–90 s each. Must include: main menu, level select/stage progression, gameplay HUD, pause menu, death screen, instant retry, level completion screen. Every stage must reach a real exit.

### Player movement
Left/right with acceleration, deceleration and smooth momentum; jump; double jump; gravity; ground detection; wall collision; landing effects; death and respawn. Responsive, no input lag, no excessive sliding, stable collision, frame-rate-independent physics with a **fixed timestep**. Jump buffering, coyote time, variable jump height. Must feel precise and light.

### Echo system (most important)
Real recording and playback.
- EchoRecorder: record at a fixed interval position, rotation, velocity, grounded state, jump state, interaction events.
- EchoPlayback: replay recorded movement.
- EchoManager: max three active echoes, each own timeline, smooth replay, translucent visuals, interact with selected world objects, removed when playback ends.
Echoes are real gameplay objects: stand on supported platforms, press switches, activate triggers, charge energy devices, take part in Resonance. Deterministic playback with recorded interaction events, no progressive desync. Clear visual feedback when an echo is created.

### Betrayal traps (four, each an independent module, configurable from level data)
A. FakeFloor: looks normal, subtle warning, collapses when stepped on after a short configurable delay, can kill.
B. MovingWall: moves horizontally/vertically, blocks the player, predictable pattern, never traps the player permanently.
C. PhantomPlatform: solid-looking, becomes intangible under conditions, triggered by triggers or player movement, readable feedback.
D. GravityTrap (reverse gravity): temporarily flips gravity direction, clear warning effect, affects player and optionally echoes, restores normal gravity safely.

### Resonance
Functional ResonanceManager. Resonance can happen when two echoes intersect, echoes activate linked switches, or energy devices activate in sequence. Add energy meter, resonance activation, short visual pulse, particles, combo counter, score multiplier tiers: Double x2, Triple x3, Mega x5, Ultra x8. Score multipliers only; no gambling, betting or real-money mechanics.

### Troll Director
Lightweight rule-based event manager observing repeated jumps, repeated movement patterns, echo usage, trap failures, time in an area. Selects predefined level events (activate a moving platform, change platform timing, reveal a hidden route, trigger an echo-sensitive trap). Fairness: never unavoidable deaths, never remove every safe route, no continuous difficulty increase, no repeating the same trick, respect each stage's designed difficulty. Deterministic where testing needs it.

### Levels (modular JS or JSON definitions, deliberately different layouts)
01 AWAKENING — movement, jumping, double jump, basic platforms, exit portal, no hard traps.
02 FIRST BETRAYAL — fake floors, warning indicators, safe retry.
03 THE ECHO — record movement, create an echo, use it to press a switch, open a locked door.
04 FALSE PATH — moving walls, phantom platforms, unexpected but fair traps.
05 RESONANCE — multiple echoes, switches, energy devices, basic resonance chain reactions, exit challenge.

## UI
Premium modern game interface. Main menu: AFTERMATH logo, "THE WORLD BETRAYS YOU" subtitle, PLAY, LEVELS, SETTINGS. HUD: score, stage number, echo count, resonance energy, pause. Death screen: short death animation, death reason when available, RETRY, MENU. Completion: score, time, deaths, resonance combo, star rating, NEXT STAGE. Consistent typography, spacing, colors. Every element must work.

## Input and mobile
Desktop: A/Left and D/Right move; Space/W/Up jump; Shift (or designated key) Resonance; Escape pause.
Mobile: left, right, jump, resonance, pause buttons. Large targets, responsive, no browser scroll, no page zoom during play, landscape-first, handles aspect ratios, nothing important cropped, rotation suggestion when needed without blocking portrait users.

## Audio and effects
Web Audio API procedural sounds: jump, landing, echo creation, echo playback, trap warning, trap activation, resonance, death, level completion. Add particle bursts, screen shake, glow pulses, trails, smooth transitions. Sound and effects settings. Audio starts only after user interaction.

## Save system
LocalStorage: unlocked stages, completed stages, best scores, stars, settings, sound volume. Safe fallback if storage is unavailable. Versioned save data for future migration.

## Performance
60 FPS on capable devices, stable 30 FPS on weaker mobile, low memory, small download, fast load, minimal dependencies. Optimize particles, geometry/material reuse, draw calls, listeners, echo cleanup, animations; avoid per-frame allocations; don't let inactive echoes or particles accumulate.

## Code quality
Modular ES modules, clear naming, no giant file, no unneeded dependencies, no broken imports, no console errors, no unhandled rejections, correct delta-time, separated rendering/physics/logic/UI, document complex systems.

## Testing (actually do it)
Install deps, run dev server, run production build, fix errors, test all five stages, keyboard controls, touch controls, echo recording and playback, echo collision and switches, each trap, resonance, pause and retry, LocalStorage persistence, responsive layouts, console errors. Write docs/TESTING.md. Never claim something was tested if it was not. Use browser tools if available.

## Documentation
README.md (description, install, dev/build commands, controls, features, architecture, known limitations); docs/GDD.md; docs/TECHNICAL_SPEC.md (physics, echo recording/playback, traps, resonance, Troll Director, save system); docs/ROADMAP.md; docs/TESTING.md.

## Workflow (in order, do not skip phases, do not stop early)
1 repo prep → 2 rendering foundation → 3 player movement → 4 first playable stage → 5 echo system → 6 traps → 7 resonance → 8 Troll Director → 9 UI and progression → 10 polish and testing.

## Rules
Decide technical details yourself; don't ask unnecessary questions; no placeholders, no fake buttons, no critical TODOs; no completion claims without a successful build; maintainable code; playable functionality before long docs; keep the identity; no multiplayer; no monetization; no unnecessary external services; don't copy Level Devil assets or designs. If something is too complex, implement a working minimal version and document the limitation honestly.

## Definition of done
Repo organized; project starts; production build succeeds; player moves and jumps; five stages completable; echoes record and replay; echoes activate switches; four trap types work; resonance creates real gameplay interactions; Troll Director triggers configured events; UI works; desktop and mobile input work; progress saves locally; no known critical runtime errors; docs updated.

## Final report (required)
1 repo structure, 2 implemented features, 3 not yet implemented, 4 build result, 5 tests performed, 6 known bugs, 7 how to run locally, 8 how to deploy to GitHub Pages or another static host, 9 recommended next steps for Prototype 0.2. Do not claim a push unless it succeeded.
