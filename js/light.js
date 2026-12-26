/* WebGL light: (1) Blend: sunlight crosses a room, or a picture opens like a louvre, (2) Strips: raking light over four materials. */
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
function glx(canvas, fs) {
  const g = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!g) return null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o; };
  const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  const cache = {}; const u = n => cache[n] ??= g.getUniformLocation(p, n);
  const tex = (im, i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; g.viewport(0, 0, w, h); } };
  return { g, u, tex, size, draw: () => g.drawArrays(g.TRIANGLES, 0, 3) };
}
const pic = s => new Promise((r, j) => { const i = new Image(); if (location.protocol !== 'file:') i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = j; i.src = s; });
const COVER = 'vec2 cov(vec2 v,vec2 r,float ar){float s=r.x/r.y;return s>ar?vec2(v.x,(v.y-.5)*ar/s+.5):vec2((v.x-.5)*s/ar+.5,v.y);}';

class Room {
  constructor(el, room) {
    this.el = el; this.p = 0; this.o = 1; this.m = [.5, .5, 0]; this.lean = [0, 0]; this.room = room; this.a = $('.a', el); this.b = $('.b', el); this.c = $('canvas', el);
    const near = new IntersectionObserver(e => { if (e[0].isIntersecting) { near.disconnect(); this.init(); } }, { rootMargin: '150%' }); near.observe(el);
    if (!calm && matchMedia('(hover:hover)').matches) { el.addEventListener('pointermove', e => { const r = this.c.getBoundingClientRect(); gsap.to(this.m, { 0: (e.clientX - r.left) / r.width, 1: 1 - (e.clientY - r.top) / r.height, 2: 1, duration: .6, overwrite: true, onUpdate: () => this.draw() }); }); el.addEventListener('pointerleave', () => gsap.to(this.m, { 2: 0, duration: .6, onUpdate: () => this.draw() })); }
    this.fallback();
  }
  async init() {
    try {
      const s = innerWidth < 700 ? '-s' : '', [A, B] = await Promise.all([pic(`assets/img/${this.room.a}${s}.webp`), pic(`assets/img/${this.room.b}${s}.webp`)]);
      const x = glx(this.c, `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform float p,o;uniform vec2 r,d;uniform vec3 m;${COVER}
        float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float N=r.x>r.y?11.:6.;float s0=v.x*N,cell=floor(s0),fx=fract(s0);float w=clamp(o*2.1-cell/N*1.05,0.,1.);w=w*w*(3.-2.*w);float al=step(abs(fx-.5),w*.5+.001)*step(.001,w);if(al<.5){gl_FragColor=vec4(0.);return;}
        float lens=(1.-smoothstep(.0,.42,length((v-m.xy)*vec2(r.x/r.y,1.))))*m.z;vec2 z=(v-.5)*(.94+.03*(1.-p))+.5-(m.xy-.5)*.018*m.z;z.x+=(1.-w)*(fx-.5)*.35/N*3.;vec2 q=cov(z,r,1.7778);vec3 a=texture2D(A,q).rgb,b=texture2D(B,q).rgb;vec2 c=(v-.5)*vec2(r.x/r.y,1.);vec2 dn=normalize(d);
        float L=dot(abs(dn),vec2(r.x/r.y,1.))*.5;float t=(dot(c,dn)+L)/(2.*L);float s=dot(c,vec2(-dn.y,dn.x));float dap=(n(vec2(s*7.,t*2.+3.))-.5)*.34+(n(vec2(s*26.,t*3.))-.5)*.08;
        float e=p*1.75-.35;float k=1.-smoothstep(e-.16,e+.16,t+dap);k=mix(k,1.-k,lens*lens*.95);
        float g=k*(1.-k)*4.;vec3 c3=mix(a,b,k);c3+=vec3(1.,.62,.24)*g*(.1+c3*.55);c3*=mix(.55+.45*smoothstep(0.,.25,.5-abs(fx-.5)),1.,w);gl_FragColor=vec4(c3,1.);}`);
      if (!x) return; this.x = x; x.tex(A, 0); x.tex(B, 1); x.g.uniform1i(x.u('A'), 0); x.g.uniform1i(x.u('B'), 1); x.g.uniform2f(x.u('d'), ...this.room.dir); this.el.classList.add('gl'); this.draw(); new ResizeObserver(() => this.draw()).observe(this.c);
    } catch (e) { /* the two <img> layers stay in place */ }
  }
  fallback() { if (this.b) this.b.style.opacity = this.p; if (!this.x) this.el.style.setProperty('--open', this.o); }
  set(p, o = 1) { this.p = clamp(p); this.o = clamp(o); this.fallback(); this.draw(); }
  draw() { const x = this.x; if (!x) return; x.size(); x.g.uniform2f(x.u('r'), this.c.width, this.c.height); x.g.uniform1f(x.u('p'), this.p); x.g.uniform1f(x.u('o'), this.o); x.g.uniform3f(x.u('m'), ...this.m); x.draw(); }
}

