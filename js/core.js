/* Shared by every page: sun maths, clock ruler, film player, smooth scroll, visit booking. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = n => String(n).padStart(2, '0');
const clock = h => { const m = Math.round(h * 60); return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); };
/* Big clocks: equal-width digits without the typeface's slashed tabular zero */
const digits = h => clock(h).split('').map(c => c === ':' ? '<i class="co">:</i>' : `<i>${c}</i>`).join('');
const usd = n => '$' + n.toLocaleString('en-US');

/* Sun position for 39.3 north. h is local clock time, dec is solar declination in degrees. */
const Sun = {
  lat: 39.3, season: { June: [23.44, 1.25], 'March and September': [0, 1.25], December: [-23.44, .25] },
  at(h, name = 'June') {
    const r = Math.PI / 180, [d, off] = this.season[name], H = (h - off - 12) * 15 * r, la = this.lat * r, de = d * r;
    const sinA = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), alt = Math.asin(sinA);
    const east = -Math.cos(de) * Math.sin(H), north = Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(H);
    const l = Math.hypot(east, north) || 1;
    return { alt, east: east / l, north: north / l };
  },
  day(name = 'June') { const r = Math.PI / 180, [d, off] = this.season[name], H = Math.acos(-Math.tan(this.lat * r) * Math.tan(d * r)) / r / 15; return [12 - H + off, 12 + H + off]; }
};

/* Smooth scroll */
let lenis = null;
if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
if (window.Lenis && !calm) {
  lenis = new Lenis({ lerp: .11, anchors: true });
  lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update());
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

/* Film: frames packed in sheets and drawn to a canvas. Wide screens get 1280x720 frames, four to a sheet;
   tall screens get a 480x720 centre crop at half the frame rate, eight to a sheet. Only nearby sheets stay decoded. */
class Film {
  constructor(canvas, clips) {
    this.c = canvas; this.x = canvas.getContext('2d', { alpha: false });
    const tall = innerWidth / innerHeight < .66; Object.assign(this, tall ? { k: 'm', w: 480, h: 720, cols: 4, per: 8 } : { k: 'd', w: 1280, h: 720, cols: 2, per: 4 });
    this.src = clips.flatMap(([c, n]) => Array.from({ length: n / (tall ? 2 : 1) / this.per }, (_, i) => `assets/film/${this.k}${c}-${pad(i + 1)}.webp`));
    this.n = this.src.length * this.per; this.im = []; this.bm = new Map(); this.busy = new Set(); this.p = 0; this.started = false;
    new ResizeObserver(() => this.size()).observe(canvas);
  }
  size() { const d = Math.min(devicePixelRatio || 1, 1.5); this.c.width = this.c.clientWidth * d; this.c.height = this.c.clientHeight * d; this.draw(); }
  get at() { return Math.floor(this.p * (this.n - 1) / this.per); }
  load() {
    if (this.started) return; this.started = true; const order = [], seen = new Set();
    for (const s of [6, 3, 1]) for (let i = 0; i < this.src.length; i += s) if (!seen.has(i)) { seen.add(i); order.push(i); }
    const next = async () => { while (order.length) {
      /* the sheet under the playhead always goes first */
      const j = Math.max(0, [this.at, this.at + 1].map(v => order.indexOf(v)).find(v => v >= 0) ?? 0), i = order.splice(j, 1)[0], m = new Image(); m.src = this.src[i];
      await new Promise(r => { m.onload = m.onerror = r; }); if (m.naturalWidth) { this.im[i] = m; if (Math.abs(i - this.at) < 4) this.draw(); } } };
    for (let j = 0; j < 5; j++) next();
  }
  want(i) {
    if (!this.im[i] || this.bm.has(i) || this.busy.has(i)) return; this.busy.add(i);
    createImageBitmap(this.im[i]).then(b => { this.busy.delete(i); this.bm.set(i, b); if (Math.abs(i - this.at) < 3) this.draw(); }).catch(() => this.busy.delete(i));
  }
  set(p) { p = clamp(p); if (p === this.p && this.c.classList.contains('on')) return; this.p = p; this.rest = false; clearTimeout(this.tm); this.tm = setTimeout(() => { this.rest = true; this.draw(); }, 130); this.draw(); }
  cell(f, a) {
    const s = Math.floor(f / this.per), q = f % this.per, b = this.bm.get(s); if (!b) return false; const { c, x, w, h } = this, z = Math.max(c.width / w, c.height / h);
    x.globalAlpha = a; x.drawImage(b, q % this.cols * w + .5, Math.floor(q / this.cols) * h + .5, w - 1, h - 1, (c.width - w * z) / 2, (c.height - h * z) / 2, w * z, h * z); return true;
  }
  draw() {
    let f = this.p * (this.n - 1); if (this.rest) f = Math.round(f); const i = Math.floor(f), t = f - i, s = Math.floor(i / this.per);
    for (const d of [0, 1, -1, 2, -2]) this.want(s + d);
    let ok = this.cell(i, 1);
    if (ok && t > .02 && i + 1 < this.n) this.cell(i + 1, t);
    if (!ok && this.bm.size) { const k = [...this.bm.keys()].sort((a, b) => Math.abs(a - s) - Math.abs(b - s))[0]; ok = this.cell(k < s ? (k + 1) * this.per - 1 : k * this.per, 1); }
    if (!this.bm.has(s) && !this.im[s]) for (let d = 1; d < this.src.length; d++) { const k = this.im[s - d] ? s - d : this.im[s + d] ? s + d : -1; if (k >= 0) { this.want(k); break; } }
    for (const [k, b] of this.bm) if (Math.abs(k - s) > 3 && this.bm.has(s)) { b.close(); this.bm.delete(k); }
    this.x.globalAlpha = 1; if (ok) this.c.classList.add('on');
  }
}

