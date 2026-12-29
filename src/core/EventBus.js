/**
 * EventBus — tiny synchronous publish/subscribe hub.
 * Gameplay systems emit events; audio, UI, camera and effects listen.
 * Keeping them apart means no gameplay module needs a reference to the DOM or audio.
 */
export class EventBus {
  constructor() {
    /** @type {Map<string, Function[]>} */
    this.listeners = new Map();
  }

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   * @param {string} type
   * @param {(payload:any)=>void} handler
   */
  on(type, handler) {
    let list = this.listeners.get(type);
    if (!list) {
      list = [];
      this.listeners.set(type, list);
    }
    list.push(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    const list = this.listeners.get(type);
    if (!list) return;
    const index = list.indexOf(handler);
    if (index >= 0) list.splice(index, 1);
  }

  emit(type, payload) {
    const list = this.listeners.get(type);
    if (!list) return;
    // Copy so a handler may unsubscribe during dispatch.
    const snapshot = list.slice();
    for (let i = 0; i < snapshot.length; i++) snapshot[i](payload);
  }

  clear() {
    this.listeners.clear();
  }
}
