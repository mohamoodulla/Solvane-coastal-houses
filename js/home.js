shell(); visit($('#visit'));

/* Rooms: photograph pair, light sweep, running clock */
const rooms = $$('.room').map(el => {
  const r = SOLVANE.rooms.find(o => o.id === el.dataset.room);
  el.innerHTML = `<div class="stage"><img class="a" src="assets/img/${r.a}-s.webp" alt="" loading="lazy"><img class="b" src="assets/img/${r.b}-s.webp" alt="${r.name} in full sun" loading="lazy"><canvas aria-hidden="true"></canvas>
    <div class="cap"><time>${digits(r.t0)}</time><h2>${r.name}</h2><p>${r.text}</p></div><p class="tip">Move your cursor over the room to see it at the other hour.</p></div>`;
  return { el, r, light: new Room($('.stage', el), r), time: $('time', el) };
});

/* Map */
{
  const land = $('.land'), map = $('.map', land), card = $('.card', land), seg = $('.seg', land), H = SOLVANE.houses; let cur = 0, zoom = 1, filter = 'any';
  H.forEach((h, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin' + (h.status === 'Sold' ? ' sold' : ''); b.style.left = h.x + '%'; b.style.top = h.y + '%'; b.innerHTML = `<span>${h.n}</span>`; b.setAttribute('aria-label', `House ${h.n}, ${h.status}`); b.onclick = () => { zoom = 1.55; pick(i); }; map.append(b); });
  const ok = h => filter === 'any' || SOLVANE.types[h.type].light === filter;
  seg.innerHTML = [['any', 'All houses'], ...Object.entries(SOLVANE.lightNames)].map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'any'}">${t}</button>`).join('');
  $$('button', seg).forEach(b => b.onclick = () => { filter = b.dataset.k; $$('button', seg).forEach(o => o.setAttribute('aria-pressed', o === b)); zoom = 1; pick(ok(H[cur]) ? cur : H.findIndex(ok)); });
  const place = () => { const bx = $('.map-box'), W = bx.clientWidth, Q = bx.clientHeight, w = map.offsetWidth, h = map.offsetHeight, z = zoom, p = H[cur]; const f = W > 900 ? .4 : .5, x = clamp(W * f - p.x / 100 * w * z, W - w * z, 0), y = clamp(Q * (W > 900 ? .42 : .34) - p.y / 100 * h * z, Q - h * z, 0); const mid = zoom === 1 && W > 900; map.style.transform = `translate(${mid ? (W - w) / 2 : x}px,${mid ? Math.min(0, Math.max(Q - h, (Q - h) * .2)) : y}px) scale(${z})`; map.style.setProperty('--z', z); };
  function pick(i) {
    cur = i; const h = H[i], t = SOLVANE.types[h.type]; $$('.pin', map).forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.toggle('dim', !ok(H[j])); });
    card.innerHTML = `<h3>House ${h.n}<small>${h.status}</small></h3><p>${t.name}, ${t.beds} bedrooms, ${t.sqft.toLocaleString('en-US')} sq ft.<br>${SOLVANE.lightNames[t.light]}, at its best around ${t.best}.</p><p><b>${h.status === 'Sold' ? 'Sold' : usd(h.price)}</b></p><div class="row"><a class="btn" href="house.html#house-${h.n}">See house ${h.n}</a><div class="step"><button type="button" aria-label="Previous house">&larr;</button><button type="button" aria-label="Next house">&rarr;</button></div></div>`;
    const go = d => { let j = cur; do j = (j + d + H.length) % H.length; while (!ok(H[j])); zoom = 1.55; pick(j); }; const [a, b] = $$('.step button', card); a.onclick = () => { go(-1); $$('.step button', card)[0].focus(); }; b.onclick = () => { go(1); $$('.step button', card)[1].focus(); }; place();
  }
  pick(6); new ResizeObserver(place).observe($('.map-box'));
}

const plan = new Plan($('#plan-box')); plan.intro(17.4);
new Matter($('.matter'));
Day.init(); reveals();

/* Films follow the scroll */
const films = [['#arrive', [[1, 96]]], ['#inside', [[2, 96]]], ['#evening', [[3, 96], [4, 64]]]].map(([id, clips]) => { const el = $(id); return { el, f: new Film($('canvas', el), clips), caps: $$('.cap', el) }; });
const prog = el => { const r = el.getBoundingClientRect(); return -r.top / (r.height - innerHeight); };
const word = $('.word'), over = $('.over'), copy = $('.hero-copy');
function frame() {
  for (const { el, f, caps } of films) { const p = prog(el); if (p > -1.2 && p < 1.6) f.load(); if (p > -.35 && p < 1.3) { if (el.id === 'arrive') { const q = clamp(p); f.set(Math.max(0, (q - .03) / .97)); f.c.style.opacity = q > .025 ? 1 : 0; over.style.opacity = 1 - smooth(.02, .05, q); word.style.translate = `0 ${-q * 900}%`; copy.style.opacity = 1 - smooth(.05, .16, q); } else f.set(p);
    for (const c of caps) { const a = +c.dataset.in, b = +c.dataset.out, o = smooth(a, a + .07, p) * (1 - smooth(b - .05, b, p)); c.style.opacity = o; c.style.transform = calm ? '' : `translateY(${(1 - smooth(a, a + .09, p)) * 34}px)`; c.style.visibility = o < .01 ? 'hidden' : 'visible'; } } }
  for (const o of rooms) { const p = prog(o.el); if (p > -.5 && p < 1.4) { const q = smooth(.08, .82, p); o.light.set(q); o.time.innerHTML = digits(lerp(o.r.t0, o.r.t1, clamp(p))); } }
}
addEventListener('scroll', frame, { passive: true }); addEventListener('resize', frame); frame();

/* The statement lights up word by word */
{ const s = $('.say'); s.innerHTML = s.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  if (!calm) { gsap.fromTo('.say span', { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 82%', end: 'bottom 52%', scrub: .4 } }); gsap.fromTo('.pair img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.pair', start: 'top bottom', end: 'bottom top', scrub: true } }); } }

/* Opening: the name rises from behind the house */
if (!calm && scrollY < 50) { gsap.from(word, { yPercent: 118, duration: 2.1, ease: 'expo.out', delay: .25 }); gsap.from('.hero-copy > *', { y: 26, autoAlpha: 0, duration: 1.2, stagger: .14, delay: 1.1, ease: 'expo.out' }); }
