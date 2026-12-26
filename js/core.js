/* Shared by every page: sun maths, film player, type that follows the sun, header, menu, page changes, visit booking. */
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
  lenis = new Lenis({ lerp: .085, anchors: true });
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

/* Which floors the sun reaches: polygons in metres, clipped to each room */
const Light = {
/* light patches as polygons in metres */
  patches(d, h, season) {
    const s = Sun.at(h, season), out = []; if (s.alt <= .01) return out;
    const tan = Math.tan(s.alt), lx = -s.north, ly = -s.east, { w, h: H } = d;
    for (const [room, x1, y1, x2, y2] of d.windows) {
      const R = d.rooms.find(r => r[0] === room); let nx = 0, ny = 0;
      if (y1 === y2) ny = y1 <= R[2] + .01 ? -1 : 1; else nx = x1 <= R[1] + .01 ? -1 : 1;
      const face = -(nx * lx + ny * ly); if (face <= .03) continue;
      const outer = (ny < 0 && y1 === 0) || (ny > 0 && y1 === H) || (nx < 0 && x1 === 0) || (nx > 0 && x1 === w);
      const head = Math.min(2.7, 3 - (outer ? .9 : .4) * tan / face), sill = .15; if (head <= sill) continue;
      const a = sill / tan, b = Math.min(head / tan, 40);
      out.push({ room, k: face, p: this.clip([[x1 + lx * a, y1 + ly * a], [x2 + lx * a, y2 + ly * a], [x2 + lx * b, y2 + ly * b], [x1 + lx * b, y1 + ly * b]], R) });
    }
    for (const [room, x, y, ww, hh] of d.sky) { const R = d.rooms.find(r => r[0] === room), a = 3 / tan, X = x + lx * a, Y = y + ly * a; out.push({ room, k: 1, p: this.clip([[X, Y], [X + ww, Y], [X + ww, Y + hh], [X, Y + hh]], R) }); }
    return out.filter(o => o.p.length > 2);
  },
  clip(p, [, x, y, w, h]) {
    for (const [ax, s, lim] of [[0, 1, x], [0, -1, x + w], [1, 1, y], [1, -1, y + h]]) {
      const o = []; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], a = (A[ax] - lim) * s, b = (B[ax] - lim) * s; if (a >= 0) o.push(A); if (a * b < 0) { const t = a / (a - b); o.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t)]); } } p = o; if (!p.length) return p;
    } return p;
  },
  area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return Math.abs(a / 2); },
  lit(d, h, season) { const by = {}; for (const o of this.patches(d, h, season)) by[o.room] = (by[o.room] || 0) + this.area(o.p); return Object.entries(by).filter(e => e[1] > .6).sort((a, b) => b[1] - a[1]).map(e => e[0]); }
};

