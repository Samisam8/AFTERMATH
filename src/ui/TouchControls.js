/**
 * TouchControls — on-screen buttons for phones and tablets in LANDSCAPE:
 * LEFT / RIGHT in the bottom-left corner, RESO / ECHO / JUMP in the
 * bottom-right corner (JUMP is the big gold button on the right edge).
 *
 * Every button uses pointer events and feeds InputManager.setVirtual(), so the
 * touch path and the keyboard path share the exact same gameplay code.
 *
 * Pointer handling (v0.2): every active pointer is tracked by `pointerId` and
 * mapped to its button. Releasing, cancelling or losing capture releases only
 * that pointer's action, so multi-touch (hold RIGHT + tap JUMP + tap ECHO)
 * works reliably and one button can never stick down. The whole control layer
 * swallows touch gestures (touch-action: none + touchmove preventDefault while
 * playing) so the page never scrolls or zooms during play.
 *
 * Works in native landscape and in the rotated virtual landscape (v0.3): the
 * browser hit-tests pointer events through the CSS rotation, so taps arrive on
 * the right button with the right pointerId. Touch mode is enabled
 * automatically for touch devices (or forced with
 * ?touch=1 in the URL, used for QA). Buttons are 60-96 px, sit inside the
 * safe-area insets and never overlap.
 */
const ACTIONS = ['left', 'right', 'jump', 'echo', 'resonance'];

export class TouchControls {
  constructor({ root, input, game }) {
    this.root = root;
    this.input = input;
    this.game = game;
    this.enabled = false;
    /** @type {Map<number, {action: string, btn: HTMLElement}>} */
    this.pointers = new Map();

    this.el = document.createElement('div');
    this.el.className = 'touch-controls';
    this.el.setAttribute('aria-label', 'Touch controls');
    this.el.innerHTML = `
      <div class="touch-cluster touch-move">
        <button class="touch-btn touch-left" type="button" data-touch="left" aria-label="Move left"><span class="ico ico-left"></span></button>
        <button class="touch-btn touch-right" type="button" data-touch="right" aria-label="Move right"><span class="ico ico-right"></span></button>
      </div>
      <div class="touch-cluster touch-actions">
        <button class="touch-btn touch-reso" type="button" data-touch="resonance" aria-label="Resonance pulse"><span class="ico ico-reso"></span><span class="touch-label">RESO</span></button>
        <button class="touch-btn touch-echo" type="button" data-touch="echo" aria-label="Create echo"><span class="ico ico-echo"></span><span class="touch-label">ECHO</span></button>
        <button class="touch-btn touch-jump" type="button" data-touch="jump" aria-label="Jump"><span class="ico ico-jump"></span><span class="touch-label">JUMP</span></button>
      </div>
    `;
    root.appendChild(this.el);
    this.buttons = new Map();
    for (const btn of this.el.querySelectorAll('[data-touch]')) this.buttons.set(btn.dataset.touch, btn);
    this.echoBtn = this.buttons.get('echo');

    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);

    this.el.addEventListener('pointerdown', this._onDown);
    this.el.addEventListener('pointerup', this._onUp);
    this.el.addEventListener('pointercancel', this._onUp);
    this.el.addEventListener('lostpointercapture', this._onUp);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._onBlur();
    });
    // Stop the browser from scrolling / pulling-to-refresh / zooming during play.
    document.addEventListener('touchmove', this._onTouchMove, { passive: false });
    document.addEventListener('gesturestart', (e) => {
      if (this._playing()) e.preventDefault();
    });
  }

  _playing() {
    const s = document.body.dataset.state;
    return this.enabled && (s === 'playing' || s === 'dying');
  }

  _onTouchMove(event) {
    if (!this._playing()) return;
    event.preventDefault();
  }

  _onDown(event) {
    const btn = event.target.closest('[data-touch]');
    if (!btn || !this.enabled) return;
    event.preventDefault();
    event.stopPropagation();
    this.game.audio.unlock();
    const action = btn.dataset.touch;
    try {
      btn.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer capture is optional */
    }
    this.pointers.set(event.pointerId, { action, btn });
    btn.classList.add('is-down');
    // If another pointer already holds the same action, keep it down.
    this.input.setVirtual(action, true);
  }

  _onUp(event) {
    const rec = this.pointers.get(event.pointerId);
    if (!rec) {
      // lostpointercapture can arrive after pointerup already released this pointer.
      const btn = event.target.closest && event.target.closest('[data-touch]');
      if (btn && event.type === 'pointercancel') {
        const action = btn.dataset.touch;
        btn.classList.remove('is-down');
        if (!this._actionHeld(action)) this.input.setVirtual(action, false);
      }
      return;
    }
    this.pointers.delete(event.pointerId);
    const { action, btn } = rec;
    if (!this._actionHeld(action)) {
      btn.classList.remove('is-down');
      this.input.setVirtual(action, false);
    }
  }

  /** Is another active pointer (or a keyboard key) still holding this action? */
  _actionHeld(action) {
    for (const rec of this.pointers.values()) if (rec.action === action) return true;
    return this.input.held.has(action);
  }

  _onBlur() {
    this.releaseAll();
  }

  /** Enable touch mode (adds the body class that reveals the controls in play). */
  setEnabled(flag) {
    this.enabled = flag;
    document.body.classList.toggle('touch-mode', flag);
    if (!flag) this.releaseAll();
  }

  /** Guide highlight on one button (used by the stage 03 echo tutorial). */
  setHint(action, flag) {
    const btn = this.buttons.get(action);
    if (btn) btn.classList.toggle('is-hint', !!flag);
  }

  releaseAll() {
    this.pointers.clear();
    for (const action of ACTIONS) {
      this.input.setVirtual(action, false);
      const btn = this.buttons.get(action);
      if (btn) btn.classList.remove('is-down');
    }
  }
}
