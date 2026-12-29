import * as THREE from 'three';
import { polygonPoints, hexColor, clamp, COLORS } from '../core/Visuals.js';

/**
 * ResonanceNode — a hexagonal receiver that answers Resonance pulses.
 *
 * A node starts dormant (purple). When a pulse or a linked chain reaches it,
 * signal() lights it gold and returns true exactly once. Nodes tagged with
 * `gate` count toward that signal gate; `links` lists the nodes its chain
 * sub-pulse may trigger next, which is what makes chain reactions deliberate
 * and deterministic.
 */
export class ResonanceNode {
  constructor(def, ctx) {
    this.def = def;
    this.ctx = ctx;
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.gate = def.gate || null;
    this.links = def.links ? def.links.slice() : null;
    this.linkRadius = def.linkRadius ?? 4.2;
    // Sealed receivers ignore player pulses; only a chain pulse through links lights them.
    this.chainOnly = !!def.chainOnly;
    this.active = false;
    this.pulse = 0;
    this.outLines = [];

    this._buildVisuals(ctx);
  }

  _buildVisuals(ctx) {
    const parent = ctx.parent;
    this.group = new THREE.Group();
    this.group.position.set(this.x, this.y, 1.1);

    this.lineMat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.9 });
    this.ringMat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.55 });
    this.coreMat = new THREE.MeshBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
    this.haloMat = new THREE.MeshBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending });

    this.hex = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(polygonPoints(6, 0.56, Math.PI / 6)), this.lineMat);
    this.hex.position.z = 0.02;
    this.group.add(this.hex);

    this.outer = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(polygonPoints(6, 0.78, Math.PI / 6)), this.ringMat);
    this.outer.position.z = 0.01;
    this.group.add(this.outer);

    this.halo = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), this.haloMat);
    this.group.add(this.halo);

    this.core = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), this.coreMat);
    this.core.position.z = 0.03;
    this.group.add(this.core);

    parent.add(this.group);
  }

  /** Draw link lines to other nodes (called once after every node exists). */
  linkTo(target) {
    const mat = new THREE.LineBasicMaterial({ color: COLORS.purple, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(this.x, this.y, 0.5), new THREE.Vector3(target.x, target.y, 0.5)]);
    const line = new THREE.Line(geo, mat);
    this.ctx.parent.add(line);
    this.outLines.push({ line, mat });
  }

  /** Light the node up. Returns false when it was already active. */
  signal() {
    if (this.active) return false;
    this.active = true;
    this.pulse = 1;
    for (const l of this.outLines) {
      l.mat.color.setHex(COLORS.gold);
      l.mat.opacity = 0.75;
    }
    return true;
  }

  update(dt, time) {
    this.pulse = Math.max(0, this.pulse - dt * 1.6);
    const k = clamp(this.pulse, 0, 1);
    const idle = hexColor(this.active ? COLORS.gold : COLORS.purple);
    this.lineMat.color.copy(idle);
    this.coreMat.color.copy(idle);
    this.haloMat.color.copy(idle);
    this.ringMat.color.copy(idle);
    this.lineMat.opacity = 0.75 + 0.2 * (0.5 + 0.5 * Math.sin(time * 3 + this.x));
    this.core.scale.setScalar(1 + 0.35 * k + (this.active ? 0.08 * Math.sin(time * 5) : 0));
    this.outer.scale.setScalar(1 + 0.5 * k);
    this.outer.rotation.z += dt * (this.active ? 0.9 : 0.25);
    this.haloMat.opacity = this.active ? 0.22 + 0.12 * k : 0.08 + 0.05 * Math.sin(time * 2.5 + this.y);
    this.halo.scale.setScalar(this.active ? 1.15 + 0.2 * k : 0.9);
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.lineMat.dispose();
    this.ringMat.dispose();
    this.coreMat.dispose();
    this.haloMat.dispose();
    for (const l of this.outLines) {
      if (l.line.parent) l.line.parent.remove(l.line);
      l.line.geometry.dispose();
      l.mat.dispose();
    }
    this.outLines.length = 0;
  }
}