/* Type that wakes as the sun passes: every line fills its box, and the letters nearest the sun grow wide and heavy. */
class SunType {
  constructor(el, { thin = [78, 260], full = [125, 860], spread = .24, x = .5 } = {}) {
    Object.assign(this, { el, thin, full, spread, x }); el.setAttribute('role', el.getAttribute('role') || 'text');
    const lines = $$('.l', el); this.lines = (lines.length ? lines : [el]).map(l => {
      const chs = []; for (const n of [...l.childNodes]) if (n.nodeType === 3) { const f = document.createDocumentFragment(); for (const c of n.textContent) { const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00a0' : c; chs.push(s); f.append(s); } n.replaceWith(f); } return { l, chs, w: 0 }; });
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()); this.lines.forEach(o => { const w = document.createElement('span'); w.className = 'fit-l'; w.setAttribute('aria-hidden', 'true'); w.append(...o.l.childNodes); o.l.append(w); o.w = w; });
    const again = () => { this.key = ''; this.k = null; this.set(this.x); }; this.key = ''; let w = 0; new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; again(); } }).observe(el); document.fonts?.ready.then(again);
  }
  set(x) {
    this.x = x; const k = x.toFixed(3) + (this.el.dataset.k || ''); if (k === this.key) return; this.key = k; const { thin: a, full: b, spread } = this;
    for (const { chs } of this.lines) chs.forEach((s, i) => { const g = Math.exp(-((((i + .5) / chs.length - x) / spread) ** 2)), v = `"wdth" ${lerp(a[0], b[0], g).toFixed(1)},"wght" ${lerp(a[1], b[1], g).toFixed(0)}`; if (s._v !== v) s.style.fontVariationSettings = s._v = v; });
    const m = this.lines.map(o => [o.l.clientWidth, o.w.offsetWidth]); this.lines.forEach((o, i) => { if (m[i][1]) o.w.style.transform = `scale(${m[i][0] / m[i][1]})`; });
    /* stacked lines take the height of their fitted letters */
    if (this.lines.length && this.k !== (this.el.dataset.k || '')) { this.k = this.el.dataset.k || ''; const hs = this.lines.map(o => o.w.offsetHeight); this.lines.forEach((o, i) => { if (m[i][1]) o.l.style.height = hs[i] * m[i][0] / m[i][1] + 'px'; }); }
  }
  /* follow the pointer, and drift on its own when nobody is touching it */
  live(area = this.el) {
    if (calm) return this; let to = null, on = false; const o = { x: this.x };
    area.addEventListener('pointermove', e => { const r = this.el.getBoundingClientRect(); to = (e.clientX - r.left) / r.width; this.last = performance.now(); });
    const f = t => { if (!on) return; const want = to !== null && performance.now() - this.last < 2600 ? to : .5 + .55 * Math.sin(t / 2300); o.x += (want - o.x) * .06; this.set(o.x); requestAnimationFrame(f); };
    new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(f); } else if (!v) on = false; }).observe(this.el); return this;
  }
}

/* Two words, one each side of the picture. They widen as they arrive and part as the camera passes between them. */
class Split {
  constructor(el) { this.el = el; this.a = +el.dataset.in; this.b = +el.dataset.out; this.w = $$('b', el); this.w.forEach(w => w.style.setProperty('--n', w.textContent.length)); this.t = $('p', el); }
  set(p) {
    const { a, b } = this, i = smooth(a, a + .09, p), o = smooth(b - .07, b, p), v = i * (1 - o); this.el.style.visibility = v < .01 ? 'hidden' : 'visible'; if (v < .01) return; const q = (p - a) / (b - a);
    this.w.forEach((w, j) => { const s = j ? 1 : -1; w.style.fontVariationSettings = `"wdth" ${lerp(75, 125, smooth(0, .55, q)).toFixed(1)},"wght" ${lerp(180, 720, smooth(0, .6, q)).toFixed(0)}`; w.style.transform = calm ? '' : `translateX(${s * (lerp(-7, 0, i) + o * 60)}vw)`; w.style.opacity = i * (1 - o * o); });
    if (this.t) { this.t.style.opacity = v; }
  }
}

