/**
 * InputManager — unifies keyboard and on-screen touch controls into four gameplay
 * actions plus pause. Gameplay asks `down(action)` for held state and
 * `consume(action)` for one-shot presses (edge triggered, cleared on read).
 *
 * Actions: left, right, jump, echo, resonance.
 * Pause / retry keys are handled directly by Game because they must work while the
 * gameplay simulation is frozen.
 */
const KEY_ACTIONS = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyE: 'echo',
  KeyQ: 'echo',
  ShiftLeft: 'resonance',
  ShiftRight: 'resonance',
});

const GAME_KEYS = new Set(Object.keys(KEY_ACTIONS));

export class InputManager {
  constructor() {
    /** @type {Set<string>} actions currently held on the keyboard */
    this.held = new Set();
    /** @type {Map<string, boolean>} actions held by touch buttons */
    this.virtual = new Map();
    /** @type {Set<string>} one-shot presses not yet consumed by the simulation */
    this.just = new Set();
    this.active = false; // only capture gameplay keys while actually playing
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
  }

  attach(target = window) {
    target.addEventListener('keydown', this._onKeyDown, { passive: false });
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._onBlur();
    });
  }

  /** Enable / disable gameplay capture (menus and pause states release all keys). */
  setActive(active) {
    this.active = active;
    if (!active) {
      this.held.clear();
      this.just.clear();
      for (const key of this.virtual.keys()) this.virtual.set(key, false);
    }
  }

  _onKeyDown(event) {
    if (!this.active) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    if (!this.held.has(action)) this.just.add(action);
    this.held.add(action);
  }

  _onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    this.held.delete(action);
  }

  _onBlur() {
    this.held.clear();
  }

  /** Called by TouchControls. A press adds a one-shot edge, same as a key press. */
  setVirtual(action, isDown) {
    const was = this.virtual.get(action) === true;
    this.virtual.set(action, isDown);
    if (isDown && !was) this.just.add(action);
  }

  down(action) {
    return this.held.has(action) || this.virtual.get(action) === true;
  }

  consume(action) {
    if (this.just.has(action)) {
      this.just.delete(action);
      return true;
    }
    return false;
  }

  clearEdges() {
    this.just.clear();
  }
}
