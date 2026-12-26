shell(); visit($('#visit'));
const narrow = innerWidth / innerHeight < .8, room = id => SOLVANE.rooms.find(r => r.id === id);

/* Opening: a sun climbs while the night hours count up, then grows until the page is inside it */
{ const L = $('.load'), n = $('b', L); const seen = (() => { try { const v = sessionStorage.getItem('solvane-seen'); sessionStorage.setItem('solvane-seen', '1'); return v; } catch { return null; } })();
  const hero = () => { if (calm || scrollY > 50) return; gsap.from('.word .l', { yPercent: 116, duration: 1.9, ease: 'expo.out' }); gsap.from('.still,.front', { scale: 1.12, duration: 2.6, ease: 'expo.out' }); gsap.from('.hero-copy > *', { y: 40, autoAlpha: 0, duration: 1.3, stagger: .12, delay: .5, ease: 'expo.out' }); gsap.from('header.top', { yPercent: -120, duration: 1.2, delay: .8, ease: 'expo.out', clearProps: 'transform' }); };
  if (calm || seen || scrollY > 50) { L.remove(); hero(); } else { lenis?.stop(); const o = { h: 0 }, img = $('.still img'), ready = Promise.race([img.decode?.().catch(() => { }), new Promise(r => setTimeout(r, 3500))]);
    gsap.to('.load i', { yPercent: -260, duration: 1.7, ease: 'power2.inOut' }); gsap.to(o, { h: 5.1, duration: 1.7, ease: 'power2.inOut', onUpdate: () => n.textContent = clock(o.h), onComplete: async () => { await ready; gsap.to(n, { autoAlpha: 0, duration: .3 }); gsap.to('.load i', { scale: 60, duration: .8, ease: 'expo.in', onComplete: () => { hero(); lenis?.start(); gsap.to(L, { autoAlpha: 0, duration: .5, onComplete: () => L.remove() }); } }); } }); } }

const wordType = new SunType($('.word'), { thin: [100, 420], spread: .34, x: .5 }).live($('#arrive .stage'));

/* The question, set as wide as the page, with a window cut into it */
const ask = $('.ask'), LN = narrow ? ['When do', 'you want', 'the @', 'sun in', 'the kitchen?'] : ['When do you', 'want the @ sun', 'in the kitchen?'];
ask.setAttribute('aria-label', 'When do you want the sun in the kitchen?'); ask.innerHTML = LN.map(t => `<span class="l">${t.replace('@', '<i class="slot"></i>')}</span>`).join(''); const askType = new SunType(ask, { x: -.3 }), slot = $('.slot', ask);

const rooms = [['#kitchen', 'kitchen'], ['#study', 'study']].map(([s, id]) => { const el = $(s), r = room(id); return { el, r, id, light: new Room($('.stage', el), r), time: $('time', el), view: $('.view', el), tell: $('.tell', el), disc: $('.disc', el) }; });

const behind = new SunType($('.behind'), { x: 0 }), model = new Model($('#model')); model.set(11.6);
const strips = new Strips($('#materials .stage')); Day.init(); reveals(); sunHeads();