/* The hour along the bottom edge: one tick every fifteen minutes, tallest near the sun. Click any hour to go there. */
const Day = {
  a: 5, b: 22.5, h: 5.5, near: -1,
  init() {
    const el = this.el = document.createElement('div'); el.className = 'ruler'; el.innerHTML = '<canvas aria-hidden="true"></canvas><span class="sun" aria-hidden="true"></span><em aria-hidden="true"></em>'; document.body.append(el);
    this.c = $('canvas', el); this.g = this.c.getContext('2d'); this.sun = $('.sun', el); this.lab = $('em', el); [this.r, this.s] = Sun.day();
    this.secs = $$('[data-t0]'); this.measure(); new ResizeObserver(() => { this.measure(); this.size(); this.tick(); }).observe(document.body); addEventListener('load', () => this.measure()); addEventListener('scroll', () => this.tick(), { passive: true });
    el.addEventListener('pointermove', e => { this.near = this.hour(e.clientX); this.draw(); }); el.addEventListener('pointerleave', () => { this.near = -1; this.draw(); }); el.addEventListener('click', e => this.go(this.hour(e.clientX))); this.size(); this.tick();
  },
  hour(x) { const r = this.c.getBoundingClientRect(); return lerp(this.a, this.b, clamp((x - r.left) / r.width)); },
  go(h) { const i = Math.max(0, this.box.findLastIndex(b => b[2] <= h)), b = this.box[i], p = clamp((h - b[2]) / (b[3] - b[2])); const y = b[0] + p * (b[4].dataset.film !== undefined ? b[1] - innerHeight : b[1]); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo(0, y); },
  size() { const d = Math.min(devicePixelRatio || 1, 2); this.c.width = this.c.clientWidth * d; this.c.height = this.c.clientHeight * d; this.d = d; this.draw(); },
  measure() { this.box = this.secs.map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height - (e.dataset.hold !== undefined ? innerHeight : 0), +e.dataset.t0, +e.dataset.t1, e]; }); },
  draw() {
    const { g, c, d } = this, W = c.width / d, H = c.height / d, n = (this.b - this.a) * (W < 600 ? 2 : 4); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = getComputedStyle(this.el).color;
    for (let i = 0; i <= n; i++) { const h = lerp(this.a, this.b, i / n), k = Math.exp(-(((h - this.h) / .75) ** 2)), m = this.near < 0 ? 0 : Math.exp(-(((h - this.near) / .4) ** 2)), up = h > this.r && h < this.s, y = 5 + (Number.isInteger(+h.toFixed(3)) ? 5 : 0) + k * 17 + m * 14; g.globalAlpha = up ? .55 + .45 * Math.max(k, m) : .3; g.fillRect(i / n * (W - 1.5), H - y, 1.5, y); }
  },
  tick() {
    const y = scrollY + innerHeight * .5; let h = this.box[0]?.[2] ?? 5.5, cur = this.box[0];
    for (const b of this.box) { const film = b[4].dataset.film !== undefined; if ((film ? scrollY + 1 : y) >= b[0]) { const p = film ? clamp((scrollY - b[0]) / (b[1] - innerHeight)) : clamp((y - b[0]) / b[1]); h = Math.max(h, lerp(b[2], b[3], p)); cur = b; } }
    if (Math.abs(h - this.h) > .001) { this.h = h; this.draw(); } const x = (h - this.a) / (this.b - this.a), up = Sun.at(h).alt > 0;
    this.el.style.setProperty('--x', x); this.sun.classList.toggle('down', !up); this.lab.textContent = clock(h);
    if (cur && cur[4] !== this.cur) { this.cur = cur[4]; this.paint(); }
  },
  paint() { const d = this.cur?.dataset; if (!d) return; document.body.style.setProperty('--bg', d.bg); document.body.style.setProperty('--fg', d.fg); document.body.classList.toggle('on-photo', d.photo !== undefined); this.el.classList.toggle('off', this.cur.id === 'plan'); requestAnimationFrame(() => this.draw()); setTimeout(() => this.draw(), 650); }
};

function reveals() { if (calm) return; $$('[data-rise]').forEach(e => gsap.from(e, { y: 60, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: e, start: 'top 88%' } })); $$('[data-drift]').forEach(e => gsap.fromTo(e, { yPercent: -(+e.dataset.drift || 9) }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: e.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })); }

/* Headings marked data-sun are fitted to the page width and follow the scroll */
function sunHeads() { $$('[data-sun]').forEach(e => { const t = new SunType(e); if (calm) return; if (e.dataset.sun === 'live') { t.live(e.closest('section') || e); return; } const f = () => { const r = e.getBoundingClientRect(); if (r.bottom > -50 && r.top < innerHeight + 50) t.set(lerp(-.1, 1.1, clamp(1 - (r.top + r.height * .5) / innerHeight))); }; addEventListener('scroll', f, { passive: true }); f(); }); }

