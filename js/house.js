shell(); const plan = new Plan($('#plan-box'));
const seg = $('.hours .seg'), view = $('.hours-view'); let cur = null;
seg.innerHTML = SOLVANE.rooms.map((r, i) => `<button type="button" aria-pressed="${!i}">${r.name}</button>`).join('');
function room(i) {
  const r = SOLVANE.rooms[i]; $$('button', seg).forEach((b, j) => b.setAttribute('aria-pressed', j === i)); cur?.kill?.();
  view.innerHTML = `<img class="a" src="assets/img/${r.a}-s.webp" alt=""><img class="b" src="assets/img/${r.b}-s.webp" alt="${r.name}"><canvas aria-hidden="true"></canvas><div class="hours-ui"><output></output><p>${r.text}</p><input type="range" id="room-hour" min="0" max="1" step=".002" value=".55" aria-label="Time of day in the ${r.name.toLowerCase()}"></div>`;
  const L = new Room(view, r), inp = $('input', view), out = $('output', view), go = v => { L.set(v); const h = lerp(r.t0, r.t1, v); out.innerHTML = digits(h); inp.setAttribute('aria-valuetext', clock(h)); };
  inp.addEventListener('input', () => { cur?.kill(); go(+inp.value); }); const o = { v: calm ? .55 : 0 }; go(o.v);
  cur = calm ? null : gsap.to(o, { v: .55, duration: 1.8, delay: .3, ease: 'power2.inOut', onUpdate: () => { inp.value = o.v; go(o.v); }, scrollTrigger: { trigger: view, start: 'top 70%' } });
}
$$('button', seg).forEach((b, i) => b.onclick = () => room(i)); room(0);
function show() {
  const n = +(location.hash.match(/^#house-(\d+)$/)?.[1] || 0); if (!n && show.n) return; const h = SOLVANE.houses.find(o => o.n === n) || SOLVANE.houses[6], t = SOLVANE.types[h.type]; show.n = h.n;
  document.title = `House ${h.n} at Solvane`; $('#h-img').src = `assets/img/${t.img}.webp`; $('#h-img').alt = `${t.name} from outside`; $('#h-name').textContent = `House ${h.n}`; $('#h-line').textContent = `${t.name}. ${h.status}.`; $('#h-say').textContent = t.line;
  $('#h-facts').innerHTML = [['Price', h.status === 'Sold' ? 'Sold' : usd(h.price)], ['Status', h.status], ['Bedrooms', t.beds], ['Bathrooms', t.baths], ['Inside', t.sqft.toLocaleString('en-US') + ' sq ft'], ['Light', SOLVANE.lightNames[t.light]], ['Best hour', t.best]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  plan.type(h.type); plan.intro({ court: 9.2, long: 17.4, cliff: 19.4 }[h.type]); visit($('#visit'), h.n); scrollTo(0, 0);
}
addEventListener('hashchange', show); show();
