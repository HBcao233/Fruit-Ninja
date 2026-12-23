export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    const list = this.listeners.get(type);
    if (!list) return;
    const index = list.indexOf(handler);
    if (index >= 0) list.splice(index, 1);
  }

  emit(type, ...args) {
    const list = this.listeners.get(type);
    if (!list || !list.length) return;
    for (const handler of list.slice()) handler(...args);
  }
}

export class StateStore {
  constructor() {
    this.values = new Map();
    this.hooks = new Map();
  }

  get(key) {
    return this.values.get(key);
  }

  set(key, value) {
    const previous = this.values.get(key);
    this.values.set(key, value);
    if (previous !== value) {
      const hooks = this.hooks.get(key);
      if (hooks) for (const hook of hooks.slice()) hook(value, previous);
    }
  }

  is(key, value) {
    return this.values.get(key) === value;
  }

  isNot(key, value) {
    return this.values.get(key) !== value;
  }

  on(key, handler) {
    if (!this.hooks.has(key)) this.hooks.set(key, []);
    this.hooks.get(key).push(handler);
  }
}