/* Ocean sound, made from filtered noise. Off until asked for. */
const Sea = {
  on: false, level: .5,
  toggle() {
    if (!this.x) { const x = this.x = new AudioContext(), n = x.sampleRate * 6, b = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } for (let i = 0; i < 4000; i++) d[n - 4000 + i] = lerp(d[n - 4000 + i], d[i], i / 4000); }
      this.out = x.createGain(); this.out.gain.value = 0; this.out.connect(x.destination);
      for (const [f, rate, sp, amt] of [[420, 1, .09, .5], [1500, 1.4, .13, .22]]) { const s = x.createBufferSource(), lp = x.createBiquadFilter(), g = x.createGain(), o = x.createOscillator(), og = x.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; lp.type = 'lowpass'; lp.frequency.value = f; g.gain.value = amt; o.frequency.value = sp; og.gain.value = amt * .7; o.connect(og).connect(g.gain); s.connect(lp).connect(g).connect(this.out); s.start(); o.start(); } }
    this.on = !this.on; this.x.resume(); this.vol(); return this.on;
  },
  vol(l = this.level) { this.level = l; if (this.x) this.out.gain.setTargetAtTime(this.on ? l : 0, this.x.currentTime, .6); }
};

/* Moving between pages: the sun grows over one page and shrinks away from the next */
function wipe() {
  const w = $('.wipe'); if (!w) return; const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
  const open = () => { w.classList.remove('full'); if (calm) { w.style.clipPath = 'circle(0px at 50% 50%)'; return; } gsap.fromTo(w, { clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 108%)', duration: 1, ease: 'expo.inOut' }); };
  if (store.get('solvane-wipe')) { store.set('solvane-wipe', ''); open(); } else w.classList.remove('full');
  addEventListener('pageshow', e => { if (e.persisted) { w.classList.remove('full'); w.style.clipPath = 'circle(0px at 50% 50%)'; } });
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const h = a.getAttribute('href'), [p, hash] = h.split('#'); if (!/\.html$/.test(p)) return; const here = location.pathname.split('/').pop() || 'index.html'; if (p === here) { if (!hash) { e.preventDefault(); menu(false); lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0); } return; }
    if (calm) return; e.preventDefault(); store.set('solvane-wipe', '1'); gsap.fromTo(w, { clipPath: `circle(0% at ${e.clientX || innerWidth / 2}px ${e.clientY || innerHeight / 2}px)` }, { clipPath: `circle(150% at ${e.clientX || innerWidth / 2}px ${e.clientY || innerHeight / 2}px)`, duration: .7, ease: 'power3.in', onComplete: () => { location.href = h; } }); });
}

/* A small sun follows the mouse and says what a surface does */
function cursor() {
  if (calm || !matchMedia('(hover:hover) and (pointer:fine)').matches) return; const c = document.createElement('div'); c.className = 'cur'; c.innerHTML = '<i></i><span></span>'; document.body.append(c); const t = $('span', c), p = { x: -99, y: -99, a: -99, b: -99 }; let on = false;
  addEventListener('pointermove', e => { p.a = e.clientX; p.b = e.clientY; if (!on) { on = true; p.x = p.a; p.y = p.b; c.classList.add('on'); } const h = e.target.closest?.('[data-cur],a,button,select,input,summary'), l = h?.matches('[data-cur]') ? h.dataset.cur : ''; c.classList.toggle('say', !!l); c.classList.toggle('hot', !!h && !l); if (l) t.textContent = l; }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { on = false; c.classList.remove('on'); });
  gsap.ticker.add(() => { p.x += (p.a - p.x) * .2; p.y += (p.b - p.y) * .2; c.style.transform = `translate(${p.x}px,${p.y}px)`; });
}

/* Pictures lean a little towards the pointer, so a paused page is never quite still */
const lean = { x: 0, y: 0, a: 0, b: 0 };
if (!calm && window.gsap) { addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { lean.a = e.clientX / innerWidth - .5; lean.b = e.clientY / innerHeight - .5; } }, { passive: true }); gsap.ticker.add(() => { const dx = (lean.a - lean.x) * .05, dy = (lean.b - lean.y) * .05; if (Math.abs(dx) + Math.abs(dy) < .0002) return; lean.x += dx; lean.y += dy; document.documentElement.style.setProperty('--mx', lean.x.toFixed(4)); document.documentElement.style.setProperty('--my', lean.y.toFixed(4)); }); }