/* Map */
const land = $('#headland'), map = $('.map', land), pick = $('.pick', land); let choose;
{
  const H = SOLVANE.houses, num = $('.num', pick), info = $('.info', pick), seg = $('.seg', pick); let cur = 6, zoom = 1, filter = 'any';
  H.forEach((h, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin' + (h.status === 'Sold' ? ' sold' : ''); b.style.left = h.x + '%'; b.style.top = h.y + '%'; b.style.setProperty('--i', i); b.innerHTML = `<span>${h.n}</span>`; b.setAttribute('aria-label', `House ${h.n}, ${h.status}`); b.onclick = () => go(i, 1.7); map.append(b); });
  const ok = h => filter === 'any' || SOLVANE.types[h.type].light === filter;
  seg.innerHTML = [['any', narrow ? 'All' : 'All houses'], ...Object.entries(narrow ? { morning: 'Morning', all: 'All day', evening: 'Evening' } : SOLVANE.lightNames)].map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'any'}">${t}</button>`).join('');
  $$('button', seg).forEach(b => b.onclick = () => { filter = b.dataset.k; $$('button', seg).forEach(o => o.setAttribute('aria-pressed', o === b)); go(ok(H[cur]) ? cur : H.findIndex(ok), 1); });
  const place = () => { const W = innerWidth, Q = land.querySelector('.stage').clientHeight, w = map.offsetWidth, h = map.offsetHeight, p = H[cur], z = zoom, x0 = (W - w) / 2, y0 = (Q - h) / 2, tx = W * (W > 900 ? .62 : .5), ty = Q * (W > 900 ? .46 : .34); const x = z === 1 && W > 900 ? 0 : clamp(tx - p.x / 100 * w * z - x0, W - w * z - x0, -x0), y = z === 1 && W > 900 ? 0 : clamp(ty - p.y / 100 * h * z - y0, Q - h * z - y0, -y0); map.style.setProperty('--px', x + 'px'); map.style.setProperty('--py', y + 'px'); map.style.setProperty('--z', z); };
  function go(i, z = zoom) {
    const same = i === cur, d = i > cur ? 1 : -1; cur = i; zoom = z; const h = H[i], t = SOLVANE.types[h.type]; $$('.pin', map).forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.toggle('dim', !ok(H[j])); });
    const old = $('span:last-child', num), s = document.createElement('span'); s.textContent = h.n; num.append(s); if (old) { if (same || calm) old.remove(); else { gsap.to(old, { yPercent: -100 * d, duration: .8, ease: 'expo.out', onComplete: () => old.remove() }); gsap.from(s, { yPercent: 100 * d, duration: .8, ease: 'expo.out' }); } }
    info.innerHTML = `<h2>${t.name}</h2><p>${t.beds} bedrooms, ${t.sqft.toLocaleString('en-US')} sq ft. ${SOLVANE.lightNames[t.light]}, best around ${t.best}.</p><p class="price">${h.status === 'Sold' ? 'Sold' : `${usd(h.price)}<small>${h.status}</small>`}</p><div class="row"><a class="btn" href="house.html#house-${h.n}">Open house ${h.n}</a><button type="button" aria-label="Previous house">&larr;</button><button type="button" aria-label="Next house">&rarr;</button></div>`;
    const step = k => { let j = cur; do j = (j + k + H.length) % H.length; while (!ok(H[j])); go(j, 1.7); $$('.row button', info)[k < 0 ? 0 : 1].focus({ preventScroll: true }); }, [a, b] = $$('.row button', info); a.onclick = () => step(-1); b.onclick = () => step(1); place();
  }
  go(6, 1); addEventListener('resize', place); choose = () => { if (zoom !== 1) go(cur, 1); };
}

/* Films */
const films = [['#arrive', [[1, 96]]], ['#inside', [[2, 96]]], ['#headland', [[5, 96]]], ['#evening', [[3, 96], [4, 64]]]].map(([s, clips]) => { const el = $(s); return { el, id: el.id, f: new Film($('canvas', el), clips), frame: $('.frame', el), stage: $('.stage', el), splits: $$('.split', el).map(e => new Split(e)) }; });
/* data-hold: the last screen of the section stays put while the next one opens over it */
const run = el => el.offsetHeight - innerHeight * (el.dataset.hold !== undefined ? 2 : 1), prog = el => -el.getBoundingClientRect().top / run(el), span = el => innerHeight / run(el);
/* three ways to open: a door, the sun, the horizon */
const doors = {
  door: t => `inset(0 ${(1 - t) * 50}%)`,
  sun: t => `circle(${t * 78}vmax at 50% ${lerp(100, 50, t)}%)`,
  horizon: t => `inset(${(1 - t) * 50}% 0)`
};
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const over = $('.over'), word = $('.word .l'), copy = $('.hero-copy');

