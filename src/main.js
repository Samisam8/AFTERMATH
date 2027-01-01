import { Game } from './core/Game.js';

/**
 * AFTERMATH – THE WORLD BETRAYS YOU — entry point (SAKKA LABS, v0.3.1 — THE BETRAYAL REDESIGN).
 * Boots the Game against the markup in index.html. If WebGL is unavailable the
 * player gets a readable message instead of a blank screen.
 */
function boot() {
  const mount = document.getElementById('stage-layer');
  const uiRoot = document.getElementById('ui-root');
  const fxLayer = document.getElementById('fx-layer');
  if (!mount || !uiRoot || !fxLayer) return;

  let game;
  try {
    game = new Game({ mount, uiRoot, fxLayer });
    game.init();
  } catch (err) {
    console.error('[AFTERMATH] Failed to start:', err);
    uiRoot.innerHTML =
      '<div class="fatal-error"><h1>AFTERMATH could not start</h1><p>This browser could not open the WebGL view. Enable hardware acceleration or try a recent desktop or mobile browser.</p></div>';
    return;
  }

  // Expose the game instance for QA / automated tests (see docs/TESTING.md).
  window.aftermath = game;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
