shell(); const model = new Model($('#model')), behind = new SunType($('.behind')), nextType = new SunType($('.next'));
model.view({ az: .5, el: .7, lift: 1, zoom: 1 });
const seg = $('.hours .seg'), view = $('.hours-view'), tour = $('#tour'), CLIPS = { long: [[1, 96]], cliff: [[6, 64]], court: [[7, 64]] }; let cur = null, film = null, type = '';
seg.innerHTML = SOLVANE.rooms.map((r, i) => `<button type="button" aria-pressed="${!i}">${r.name}</button>`).join('');
function room(i) {
  const r = SOLVANE.rooms[i]; $$('button', seg).forEach((b, j) => b.setAttribute('aria-pressed', j === i)); cur?.kill?.();
  view.classList.remove('gl'); view.innerHTML = `<div class="view"><img class="a" src="assets/img/${r.a}-s.webp" alt=""><img class="b" src="assets/img/${r.b}-s.webp" alt="${r.name}"><canvas aria-hidden="true" data-cur="Another hour"></canvas></div><div class="hours-ui"><output></output><div><h3>${r.name}</h3><p style="margin-top:8px">${r.text}</p></div><input type="range" id="room-hour" min="0" max="1" step=".002" value=".55" aria-label="Time of day in the ${r.name.toLowerCase()}"></div>`;
  const L = new Room(view, r), inp = $('input', view), out = $('output', view), go = (v, o = 1) => { L.set(v, o); const h = lerp(r.t0, r.t1, v); out.innerHTML = digits(h); inp.setAttribute('aria-valuetext', clock(h)); };
  inp.addEventListener('input', () => { cur?.kill(); go(+inp.value); }); const o = { v: calm ? .55 : 0, o: calm ? 1 : 0 }; go(o.v, o.o);
  cur = calm ? null : gsap.timeline({ onUpdate: () => { inp.value = o.v; go(o.v, o.o); }, scrollTrigger: { trigger: view, start: 'top 55%' } }).to(o, { o: 1, duration: 1.3, ease: 'power2.inOut' }).to(o, { v: .6, duration: 2, ease: 'power2.inOut' }, .8);
}
$$('button', seg).forEach((b, i) => b.onclick = () => room(i)); room(0);
function show() {
  const n = +(location.hash.match(/^#house-(\d+)$/)?.[1] || 0); if (!n && show.n) return; const h = SOLVANE.houses.find(o => o.n === n) || SOLVANE.houses[6], t = SOLVANE.types[h.type]; show.n = h.n;
  document.title = `House ${h.n} at Solvane`; $('.house-n .n').textContent = h.n; $('#h-name').textContent = t.name; $('#h-line').textContent = `House ${h.n}. ${h.status}${h.status === 'Sold' ? '' : ', ' + usd(h.price)}.`; $('#h-say').textContent = t.line;
  if (h.type !== type) { type = h.type; $('#h-img').src = `assets/img/${t.img}.webp`; $('#h-img').alt = `${t.name} from outside`; const c = $('canvas', tour), k = c.cloneNode(); k.classList.remove('on'); c.replaceWith(k); film = new Film(k, CLIPS[type]); film.load(); $$('.m-type button').find(b => b.dataset.k === type).click(); }
  $('#h-facts').innerHTML = [['Price', h.status === 'Sold' ? 'Sold' : usd(h.price).replace(/0,000$/, '0k').replace(/,(\d\d)0k$/, '.$1M')], ['Inside', t.sqft.toLocaleString('en-US') + ' ft\u00b2'], ['Best hour', t.best], ['Bedrooms', t.beds], ['Bathrooms', t.baths], ['Light', { morning: 'Morning', all: 'All day', evening: 'Evening' }[t.light]]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const nx = SOLVANE.houses[h.n % 12]; $('.next').href = `house.html#house-${nx.n}`; $('.next').setAttribute('aria-label', `Next, house ${nx.n}`); $('.next .l').textContent = `Next, house ${nx.n}`; new SunType($('.next')).live(); $('.next').setAttribute('aria-label', `Next, house ${nx.n}`);
  model.free = false; model.set(5.9); visit($('#visit'), h.n); sunHeads(); lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0); frame();
}
function frame() { const p = -tour.getBoundingClientRect().top / (tour.offsetHeight - innerHeight); if (p < 1.4) film?.set(p); $('.house-n').style.transform = calm ? '' : `translateY(${clamp(p) * -6}vh)`;
  const s = $('.solo').getBoundingClientRect(), q = 1 - (s.top + s.height * .5) / innerHeight; if (q > -.3 && q < 1.3) { behind.set(clamp(q, 0, 1)); model.view({ az: lerp(.9, .15, clamp(q)) }); if (!model.free) model.set(lerp(6, { court: 9.2, long: 17, cliff: 19.4 }[type] || 17, smooth(0, .62, q))); } }
$('.next').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); location.hash = $('.next').href.split('#')[1]; });
addEventListener('scroll', frame, { passive: true }); addEventListener('hashchange', show); show();