/* Four materials side by side. The chosen one opens, and a low light moves over all of them. */
class Strips {
  constructor(el) {
    this.el = el; this.c = $('canvas', el); this.i = -1; this.s = { x: .8, y: .7 }; const L = this.L = SOLVANE.materials;
    const list = $('.strips', el); list.innerHTML = L.map(m => `<button type="button" aria-pressed="false"><b>${m.name}</b><span>${m.text}</span></button>`).join(''); this.bs = $$('button', list);
    this.bs.forEach((b, i) => { b.addEventListener('click', () => this.go(i, true)); b.addEventListener('pointermove', e => e.pointerType === 'mouse' && this.go(i, true)); }); this.w = L.map(() => 1); this.go(0);
    const near = new IntersectionObserver(e => { if (e[0].isIntersecting) { near.disconnect(); this.init(); } }, { rootMargin: '120%' }); near.observe(el);
    new IntersectionObserver(e => { this.vis = e[0].isIntersecting; if (this.vis) this.loop(); }).observe(el);
    el.addEventListener('pointermove', e => { const r = this.c.getBoundingClientRect(); this.held = performance.now(); gsap.to(this.s, { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, duration: .5, overwrite: 'auto' }); });
  }
  go(i, held) { if (held) this.pick = performance.now(); else if (performance.now() - this.pick < 1800) return; if (i === this.i) return; this.i = i; this.bs.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); const big = innerWidth > 900 ? 5 : 6; this.w.forEach((_, j) => gsap.to(this.w, { [j]: j === i ? big : 1, duration: calm ? 0 : 1.1, ease: 'expo.out', overwrite: 'auto', onUpdate: () => this.lay() })); this.lay(); }
  lay() { this.bs.forEach((b, j) => b.style.flexGrow = this.w[j]); }
  async init() {
    try {
      const im = await Promise.all(this.L.map(m => pic(`assets/img/${m.img}.webp`)));
      const x = glx(this.c, `precision highp float;varying vec2 v;uniform sampler2D A,B,C,D;uniform vec4 e;uniform vec2 r,l;uniform float ax;
        vec3 T(int i,vec2 q){return i==0?texture2D(A,q).rgb:i==1?texture2D(B,q).rgb:i==2?texture2D(C,q).rgb:texture2D(D,q).rgb;}float H(int i,vec2 q){return dot(T(i,q),vec3(.33));}
        void main(){float t=ax>.5?1.-v.y:v.x;int i=t<e.x?0:t<e.y?1:t<e.z?2:3;float a0=i==0?0.:i==1?e.x:i==2?e.y:e.z,a1=i==0?e.x:i==1?e.y:i==2?e.z:1.;float mid=(a0+a1)*.5;
        vec2 q=v;if(ax>.5)q.y-=(1.-mid)-.5;else q.x-=mid-.5;float s=r.x/r.y;q=s>1.7778?vec2(q.x,(q.y-.5)*1.7778/s+.5):vec2((q.x-.5)*s/1.7778+.5,q.y);q=fract(q);
        vec2 z=vec2(1.6)/vec2(2400.,1350.),z2=z*4.;float dx=(H(i,q+vec2(z.x,0))-H(i,q-vec2(z.x,0)))+.8*(H(i,q+vec2(z2.x,0))-H(i,q-vec2(z2.x,0)));float dy=(H(i,q+vec2(0,z.y))-H(i,q-vec2(0,z.y)))+.8*(H(i,q+vec2(0,z2.y))-H(i,q-vec2(0,z2.y)));
        vec3 N=normalize(vec3(-dx*1.5,-dy*1.5,1.));vec3 P=vec3((l-v)*vec2(s,1.),.3);float D0=length(P);vec3 J=P/D0;float f=max(dot(N,J),0.)/(1.+D0*D0*.95);float sp=pow(max(dot(N,normalize(J+vec3(0,0,1.))),0.),26.)*.16/(1.+D0*D0*2.);
        float ed=smoothstep(0.,.012,min(t-a0,a1-t)+(i==0?1.:0.)*step(t,.01));vec3 c=T(i,q);gl_FragColor=vec4((c*(vec3(.12,.12,.17)+vec3(1.,.82,.58)*f*(ax>.5?1.25:2.3))+vec3(1.,.75,.45)*sp)*mix(.45,1.,ed),1.);}`);
      if (!x) throw 0; this.x = x; im.forEach((m, i) => { x.tex(m, i); x.g.uniform1i(x.u('ABCD'[i]), i); }); this.loop();
    } catch (e) { this.x = null; this.bs.forEach((b, i) => b.style.background = `linear-gradient(transparent,rgb(0 0 0/.7)),url(assets/img/${this.L[i].img}.webp) center/cover`); }
  }
  loop() { if (!this.x || this.run) return; this.run = true; const f = t => { if (!this.vis) { this.run = false; return; } if (!calm && !(performance.now() - this.held < 2500)) { this.s.x += (.5 + .45 * Math.cos(t / 2600) - this.s.x) * .02; this.s.y += (.62 + .22 * Math.sin(t / 2100) - this.s.y) * .02; } const { x, s } = this, g = x.g; x.size(); const sum = this.w.reduce((a, b) => a + b), e = []; let k = 0; for (const w of this.w) e.push(k += w / sum); g.uniform4f(x.u('e'), ...e); g.uniform1f(x.u('ax'), innerWidth > 900 ? 0 : 1); g.uniform2f(x.u('r'), this.c.width, this.c.height); g.uniform2f(x.u('l'), s.x, s.y); x.draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
