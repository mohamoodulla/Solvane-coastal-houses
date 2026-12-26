/* The house as a real-time model. It is built from the same floor plan data as the listing, and lit from the true sun position.
   Drag the sun along its path to change the hour. Drag anywhere else to turn the model. */
class Model {
  constructor(el, type = 'long') {
    this.el = el; this.h = 16.4; this.season = 'June'; this.v = { az: 0, el: 0, lift: 0, zoom: 1 }; this.turn = { a: 0, e: 0 }; this.free = false;
    el.innerHTML = `<canvas role="img" aria-label="Three dimensional model of the house, lit by the sun at the chosen hour" data-cur="Drag"></canvas>
      <div class="m-ui"><div class="m-now"><output></output><p aria-live="off"></p></div><input type="range" min="5" max="21.5" step=".05" aria-label="Time of day">
      <div class="m-set"><div class="seg m-type" role="group" aria-label="House type">${Object.entries(SOLVANE.types).map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === type}">${t.name}</button>`).join('')}</div><div class="seg m-season" role="group" aria-label="Season">${['June', 'March', 'December'].map((s, i) => `<button type="button" aria-pressed="${!i}">${s}</button>`).join('')}</div></div></div>`;
    this.c = $('canvas', el); this.out = $('output', el); this.note = $('.m-now p', el); this.r = $('input', el); this.k = type;
    this.r.addEventListener('input', () => { this.hold(); this.set(+this.r.value); });
    $$('.m-type button', el).forEach(b => b.onclick = () => { $$('.m-type button', el).forEach(o => o.setAttribute('aria-pressed', o === b)); this.build(b.dataset.k, true); });
    $$('.m-season button', el).forEach((b, i) => b.onclick = () => { $$('.m-season button', el).forEach(o => o.setAttribute('aria-pressed', o === b)); this.season = Object.keys(Sun.season)[i]; this.path(); this.set(this.h); });
    this.d = SOLVANE.plans[type]; const near = new IntersectionObserver(e => { if (e[0].isIntersecting) { near.disconnect(); this.init(); } }, { rootMargin: '150%' }); near.observe(el);
    new IntersectionObserver(e => { this.vis = e[0].isIntersecting; if (this.vis) this.loop(); }).observe(el); this.set(this.h);
  }
  hold() { this.free = true; this.tw?.kill(); }
  init() {
    try {
      const T = THREE, R = this.R = new T.WebGLRenderer({ canvas: this.c, antialias: true, alpha: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setClearColor(0, 0);
      this.S = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, 1, 400);
      this.sky = new T.HemisphereLight('#e6edff', '#c9b69a', 1.7); this.sunL = new T.DirectionalLight('#fff', 3.4); const s = this.sunL.shadow; this.sunL.castShadow = true; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 140 }); s.bias = -.0006; s.normalBias = .05; this.S.add(this.sky, this.sunL, this.sunL.target);
      const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .95, ...o }); this.M = { wall: mat('#f6f1e8'), floor: mat('#e6d6bd'), deck: mat('#cdb492'), roof: mat('#e9ddc9'), soft: mat('#f7f2ea'), dark: mat('#5b6b62'), bronze: mat('#4b3a2e'), glass: new T.MeshStandardMaterial({ color: '#cfe4f2', transparent: true, opacity: .22, roughness: .1, depthWrite: false }), tree: mat('#8fa38b'), trunk: mat('#a58a70'), water: mat('#2f4f5d', { roughness: .2 }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
      this.lay = ['#efe6d6', '#e8dcc7', '#e2d2b8', '#dac7a9', '#d2bb99'].map(c => mat(c)); this.lamps = [0, 1, 2].map(() => { const l = new T.PointLight('#ffb45e', 0, 16, 1.6); this.S.add(l); return l; });
      const orb = this.orb = new T.Mesh(new T.SphereGeometry(1.15, 32, 20), new T.MeshBasicMaterial({ color: '#ffc426' })), gc = document.createElement('canvas'); gc.width = gc.height = 128; const g = gc.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,90,.75)'); q.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
      const glow = this.glow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(gc), depthWrite: false, transparent: true })); glow.scale.set(9, 9, 1); orb.add(glow); this.S.add(orb);
      this.build(this.k); this.path(); this.size(); new ResizeObserver(() => this.size()).observe(this.c); this.drag(); this.set(this.h); this.el.classList.add('gl');
    } catch (e) { console.warn('3D model unavailable', e); this.el.classList.add('flat'); }
  }
  box(p, m, x, y, z, w, h, d, cast = true) { const o = new THREE.Mesh(this.cube ??= new THREE.BoxGeometry(1, 1, 1), m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; }
  build(k, spin) {
    this.k = k; const d = this.d = SOLVANE.plans[k]; if (!this.R) { this.set(this.h); return; } const T = THREE; if (this.G) this.S.remove(this.G); const G = this.G = new T.Group(), { M } = this, W = d.w, D = d.h, X = v => v - W / 2, Z = v => v - D / 2, H = 3; this.S.add(G);
    /* card contours under the house, stepping down to the ocean */
    let rnd = 7; const R = () => (rnd = rnd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) { const s = new T.Shape(), rx = W / 2 + 6.5 + i * 2.1, rz = D / 2 + 6.5 + i * 1.7, ph = R() * 6; for (let a = 0; a <= 90; a++) { const t = a / 90 * Math.PI * 2, n = 1 + .05 * Math.sin(3 * t + ph) + .035 * Math.sin(5 * t + ph * 2) + .015 * Math.sin(11 * t + ph), c = Math.cos(t), q = Math.sin(t), sx = Math.sign(c) * Math.abs(c) ** .78 * rx * n, sy = Math.sign(q) * Math.abs(q) ** .78 * rz * n; s[a ? 'lineTo' : 'moveTo'](sx, sy + i * 1.1); }
      const g = new T.ExtrudeGeometry(s, { depth: .62, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 4 }), m = new T.Mesh(g, this.lay[i]); m.rotation.x = -Math.PI / 2; m.position.y = -.85 - i * .72; m.castShadow = m.receiveShadow = true; G.add(m); }
    /* floors and furniture */
    this.box(G, M.deck, 0, -.09, -D / 2 - 1.7, W * .8, .16, 3.4); for (const [n, x, y, w, h, o] of d.rooms) { if (o) { this.box(G, M.deck, X(x + w / 2), -.1, Z(y + h / 2), w, .14, h); this.box(G, M.water, X(x + w * .3), -.02, Z(y + h * .6), w * .34, .06, h * .6); this.tree(G, X(x + w * .74), 0, Z(y + h * .3), .8); continue; } this.box(G, M.floor, X(x + w / 2), -.09, Z(y + h / 2), w, .18, h); this.furnish(G, n, X(x + w / 2), Z(y + h / 2), w, h); }
    this.walls(G, d, X, Z, H);
    /* roof: the visible one lifts, an unseen one stays and keeps casting its shadow */
    const o = 1.1, s = new T.Shape(); [[-o, -o * 1.6], [W + o, -o * 1.6], [W + o, D + o], [-o, D + o]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](X(p[0]), -Z(p[1]))); const hole = (x, y, w, h) => { const q = new T.Path(); [[x, y], [x, y + h], [x + w, y + h], [x + w, y]].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](X(p[0]), -Z(p[1]))); s.holes.push(q); };
    for (const [, x, y, w, h] of d.sky) hole(x, y, w, h); const op = d.rooms.find(r => r[5]); if (op) { const [, x, y, w, h] = op; if (y + h >= D) { s.holes.length = 0; const s2 = [[-o, -o * 1.6], [W + o, -o * 1.6], [W + o, D + o], [x + w, D + o], [x + w, y], [x, y], [x, D + o], [-o, D + o]]; s.curves.length = 0; s2.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](X(p[0]), -Z(p[1]))); } else hole(x, y, w, h); }
    const rg = new T.ExtrudeGeometry(s, { depth: .28, bevelEnabled: false }), mk = m => { const r = new T.Mesh(rg, m); r.rotation.x = -Math.PI / 2; r.position.y = H; G.add(r); return r; }; this.roof = mk(M.roof); this.roof.receiveShadow = true; mk(M.ghost).castShadow = true;
    /* a boardwalk and a few cypress */
    if (k !== 'court') for (let i = 0; i < 11; i++) this.box(G, M.deck, X(k === 'long' ? 12 : 14), -.16, D / 2 + .6 + i * .52, 1.7, .1, .4); for (const [x, z, s] of [[-W / 2 - 3.4, D / 2 + 2.4, 1.15], [W / 2 + 3.6, D / 2 + 3, 1.35], [W / 2 + 4.6, -1, .9], [-W / 2 - 4.4, -2.4, .8]]) this.tree(G, x, -.2, z, s);
    const L = d.rooms.filter(r => !r[5]).sort((a, b) => b[3] * b[4] - a[3] * a[4]); this.lamps.forEach((l, i) => { const [, x, y, w, h] = L[i]; l.position.set(X(x + w / 2), 2, Z(y + h / 2)); }); this.path();
    if (spin && !calm) { G.scale.setScalar(.6); G.rotation.y = -1.1; gsap.to(G.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'expo.out', onUpdate: () => this.dirty = 1 }); gsap.to(G.rotation, { y: 0, duration: 1.4, ease: 'expo.out' }); } this.set(this.h);
  }
  tree(G, x, y, z, s) { const T = THREE; this.box(G, this.M.trunk, x, y + s, z, .22 * s, 2.2 * s, .22 * s); const g = this.leaf ??= new T.IcosahedronGeometry(1, 1); for (const [a, b, c, r] of [[0, 2.6, 0, 1.25], [.9, 2.2, .3, .85], [-.8, 2.3, -.4, .95], [.2, 2.2, -.9, .7]]) { const m = new T.Mesh(g, this.M.tree); m.position.set(x + a * s, y + b * s, z + c * s); m.scale.set(r * s, r * s * .62, r * s); m.castShadow = m.receiveShadow = true; G.add(m); } }
  furnish(G, n, x, z, w, d) {
    const { M } = this, b = (m, dx, y, dz, a, h, c) => this.box(G, m, x + dx, y + h / 2, z + dz, a, h, c);
    if (/Living/.test(n)) { b(M.soft, -w * .22, 0, d * .08, 3.2, .42, 1); b(M.soft, -w * .22, .4, d * .08 + .4, 3.2, .4, .25); b(M.deck, -w * .22, 0, d * .08 - 1.5, 1.4, .35, .8); b(M.bronze, w * .3, 0, d * .22, .9, 2.6, .9); b(M.soft, w * .08, 0, -d * .14, .9, .42, .9); }
    else if (/Bedroom/.test(n)) { b(M.deck, 0, 0, d * .1, 2.6, .28, 2.5); b(M.soft, 0, .28, d * .1, 2.1, .26, 2.1); b(M.deck, 0, 0, d * .1 + 1.3, 2.8, 1, .12); }
    else if (/Guest/.test(n)) { b(M.deck, 0, 0, 0, 1.6, .28, 2.1); b(M.soft, 0, .28, 0, 1.4, .22, 1.9); }
    else if (/Kitchen/.test(n)) { b(M.dark, 0, 0, 0, Math.min(3.2, w * .5), .92, 1.1); b(M.deck, 0, 0, d / 2 - .55, w * .7, .92, .6); }
    else if (/Study/.test(n)) { b(M.deck, 0, 0, -d / 2 + .7, w * .7, .74, .7); b(M.deck, 0, 0, d / 2 - .35, w * .75, 2.2, .3); b(M.bronze, w * .2, 0, .3, .8, .45, .8); }
    else if (/Bath/.test(n)) { b(M.soft, 0, 0, -d * .12, 1.9, .55, .95); b(M.deck, -w * .28, 0, d * .3, 1.4, .8, .5); }
    else if (/Stair/.test(n)) for (let i = 0; i < 7; i++) b(M.deck, 0, 0, d * .28 - i * .42, 1.3, .2 + i * .34, .42);
  }
  /* every room edge becomes wall, cut by windows, with doors between neighbouring rooms */
  walls(G, d, X, Z, H) {
    const E = {}, key = (a, v) => a + v.toFixed(2), put = (k, a, b, r) => (E[k] ??= []).push([a, b, r]); for (const [n, x, y, w, h, o] of d.rooms) if (!o) { put(key('h', y), x, x + w, n); put(key('h', y + h), x, x + w, n); put(key('v', x), y, y + h, n); put(key('v', x + w), y, y + h, n); }
    for (const k in E) {
      const hor = k[0] === 'h', at = +k.slice(1), win = d.windows.filter(w => hor ? w[2] === w[4] && Math.abs(w[2] - at) < .02 : w[1] === w[3] && Math.abs(w[1] - at) < .02).map(w => (hor ? [w[1], w[3]] : [w[2], w[4]]).sort((a, b) => a - b)), door = []; const e = E[k];
      for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) { const a = Math.max(e[i][0], e[j][0]), b = Math.min(e[i][1], e[j][1]), m = (a + b) / 2; if (b - a > 1.7) door.push([m - .5, m + .5]); }
      const cuts = [...new Set([...e.flatMap(q => [q[0], q[1]]), ...win.flat(), ...door.flat()].map(v => +v.toFixed(3)))].sort((a, b) => a - b), put2 = (a, b, y0, y1, m, t, cast = true) => { const l = b - a, c = (a + b) / 2, y = (y0 + y1) / 2; hor ? this.box(G, m, X(c), y, Z(at), l, y1 - y0, t, cast) : this.box(G, m, X(at), y, Z(c), t, y1 - y0, l, cast); };
      for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, n = e.filter(q => q[0] < m && q[1] > m).length; if (!n) continue; const t = n === 1 ? .26 : .14, x0 = a - (e.some(q => Math.abs(q[0] - a) < .01) ? t / 2 : 0), x1 = b + (e.some(q => Math.abs(q[1] - b) < .01) ? t / 2 : 0);
        if (win.some(w => w[0] <= m && w[1] >= m)) { put2(a, b, 0, .15, this.M.wall, t); put2(a, b, 2.7, H, this.M.wall, t); put2(a, b, .15, 2.7, this.M.glass, .04, false); const q = Math.max(1, Math.round((b - a) / 1.6)); for (let j = 0; j <= q; j++) { const c = a + (b - a) * j / q; put2(c - .035, c + .035, .15, 2.7, this.M.bronze, .1); } } else if (door.some(w => w[0] <= m && w[1] >= m)) put2(a, b, 2.2, H, this.M.wall, t); else put2(x0, x1, 0, H, this.M.wall, t); }
    }
  }
  dir(h) { const s = Sun.at(h, this.season), c = Math.cos(s.alt); return [s.north * c, Math.sin(s.alt), s.east * c, s.alt]; }
  path() { if (!this.R) return; const T = THREE, [a, b] = Sun.day(this.season), r = this.rad = Math.max(this.d.w * .5 + 5.5, 15), P = []; for (let i = 0; i <= 60; i++) { const v = this.dir(a + (b - a) * i / 60); P.push(new T.Vector3(v[0] * r, v[1] * r * .85, v[2] * r)); } if (this.arc) { this.S.remove(this.arc); this.arc.geometry.dispose(); } this.arc = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 120, .045, 6), this.am ??= new T.MeshBasicMaterial({ color: '#141c33', transparent: true, opacity: .55 })); this.S.add(this.arc); this.P = P; this.pr = [a, b]; this.dirty = 1; }
  set(h) {
    this.h = clamp(h, 5, 21.5); this.r.value = this.h; this.r.setAttribute('aria-valuetext', clock(this.h)); this.out.innerHTML = digits(this.h); const [r, s] = Sun.day(this.season), l = Light.lit(this.d, this.h, this.season);
    this.note.textContent = this.h < r ? `Sunrise is at ${clock(r)}.` : this.h > s ? `The sun set at ${clock(s)}.` : l.length ? `Sun on the floor: ${l.slice(0, 3).join(', ').toLowerCase()}.` : this.dir(this.h)[3] > .7 ? 'High sun. The roof keeps the rooms in shade.' : 'The sun is behind the walls right now.';
    this.tone(); if (!this.R) return; const v = this.dir(this.h), up = smooth(-.03, .14, v[3]), low = 1 - smooth(.05, .6, v[3]), R = this.rad;
    this.orb.position.set(v[0] * R, v[1] * R * .85, v[2] * R); this.orb.visible = v[3] > -.06; this.orb.material.color.set('#ffc426').lerp(new THREE.Color('#ff6a2b'), low); this.sunL.position.set(v[0] * 60, Math.max(v[1], .03) * 60, v[2] * 60); this.sunL.intensity = 2.9 * up; this.sunL.color.set('#ffe3a3').lerp(new THREE.Color('#ff9a4d'), low); this.sky.intensity = lerp(.35, 1.7, smooth(-.12, .3, v[3])); this.sky.color.set('#4a5fae').lerp(new THREE.Color('#dfeaff'), smooth(-.1, .2, v[3])); const n = 1 - smooth(-.05, .12, v[3]); this.lamps.forEach(q => q.intensity = 60 * n); this.dirty = 1;
  }
  /* the page takes the colour of the hour */
  tone() {
    const K = [[5, '#26305f'], [5.9, '#e79f9a'], [7.4, '#f7c9a8'], [9.5, '#a9d0f5'], [15.5, '#a9d0f5'], [18, '#f3c552'], [19.8, '#f08a4b'], [20.8, '#8d3f52'], [21.4, '#131a3d']], h = this.h; let i = K.findIndex(k => k[0] >= h); if (i < 1) i = i < 0 ? K.length - 1 : 1; const a = K[i - 1], b = K[i], t = clamp((h - a[0]) / (b[0] - a[0])), n = s => [1, 3, 5].map(o => parseInt(s.slice(o, o + 2), 16)), A = n(a[1]), B = n(b[1]), c = A.map((v, j) => Math.round(lerp(v, B[j], t))), dark = c[0] * .3 + c[1] * .59 + c[2] * .11 < 118, bg = `rgb(${c})`, fg = dark ? '#ffffff' : '#141c33';
    const s = this.el.closest('section'); s.style.setProperty('--mb', bg); this.el.style.color = fg; s.dataset.bg = bg; s.dataset.fg = fg; if (Day.cur === s) { document.body.style.setProperty('--bg', bg); document.body.style.setProperty('--fg', fg); } if (this.am) { this.am.color.set(fg); }
  }
  size() { if (!this.R) return; const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return; this.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = 1; }
  view(v) { Object.assign(this.v, v); this.dirty = 1; }
  shoot() { const { cam, v, turn } = this, a = v.az + turn.a, e = clamp(v.el + turn.e, .06, 1.45), need = (this.rad * 2 + 7) / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.min(cam.aspect, 1.6), r = need * (cam.aspect < 1 ? 1.16 : 1.42) * v.zoom; cam.position.set(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r + 1, Math.cos(a) * Math.cos(e) * r); cam.lookAt(0, cam.aspect < 1 ? 1 : 3.4, 0); this.roof.position.y = 3 + v.lift * 26; this.roof.rotation.z = v.lift * .1; this.roof.visible = v.lift < .98; this.R.render(this.S, cam); }
  loop() { if (this.run) return; this.run = true; const f = t => { if (!this.vis) { this.run = false; return; } if (this.R) { if (!calm && !this.on) { this.turn.sway = Math.sin(t / 4200) * .05; } if (this.dirty || !calm) { const k = this.turn.a; this.turn.a += this.turn.sway || 0; this.shoot(); this.turn.a = k; this.dirty = 0; } } requestAnimationFrame(f); }; requestAnimationFrame(f); }
  drag() {
    const c = this.c, at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b.width, b.height]; }, scr = (p, w, h) => { const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }; let mode = '', px = 0, py = 0;
    const near = e => { const [x, y, w, h] = at(e), q = scr(this.orb.position, w, h); return this.orb.visible && Math.hypot(q[0] - x, q[1] - y) < (e.pointerType === 'mouse' ? 46 : 60); };
    c.addEventListener('pointerdown', e => { mode = near(e) ? 'sun' : 'turn'; this.on = 1; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); if (mode === 'sun') this.hold(); });
    c.addEventListener('pointermove', e => { if (!mode) { c.dataset.cur = near(e) ? 'Move the sun' : 'Turn'; return; } if (mode === 'turn') { this.turn.a -= (e.clientX - px) * .006; if (e.pointerType === 'mouse') this.turn.e = clamp(this.turn.e + (e.clientY - py) * .004, -.7, .8); px = e.clientX; py = e.clientY; this.dirty = 1; return; } const [x, y, w, h] = at(e); let b = 1e9, bi = 0; const N = this.P.length - 1; this.P.forEach((p, i) => { const q = scr(p, w, h), d = Math.hypot(q[0] - x, q[1] - y) + Math.abs(i / N - (this.h - this.pr[0]) / (this.pr[1] - this.pr[0])) * 60; if (d < b) { b = d; bi = i; } }); const want = lerp(this.pr[0], this.pr[1], bi / N); this.set(this.h + (want - this.h) * .5); });
    for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { mode = ''; this.on = 0; });
  }
}
