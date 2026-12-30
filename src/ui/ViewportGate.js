/**
 * ViewportGate — AFTERMATH always plays in landscape (v0.3).
 *
 * Native landscape: nothing is rotated; the app fills the viewport as usual.
 *
 * Portrait (phone held upright): instead of a "rotate your device" overlay the
 * whole interface is shown as a VIRTUAL LANDSCAPE. The gate measures the real
 * viewport (Wp x Hp, Hp > Wp) and gives the app the logical landscape size
 * (width = Hp, height = Wp):
 *
 *   - CSS custom properties `--vland-w` / `--vland-h` hold that logical size.
 *   - `body.virtual-landscape #app` sets width/height to those values and applies
 *     `transform: translateX(var(--vland-h)) rotate(90deg)` with origin 0 0,
 *     so the logical point (x, y) lands on physical pixel (Wp - y, x). The app
 *     covers the complete physical screen (no unused bars) and is rotated 90°
 *     clockwise: the top of the game is at the physical right edge, so the
 *     player turns the phone counter-clockwise to read it upright.
 *   - Because #app is the layout parent of the canvas, HUD, menus, tutorial and
 *     touch controls, all of them use the logical landscape size. The WebGL
 *     renderer sizes itself from #app's clientWidth / clientHeight, so the
 *     drawing buffer and the camera aspect are the landscape ones.
 *   - The browser hit-tests pointer events through CSS transforms, so taps and
 *     drags on the rotated buttons arrive with the right target and pointerId.
 *     The game input layer is action based (InputManager), it never reads raw
 *     screen coordinates, so there is no coordinate mismatch to fix.
 *
 * The Screen Orientation API lock is optional and separate: on the first
 * gesture of a touch session the gate may ask for fullscreen + a landscape
 * lock. Nothing in the layout depends on that call succeeding.
 *
 * `portrait` (physical), `virtual` (layout rotated), `width` / `height`
 * (logical landscape size in CSS px) and `lockState` are exposed for QA.
 */
export class ViewportGate {
  constructor({ game }) {
    this.game = game;
    this.portrait = false;
    this.virtual = false;
    this.width = 1; // logical landscape width (CSS px)
    this.height = 1; // logical landscape height (CSS px)
    this.lockState = 'idle';
    this._raf = 0;
    this._onChange = () => this._scheduleRefresh();
    this._onGesture = () => this.tryLock();
  }

  /** Call once at boot, after touch mode is known. */
  init() {
    window.addEventListener('resize', this._onChange);
    window.addEventListener('orientationchange', this._onChange);
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      window.visualViewport.addEventListener('resize', this._onChange);
    }
    if (screen.orientation && typeof screen.orientation.addEventListener === 'function') {
      screen.orientation.addEventListener('change', this._onChange);
    }
    // First user gesture: optional fullscreen + landscape lock (touch play only).
    // Capture phase so a touch button that stops propagation still triggers it.
    window.addEventListener('pointerdown', this._onGesture, { passive: true, capture: true });
    window.addEventListener('keydown', this._onGesture, { passive: true, capture: true });
    this.refresh();
  }

  _scheduleRefresh() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this.refresh();
    });
  }

  /** Measure the real viewport and apply the layout (idempotent). */
  refresh() {
    const iw = Math.max(1, Math.round(window.innerWidth || document.documentElement.clientWidth || 1));
    const ih = Math.max(1, Math.round(window.innerHeight || document.documentElement.clientHeight || 1));
    const portrait = ih > iw;
    const width = portrait ? ih : iw; // logical landscape width
    const height = portrait ? iw : ih; // logical landscape height
    const layoutChanged = portrait !== this.portrait || width !== this.width || height !== this.height;
    this.portrait = portrait;
    this.virtual = portrait;
    this.width = width;
    this.height = height;

    const root = document.documentElement;
    root.style.setProperty('--vland-w', `${width}px`);
    root.style.setProperty('--vland-h', `${height}px`);
    document.body.classList.toggle('virtual-landscape', portrait);
    document.body.dataset.layout = portrait ? 'virtual' : 'native';

    if (layoutChanged && this.game && typeof this.game.onViewportChange === 'function') {
      this.game.onViewportChange({ portrait, width, height });
    }
  }

  /** Optional best-effort landscape lock. Safe to call repeatedly. */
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
