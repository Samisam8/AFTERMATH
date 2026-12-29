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
    this.cameraCtl = new CameraController(window.innerWidth / Math.max(1, window.innerHeight));
    this.background = new Background(this.scene);
    this.width = 1;
    this.height = 1;
    this.resize();
  }

  /** Match the drawing buffer to the stage container and update the camera aspect. */
  resize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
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
