/**
 * High level states of the game loop. UI screens map one-to-one to these.
 */
export const GameState = Object.freeze({
  MENU: 'menu', // main menu, level select or settings (menu owns its sub-views)
  PLAYING: 'playing', // gameplay simulation runs
  PAUSED: 'paused', // simulation frozen, pause menu visible
  DYING: 'dying', // short death animation, simulation frozen
  DEAD: 'dead', // death screen with RETRY / MENU
  COMPLETE: 'complete', // portal reached, short celebration
  RESULTS: 'results', // completion screen with stars and score
});