/* Visit: a sentence you finish, under a sun you drag */
function visit(el, chosen) {
  const free = SOLVANE.houses.filter(h => h.status !== 'Sold');
  el.innerHTML = `<h2 class="big-h" data-sun><span class="l">Come at the hour</span><span class="l">you would live in it</span></h2>
    <div class="dial" data-cur="Drag the sun"><svg viewBox="0 0 1000 400" role="slider" tabindex="0" aria-label="Visit time" aria-valuemin="6" aria-valuemax="20"><path class="arc" d="M60 370A440 330 0 0 1 940 370"/><path class="gone"/><line x1="0" y1="370" x2="1000" y2="370"/><circle class="halo" r="56"/><circle class="orb" r="30"/></svg><output></output><p class="hint" aria-live="polite"></p></div>
    <form novalidate><p class="sentence">Show me <label><span class="vh">House</span><select id="v-house">${free.map(h => `<option value="${h.n}"${h.n === chosen ? ' selected' : ''}>house ${h.n}</option>`).join('')}</select></label> on <label><span class="vh">Date</span><input id="v-date" type="date" required></label> at <b class="at"></b>. I am <label><span class="vh">Your name</span><input id="v-name" autocomplete="name" placeholder="your name" required></label> and you can reach me at <label><span class="vh">Email</span><input id="v-mail" type="email" autocomplete="email" placeholder="your email" required></label>.</p>
    <div class="send"><button class="btn huge">Request this visit</button><p class="err" role="alert"></p><p class="fine">Concept site: the form checks your entries but sends nothing.</p></div></form>`;
  let h = 17.5; const svg = $('svg', el), orb = $('.orb', el), halo = $('.halo', el), out = $('output', el), gone = $('.gone', el), hint = $('.hint', el), at = $('.at', el);
  const say = h => h < 8 ? 'Kitchen and bedroom are in full sun, and the grass is still wet.' : h < 11 ? 'The fog lifts and the whole coast comes into view.' : h < 14.5 ? 'The brightest hours. Best for seeing materials and views.' : h < 17 ? 'Sun reaches the study floor and the terrace warms up.' : h < 19 ? 'Long shadows over the meadow.' : 'Stay for sunset. We will light the fire on the terrace.';
  const set = v => { h = clamp(Math.round(v * 4) / 4, 6, 20); const a = Math.PI * (1 - (h - 6) / 14), x = 500 + 440 * Math.cos(a), y = 370 - 330 * Math.sin(a); for (const o of [orb, halo]) { o.setAttribute('cx', x); o.setAttribute('cy', y); } gone.setAttribute('d', `M60 370A440 330 0 0 1 ${x} ${y}`); out.innerHTML = digits(h); at.textContent = clock(h); hint.textContent = say(h); svg.setAttribute('aria-valuenow', h); svg.setAttribute('aria-valuetext', clock(h)); };
  const drag = e => { const b = svg.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * 1000 - 500) / 440, y = (370 - (e.clientY - b.top) / b.height * 400) / 330; set(6 + 14 * (1 - clamp(Math.atan2(Math.max(0, y), x) / Math.PI))); };
  let on = 0; svg.addEventListener('pointerdown', e => { on = 1; svg.setPointerCapture(e.pointerId); drag(e); }); svg.addEventListener('pointermove', e => on && drag(e)); ['pointerup', 'pointercancel'].forEach(k => svg.addEventListener(k, () => on = 0));
  svg.addEventListener('keydown', e => { const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key]; if (d) { e.preventDefault(); set(h + d); } }); set(h);
  const f = $('form', el), err = $('.err', el), date = $('#v-date', el), now = new Date(); date.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  f.addEventListener('submit', e => {
    e.preventDefault(); const bad = $$('input', f).find(i => !i.checkValidity()); $$('input', f).forEach(i => i.removeAttribute('aria-invalid'));
    if (bad) { bad.setAttribute('aria-invalid', 'true'); err.textContent = { 'v-date': 'Pick a date from today onwards.', 'v-name': 'Add your name so we know who to expect.', 'v-mail': 'Add a full email address, such as name@example.com.' }[bad.id]; bad.focus(); return; }
    const d = new Date(date.value + 'T12:00'), done = document.createElement('div'); done.className = 'done'; done.tabIndex = -1;
    const t = document.createElement('p'), p = document.createElement('p'); t.className = 'sentence'; t.textContent = `House ${$('#v-house', el).value}, ${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${clock(h)}.`; p.textContent = 'On a live site the sales team would confirm by email. This concept has sent nothing.';
    done.append(t, p); f.replaceWith(done); done.focus();
  });
}

