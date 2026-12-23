// Easing functions matching the timing curves used by the reference game.

export const linear = (index, offset, target, frames) => target * index / frames + offset;

export const exponentialCo = (index, offset, target, frames) => {
  if (index == frames) return offset + target;
  return target * (-Math.pow(2, -10 * index / frames) + 1) + offset;
};

export const quadraticCi = (index, offset, target, frames) => {
  const t = index / frames;
  return target * t * t + offset;
};

export const quadraticCo = (index, offset, target, frames) => {
  const t = index / frames;
  return -target * t * (t - 2) + offset;
};

export const quadraticCio = (index, offset, target, frames) => {
  let t = index / (frames / 2);
  if (t < 1) return target / 2 * t * t + offset;
  t -= 1;
  return -target / 2 * (t * (t - 2) - 1) + offset;
};

export const circular = (index, offset, target, frames) => {
  let t = index / (frames / 2);
  if (t < 1) return -target / 2 * (Math.sqrt(1 - t * t) - 1) + offset;
  t -= 2;
  return target / 2 * (Math.sqrt(1 - t * t) + 1) + offset;
};

export const bounceCo = (index, offset, target, frames) => {
  let t = index / frames;
  if (t < 1 / 2.75) {
    return target * (7.5625 * t * t) + offset;
  }
  if (t < 2 / 2.75) {
    t -= 1.5 / 2.75;
    return target * (7.5625 * t * t + 0.75) + offset;
  }
  if (t < 2.5 / 2.75) {
    t -= 2.25 / 2.75;
    return target * (7.5625 * t * t + 0.9375) + offset;
  }
  t -= 2.625 / 2.75;
  return target * (7.5625 * t * t + 0.984375) + offset;
};

export const backCi = (index, offset, target, frames, s = 1.70158) => {
  const t = index / frames;
  return target * t * t * ((s + 1) * t - s) + offset;
};

export const backCo = (index, offset, target, frames, s = 1.70158) => {
  const t = index / frames - 1;
  return target * (t * t * ((s + 1) * t + s) + 1) + offset;
};

export const tween = {
  linear,
  exponential: { co: exponentialCo },
  quadratic: { ci: quadraticCi, co: quadraticCo, cio: quadraticCio },
  circular,
  bounce: { co: bounceCo },
  back: { ci: backCi, co: backCo },
};
