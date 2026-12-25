// The moving banner on the homepage. It uses the --accent colour from style.css.
// To change the speed, edit LOOP below: it is the length of one full trip, in seconds.
class Banner {
  constructor(canvas, button) {
    this.sceneEl = canvas;
    this.button = button;
    this.accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#D9541E';
    this.seed = 21;
    this.clock = 0;
    this.visible = true;
    this.paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.buildScene();
    button.hidden = false;
    button.addEventListener('click', () => {
      this.paused = !this.paused;
      this.label();
    });
    this.label();
    new IntersectionObserver((e) => {
      this.visible = e[e.length - 1].isIntersecting;
    }).observe(canvas);
    new ResizeObserver(() => this.drawScene(this.clock)).observe(canvas);
    // The block numbers use the heading font, so paint them again once it has loaded.
    if (document.fonts)
      document.fonts.load('700 19px Gabarito').then(() => {
        this.sprites = null;
        this.drawScene(this.clock);
      });
    this.drawScene(0);
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (this.paused || !this.visible) return;
      this.clock = (this.clock + dt) % this.LOOP;
      this.drawScene(this.clock);
    };
    requestAnimationFrame(loop);
  }

  label() {
    this.button.textContent = this.paused ? 'Play' : 'Pause';
  }

  rand() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  mix(a, b, k) {
    const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
      x = h(a),
      y = h(b);
    return (
      '#' +
      x
        .map((v, i) =>
          Math.round(v + (y[i] - v) * k)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }

  buildScene() {
    // The camera passes four neighbourhoods. Every layer covers a whole number of its own lengths in one loop, so the end meets the start exactly.
    this.LOOP = 60;
    const keep = this.seed;
    this.seed = 97;
    const R = (a, b) => a + (b - a) * this.rand();
    const far = [],
      mid = [],
      near = [],
      front = [];
    for (let x = 0; x < 1500;) {
      const w = R(34, 78);
      far.push({ x, w, h: R(70, 190), kind: 'far' });
      x += w + R(2, 26);
    }
    for (let x = 0; x < 2400;) {
      const slab = this.rand() > 0.45,
        w = slab ? R(130, 210) : R(58, 84);
      mid.push({ x, w, h: 17 * Math.round(slab ? R(7, 10) : R(10, 15)), kind: 'mid', seed: Math.floor(R(1, 9999)) });
      x += w + R(10, 46);
    }
    const add = (x, kind, w, h, o) => near.push({ x, kind, w, h, seed: Math.floor(R(1, 9999)), ...o });
    // 1. public housing blocks
    add(20, 'slab', 300, 204, { no: '27' });
    add(352, 'point', 112, 255, { light: false });
    add(500, 'slab', 250, 170, { light: false, no: '31' });
    add(800, 'point', 112, 221, { light: true });
    add(950, 'slab', 190, 187, { no: '34' });
    // 2. terraced houses with gardens
    add(1290, 'house', 74, 62, { roof: 0 });
    add(1364, 'house', 74, 62, { roof: 1 });
    add(1438, 'house', 74, 62, { roof: 0 });
    add(1512, 'house', 74, 62, { roof: 1 });
    add(1800, 'house', 96, 66, { roof: 1, solar: true });
    add(1960, 'house', 96, 66, { roof: 0 });
    add(2110, 'house', 96, 66, { roof: 1, solar: true });
    // 3. apartment towers, one with a landing deck on its roof
    add(2420, 'tower', 104, 238, {});
    add(2570, 'tower', 150, 187, { deck: true });
    add(2800, 'tower', 104, 272, {});
    add(2945, 'tower', 120, 204, {});
    add(3120, 'slab', 220, 153, { light: false, no: '8' });
    // 4. low flats around a park
    add(3420, 'slab', 170, 85, { no: '2' });
    add(3960, 'slab', 170, 85, { light: false, no: '4' });
    add(4170, 'house', 96, 66, { roof: 1 });
    add(4300, 'house', 96, 66, { roof: 0, solar: true });
    add(4470, 'point', 112, 187, { light: true });
    add(4625, 'slab', 160, 136, { light: false, no: '6' });
    const greens = [];
    for (let x = 0; x < 4800; x += R(26, 84)) {
      const park = (x > 3600 && x < 3950) || (x > 1590 && x < 1700) || (x > 1150 && x < 1280);
      greens.push({ x, r: park ? R(15, 26) : R(5, 10), h: park ? R(28, 50) : R(2, 9) });
    }
    for (let x = 0; x < 2400; x += R(26, 90)) front.push({ x, r: R(9, 22), h: R(0, 9) });
    this.farRow = far;
    this.midRow = mid;
    this.nearRow = near;
    this.greens = greens.filter((g) => g.x < 1690 || g.x > 1795);
    this.frontRow = front;
    this.seed = keep;
    this.sprites = null;
    this.PAD = { x: 2645, y: 590 - 187 - 13 };
    this.GARDEN = { x: 1742, y: 590 };
    this.flyers = [
      { x: 0.7, y: 0.3, nx: 0.55, ny: 0.4, size: 1.15, dx: 0.045, k: 1, m: 4, ph: 0.4, far: 0, taxi: true },
      { x: 0.47, y: 0.47, nx: 0.2, ny: 0.52, size: 0.55, dx: 0.05, k: 1, m: 7, ph: 3.6, far: 0.12, box: true },
      { x: 0.91, y: 0.46, nx: 0.86, ny: 0.54, size: 0.44, dx: 0.035, k: 2, m: 6, ph: 1.9, far: 0.25, box: true },
    ];
  }

  box(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }

  paintBuilding(c, b) {
    // origin is the bottom left corner, y goes up as negative numbers
    const A = this.accent,
      K = (k) => this.mix(A, '#0a0a0a', k),
      L = (k) => this.mix('#ffffff', A, k);
    let seed = b.seed || 1;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    rnd();
    rnd();
    const { w, h } = b,
      F = 17,
      n = Math.round(h / F),
      glow = L(0.12);
    if (b.kind === 'far') {
      this.box(c, 0, -h, w, h + 40, L(0.44));
      this.box(c, w * 0.3, -h - 7, w * 0.3, 7, L(0.44));
      return;
    }
    if (b.kind === 'mid') {
      const wall = L(0.8),
        pane = L(0.62),
        lit = L(0.2);
      this.box(c, 0, -h, w, h + 40, wall);
      this.box(c, w * 0.15, -h - 9, w * 0.22, 9, wall);
      this.box(c, w - 6, -h, 6, h + 40, this.mix(A, '#0a0a0a', 0.12));
      for (let f = 0; f < n; f++) for (let x = 7; x < w - 14; x += 13) this.box(c, x, -h + f * F + 5, 7, 7, rnd() > 0.84 ? lit : pane);
      return;
    }
    if (b.kind === 'slab' || b.kind === 'point') {
      const light = b.light !== false,
        wall = light ? L(0.14) : K(0.5),
        shade = light ? L(0.34) : K(0.68),
        dark = K(0.84),
        band = light ? A : L(0.5),
        pane = light ? K(0.62) : K(0.86);
      this.box(c, w * 0.2, -h - 14, 34, 14, shade);
      this.box(c, w * 0.66, -h - 10, 24, 10, shade);
      this.box(c, 0, -h, w, h - F, wall);
      this.box(c, -2, -h - 2, w + 4, 4, shade);
      const core = b.kind === 'slab' ? 34 : 0;
      for (let f = 0; f < n - 1; f++) {
        const y = -h + f * F;
        if (b.kind === 'slab') {
          this.box(c, core, y + 3, w - core, 8, dark);
          for (let x = core + 5; x < w - 8; x += 13) if (rnd() > 0.36) this.box(c, x, y + 4.5, x % 2 > 1 ? 5 : 7, 6.5, rnd() > 0.45 ? glow : L(0.5));
          this.box(c, core, y + 11, w - core, 2, band);
        } else {
          this.box(c, 0, y + F - 2, w, 1.5, shade);
          for (const x of [9, 25, 48, 72, 88]) this.box(c, x, y + 4, x === 48 ? 16 : 11, 8, rnd() > 0.62 ? glow : pane);
        }
      }
      if (b.kind === 'slab') {
        for (let x = core + 44; x < w - 8; x += 44) this.box(c, x, -h, 3, h - F, wall);
        c.fillStyle = light ? A : L(0.3);
        c.font = '700 19px Gabarito, sans-serif';
        c.textAlign = 'center';
        c.fillText(b.no || '', core / 2, -h + 25);
      } else {
        this.box(c, 40, -h, 3, h - F, band);
        this.box(c, 69, -h, 3, h - F, band);
      }
      this.box(c, 0, -F, w, F, dark);
      for (let x = 0; x < w; x += 22) this.box(c, x, -F, 5, F, wall);
      this.box(c, w - 5, -F, 5, F, wall);
      this.box(c, 26, -F + 5, 9, 12, glow);
      return;
    }
    if (b.kind === 'house') {
      const wall = b.roof ? L(0.12) : L(0.36),
        roof = b.roof ? K(0.42) : K(0.7),
        e = 34;
      this.box(c, 2, -e, w - 4, e, wall);
      this.box(c, w - 12, -e, 10, e, this.mix(wall, A, 0.25));
      c.fillStyle = roof;
      c.beginPath();
      c.moveTo(-4, -e + 2);
      c.lineTo(w * 0.24, -h);
      c.lineTo(w * 0.76, -h);
      c.lineTo(w + 4, -e + 2);
      c.closePath();
      c.fill();
      this.box(c, w * 0.7, -h - 6, 7, 14, K(0.6));
      if (b.solar) {
        c.fillStyle = K(0.92);
        c.beginPath();
        c.moveTo(w * 0.22, -e - 5);
        c.lineTo(w * 0.32, -h + 5);
        c.lineTo(w * 0.62, -h + 5);
        c.lineTo(w * 0.62, -e - 5);
        c.fill();
        c.strokeStyle = L(0.55);
        c.lineWidth = 0.7;
        for (const q of [0.37, 0.5]) {
          c.beginPath();
          c.moveTo(w * q, -e - 5);
          c.lineTo(w * q, -h + 5);
          c.stroke();
        }
      }
      this.box(c, 9, -e + 5, 13, 10, glow);
      this.box(c, 15, -e + 5, 1, 10, wall);
      this.box(c, w - 30, -e + 5, 13, 10, rnd() > 0.4 ? glow : K(0.7));
      this.box(c, w - 24, -e + 5, 1, 10, wall);
      this.box(c, w * 0.42, -15, 10, 15, K(0.72));
      this.box(c, w * 0.42 - 5, -18, 20, 3, roof);
      this.box(c, 9, -13, 13, 9, glow);
      this.box(c, w - 30, -13, 13, 9, K(0.7));
      return;
    }
    if (b.kind === 'tower') {
      const wall = K(0.72),
        rail = L(0.42);
      c.fillStyle = wall;
      c.beginPath();
      c.roundRect(0, -h, w, h, [b.deck ? 0 : 10, b.deck ? 0 : 10, 0, 0]);
      c.fill();
      for (let f = 0; f < n - 1; f++) {
        const y = -h + f * F + 4;
        for (let x = 8; x < w - 14; x += 16) this.box(c, x, y, 12, 8, rnd() > 0.5 ? (rnd() > 0.5 ? glow : L(0.45)) : K(0.9));
        const side = f % 2;
        c.fillStyle = rail;
        c.beginPath();
        c.roundRect(side ? w * 0.46 : -5, y + 8.5, w * 0.54 + 5, 3, 1.5);
        c.fill();
        if (f % 3 === 1) {
          c.fillStyle = K(0.9);
          for (let q = 0; q < 4; q++) {
            c.beginPath();
            c.arc((side ? w - 4 : 0) + (side ? -q * 7 : q * 7), y + 7, 3.6, 0, 7);
            c.fill();
          }
        }
      }
      this.box(c, 0, -F, w, F, K(0.88));
      this.box(c, w / 2 - 12, -F + 4, 24, 13, glow);
      if (b.deck) {
        c.strokeStyle = K(0.6);
        c.lineWidth = 3;
        for (const q of [0.15, 0.4, 0.6, 0.85]) {
          c.beginPath();
          c.moveTo(w * q, -h);
          c.lineTo(w / 2 + (q - 0.5) * (w + 24), -h - 9);
          c.stroke();
        }
        c.fillStyle = L(0.1);
        c.beginPath();
        c.roundRect(-16, -h - 13, w + 32, 6, 2);
        c.fill();
        this.box(c, -16, -h - 9, w + 32, 2, A);
        this.box(c, w - 14, -h - 31, 18, 18, K(0.72));
        this.box(c, w - 11, -h - 27, 12, 8, glow);
        c.strokeStyle = K(0.8);
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-10, -h - 13);
        c.lineTo(-10, -h - 40);
        c.stroke();
        c.fillStyle = A;
        c.beginPath();
        c.moveTo(-10, -h - 41);
        c.lineTo(-28, -h - 37);
        c.lineTo(-28, -h - 34);
        c.lineTo(-10, -h - 32);
        c.fill();
      } else {
        this.box(c, w * 0.3, -h - 10, w * 0.4, 10, wall);
      }
    }
  }

  makeSprites(k) {
    const M = 46;
    this.sprites = { k, accent: this.accent };
    [
      ['farRow', 0],
      ['midRow', 0],
      ['nearRow', 0],
    ].forEach(([row]) => {
      this.sprites[row] = this[row].map((b) => {
        const e = document.createElement('canvas');
        e.width = Math.ceil((b.w + 2 * M) * k);
        e.height = Math.ceil((b.h + M + 44) * k);
        const c = e.getContext('2d');
        c.scale(k, k);
        c.translate(M, b.h + M);
        this.paintBuilding(c, b);
        return e;
      });
    });
    this.sprites.M = M;
  }

  drawRow(c, row, tile, shift, base, s, W) {
    const M = this.sprites.M;
    this[row].forEach((b, i) => {
      const e = this.sprites[row][i];
      for (let X = ((((b.x - shift) % tile) + tile) % tile) - tile; X * s < W + M * s; X += tile)
        if ((X + b.w + M) * s > 0) c.drawImage(e, (X - M) * s, (base - b.h - M) * s, (e.width / this.sprites.k) * s, (e.height / this.sprites.k) * s);
    });
  }

  drawTaxi(c, x, y, tilt, t, size, far, lift, flip) {
    const A = this.accent,
      haze = (h) => this.mix(h, this.mix('#ffffff', A, 0.7), far),
      ink = haze('#0a0a0a'),
      shell = haze('#ffffff');
    c.save();
    c.translate(x, y);
    c.scale(flip ? -size : size, size);
    c.rotate(tilt);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const rotor = (px, py, r, n, back) => {
      c.fillStyle = ink;
      c.beginPath();
      c.roundRect(px - 2.6, py - 8, 5.2, 11, 2);
      c.fill();
      c.globalAlpha = back ? 0.12 : 0.2;
      c.beginPath();
      c.ellipse(px, py - 9, r, r * 0.1, 0, 0, 7);
      c.fill();
      c.globalAlpha = back ? 0.45 : 0.85;
      c.strokeStyle = ink;
      c.lineWidth = 1.7;
      const w = r * Math.cos(t * 47.0191 + n * 1.3);
      c.beginPath();
      c.moveTo(px - w, py - 9);
      c.lineTo(px + w, py - 9);
      c.stroke();
      c.globalAlpha = 1;
    };
    c.strokeStyle = haze(this.mix(A, '#0a0a0a', 0.55));
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(-44, -25);
    c.lineTo(64, -25);
    c.stroke();
    rotor(-30, -30, 21, 1, true);
    rotor(36, -30, 21, 2, true);
    // tail
    c.fillStyle = haze(A);
    c.beginPath();
    c.moveTo(-62, -5);
    c.lineTo(-82, -33);
    c.lineTo(-70, -33);
    c.lineTo(-44, -7);
    c.fill();
    // cabin
    c.fillStyle = shell;
    c.beginPath();
    c.moveTo(-84, -5);
    c.quadraticCurveTo(-40, -14, -18, -18);
    c.quadraticCurveTo(22, -23, 44, -7);
    c.quadraticCurveTo(56, 1, 50, 7);
    c.quadraticCurveTo(42, 14, 14, 14);
    c.lineTo(-14, 13);
    c.quadraticCurveTo(-46, 8, -84, -1);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = haze(this.mix('#ffffff', A, 0.28));
    c.fillRect(-90, 6, 160, 12);
    c.fillStyle = haze(A);
    c.fillRect(-90, 2.5, 160, 3.5);
    c.restore();
    c.strokeStyle = ink;
    c.globalAlpha = 0.55;
    c.lineWidth = 1;
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(18, -15.5);
    c.quadraticCurveTo(34, -12, 45, -2);
    c.lineTo(22, -1);
    c.quadraticCurveTo(18, -1, 18, -5);
    c.closePath();
    c.fill();
    c.beginPath();
    c.roundRect(-4, -14.5, 18, 13.5, 3.5);
    c.fill();
    c.beginPath();
    c.roundRect(-24, -12.5, 16, 11, 3.5);
    c.fill();
    c.fillStyle = haze(this.mix('#ffffff', A, 0.35));
    c.beginPath();
    c.arc(29, -6, 2.6, 0, 7);
    c.arc(5, -7, 2.6, 0, 7);
    c.fill();
    c.fillRect(26, -4, 6, 3);
    c.fillRect(2, -5, 6, 4);
    // wing root, near boom and skids
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-8, -17);
    c.lineTo(-10, -22);
    c.moveTo(10, -17);
    c.lineTo(8, -22);
    c.stroke();
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(-64, -21);
    c.lineTo(62, -21);
    c.stroke();
    rotor(-60, -24, 29, 3);
    rotor(1, -24, 29, 4);
    rotor(57, -24, 29, 5);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-14, 13);
    c.lineTo(-18, 21);
    c.moveTo(20, 13);
    c.lineTo(24, 21);
    c.moveTo(-28, 21);
    c.lineTo(34, 21);
    c.stroke();
    if (!lift) {
      c.globalAlpha = 0.25;
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(-86, -3, 2.4, 15, 0, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
    c.fillStyle = Math.sin(2 * Math.PI * t + size) > 0.6 ? '#ffffff' : A;
    c.beginPath();
    c.arc(-76, -33, 2.2, 0, 7);
    c.fill();
    c.restore();
  }

  bush(c, x, y, r, h) {
    c.beginPath();
    [
      [0, 0, 1],
      [-0.7, 0.45, 0.68],
      [0.75, 0.4, 0.72],
    ].forEach(([a, b, k]) => {
      c.moveTo(x + a * r + k * r, y - h + b * r);
      c.arc(x + a * r, y - h + b * r, k * r, 0, 7);
    });
    c.fill();
  }

  drawScene(t) {
    const el = this.sceneEl;
    if (!el) return;
    const W = el.clientWidth,
      H = el.clientHeight;
    if (!W || !H) return;
    const r = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(W * r) || el.height !== Math.round(H * r)) {
      el.width = Math.round(W * r);
      el.height = Math.round(H * r);
    }
    const c = el.getContext('2d'),
      s = H / 640,
      U = W / s,
      tau = (2 * Math.PI * t) / this.LOOP,
      A = this.accent,
      narrow = W < 760,
      z = narrow ? 0.72 : 1;
    const L = (k) => this.mix('#ffffff', A, k),
      K = (k) => this.mix(A, '#0a0a0a', k);
    if (!this.sprites || Math.abs(this.sprites.k - r * s) > 0.001 || this.sprites.accent !== A) this.makeSprites(r * s);
    c.setTransform(r, 0, 0, r, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, H * 0.78);
    sky.addColorStop(0, '#ffffff');
    sky.addColorStop(0.4, L(0.08));
    sky.addColorStop(0.75, L(0.26));
    sky.addColorStop(1, L(0.4));
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    const sx = W * (narrow ? 0.8 : 0.87),
      sy = H * (narrow ? 0.36 : 0.235),
      sr = 27 * s,
      glow = c.createRadialGradient(sx, sy, sr, sx, sy, sr * 6);
    glow.addColorStop(0, 'rgba(255,255,255,0.8)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    c.fillStyle = L(0.86);
    c.beginPath();
    c.arc(sx, sy, sr, 0, 7);
    c.fill();
    const go = (tile, laps) => (laps * tile * t) / this.LOOP,
      cam = go(4800, 1);
    this.drawRow(c, 'farRow', 1500, go(1500, 1), 540, s, W);
    // a small taxi and two drones cross behind the estate, the other way
    c.setTransform(r * s, 0, 0, r * s, 0, 0);
    const cross = (n, ph) => U + 120 - (U + 240) * (((t * n) / this.LOOP + ph) % 1);
    this.drawTaxi(c, cross(2, 0.1), 262 + 8 * Math.sin(3 * tau), 0.03, t, 0.42 * z, 0.45, false, true);
    this.drawDrone(c, { size: 0.24, far: 0.45, ph: 0, box: true }, cross(3, 0.62), 330 + 6 * Math.sin(5 * tau), -0.05, t, z);
    c.setTransform(r, 0, 0, r, 0, 0);
    this.drawRow(c, 'midRow', 2400, go(2400, 1), 566, s, W);
    c.setTransform(r * s, 0, 0, r * s, 0, 0);
    c.fillStyle = K(0.4);
    for (let i = 0; i < 40; i++) {
      const x = ((((i * 60 - go(2400, 1)) % 2400) + 2400) % 2400) - 60;
      for (let X = x; X < U + 60; X += 2400) this.bush(c, X, 584, 15 + 6 * Math.sin(i * 2.4), 6 + 5 * Math.sin(i * 1.7));
    }
    c.fillRect(0, 578, U, 70);
    c.setTransform(r, 0, 0, r, 0, 0);
    this.drawRow(c, 'nearRow', 4800, cam, 590, s, W);
    c.setTransform(r * s, 0, 0, r * s, 0, 0);
    const at = (x) => ((((x - cam) % 4800) + 4800 + 400) % 4800) - 400;
    c.fillStyle = K(0.8);
    c.fillRect(0, 588, U, 60);
    this.greens.forEach((g) => {
      for (let X = at(g.x); X < U + 60; X += 4800) {
        c.fillStyle = K(0.8);
        if (g.r > 16) c.fillRect(X - 2, 590 - g.h, 4, g.h);
        this.bush(c, X, 590, g.r, g.h);
      }
    });
    // events tied to the ground: a parcel dropped in a garden, and a taxi leaving a rooftop
    const since = (x) => {
      const q = (t - (x - 0.62 * U) / 80) / this.LOOP;
      return (q - Math.floor(q + 0.5)) * this.LOOP;
    };
    const ease = (q) => {
      q = Math.max(0, Math.min(1, q));
      return q * q * q * (q * (6 * q - 15) + 10);
    };
    const person = (x, y) => {
      c.fillStyle = K(0.94);
      c.beginPath();
      c.arc(x, y - 12, 2.3, 0, 7);
      c.fill();
      c.beginPath();
      c.roundRect(x - 2.4, y - 9.3, 4.8, 9.3, 2);
      c.fill();
    };
    const g = this.GARDEN,
      gt = since(g.x),
      gx = 0.62 * U - 80 * gt;
    c.fillStyle = L(0.3);
    c.beginPath();
    c.ellipse(gx, 590, 24, 3, 0, 0, 7);
    c.fill();
    person(gx + 34, 590);
    person(gx + 42, 591);
    const parcel = (x, y) => {
      this.box(c, x - 7, y - 9, 14, 9, L(0.4));
      this.box(c, x - 2, y - 9, 3, 9, '#0a0a0a');
    };
    if (gt > -9 && gt < 13) {
      const inn = ease((gt + 9) / 6.5),
        out = ease((gt - 2.2) / 9),
        dy = -84 - 700 * (1 - inn) - 700 * out,
        dxo = 260 * (1 - inn) + 1000 * out,
        drop = ease((gt + 2.4) / 2.6),
        up = ease((gt - 0.5) / 1.5);
      const px = gx + dxo,
        py = g.y + dy,
        line = 12 + 72 * drop * (1 - up);
      if (gt < 0.5) {
        c.strokeStyle = '#0a0a0a';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(px, py + 4);
        c.lineTo(gx + dxo, py + line - 4);
        c.stroke();
        parcel(px, py + line);
      } else if (gt < 2) {
        c.strokeStyle = '#0a0a0a';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(px, py + 4);
        c.lineTo(px, py + line - 6);
        c.stroke();
      }
      this.drawDrone(c, { size: 0.6, far: 0, ph: 1 }, px, py, 0.12 * out * (1 - out) * 4, t, 1);
    }
    if (gt >= 0.5) parcel(gx, g.y);
    const p = this.PAD,
      pt = since(p.x),
      pxx = 0.62 * U - 80 * pt;
    person(pxx + 42, p.y);
    if (pt < 14) {
      const lift = ease((pt + 3) / 4),
        away = ease((pt + 0.5) / 12);
      this.drawTaxi(c, pxx + 1080 * away, p.y - 15 - 70 * lift - 660 * away, -0.16 * away * (1 - away) * 4, t, 0.72, 0, away < 0.05, false);
    }
    this.flyers.forEach((d) => {
      const x = (narrow ? d.nx : d.x) * U + d.dx * U * Math.sin(d.k * tau + d.ph),
        y = (narrow ? d.ny : d.y) * 640 + 8 * d.size * Math.sin(d.m * tau + d.ph) + 9 * Math.sin(d.k * tau + d.ph * 2),
        tilt = 0.045 + 0.035 * Math.cos(d.k * tau + d.ph);
      if (d.taxi) this.drawTaxi(c, x, y, tilt, t, d.size * z, 0, false, false);
      else this.drawDrone(c, d, x, y, tilt, t, z);
    });
    c.fillStyle = '#0a0a0a';
    c.fillRect(0, 628, U, 20);
    const fs = go(2400, 3);
    this.frontRow.forEach((b) => {
      for (let X = ((((b.x - fs) % 2400) + 2400) % 2400) - 80; X < U + 80; X += 2400) this.bush(c, X, 638, b.r, b.h);
    });
  }

  drawDrone(c, d, x, y, tilt, t, s) {
    const dark = this.mix('#0a0a0a', this.mix('#ffffff', this.accent, 0.8), d.far),
      rim = this.mix('#ffffff', this.accent, 0.45);
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(d.size * s, d.size * s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const rotor = (px, py, r, n) => {
      c.fillStyle = dark;
      c.beginPath();
      c.roundRect(px - 4, py - 9, 8, 13, 2.5);
      c.fill();
      c.globalAlpha = 0.2;
      c.beginPath();
      c.ellipse(px, py - 11, r, r * 0.13, 0, 0, 7);
      c.fill();
      const w = r * Math.cos(t * 47.0191 + n * 1.3);
      c.globalAlpha = 0.85;
      c.lineWidth = 1.8;
      c.strokeStyle = dark;
      c.beginPath();
      c.moveTo(px - w, py - 11 - 1.5 * Math.sin(t * 47.0191 + n));
      c.lineTo(px + w, py - 11 + 1.5 * Math.sin(t * 47.0191 + n));
      c.stroke();
      c.globalAlpha = 1;
    };
    const arm = (x0, y0, x1, y1, w) => {
      c.strokeStyle = dark;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, y0 - 3, x1, y1);
      c.stroke();
    };
    arm(-10, -5, -40, -13, 4);
    arm(10, -5, 40, -13, 4);
    rotor(-40, -14, 21, 1);
    rotor(40, -14, 21, 2);
    if (d.box) {
      c.strokeStyle = dark;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-13, 8);
      c.lineTo(-15, 20);
      c.moveTo(13, 8);
      c.lineTo(15, 20);
      c.stroke();
      c.fillStyle = this.mix('#ffffff', this.accent, 0.38);
      c.beginPath();
      c.roundRect(-22, 18, 44, 28, 2);
      c.fill();
      c.fillStyle = this.mix('#ffffff', this.accent, 0.62);
      c.fillRect(7, 18, 15, 28);
      c.fillStyle = dark;
      c.fillRect(-10, 18, 5, 28);
    } else {
      c.strokeStyle = dark;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-14, 5);
      c.lineTo(-20, 19);
      c.moveTo(14, 5);
      c.lineTo(20, 19);
      c.moveTo(-25, 19);
      c.lineTo(-14, 19);
      c.moveTo(14, 19);
      c.lineTo(25, 19);
      c.stroke();
      c.fillStyle = dark;
      c.beginPath();
      c.arc(0, 12, 5.5, 0, 7);
      c.fill();
    }
    arm(-14, 0, -58, -3, 6);
    arm(14, 0, 58, -3, 6);
    rotor(-58, -5, 28, 3);
    rotor(58, -5, 28, 4);
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(-26, 1);
    c.quadraticCurveTo(-22, -13, -8, -14);
    c.lineTo(8, -14);
    c.quadraticCurveTo(22, -13, 26, 1);
    c.quadraticCurveTo(22, 9, 12, 9);
    c.lineTo(-12, 9);
    c.quadraticCurveTo(-22, 9, -26, 1);
    c.fill();
    c.strokeStyle = rim;
    c.globalAlpha = 0.75;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-20, -8);
    c.quadraticCurveTo(-15, -12.5, -7, -12.6);
    c.lineTo(7, -12.6);
    c.quadraticCurveTo(15, -12.5, 20, -8);
    c.stroke();
    c.globalAlpha = Math.sin(2 * Math.PI * t + d.ph) > 0.55 ? 1 : 0.35;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-58, 1, 2.2, 0, 7);
    c.arc(58, 1, 2.2, 0, 7);
    c.fill();
    c.restore();
  }
}

new Banner(document.getElementById('banner'), document.getElementById('banner-pause'));
