!(() => {
    const Easing = {
        easeOutExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    };

    class Game {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.images_cache = {};
            this._resize();
            window.addEventListener('resize', () => this._resize());

            let lastTouchEnd = 0;
            document.addEventListener('touchstart', (e) => {
              if (e.touches.length > 1) e.preventDefault();
            }, { passive: false });

            document.addEventListener('touchend', (e) => {
              const now = Date.now();
              if (now - lastTouchEnd <= 300) e.preventDefault();
              lastTouchEnd = now;
            }, { passive: false });

            this.homeMask = new HomeMask(this);
        }

        _resize() {
            const dpr = window.devicePixelRatio || 1;
            const w = window.innerWidth;
            const h = window.innerHeight;

            this.canvas.width  = Math.round(w * dpr);
            this.canvas.height = Math.round(h * dpr);

            this.width  = h;
            this.height = w;
            this.dpr = dpr;
        }

        start() {
            this.ctx.scale(this.dpr, this.dpr);
            this.ctx.translate(this.height, 0);
            this.ctx.rotate(Math.PI / 2);

            this.drawImage('/images/background.jpg', 0, 0, this.width, this.height, 0, 0);

            let lastTime = 0;
            const loop = (timestamp) => {
                this.ctx.clearRect(0, 0, this.width, this.height);
                this.drawBackground()

                const deltaTime = (timestamp - lastTime) / 1000;
                lastTime = timestamp;
                if (deltaTime > 0) {
                    let fps = Math.round(1 / deltaTime);
                    this.ctx.font = '32px sans-serif';
                    this.ctx.fillStyle = '#ffffff';
                    this.ctx.textBaseline = 'bottom';
                    this.ctx.fillText(fps, 0, this.height);
                }

                this.draw(timestamp);
                requestAnimationFrame(loop);
            }
            requestAnimationFrame(loop);
        }

        drawBackground() {
            this.drawImage('/images/background.jpg', 0, 0, this.width, this.height);
        }
        
        draw(timestamp) {
            this.homeMask.draw(timestamp);
        }

        drawImage(src, x, y, w, h, offsetX = 0.5, offsetY = 0.5) {
            const _draw = (img) => {
                const imgW = img.naturalWidth || img.width;
                const imgH = img.naturalHeight || img.height;
                if (!imgW || !imgH) return;           // 还没加载好，直接跳过
        
                // cover 缩放因子：保证图片至少铺满目标区域
                const scale = Math.max(w / imgW, h / imgH);
        
                // 源区域 = 目标区域 / 缩放因子（宽高比恒等于 w/h，绝不拉伸）
                const sw = w / scale;
                const sh = h / scale;
                const sx = (imgW - sw) * offsetX;     // 0=左/上, 0.5=居中, 1=右/下
                const sy = (imgH - sh) * offsetY;
        
                this.ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
            };
        
            let img = this.images_cache[src];
            if (img && img.complete && img.naturalWidth) {
                _draw(img);
            } else {
                img = img || new Image();
                if (!this.images_cache[src]) {
                    img.onload = () => _draw(img);
                    img.onerror = () => console.warn('图片加载失败:', src);
                    img.src = src;
                    this.images_cache[src] = img;
                }
            }
        }
    }

    class HomeMask {
        constructor(game) {
            this.game = game;
            this.start = null;
        }

        draw(timestamp) {
            const maskH = this.game.width / 640 * 183;
            const duration = 1000;

            if (this.start === null) this.start = timestamp;
            const t = Math.min((timestamp - this.start) / duration, 1);
            const eased = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
            const y = -maskH + maskH * eased;
            this.game.drawImage('/images/home-mask.png', 0, y, this.game.width, maskH);
        }
    }

    let canvas = document.getElementsByTagName('canvas')[0];
    let game = new Game(canvas);
    game.start();
})();
