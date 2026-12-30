/**
 * OrientationGate — AFTERMATH is a landscape-only game (v0.2).
 *
 * - Watches the viewport shape (`innerHeight > innerWidth` means portrait).
 * - In portrait it shows a full-screen "rotate your device" overlay and tells
 *   the Game to pause and freeze play. In landscape it hides the overlay and
 *   the Game resumes automatically.
 * - Requests a landscape orientation lock through the Screen Orientation API
 *   when the browser supports it and allows it. On phones the lock usually
 *   needs fullscreen first, so the first touch/pen gesture asks for fullscreen
 *   and then calls `screen.orientation.lock('landscape')`. Every call is
 *   wrapped in try/catch + promise catch: the gate never assumes the lock
 *   worked, and the CSS overlay is the real fallback.
 *
 * `lockState` is exposed for the QA scripts: 'idle' | 'pending' | 'locked' |
 * 'denied' | 'unsupported'.
 */
export class OrientationGate {
  constructor({ root, game }) {
    this.game = game;
    this.portrait = false;
    this.lockState = 'idle';
    this._media = null;
    this._onChange = () => this.refresh();
    this._onGesture = () => this.tryLock();

    this.el = document.createElement('div');
    this.el.className = 'orientation-gate';
    this.el.setAttribute('role', 'alertdialog');
    this.el.setAttribute('aria-label', 'Rotate your device');
    this.el.innerHTML = `
      <div class="rotate-phone" aria-hidden="true"><span class="rotate-phone-screen"></span></div>
      <h2 class="rotate-title">ROTATE YOUR DEVICE</h2>
      <p class="rotate-text">AFTERMATH is played in landscape. Turn your phone or tablet sideways to continue.</p>
    `;
    root.appendChild(this.el);
  }

  /** Call once at boot. */
  init() {
    window.addEventListener('resize', this._onChange);
    window.addEventListener('orientationchange', this._onChange);
    if (screen.orientation && typeof screen.orientation.addEventListener === 'function') {
      screen.orientation.addEventListener('change', this._onChange);
    }
    if (typeof window.matchMedia === 'function') {
      this._media = window.matchMedia('(orientation: portrait)');
      if (typeof this._media.addEventListener === 'function') this._media.addEventListener('change', this._onChange);
    }
    // First user gesture: ask for fullscreen + landscape lock (phones / tablets only).
    // Capture phase so a touch button that stops propagation still triggers it.
    window.addEventListener('pointerdown', this._onGesture, { passive: true, capture: true });
    window.addEventListener('keydown', this._onGesture, { passive: true, capture: true });
    this.refresh();
  }

  /** True when the viewport is taller than it is wide. */
  static isPortrait() {
    return window.innerHeight > window.innerWidth;
  }

  refresh() {
    const portrait = OrientationGate.isPortrait();
    if (portrait === this.portrait) return;
    this.portrait = portrait;
    document.body.classList.toggle('orientation-locked', portrait);
    this.el.classList.toggle('is-active', portrait);
    this.el.setAttribute('aria-hidden', portrait ? 'false' : 'true');
    if (this.game && typeof this.game.handleOrientation === 'function') this.game.handleOrientation(portrait);
  }

  /** Ask the browser for a landscape lock. Safe to call repeatedly. */
  tryLock() {
    if (this.lockState !== 'idle') return;
    const so = screen.orientation;
    if (!so || typeof so.lock !== 'function') {
      this.lockState = 'unsupported';
      return;
    }
    // Desktop keyboards should not be thrown into fullscreen: only touch play asks.
    const touchPlay = this.game && this.game.touch && this.game.touch.enabled;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (!touchPlay && !coarse) return;
    this.lockState = 'pending';
    const request = () => {
      try {
        const p = so.lock('landscape');
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.lockState = 'locked';
          }).catch(() => {
            this.lockState = 'denied';
          });
        } else {
          this.lockState = 'lock-requested';
        }
      } catch (err) {
        this.lockState = 'denied';
      }
    };
    const docEl = document.documentElement;
    if (!document.fullscreenElement && typeof docEl.requestFullscreen === 'function') {
      try {
        const fs = docEl.requestFullscreen({ navigationUI: 'hide' });
        if (fs && typeof fs.then === 'function') fs.then(request).catch(request);
        else request();
      } catch (err) {
        request();
      }
    } else {
      request();
    }
  }
}
