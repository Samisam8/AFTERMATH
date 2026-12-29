/**
 * MaterialCache — shares materials (and disposes them all at once) for one
 * loaded stage. Platforms, switches, gates and traps ask for materials by key,
 * so dozens of meshes reuse a handful of GPU programs and no material leaks
 * when the stage is unloaded.
 */
export class MaterialCache {
  constructor() {
    this.map = new Map();
    this.all = [];
  }

  /** Get a cached material, creating it with `factory` on first use. */
  get(key, factory) {
    let material = this.map.get(key);
    if (!material) {
      material = factory();
      this.map.set(key, material);
      this.all.push(material);
    }
    return material;
  }

  dispose() {
    for (let i = 0; i < this.all.length; i++) this.all[i].dispose();
    this.all.length = 0;
    this.map.clear();
  }
}