function frame() {
  for (const { el, id, f, frame: fr, stage, splits } of films) {
    const p = prog(el); if (p > -1.4 && p < 1.6) f.load(); if (p < -.4 || p > 1.6) continue; const k = span(el);
    if (el.dataset.open) { const t = ease(clamp(p / (k * .92))); stage.style.visibility = p <= 0 ? 'hidden' : 'visible'; stage.style.clipPath = t >= 1 ? 'none' : doors[el.dataset.open](t); fr.style.setProperty('--fs', 1 + (1 - t) * .25); }
    if (id === 'arrive') {
      const q = clamp(p), s = smooth(.8, .99, q); f.set(Math.max(0, (Math.min(q, .84) / .84 - .03) / .97)); f.c.style.opacity = q > .022 ? 1 : 0; over.style.opacity = 1 - smooth(.018, .042, q); word.style.translate = `0 ${-q * 700}%`; copy.style.opacity = 1 - smooth(.03, .12, q); copy.style.visibility = q > .12 ? 'hidden' : 'visible';
      stage.style.backgroundColor = s > 0 ? '#f5b8a0' : ''; stage.classList.toggle('plain', s > 0); if (s > .4 !== el.plain) { el.plain = s > .4; Object.assign(el.dataset, { bg: el.plain ? '#f5b8a0' : '#22305c', fg: el.plain ? '#2b1430' : '#ffffff' }); el.plain ? delete el.dataset.photo : el.dataset.photo = ''; if (Day.cur === el) Day.paint(); } fr.style.clipPath = s > 0 ? `inset(${s * 27}% ${s * (narrow ? 18 : 34)}%)` : 'none';
    } else if (id === 'headland') {
      const e = .66; f.set((p - k * .2) / (e - k * .2)); const m = smooth(e, e + .035, p); map.style.opacity = m; map.style.visibility = m < .01 ? 'hidden' : 'visible'; pick.classList.toggle('on', p > e + .03 && p < 1.08); map.classList.toggle('on', p > e + .03); if (p < e) choose();
    } else f.set(el.dataset.open ? (p - k * .3) / (1 - k * .3) : p);
    splits.forEach(s => s.set(p));
  }
  for (const o of rooms) {
    const p = prog(o.el); if (p < -.6 || p > 1.7) continue; const k = span(o.el); let q;
    if (o.id === 'kitchen') {
      const a = clamp(p / .46), grow = smooth(.1, .4, p), full = ease(clamp((p - .42) / .16)); slot.style.width = (narrow ? .7 : .2) + grow * (narrow ? 1.3 : 1.5) + 'em'; ask.dataset.k = grow.toFixed(3); askType.set(lerp(-.25, 1.2, a));
      o.disc.style.transform = `translate(${lerp(-12, 108, a)}vw,${(1 - Math.sin(Math.PI * clamp(a))) * 46 + 6}vh)`; const S = o.view.parentElement.getBoundingClientRect(), r = slot.getBoundingClientRect(), i = 1 - full;
      o.view.style.clipPath = full >= 1 ? 'none' : `inset(${Math.max(0, (r.top - S.top) * i)}px ${Math.max(0, (S.right - r.right) * i)}px ${Math.max(0, (S.bottom - r.bottom) * i)}px ${Math.max(0, (r.left - S.left) * i)}px round ${i * 14}px)`; ask.style.opacity = 1 - smooth(.6, 1, full); q = clamp((p - .56) / .42); o.light.set(smooth(.05, .85, q)); o.tell.style.opacity = smooth(.55, .62, p);
      const ph = full > .6; if (ph !== o.ph) { o.ph = ph; Object.assign(o.el.dataset, { bg: ph ? '#22305c' : '#f5b8a0', fg: ph ? '#ffffff' : '#2b1430' }); ph ? o.el.dataset.photo = '' : delete o.el.dataset.photo; if (Day.cur === o.el) Day.paint(); }
    } else { const t = clamp(p / (k * .95)); o.view.parentElement.style.visibility = p <= 0 ? 'hidden' : 'visible'; q = clamp((p - k) / (1 - k)); o.light.set(smooth(.08, .85, q), t); o.tell.style.opacity = smooth(k * .75, k * 1.05, p); }
    o.time.innerHTML = digits(lerp(o.r.t0, o.r.t1, q)); o.tell.style.setProperty('--q', q);
  }
  { const p = prog($('#plan')); if (p > -.6 && p < 1.4) { const q = clamp(p); behind.set(lerp(-.1, 1.1, q)); if (!model.free) model.set(lerp(7.2, 17.4, smooth(-.1, .95, p))); model.view({ az: lerp(.6, -2.62, smooth(.1, 1.02, p)), el: lerp(.16, .74, smooth(.05, .6, p)), lift: smooth(.3, .62, p), zoom: lerp(1.08, .94, smooth(-.2, .5, p)) }); } }
  { const p = prog($('#materials')); if (p > -.3 && p < 1.2) strips.go(Math.min(3, Math.floor(clamp(p) * 4))); }
  Sea.vol(Day.cur && /headland|evening|arrive/.test(Day.cur.id) ? .9 : .32);
}
addEventListener('scroll', frame, { passive: true }); addEventListener('resize', frame); document.fonts?.ready.then(frame); frame();
