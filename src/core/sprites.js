const DEG = Math.PI / 180;

function applyOpacity(ctx, opacity) {
  if (opacity !== undefined && opacity !== null) ctx.globalAlpha *= opacity;
}

export class LayerManager {
  constructor() {
    this.order = ['default', 'light', 'knife', 'fruit', 'juice', 'flash', 'mask'];
    this.layers = new Map();
    for (const name of this.order) this.layers.set(name, []);
  }

  add(name, item) {
    const layer = this.layers.get(name) || this.layers.get('default');
    layer.push(item);
    item.layerName = layer === this.layers.get(name) ? name : 'default';
    return item;
  }

  remove(name, item) {
    const layer = this.layers.get(name);
    if (!layer) return;
    const index = layer.indexOf(item);
    if (index >= 0) layer.splice(index, 1);
  }

  render(ctx, assets) {
    ctx.save();
    for (const name of this.order) {
      const items = this.layers.get(name);
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (!item || item.removed || item.visible === false) continue;
        ctx.save();
        item.draw(ctx, assets);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

export class Sprite {
  constructor(layers, layerName, values = {}) {
    this.layers = layers;
    this.layerName = layerName;
    this.visible = true;
    this.removed = false;
    Object.assign(this, values);
    layers.add(layerName, this);
  }

  show() {
    this.visible = true;
    return this;
  }

  hide() {
    this.visible = false;
    return this;
  }

  remove() {
    if (this.removed) return this;
    this.removed = true;
    this.layers.remove(this.layerName, this);
    return this;
  }
}

export class ImageSprite extends Sprite {
  constructor(layers, layerName, src, x, y, width, height) {
    super(layers, layerName, {
      src,
      x,
      y,
      width,
      height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
    });
  }

  attr(values) {
    if (!values) return this;
    if (values.x !== undefined) this.x = values.x;
    if (values.y !== undefined) this.y = values.y;
    if (values.width !== undefined) this.width = values.width;
    if (values.height !== undefined) this.height = values.height;
    if (values.src !== undefined) this.src = values.src;
    if (values.opacity !== undefined) this.opacity = values.opacity;
    return this;
  }

  scale(x, y = x) {
    this.scaleX = x;
    this.scaleY = y;
    return this;
  }

  rotate(angle, absolute = false) {
    if (absolute) this.rotation = angle;
    else this.rotation += angle;
    return this;
  }

  draw(ctx, assets) {
    const image = assets.get(this.src);
    if (!image || !image.complete || !image.naturalWidth) return;
    if (!this.width || !this.height) return;

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    ctx.translate(cx, cy);
    if (this.rotation) ctx.rotate(this.rotation * DEG);
    if (this.scaleX !== 1 || this.scaleY !== 1) ctx.scale(this.scaleX, this.scaleY);
    applyOpacity(ctx, this.opacity);
    ctx.drawImage(image, -this.width / 2, -this.height / 2, this.width, this.height);
  }
}

export class TextSprite extends Sprite {
  constructor(
    layers,
    layerName,
    text,
    x,
    y,
    fill = '#fff',
    size = 14,
    textAlign = 'start',
  ) {
    super(layers, layerName, { text, x, y, fill, size });
    this.textAlign = textAlign;
  }

  attr(values) {
    if (!values) return this;
    if (values.text !== undefined) this.text = values.text;
    if (values.x !== undefined) this.x = values.x;
    if (values.y !== undefined) this.y = values.y;
    if (values.fill !== undefined) this.fill = values.fill;
    if (values.size !== undefined) this.size = values.size;
    return this;
  }

  draw(ctx) {
    const font = `${this.size}px 黑体, SimHei, "Microsoft YaHei", sans-serif`;
    ctx.font = font;
    ctx.textAlign = this.textAlign;
    ctx.textBaseline = 'alphabetic';

    if (typeof this.fill === 'string' && this.fill.includes('-')) {
      const parts = this.fill.split('-');
      const colors = parts.slice(1);
      if (colors.length >= 2) {
        const gradient = ctx.createLinearGradient(0, this.y - this.size, 0, this.y + this.size * 0.25);
        colors.forEach((color, index) => {
          gradient.addColorStop(index / (colors.length - 1), color);
        });
        ctx.fillStyle = gradient;
      } else {
        ctx.fillStyle = this.fill;
      }
    } else {
      ctx.fillStyle = this.fill;
    }
    ctx.fillText(String(this.text), this.x, this.y);
  }
}

export class CircleSprite extends Sprite {
  constructor(layers, layerName, cx, cy, radius, fill) {
    super(layers, layerName, { cx, cy, radius, fill, scaleX: 1, scaleY: 1, opacity: 1 });
  }

  attr(values) {
    if (!values) return this;
    if (values.cx !== undefined) this.cx = values.cx;
    if (values.cy !== undefined) this.cy = values.cy;
    if (values.fill !== undefined) this.fill = values.fill;
    if (values.opacity !== undefined) this.opacity = values.opacity;
    return this;
  }

  scale(x, y = x) {
    this.scaleX = x;
    this.scaleY = y;
    return this;
  }

  draw(ctx) {
    if (this.scaleX === 0 || this.scaleY === 0) return;
    ctx.translate(this.cx, this.cy);
    ctx.scale(this.scaleX, this.scaleY);
    applyOpacity(ctx, this.opacity);
    ctx.fillStyle = this.fill;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class LineSprite extends Sprite {
  constructor(layers, layerName, x1, y1, x2, y2, color, strokeWidth) {
    super(layers, layerName, { x1, y1, x2, y2, color, strokeWidth });
  }

  attr(values) {
    if (!values) return this;
    if (values.strokeWidth !== undefined) this.strokeWidth = values.strokeWidth;
    return this;
  }

  draw(ctx) {
    if (this.strokeWidth <= 0) return;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.strokeWidth;
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.stroke();
  }
}

export class PolygonSprite extends Sprite {
  constructor(layers, layerName, points, fill, opacity = 1) {
    super(layers, layerName, { points, fill, opacity });
  }

  attr(values) {
    if (!values) return this;
    if (values.points !== undefined) this.points = values.points;
    if (values.fill !== undefined) this.fill = values.fill;
    if (values.opacity !== undefined) this.opacity = values.opacity;
    return this;
  }

  draw(ctx) {
    const points = this.points;
    if (!points || points.length < 2) return;
    applyOpacity(ctx, this.opacity);
    ctx.fillStyle = this.fill;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
  }
}

export class RectSprite extends Sprite {
  constructor(layers, layerName, x, y, width, height, fill, opacity = 1) {
    super(layers, layerName, { x, y, width, height, fill, opacity });
  }

  attr(values) {
    if (!values) return this;
    if (values.x !== undefined) this.x = values.x;
    if (values.y !== undefined) this.y = values.y;
    if (values.width !== undefined) this.width = values.width;
    if (values.height !== undefined) this.height = values.height;
    if (values.fill !== undefined) this.fill = values.fill;
    if (values.opacity !== undefined) this.opacity = values.opacity;
    return this;
  }

  draw(ctx) {
    applyOpacity(ctx, this.opacity);
    ctx.fillStyle = this.fill;
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }
}

export class FlameSprite extends Sprite {
  constructor(layers, layerName, fillStops) {
    super(layers, layerName, { p1: [0, 0], p2: [0, 0], p3: [0, 0], p4: [0, 0], fillStops });
  }

  setShape(p1, p2, p3, p4) {
    this.p1 = p1;
    this.p2 = p2;
    this.p3 = p3;
    this.p4 = p4;
  }

  draw(ctx) {
    const { p1, p2, p3, p4 } = this;
    const gradient = ctx.createLinearGradient(p1[0], p1[1], p2[0], p2[1]);
    gradient.addColorStop(0, this.fillStops[0]);
    gradient.addColorStop(1, this.fillStops[1]);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.quadraticCurveTo(p3[0], p3[1], p2[0], p2[1]);
    ctx.quadraticCurveTo(p4[0], p4[1], p1[0], p1[1]);
    ctx.closePath();
    ctx.fill();
  }
}
