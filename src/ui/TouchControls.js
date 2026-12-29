/**
 * TouchControls — on-screen buttons for phones and tablets:
 * left / right (bottom-left cluster), ECHO / RESO / JUMP (bottom-right cluster).
 * Every button uses pointer events and feeds InputManager.setVirtual(), so the
 * touch path and the keyboard path share the exact same gameplay code.
 *
 * Touch mode is enabled automatically for touch devices (or forced with
 * ?touch=1 in the URL, used for QA). Buttons are large (64-92 px), never scroll
 * or zoom the page (touch-action: none), and sit inside the safe-area insets.
 */
export class TouchControls {
  constructor({ root, input, game }) {
    this.root = root;
    this.input = input;
    this.game = game;
    this.enabled = false;

    this.el = document.createElement('div');
    this.el.className = 'touch-controls';
    this.el.setAttribute('aria-label', 'Touch controls');
    this.el.innerHTML = `
      <div class="touch-cluster touch-move">
        <button class="touch-btn touch-left" type="button" data-touch="left" aria-label="Move left"><span class="ico ico-left"></span></button>
        <button class="touch-btn touch-right" type="button" data-touch="right" aria-label="Move right"><span class="ico ico-right"></span></button>
      </div>
      <div class="touch-cluster touch-actions">
        <button class="touch-btn touch-echo" type="button" data-touch="echo" aria-label="Create echo"><span class="ico ico-echo"></span><span class="touch-label">ECHO</span></button>
        <button class="touch-btn touch-reso" type="button" data-touch="resonance" aria-label="Resonance pulse"><span class="ico ico-reso"></span><span class="touch-label">RESO</span></button>
        <button class="touch-btn touch-jump" type="button" data-touch="jump" aria-label="Jump"><span class="ico ico-jump"></span><span class="touch-label">JUMP</span></button>
      </div>
    `;
    root.appendChild(this.el);

    this.rotateHint = document.createElement('div');
    this.rotateHint.className = 'rotate-hint';
    this.rotateHint.setAttribute('aria-hidden', 'true');
    this.rotateHint.innerHTML = '<span class="rotate-icon"></span><span>ROTATE YOUR PHONE FOR A WIDER VIEW</span>';
    root.appendChild(this.rotateHint);

    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    this.el.addEventListener('pointerdown', this._onDown);
    this.el.addEventListener('pointerup', this._onUp);
    this.el.addEventListener('pointercancel', this._onUp);
    this.el.addEventListener('lostpointercapture', this._onUp);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _onDown(event) {
    const btn = event.target.closest('[data-touch]');
    if (!btn || !this.enabled) return;
    event.preventDefault();
    this.game.audio.unlock();
    const action = btn.dataset.touch;
    try {
      btn.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer capture is optional */
    }
    btn.classList.add('is-down');
    this.input.setVirtual(action, true);
  }

  _onUp(event) {
    const btn = event.target.closest('[data-touch]');
    if (!btn) return;
    const action = btn.dataset.touch;
    if (event.pointerType === 'mouse' || btn.hasPointerCapture?.(event.pointerId) || event.type !== 'pointerup') {
      btn.classList.remove('is-down');
      this.input.setVirtual(action, false);
    } else {
      btn.classList.remove('is-down');
      this.input.setVirtual(action, false);
    }
  }

  /** Enable touch mode (adds the body class that reveals the controls in play). */
  setEnabled(flag) {
    this.enabled = flag;
    document.body.classList.toggle('touch-mode', flag);
    if (!flag) this.releaseAll();
  }

  releaseAll() {
    for (const action of ['left', 'right', 'jump', 'echo', 'resonance']) this.input.setVirtual(action, false);
    for (const btn of this.el.querySelectorAll('.is-down')) btn.classList.remove('is-down');
  }
}