/* The day ruler along the bottom edge. Sections carry data-t0 and data-t1; scroll position gives the hour. */
const Day = {
  a: 5, b: 22.5, h: 5.5,
  init() {
    const [r, s] = Sun.day(); const x = h => (h - this.a) / (this.b - this.a) * 100;
    const el = document.createElement('div'); el.className = 'ruler'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="track"><i class="night" style="left:0;width:${x(r)}%"></i><i class="light" style="left:${x(r)}%;width:${x(s) - x(r)}%"></i><i class="night" style="left:${x(s)}%;right:0"></i><b class="rise" style="left:${x(r)}%"></b><b class="set" style="left:${x(s)}%"></b><span class="sun"><em></em></span></div>`;
    document.body.append(el); this.el = el; this.sun = $('.sun', el); this.lab = $('em', el); this.x = x;
    this.secs = $$('[data-t0]'); this.measure(); new ResizeObserver(() => { this.measure(); this.tick(); }).observe(document.body);
    addEventListener('load', () => this.measure()); addEventListener('scroll', () => this.tick(), { passive: true }); this.tick();
  },
  measure() { this.box = this.secs.map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height, +e.dataset.t0, +e.dataset.t1, e]; }); },
  tick() {
    const y = scrollY + innerHeight * .5; let h = this.box[0]?.[2] ?? 5.5, cur = this.box[0];
    for (const b of this.box) if (y >= b[0]) { const sticky = b[4].dataset.film !== undefined; const p = sticky ? clamp((scrollY - b[0]) / (b[1] - innerHeight)) : clamp((y - b[0]) / b[1]); h = lerp(b[2], b[3], p); cur = b; }
    this.h = h; const s = Sun.at(h), up = Math.sin(s.alt);
    this.sun.style.left = this.x(h) + '%'; this.sun.classList.toggle('down', up < 0); this.lab.textContent = clock(h); this.sun.classList.toggle('end', this.x(h) > 92);
    const root = document.documentElement.style, len = clamp(.16 / Math.tan(Math.max(.05, s.alt)), .08, 1.5);
    root.setProperty('--sk', clamp(-s.north * 0 + (12.6 - h) * 8, -58, 58) + 'deg'); root.setProperty('--sl', len.toFixed(3));
    if (cur && cur[4] !== this.cur) { this.cur = cur[4]; const d = cur[4].dataset; document.body.style.setProperty('--bg', d.bg || '#cdd9ee'); document.body.style.setProperty('--fg', d.fg || '#141c33'); document.body.classList.toggle('on-photo', d.photo !== undefined); }
  }
};

/* Reveal: lines of a heading rise once when they enter. Content is visible without script. */
function reveals() {
  if (calm) return;
  $$('[data-rise]').forEach(e => gsap.from(e.children.length && e.dataset.rise === 'kids' ? e.children : e, { y: 38, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: e, start: 'top 86%' } }));
}

/* Interactive plan: real sun angles, light patches clipped to rooms, building shadow on the grass. */
class Plan {
  constructor(el, type = 'long') {
    this.el = el; this.season = 'June'; this.h = 12.5;
    el.innerHTML = `<div class="plan-stage"><canvas tabindex="0" role="slider" aria-label="Time of day on the floor plan" aria-valuemin="5" aria-valuemax="22"></canvas></div>
      <div class="plan-ctl"><div class="now"><output></output><p></p></div>
      <input type="range" id="plan-time" min="5" max="21.5" step="0.05" aria-label="Time of day"><div class="seg" role="group" aria-label="Season">${Object.keys(Sun.season).map(s => `<button type="button" aria-pressed="${s === 'June'}">${s}</button>`).join('')}</div><button type="button" class="play">Play the day</button></div>`;
    this.c = $('canvas', el); this.x = this.c.getContext('2d'); this.r = $('input', el); this.out = $('output', el); this.note = $('.now p', el);
    this.r.addEventListener('input', () => { this.stop(); this.set(+this.r.value); });
    $$('.seg button', el).forEach(b => b.addEventListener('click', () => { $$('.seg button', el).forEach(o => o.setAttribute('aria-pressed', o === b)); this.season = b.textContent; this.set(this.h); }));
    this.pb = $('.play', el); this.pb.addEventListener('click', () => this.tw ? this.stop() : this.play());
    const drag = e => { const b = this.c.getBoundingClientRect(), dx = e.clientX - b.left - this.cx, dy = e.clientY - b.top - this.cy; this.fromAngle(Math.atan2(dy / this.ey, dx / this.ex)); };
    this.c.addEventListener('pointerdown', e => { this.stop(); this.c.setPointerCapture(e.pointerId); this.on = 1; drag(e); });
    this.c.addEventListener('pointermove', e => this.on && drag(e)); ['pointerup', 'pointercancel'].forEach(k => this.c.addEventListener(k, () => this.on = 0));
    this.c.addEventListener('keydown', e => { const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key]; if (d) { e.preventDefault(); this.stop(); this.set(this.h + d); } });
    this.type(type); new ResizeObserver(() => this.size()).observe(this.c);
  }
  type(t) { this.d = SOLVANE.plans[t]; this.size(); this.set(this.h); }
  fromAngle(a) { const [r, s] = Sun.day(this.season); let best = 9, bh = this.h; for (let h = r; h <= s; h += .05) { const q = Sun.at(h, this.season); let d = Math.abs(Math.atan2(q.east, q.north) - a); d = Math.min(d, Math.PI * 2 - d); if (d < best) { best = d; bh = h; } } this.set(bh); }
  /* once, when the plan first comes into view: run from sunrise to a good hour */
  intro(to) { if (calm) { this.set(to); return; } this.set(5.9); const o = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; o.disconnect(); if (this.touched) return; const v = { h: 5.9 }; this.tw = gsap.to(v, { h: to, duration: 4.5, ease: 'power1.inOut', onUpdate: () => this.set(v.h), onComplete: () => this.stop() }); this.pb.textContent = 'Pause'; }, { threshold: .55 }); o.observe(this.c); }
  play() { this.pb.textContent = 'Pause'; const o = { h: this.h > 20.4 ? 5.6 : this.h }; this.tw = gsap.to(o, { h: 21.2, duration: (21.2 - o.h) * .85, ease: 'none', onUpdate: () => this.set(o.h), onComplete: () => this.stop() }); }
  stop() { this.touched = true; this.tw?.kill(); this.tw = null; this.pb.textContent = 'Play the day'; }
  size() { const d = Math.min(devicePixelRatio || 1, 2), w = this.c.clientWidth, h = this.c.clientHeight; if (!w) return; this.c.width = w * d; this.c.height = h * d; this.W = w; this.H = h; this.D = d; this.draw(); }
  set(h) { this.h = clamp(h, 5, 21.5); this.r.value = this.h; this.c.setAttribute('aria-valuenow', this.h.toFixed(2)); this.c.setAttribute('aria-valuetext', clock(this.h)); this.draw(); this.say(); }
  /* light patches as polygons in metres */
  patches() {
    const s = Sun.at(this.h, this.season), out = []; if (s.alt <= .01) return out;
    const tan = Math.tan(s.alt), lx = -s.north, ly = -s.east, { w, h } = this.d;
    for (const [room, x1, y1, x2, y2] of this.d.windows) {
      const R = this.d.rooms.find(r => r[0] === room); let nx = 0, ny = 0;
      if (y1 === y2) ny = y1 <= R[2] + .01 ? -1 : 1; else nx = x1 <= R[1] + .01 ? -1 : 1;
      const face = -(nx * lx + ny * ly); if (face <= .03) continue;
      const outer = (ny < 0 && y1 === 0) || (ny > 0 && y1 === h) || (nx < 0 && x1 === 0) || (nx > 0 && x1 === w);
      const head = Math.min(2.7, 3 - (outer ? .9 : .4) * tan / face), sill = .15; if (head <= sill) continue;
      const a = sill / tan, b = Math.min(head / tan, 40);
      out.push({ room, k: face, p: this.clip([[x1 + lx * a, y1 + ly * a], [x2 + lx * a, y2 + ly * a], [x2 + lx * b, y2 + ly * b], [x1 + lx * b, y1 + ly * b]], R) });
    }
    for (const [room, x, y, ww, hh] of this.d.sky) { const R = this.d.rooms.find(r => r[0] === room), a = 3 / tan, X = x + lx * a, Y = y + ly * a; out.push({ room, k: 1, p: this.clip([[X, Y], [X + ww, Y], [X + ww, Y + hh], [X, Y + hh]], R) }); }
    return out.filter(o => o.p.length > 2);
  }
  clip(p, [, x, y, w, h]) {
    for (const [ax, s, lim] of [[0, 1, x], [0, -1, x + w], [1, 1, y], [1, -1, y + h]]) {
      const o = []; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], a = (A[ax] - lim) * s, b = (B[ax] - lim) * s; if (a >= 0) o.push(A); if (a * b < 0) { const t = a / (a - b); o.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t)]); } } p = o; if (!p.length) return p;
    } return p;
  }
  area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return Math.abs(a / 2); }
  say() {
    const [r, s] = Sun.day(this.season); this.out.innerHTML = digits(this.h);
    const by = {}; for (const o of this.patches()) by[o.room] = (by[o.room] || 0) + this.area(o.p);
    const l = Object.entries(by).filter(e => e[1] > .6).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    this.note.textContent = this.h < r ? `Sunrise is at ${clock(r)}.` : this.h > s ? `The sun set at ${clock(s)}.` : l.length ? `Sun on the floor: ${l.slice(0, 3).join(', ').toLowerCase()}.` : 'The sun is high and the roof keeps the rooms in shade.';
  }
  draw() {
    const { x: g, d, W, H } = this; if (!W || !d) return; const s = Sun.at(this.h, this.season), alt = s.alt, day = smooth(-.1, .25, alt), low = 1 - smooth(.05, .7, alt);
    const S = Math.min(W * .66 / d.w, H * .56 / d.h); this.cx = W / 2; this.cy = H / 2;
    const ox = W / 2 - d.w * S / 2, oy = H / 2 - d.h * S / 2, X = v => ox + v * S, Y = v => oy + v * S;
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
    g.setTransform(this.D, 0, 0, this.D, 0, 0); g.clearRect(0, 0, W, H);
    /* path of the sun */
    const [r0, s0] = Sun.day(this.season), ex = this.ex = Math.min(W * .5 - 22, d.w * S / 2 + clamp(W * .09, 44, 130)), ey = this.ey = H * .5 - 22; g.lineWidth = 1.5; g.strokeStyle = 'rgba(20,28,51,.28)'; g.beginPath();
    for (let h = r0; h <= s0 + .01; h += .1) { const q = Sun.at(h, this.season); g.lineTo(W / 2 + q.north * ex, H / 2 + q.east * ey); } g.stroke();
    g.fillStyle = 'rgba(20,28,51,.72)'; g.font = '500 13px Mona, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let h = Math.ceil(r0); h <= s0; h += 2) { const q = Sun.at(h, this.season); g.beginPath(); g.arc(W / 2 + q.north * ex, H / 2 + q.east * ey, 2, 0, 7); g.fill(); g.fillText(h, W / 2 + q.north * (ex - 17), H / 2 + q.east * (ey - 17)); }
    /* ground shadow */
    if (alt > .02) { const L = Math.min(3.1 / Math.tan(alt), 14), dx = -s.north * L, dy = -s.east * L, c = [[0, 0], [d.w, 0], [d.w, d.h], [0, d.h]]; g.fillStyle = `rgba(28,40,78,${.16 + .14 * low})`; g.beginPath(); for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; const q = [[a[0], a[1]], [b[0], b[1]], [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]; let ar = 0; for (let j = 0; j < 4; j++) { const [m, n] = q[j], [u, v] = q[(j + 1) % 4]; ar += m * v - u * n; } if (ar < 0) q.reverse(); q.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.closePath(); } g.fill('nonzero'); }
    /* floors */
    for (const [n, x, y, w, h, o] of d.rooms) { g.fillStyle = o ? mix([48, 62, 58], [176, 196, 150], day) : mix([38, 48, 84], [226, 231, 241], day); g.fillRect(X(x), Y(y), w * S, h * S); }
    /* sunlight */
    const P = this.patches(); g.save(); for (const o of P) { const c = mix([255, 214, 74], [255, 140, 44], low); g.fillStyle = c; g.globalAlpha = .35 + .6 * o.k; g.beginPath(); o.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.closePath(); g.fill(); } g.restore();
    if (alt < 0) for (const [n, x, y, w, h, o] of d.rooms) if (!o) { const q = g.createRadialGradient(X(x + w / 2), Y(y + h / 2), 0, X(x + w / 2), Y(y + h / 2), Math.max(w, h) * S * .6); q.addColorStop(0, 'rgba(255,190,96,.55)'); q.addColorStop(1, 'rgba(255,190,96,0)'); g.fillStyle = q; g.fillRect(X(x), Y(y), w * S, h * S); }
    /* walls, then openings */
    g.strokeStyle = '#141c33'; g.lineWidth = Math.max(2, S * .16); g.lineJoin = 'miter'; for (const [, x, y, w, h, o] of d.rooms) if (!o) g.strokeRect(X(x), Y(y), w * S, h * S);
    g.lineWidth = Math.max(2, S * .16) + 1; for (const [, a, b, c, e] of d.windows) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(e)); g.stroke(); }
    g.lineWidth = 1; g.strokeStyle = '#141c33'; for (const [, a, b, c, e] of d.windows) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(e)); g.stroke(); }
    g.setLineDash([3, 3]); for (const [, x, y, w, h] of d.sky) g.strokeRect(X(x), Y(y), w * S, h * S); g.setLineDash([]);
    /* names */
    const fs = clamp(S * .62, 9.5, 15); g.font = `550 ${fs}px Mona, sans-serif`; g.fillStyle = day > .45 ? '#141c33' : '#fff';
    for (const [n, x, y, w, h] of d.rooms) { const parts = g.measureText(n).width > w * S - 6 ? n.split(' ') : [n]; if (g.measureText(parts[0]).width > w * S - 2) continue; parts.forEach((t, i) => g.fillText(t, X(x + w / 2), Y(y + h / 2) + (i - (parts.length - 1) / 2) * fs * 1.15)); }
    /* sun */
    if (alt > -.12) { const sx = W / 2 + s.north * ex, sy = H / 2 + s.east * ey, q = g.createRadialGradient(sx, sy, 0, sx, sy, 46); q.addColorStop(0, 'rgba(255,190,60,.55)'); q.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, 46, 0, 7); g.fill(); g.fillStyle = alt > 0 ? mix([255, 196, 38], [255, 112, 38], low) : '#7f89ad'; g.beginPath(); g.arc(sx, sy, 14, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(20,28,51,.72)'; g.font = '500 13px Mona, sans-serif'; g.fillText('Ocean, west', W / 2, oy - Math.min(26, S * 1.4)); g.fillText('Meadow, east', W / 2, oy + d.h * S + Math.min(26, S * 1.4));
  }
}

/* Visit booking: pick the hour first. */
function visit(el, chosen) {
  const free = SOLVANE.houses.filter(h => h.status !== 'Sold');
  el.innerHTML = `<div class="visit-in"><div class="visit-say"><h2>Come at the hour you would live in it</h2><p>We show each house once a day, to one party, at the time you choose. Drag the sun to pick yours.</p>
    <div class="dial"><svg viewBox="0 0 400 230" role="slider" tabindex="0" aria-label="Visit time" aria-valuemin="6" aria-valuemax="20"><path class="arc" d="M30 200A170 170 0 0 1 370 200"/><path class="gone"/><line x1="8" y1="200" x2="392" y2="200"/><circle class="halo" r="34"/><circle class="orb" r="17"/><text x="200" y="168" class="big"></text><text x="30" y="222">6:00</text><text x="370" y="222">20:00</text></svg><p class="hint" aria-live="polite"></p></div></div>
    <form novalidate><label for="v-house">House</label><select id="v-house">${free.map(h => `<option value="${h.n}"${h.n === chosen ? ' selected' : ''}>House ${h.n}, ${SOLVANE.types[h.type].name.toLowerCase()}</option>`).join('')}</select>
    <label for="v-date">Date</label><input id="v-date" type="date" required><label for="v-name">Your name</label><input id="v-name" autocomplete="name" required><label for="v-mail">Email</label><input id="v-mail" type="email" autocomplete="email" required><p class="err" role="alert"></p><button class="go">Request this visit</button><p class="fine">Concept site: the form checks your entries but sends nothing.</p></form></div>`;
  let h = 17.5; const svg = $('svg', el), orb = $('.orb', el), halo = $('.halo', el), big = $('.big', el), gone = $('.gone', el), hint = $('.hint', el), btn = $('.go', el);
  const say = h => h < 8 ? 'Kitchen and bedroom are in full sun, and the grass is still wet.' : h < 11 ? 'The fog lifts and the whole coast comes into view.' : h < 14.5 ? 'The brightest hours. Best for seeing materials and views.' : h < 17 ? 'Sun reaches the study floor and the terrace warms up.' : h < 19 ? 'Long shadows over the meadow. The most requested time.' : 'Stay for sunset. We will light the fire on the terrace.';
  const set = v => { h = clamp(Math.round(v * 4) / 4, 6, 20); const a = Math.PI * (1 - (h - 6) / 14), x = 200 + 170 * Math.cos(a), y = 200 - 170 * Math.sin(a); for (const o of [orb, halo]) { o.setAttribute('cx', x); o.setAttribute('cy', y); } gone.setAttribute('d', `M30 200A170 170 0 0 1 ${x} ${y}`); big.textContent = clock(h); hint.textContent = say(h); svg.setAttribute('aria-valuenow', h); svg.setAttribute('aria-valuetext', clock(h)); btn.textContent = `Request ${clock(h)}`; };
  const drag = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 400 - 200, y = 200 - (e.clientY - b.top) / b.height * 230; set(6 + 14 * (1 - clamp(Math.atan2(Math.max(0, y), x) / Math.PI))); };
  let on = 0; svg.addEventListener('pointerdown', e => { on = 1; svg.setPointerCapture(e.pointerId); drag(e); }); svg.addEventListener('pointermove', e => on && drag(e)); ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, () => on = 0));
  svg.addEventListener('keydown', e => { const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key]; if (d) { e.preventDefault(); set(h + d); } }); set(h);
  const f = $('form', el), err = $('.err', el), date = $('#v-date', el), now = new Date(); date.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  f.addEventListener('submit', e => {
    e.preventDefault(); const bad = $$('input', f).find(i => !i.checkValidity()); $$('input', f).forEach(i => i.removeAttribute('aria-invalid'));
    if (bad) { bad.setAttribute('aria-invalid', 'true'); err.textContent = { 'v-date': 'Pick a date from today onwards.', 'v-name': 'Add your name so we know who to expect.', 'v-mail': 'Add a full email address, such as name@example.com.' }[bad.id]; bad.focus(); return; }
    const d = new Date(date.value + 'T12:00'), done = document.createElement('div'); done.className = 'done'; done.tabIndex = -1;
    const t = document.createElement('h3'), p = document.createElement('p'); t.textContent = `House ${$('#v-house', el).value} at ${clock(h)}`; p.textContent = `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}. On a live site the sales team would confirm by email. This concept has sent nothing.`;
    done.append(t, p); f.replaceWith(done); done.focus();
  });
}

function shell() {
  const here = location.pathname.split('/').pop() || 'index.html', link = (h, t) => `<a href="${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a>`;
  const top = $('header.top'); if (top) top.innerHTML = `<a class="mark" href="index.html" aria-label="Solvane, home">Solvane</a><nav aria-label="Main">${link('houses.html', 'Houses')}${link('place.html', 'Place')}<a class="btn" href="#visit">Visit</a></nav>`;
  let last = 0; const bar = () => { const y = scrollY; top.classList.toggle('solid', y > innerHeight * .9); if (y < 80) top.classList.remove('away'); else if (Math.abs(y - last) > 5) top.classList.toggle('away', y > last); if (Math.abs(y - last) > 5) last = y; };
  if (top) { addEventListener('scroll', bar, { passive: true }); bar(); }
  const foot = $('footer'); if (foot) foot.innerHTML = `<div class="foot-in"><div><p>Twelve houses on the Mendocino coast, California.</p><p><a href="mailto:hello@solvane.example">hello@solvane.example</a></p></div><nav aria-label="Footer"><a href="index.html">The day</a><a href="houses.html">Houses</a><a href="place.html">Place</a><a href="#visit">Visit</a></nav><p class="fine">Solvane is a fictional development, made as a design concept. Prices and availability are samples, and all photographs and film were generated with Google Flow.</p></div><div class="cast" data-word="Solvane" aria-hidden="true"><span>Solvane</span></div>`;
}
