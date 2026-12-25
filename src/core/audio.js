const probe = typeof Audio !== 'undefined' ? new Audio() : null;
const preferredExtension = probe && probe.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3';

export class AudioManager {
  constructor() {
    this.cache = new Map();
  }

  create(basePath) {
    if (this.cache.has(basePath)) return this.cache.get(basePath);
    const handle = new AudioHandle(basePath);
    this.cache.set(basePath, handle);
    return handle;
  }
}

class AudioHandle {
  constructor(basePath) {
    this.audio = new Audio(`${basePath}.${preferredExtension}`);
    this.audio.preload = 'auto';
    this.audio.loop = false;
    this.fadeTimer = null;
  }

  play() {
    this.cancelFade();
    try {
      this.audio.loop = false;
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio.volume = 1;
      const result = this.audio.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (_) {
      // Browsers may block audio until a user gesture; the original game fails
      // silently in the same situation.
    }
  }

  playLoop() {
    this.cancelFade();
    try {
      this.audio.loop = true;
      this.audio.volume = 1;
      if (this.audio.paused) {
        this.audio.currentTime = 0;
        const result = this.audio.play();
        if (result && typeof result.catch === 'function') result.catch(() => {});
      }
    } catch (_) {
      // Ignore autoplay and playback errors.
    }
  }

  stop() {
    this.cancelFade();
    const duration = 1000;
    const started = performance.now();
    const startVolume = this.audio.volume;
    this.fadeTimer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const ratio = Math.min(elapsed / duration, 1);
      this.audio.volume = Math.max(0, startVolume * (1 - ratio));
      if (ratio >= 1) {
        this.cancelFade();
        this.audio.pause();
      }
    }, 30);
  }

  cancelFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}