let menu = () => { };
function shell() {
  const here = location.pathname.split('/').pop() || 'index.html', L = [['index.html', 'The day', 'terrace'], ['houses.html', 'Houses', 'house-cliff-s'], ['place.html', 'Place', 'cypress-s'], ['#visit', 'Visit', 'bath-a-s']];
  const top = $('header.top'); top.innerHTML = `<a class="mark" href="index.html" aria-label="Solvane, home"><i></i>Solvane</a><div><button type="button" class="chip snd" aria-pressed="false">Sound</button><a class="chip sunny" href="#visit">Visit</a><button type="button" class="chip mn" aria-expanded="false" aria-controls="menu">Menu</button></div>`;
  const m = document.createElement('nav'); m.id = 'menu'; m.setAttribute('aria-label', 'Main'); m.inert = true; m.innerHTML = `<div class="pics" aria-hidden="true">${L.map(l => `<img src="assets/img/${l[2]}.webp" alt="" loading="lazy">`).join('')}</div><ul>${L.map(([h, t]) => `<li><a href="${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul><p>Twelve houses on the Mendocino coast, California</p>`; document.body.append(m);
  const mb = $('.mn', top), sb = $('.snd', top); let open = false;
  menu = v => { if (v === open) return; open = v; m.inert = !v; mb.setAttribute('aria-expanded', v); mb.textContent = v ? 'Close' : 'Menu'; document.body.classList.toggle('menu-on', v); v ? lenis?.stop() : lenis?.start(); const b = mb.getBoundingClientRect(), at = `${b.left + b.width / 2}px ${b.top + b.height / 2}px`; if (calm) { m.style.clipPath = v ? 'none' : `circle(0px at ${at})`; return; } gsap.to(m, { clipPath: `circle(${v ? 150 : 0}% at ${at})`, duration: v ? .95 : .7, ease: 'expo.inOut', overwrite: true }); if (v) gsap.fromTo($$('li a', m), { yPercent: 105 }, { yPercent: 0, duration: 1, stagger: .07, delay: .3, ease: 'expo.out' }); };
  gsap.set(m, { clipPath: 'circle(0% at 100% 0%)' }); mb.onclick = () => menu(!open); addEventListener('keydown', e => { if (e.key === 'Escape' && open) { menu(false); mb.focus(); } }); m.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) menu(false); });
  $$('li a', m).forEach((a, i) => { const f = () => $$('.pics img', m).forEach((p, j) => p.classList.toggle('on', i === j)); a.addEventListener('pointerenter', f); a.addEventListener('focus', f); }); $('.pics img', m).classList.add('on');
  sb.onclick = () => { const v = Sea.toggle(); sb.setAttribute('aria-pressed', v); sb.textContent = v ? 'Sound on' : 'Sound'; };
  let last = 0; const bar = () => { const y = scrollY; if (y < 80) top.classList.remove('away'); else if (Math.abs(y - last) > 6) top.classList.toggle('away', y > last); if (Math.abs(y - last) > 6) last = y; top.classList.toggle('start', y < innerHeight * .5); }; addEventListener('scroll', bar, { passive: true }); bar();
  $('footer').innerHTML = `<div class="foot-in"><p>Twelve houses on the Mendocino coast, California.<br><a href="mailto:hello@solvane.example">hello@solvane.example</a></p><nav aria-label="Footer"><a href="index.html">The day</a><a href="houses.html">Houses</a><a href="place.html">Place</a><a href="#visit">Visit</a></nav><p class="fine">Solvane is a fictional development, made as a design concept. Prices and availability are samples, and all photographs and film were generated with Google Flow.</p></div><div class="cast" aria-hidden="true"><span class="l">Solvane</span></div>`;
  new SunType($('footer .cast'), { thin: [90, 420], spread: .3 }).live($('footer')); wipe(); cursor();
}
