import * as THREE from 'three';
import { CameraController } from './Camera.js';
import { Background } from '../world/Background.js';
import { COLORS } from './Visuals.js';

/**
 * SceneManager — owns the WebGL renderer, the THREE.Scene, the orthographic
 * camera controller and the parallax background. Gameplay objects live in the
 * same scene, layered by z: background -9..-3, level 0..1.3, effects 1.5,
 * echoes 1.6, player 2.
 */
export class SceneManager {
  constructor(mount) {
    this.container = mount;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(COLORS.bg, 1);
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'game-canvas';
    this.canvas.setAttribute('aria-label', 'AFTERMATH game view');
    mount.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a15);
    this.cameraCtl = new CameraController(16 / 9);
    this.background = new Background(this.scene);
    this.width = 1;
    this.height = 1;
    this.resize();
  }

  /**
   * Match the drawing buffer to the #app logical size and update the camera
   * aspect. `#app` is the layout box that ViewportGate rotates in portrait, so
   * clientWidth / clientHeight are always the LOGICAL LANDSCAPE size (for
   * example 844 x 390 on a 390 x 844 phone held upright). The canvas is drawn
   * at that size and the CSS transform on #app rotates it on screen.
   */
  resize() {
    const host = this.container.parentElement || this.container;
    const w = Math.max(1, Math.round(this.container.clientWidth || host.clientWidth || 1));
    const h = Math.max(1, Math.round(this.container.clientHeight || host.clientHeight || 1));
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.cameraCtl.setAspect(w / h);
  }

  render() {
    this.renderer.render(this.scene, this.cameraCtl.camera);
  }

  dispose() {
    this.renderer.dispose();
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}
