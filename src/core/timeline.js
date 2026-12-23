// Frame-driven task scheduler. Each timeline keeps tasks with absolute start
// times and relative durations, mirroring the behavior of the original game's
// timeline manager.

const NEVER_ENDING = 86400000;
const now = () => performance.now();

class Task {
  constructor(conf) {
    const object = conf.object || {};
    this.start = now() + (conf.start || 0);
    this.duration = conf.duration === -1 ? NEVER_ENDING : conf.duration;
    this.data = conf.data || [];
    this.object = object;
    this.onTimeStart = conf.onTimeStart || object.onTimeStart || Task.noop;
    this.onTimeUpdate = conf.onTimeUpdate || object.onTimeUpdate || Task.noop;
    this.onTimeEnd = conf.onTimeEnd || object.onTimeEnd || Task.noop;
    this.started = false;
    this.stopped = false;
  }

  stop() {
    this.stopped = true;
    return this;
  }
}

Task.noop = () => {};

function attachRecycle(queue, task) {
  if (!queue.clear) {
    queue.clear = function clear() {
      for (let i = this.length - 1; i >= 0; i -= 1) {
        this[i].stop();
      }
      this.length = 0;
      return this;
    };
  }
  queue.unshift(task);
  return queue;
}

export class Timeline {
  constructor() {
    this.pending = [];
    this.tasks = [];
  }

  createTask(conf) {
    const task = new Task(conf);
    this.pending.push(task);
    if (conf.recycle) attachRecycle(conf.recycle, task);
    return task;
  }

  setTimeout(fn, delay) {
    return this.createTask({ start: delay, duration: 0, onTimeStart: fn });
  }

  setInterval(fn, delay) {
    const id = window.setInterval(fn, delay);
    return {
      stop() {
        window.clearInterval(id);
      },
    };
  }

  update(time) {
    if (this.pending.length) {
      this.tasks.unshift(...this.pending);
      this.pending.length = 0;
    }

    const tasks = this.tasks;
    for (let i = tasks.length - 1; i >= 0; i -= 1) {
      const task = tasks[i];
      if (!task) continue;

      if (task.stopped) {
        tasks.splice(i, 1);
        continue;
      }
      if (time < task.start) continue;

      if (!task.started) {
        task.started = true;
        task.onTimeStart.apply(task.object, task.data);
        task.onTimeUpdate.apply(task.object, [0, ...task.data]);
        if (task.stopped) {
          const stoppedIndex = tasks.indexOf(task);
          if (stoppedIndex >= 0) tasks.splice(stoppedIndex, 1);
          continue;
        }
      }

      const elapsed = time - task.start;
      if (elapsed < task.duration) {
        task.onTimeUpdate.apply(task.object, [elapsed, ...task.data]);
      } else {
        task.onTimeUpdate.apply(task.object, [task.duration, ...task.data]);
        task.onTimeEnd.apply(task.object, task.data);
        const doneIndex = tasks.indexOf(task);
        if (doneIndex >= 0) tasks.splice(doneIndex, 1);
      }
    }
  }
}

export function createTimelines() {
  return {
    default: new Timeline(),
    fruit: new Timeline(),
    fruitApart: new Timeline(),
    juice: new Timeline(),
    flash: new Timeline(),
  };
}
