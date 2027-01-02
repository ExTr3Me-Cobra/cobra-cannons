// The picture of the lava: one smooth skin over all of it, in the crater, on the slopes and in pits. Made of tiles that are only there where lava is, so a big map costs no more than its lava.
import * as T from './lib/three.js?h=865732442';
import { CELL, course } from './sim.js?v=2701021403';
import { Flow, stepAt } from './liquid.js?v=2701021403';
import { fill } from './dam.js?v=2701021403';
import { play as sound } from './sound.js?v=2701021403';

const TILE = 16, NONE = -99;
/** Clouds of crust (r), the cracks between plates (g) and fine grain (b); it repeats in both directions. */
function crust() {
  const S = 256, a = new Uint8Array(S * S * 4), c = document.createElement('canvas'); c.width = c.height = S; const q = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), grid = n => Array.from({ length: n * n }, q), lay = [4, 8, 16, 32, 64].map(n => [n, grid(n)]);
  const at = ([n, g], x, y) => { x *= n / S; y *= n / S; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const p = (a, b) => g[(b % n) * n + a % n]; return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v; };
  const dots = Array.from({ length: 34 }, () => [q() * S, q() * S]), wrap = d => { d = Math.abs(d); return Math.min(d, S - d); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const f = at(lay[0], x, y) * 0.4 + at(lay[1], x, y) * 0.3 + at(lay[2], x, y) * 0.2 + at(lay[3], x, y) * 0.1, wx = x + (at(lay[2], x, y) - 0.5) * 26, wy = y + (at(lay[2], (x + 90) % S, (y + 40) % S) - 0.5) * 26; let one = 1e9, two = 1e9; for (const [u, v] of dots) { const d = Math.hypot(wrap(wx - u), wrap(wy - v)); if (d < one) { two = one; one = d; } else if (d < two) two = d; }
    const k = (y * S + x) * 4; a[k] = f * 255; a[k + 1] = Math.max(0, 1 - (two - one) / 9) * 255; a[k + 2] = (at(lay[4], x, y) * 0.6 + at(lay[3], x, y) * 0.4) * 255; a[k + 3] = 255;
  }
  const g = c.getContext('2d'), d = g.createImageData(S, S); d.data.set(a); g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}

export class Lava {
  constructor(view) { this.v = view; }
  /** For a new match. */
  open(w) {
    this.close(); this.w = w; this.flow = this.last = this.spout = this.wave = null; this.live = null; if (!w.lava && !w.burning) return; this.#make(); this.sync(true);
  }
  close() { if (this.skin) { this.skin.parent?.remove(this.skin); this.skin.geometry.dispose(); this.skin.material.dispose(); this.skin.dispose(); this.pic.dispose(); this.age.dispose(); } this.skin = null; }
  #make() {
    const w = this.w, { N, HALF } = w, pic = (a) => { const t = new T.DataTexture(a, N, N, T.RedFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; return t; }, u = this.v.water.material.uniforms; this.top = new Float32Array(N * N).fill(NONE); this.hot = new Float32Array(N * N).fill(-60); this.goal = new Float32Array(N * N).fill(NONE); this.pic = pic(this.top); this.age = pic(this.hot);
    const geo = new T.PlaneGeometry(TILE, TILE, TILE, TILE).rotateX(-Math.PI / 2).translate(TILE / 2, 0, TILE / 2), side = this.side = Math.ceil((N - 1) / TILE);
    this.skin = new T.InstancedMesh(geo, new T.ShaderMaterial({ side: T.DoubleSide, transparent: !!w.water, uniforms: { top: { value: this.pic }, age: { value: this.age }, ground: { value: this.v.deep }, crust: { value: Lava.crust ||= crust() }, cells: { value: N }, half_: { value: HALF }, time: { value: 0 }, eye: u.eye, haze: u.haze, pale: u.pale, veil: u.veil, near0: u.near0, off0: u.off0 },
      vertexShader: `precision highp float; uniform sampler2D top,age,ground; uniform float cells,half_; varying vec3 p,nor; varying float gone,deep,at;
        float g(vec2 i){ return texture2D(top,(clamp(i,vec2(0.),vec2(cells-1.))+.5)/cells).r; }
        void main(){ vec2 i=(instanceMatrix*vec4(position,1.)).xz; i=min(i,vec2(cells-1.)); float y=g(i), a=g(i+vec2(1,0)), b=g(i-vec2(1,0)), c=g(i+vec2(0,1)), d=g(i-vec2(0,1)); gone=y<-50.?1.:0.; if(y<-50.) y=max(max(a,b),max(c,d)); if(a<-50.) a=y; if(b<-50.) b=y; if(c<-50.) c=y; if(d<-50.) d=y;
          nor=normalize(vec3(b-a,${(2 * CELL).toFixed(4)},d-c)); vec2 uv=(i+.5)/cells; deep=y-texture2D(ground,uv).r; at=texture2D(age,uv).r; p=vec3(i.x*${CELL.toFixed(4)}-half_,y,i.y*${CELL.toFixed(4)}-half_); vec4 q=modelViewMatrix*vec4(p,1.); p=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*q; ${w.water ? 'vec4 s=projectionMatrix*vec4(q.xyz*(1.-.1/max(1.,length(q.xyz))-.0006),1.); gl_Position.z=s.z/s.w*gl_Position.w; /* a hand nearer, no more, or the lake shines through its dam */' : 'gl_Position.z-=.0004*gl_Position.w;'} }`,
      // Two pictures of the crust slide downhill in turn, each fades out before it starts again: so it flows without end.
      fragmentShader: w.water ? `precision highp float; uniform sampler2D crust; uniform float time,veil; uniform vec3 eye,haze,pale,near0,off0; varying vec3 p,nor; varying float gone,deep,at;
        void main(){ if(gone>.01) discard; vec3 n=normalize(nor); float far=length(p-eye), calm=exp(-far*.009), fresh=exp(-max(0.,time-at)*.55), steep=smoothstep(.1,.45,1.-n.y);
          float a=texture2D(crust,p.xz*.045+time*vec2(.011,.007)).r, b=texture2D(crust,p.zx*.11-time*vec2(.013,.019)).r, f=texture2D(crust,p.xz*.083+time*vec2(-.03,.021)).b, w=a*.6+b*.4;
          vec3 c=mix(mix(near0,vec3(.34,.47,.42),.45),mix(off0,vec3(.05,.2,.27),.4),smoothstep(.0,7.,deep)); c+=(w-.5)*.2*calm; vec3 d=normalize(eye-p); float sky=pow(1.-clamp(d.y,0.,1.),3.); c=mix(c,haze,sky*.45); c+=smoothstep(.66,.78,a*.5+b*.5+f*.12)*.4*calm;
          float wall=texture2D(crust,vec2((p.x+p.z)*.09,p.y*.05+time*.55)).r, foam=max(smoothstep(.5,.1,deep+(f-.5)*.3)*.7, fresh*smoothstep(.42,.62,b*.6+f*.4+fresh*.22)); foam=max(foam,steep*(.45+wall*.6)); c=mix(c,vec3(.96,.99,1.),clamp(foam,0.,.95));
          c=mix(c,haze,1.-exp(-far*.0030)); c=mix(c,pale,veil*smoothstep(6.,46.,far)); gl_FragColor=vec4(c,max(mix(.55,.94,smoothstep(0.,3.,deep)),max(foam,sky*.9))); }` : `precision highp float; uniform sampler2D crust; uniform float time,veil; uniform vec3 eye,haze,pale; varying vec3 p,nor; varying float gone,deep,at;
        vec3 both(vec2 u,vec2 v,float a,float b,float w){ return mix(texture2D(crust,u-v*a).rgb,texture2D(crust,u+.37-v*b).rgb,w); }
        void main(){ if(gone>.01) discard; vec3 n=normalize(nor); float fresh=exp(-max(0.,time-at)*.16), steep=clamp(1.-n.y,0.,1.), rate=.1+.12*fresh; float a=fract(time*rate), b=fract(a+.5), w=abs(1.-2.*a);
          vec2 down=n.xz/max(.25,n.y); vec2 run=down*(.05+.16*fresh)+.012*vec2(sin(p.z*.11+time*.05),cos(p.x*.13-time*.04));
          vec3 flat_=both(p.xz*.075,run,a,b,w), fine=both(p.zx*.21,run.yx*2.2,a,b,w); vec3 wall=both(vec2(p.x+p.z,p.y)*.075,vec2(0.,-.16-.2*fresh),a,b,w); float s=smoothstep(.25,.6,steep); vec3 c=mix(flat_,wall,s);
          float plate=smoothstep(.36,.62,c.r*.72+fine.r*.28), crack=max(c.g,fine.g*.55), pulse=.5+.5*sin(time*.9+c.r*14.);
          float heat=mix(.62-plate*.62+crack*crack*(.5+.16*pulse), .8+.3*(1.-plate)+crack*.18, fresh); heat+=(fine.b-.5)*.16; heat-=smoothstep(.16,.0,deep)*mix(.5,.12,fresh);
          vec3 k=mix(vec3(.085,.03,.03),vec3(.62,.06,.01),smoothstep(.05,.42,heat)); k=mix(k,vec3(1.,.36,.03),smoothstep(.36,.78,heat)); k=mix(k,vec3(1.,.83,.32),smoothstep(.8,1.25,heat));
          k*=.9+.14*n.y+(fine.b-.5)*.1; float far=length(p-eye); k=mix(k,haze,(1.-exp(-far*.0026))*.85); k=mix(k,pale,veil*smoothstep(6.,46.,far)); gl_FragColor=vec4(k,1.); }` }), side * side);
    this.skin.frustumCulled = false; this.skin.count = 0; this.v.stage.add(this.skin);
  }
  /** Only the tiles with lava in them are drawn. */
  #tiles(list) {
    const { N } = this.w, { side, goal } = this, on = this.on = new Uint8Array(side * side); for (const k of list) if (goal[k] > NONE) { const i = k % N, j = Math.floor(k / N), a = Math.min(side - 1, i >> 4), b = Math.min(side - 1, j >> 4); on[b * side + a] = 1; if (a && !(i & 15)) on[b * side + a - 1] = 1; if (b && !(j & 15)) { on[(b - 1) * side + a] = 1; if (a && !(i & 15)) on[(b - 1) * side + a - 1] = 1; } }
    const o = this.spot ||= new T.Object3D(); let n = 0; for (let b = 0; b < side; b++) for (let a = 0; a < side; a++) if (on[b * side + a]) { o.position.set(a * TILE, 0, b * TILE); o.updateMatrix(); this.skin.setMatrixAt(n++, o.matrix); } this.skin.count = n; this.skin.instanceMatrix.needsUpdate = true;
  }
  /** Where the skin should be over these spots: on the lava, and beside it just under the ground, so that it ends where the two meet. */
  #aim(list, h, d, warm) {
    const { goal, hot, top } = this, { N, roofs, roof, under } = this.w, R = [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N], now = this.v.time;
    for (let a = 0; a < list.length; a++) {
      const k = list[a]; let y = NONE, wet = d[k] > 0.03; if (wet && d[k] < 0.5) { let n = 0; for (let q = 0; q < 8; q++) if (d[k + R[q]] > 0.03) n++; wet = n > 3; } if (wet) { y = h[k] + d[k]; if (roofs && !this.w.water /* (flat there too: the rock hides it, or lies deeper) */ && roof[k] && y > under[k] + 0.3) y = under[k] + 0.3; } else { for (let q = 0; q < 8; q++) { const n = k + R[q]; if (d[n] > 0.03) { const t = h[n] + d[n]; if (t > y) y = t; } } if (y > NONE) y = Math.min(y, h[k] - 0.12); }
      if (warm && y > NONE && wet && (goal[k] === NONE || Math.abs(goal[k] - y) > 0.006)) hot[k] = now; goal[k] = y; if (y > NONE && top[k] === NONE) { top[k] = wet ? Math.min(y, Math.max(h[k] - 0.05, this.w.h[k] - 0.05)) : y; if (warm) hot[k] = now; } else if (y === NONE) top[k] = NONE;
    }
  }
  /** The land or the lava has changed: the skin follows, at once or softly. */
  sync(now) {
    const w = this.w; if (!w) return; if (!this.skin) { if (!w.burning) return; this.#make(); } if (this.flow || this.wave) return; const { N, melt, h } = w, mark = new Uint8Array(N * N), list = [], R = [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]; this.embers = []; this.vents = [];
    for (let k = N + 1; k < N * N - N - 1; k++) { if (this.goal[k] > NONE && !mark[k]) { mark[k] = 1; list.push(k); } if (!melt[k]) continue; if (melt[k] > 0.03) this.embers.push(k); for (let q = 0; q < 9; q++) { const n = k + R[q]; if (!mark[n]) { mark[n] = 1; list.push(n); } } if (h[k + 1] < 0 && !melt[k + 1] || h[k - 1] < 0 && !melt[k - 1] || h[k + N] < 0 && !melt[k + N] || h[k - N] < 0 && !melt[k - N]) this.vents.push(k); }
    this.skin.material.uniforms.ground.value = this.v.deep; this.#aim(list, h, melt); this.#tiles(list); this.live = list; this.soft = now ? 0 : 1.2; if (now) { for (const k of list) this.top[k] = this.goal[k]; this.pic.needsUpdate = this.age.needsUpdate = true; this.live = null; }
  }
  /** It breaks out: every device lets it run again, step by step, as the host did. */
  pour(e) {
    this.end(); const w = this.w; if (!this.skin) this.#make(); this.flow = new Flow(w, e.up); this.flow.T = e.s; this.flow.S = e.n; this.flow.t = 0; this.seen = new Uint8Array(w.N * w.N); this.done = 0; this.live = []; for (let k = 0; k < this.goal.length; k++) if (this.goal[k] > NONE) { this.seen[k] = 1; this.live.push(k); } this.soft = 9; this.beat = this.hiss = 0; this.black = new Set(); this.trees = new Map(); w.palms.forEach((p, i) => { if (p.up) this.trees.set(Math.round((p.z + w.HALF) / CELL) * w.N + Math.round((p.x + w.HALF) / CELL), i); }); this.burns = [];
  }
  /** The host's word on where it came to lie is in the world now. */
  end() { if (!this.flow) return; const e = this.last, w = this.w; this.flow = this.last = null; if (!e) return this.sync(); for (const i of this.felled) w.palms[i].up = false; this.v.ground(e); this.v.rest(); }
  /** That word has come while it still runs here: the world has it at once, the picture goes on to the end and only then shows the ground as it is. false: it has run already. */
  land(e) {
    const f = this.flow, w = this.w; if (!f || f.t > f.T - 0.15) return false; f.from = f.from.slice(); f.land = f.land.slice(); const up = w.palms.map(p => p.up); w.edit(e); this.last = e; this.felled = []; w.palms.forEach((p, i) => { if (up[i] && !p.up) { this.felled.push(i); p.up = up[i]; } }); return true;
  }
  /** Water breaks out: the lake sinks, a wave runs through the valley, and the valley fills behind it. It knows from the host where everything ends, and the rest is a picture. */
  rush(e) {
    if (!this.skin) this.#make(); const w = this.w, { N, h } = w, was = w.melt.slice(), now = fill(w, e.w, new Float32Array(N * N)), { at, far } = course(w, was, now, e.o), list = []; const land = []; let top = 0, low = 99, rise = 0, end = 0, deep = 99; for (let k = 0; k < N * N; k++) { if (was[k] && h[k] + was[k] > top) top = h[k] + was[k]; if (was[k] && h[k] < deep) { deep = h[k]; end = h[k] + now[k]; } if (now[k] && !was[k]) { land.push(h[k]); if (h[k] + now[k] > rise) rise = h[k] + now[k]; } }
    if (land.length) low = Float32Array.from(land).sort()[Math.floor(land.length * 0.1)];      /* the floor of the valley, not of a pit in it */ const R = [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N], mark = new Uint8Array(N * N); for (let k = N + 1; k < N * N - N - 1; k++) if (was[k] || now[k] || at[k] >= 0 || this.goal[k] > NONE) for (const o of R) if (!mark[k + o]) { mark[k + o] = 1; list.push(k + o); } const front = list.filter(k => at[k] >= 0 && !was[k]).sort((a, b) => at[a] - at[b]);
    this.wave = { e, was, now, at, far, list: list.filter(k => k > N && k < N * N - N && k % N && k % N < N - 1), front, next: 0, t: 0, d: was.slice(), top, low, rise, end, beat: 0, tick: 0 }; this.live = null; this.hot.fill(-60); { let m = null; if (e.o >= 0) { let k = e.o; const hole = n => w.roof && w.roof[n] && w.under[n] > h[n] + 0.5; for (let n = 0; n < 24 && !hole(k); n++) k += N; if (!hole(k)) k = e.o; else { let high = 99; for (let n = 0; n < 30 && hole(k); n++, k += N) high = Math.min(high, w.under[k] - h[k]); m = { k, high }; } } this.wave.mouth = m; /* through a hole at the foot of a wall: where it shoots out, and how high that hole is */ } sound.splash(); if (e.b) sound.rumble();
  }
  #surge(raw) {
    const q = this.wave, { e, was, now, at, far, d, top, low, rise, end } = q, w = this.w, { N, HALF, h } = w, v = this.v, R = Math.random, T = e.s; q.t += raw; if (q.t >= T) { this.wave = null; this.sync(true); this.v.mapOld = true; return; } const t = q.t, g = Math.min(1, t / T), f = g * g * (3 - 2 * g), sink = 1 - Math.pow(1 - g, 1.7), run = T * 0.6;
    if ((q.tick ^= 1)) {
      const up = low + (rise - low) * f; let lake = 0; for (const k of q.list) {
        const a = was[k], b = now[k]; let n = 0; if (a) { const from = h[k] + a, to = from > top - 0.3 ? end : h[k] + b; n = from + (to - from) * sink; if (from > top - 0.3 && n > lake) lake = n; if (e.b && far[k] >= 0 && from > top - 0.3) n -= 2.6 * Math.exp(-far[k] / 13) * Math.sin(3.1416 * g); n = Math.max(0, n - h[k]); }
        else { const s = at[k] * run + 0.1; if (at[k] >= 0 && t > s) { const young = Math.min(1, (t - s) * 3); if (b) n = Math.max(h[k] > up + 4 * (1 - g) ** 2 ? 0 : Math.min(b, e.b ? 1.1 + 0.5 * Math.sin(k * 0.7 + t * 9) * (1 - g) : 0.4) * young, Math.min(b, up - h[k], (t - s) * 7)); else n = (e.b ? 1.3 : 0.4) * young * Math.min(1, Math.max(0, T * 0.85 - t)); if (e.b && lake && far[k] < 40) n = Math.max(n, young * Math.max(0, Math.min((lake - up) * 0.62, q.mouth ? q.mouth.high * 0.8 : 99) * Math.exp(-far[k] / 11) * (1 - g * g) - Math.max(0, h[k] - up))); } }
        d[k] = n;
      }
      this.goal.fill(NONE); this.#aim(q.list, h, d, false); const { top: seen, goal } = this; for (const k of q.list) { if (goal[k] > NONE) seen[k] = seen[k] === NONE ? goal[k] : seen[k] + (goal[k] - seen[k]) * 0.45; else seen[k] = NONE; } this.#tiles(q.list); this.pic.needsUpdate = true;
    }
    const spot = k => [(k % N) * CELL - HALF, Math.floor(k / N) * CELL - HALF]; let many = 0; while (q.next < q.front.length && at[q.front[q.next]] * run + 0.1 < t) { const k = q.front[q.next++]; this.hot[k] = v.time; if (e.b && R() < 0.07 && many++ < 9) { const [x, z] = spot(k); v.bit(x, h[k] + 1.2, z, { c: '#f4fdff', c2: '#bfe6ee', a: 1.1, b: 3, life: 0.9, g: 5, vx: R() * 4 - 2, vy: 4 + R() * 4, vz: R() * 4 }); } } this.age.needsUpdate = true;
    if (!e.b || e.o < 0) return; v.shake = Math.max(v.shake, 0.28 * (1 - g)); if ((q.beat -= raw) < 0) { q.beat = 0.75; sound.rumble(); sound.torrent(1 - g); } const jet = q.mouth, [X, Z] = spot(jet ? jet.k : e.o), y = h[jet ? jet.k : e.o]; if (jet) { const force = 1 - g * 0.8; for (let n = raw * 90 * force + R(); n >= 1; n--) v.bit(X + R() * 5 - 2.5, y + R() * jet.high * 0.9, Z - 0.5 + R(), { c: '#ffffff', c2: '#bfe3ec', a: 1.3, b: 4.2, life: 1.1, g: 9, vx: R() * 5 - 2.5, vy: 1 + R() * 2.5, vz: (17 + R() * 11) * force }); } else for (let n = raw * 60 * (1 - g) + R(); n >= 1; n--) v.bit(X + R() * 16 - 8, y + R() * 9 * (1 - g), Z + 2 + R() * 16, { c: '#ffffff', c2: '#cfeaf0', a: 1.6, b: 5.5, life: 1.3, g: 3, vx: R() * 8 - 4, vy: 3 + R() * 6, vz: 7 + R() * 10 });
  }
  /** The volcano erupts: fountains out of the top and out of every opening, for a while. */
  erupt(e) { this.spout = { at: e.at, t: 0, beat: 0.9 }; }
  #spout(raw) {
    const q = this.spout, v = this.v, R = Math.random; q.t += raw; if (q.t > 7.5) { this.spout = null; return; } const force = Math.min(1, q.t * 3) * Math.min(1, (7.5 - q.t) / 2.5); if ((q.beat -= raw) < 0) { q.beat = 1.1; sound.rumble(); } v.shake = Math.max(v.shake, 0.4 * force);
    q.at.forEach(([x, y, z], i) => { const big = i ? 0.55 : 1; for (let n = raw * 62 * big * force + R(); n >= 1; n--) { const a = R() * 6.283, s = R() * 7 * big; v.bit(x + Math.sin(a) * 2 * big, y + 0.5, z + Math.cos(a) * 2 * big, { look: 'hard', c: R() < 0.4 ? '#ffe27a' : '#ff9a24', c2: '#e0340c', a: (0.9 + R() * 1.3) * (0.5 + big / 2), b: 0.4, life: 1.6 + R() * 0.8, g: 15, vx: Math.sin(a) * s, vy: (15 + R() * 13) * (0.5 + big / 2), vz: Math.cos(a) * s }); }
      for (let n = raw * 20 * big * force + R(); n >= 1; n--) v.bit(x + R() * 3 - 1.5, y + 1, z + R() * 3 - 1.5, { c: '#ffd35a', c2: '#e8430e', a: 2.6 * big, b: 1.2 * big, life: 0.8, vx: R() * 4 - 2, vy: (16 + R() * 12) * (0.5 + big / 2), vz: R() * 4 - 2 });
      for (let n = raw * 9 * big * force + R(); n >= 1; n--) v.bit(x + R() * 5 - 2.5, y + 2, z + R() * 5 - 2.5, { c: R() < 0.3 ? '#ff8a3a' : '#5a4c4a', c2: '#2c2626', a: 3 * big, b: 11 * big, life: 2.6, vx: R() * 5 - 2.5, vy: 16 + R() * 12, vz: R() * 5 - 2.5 }); });
  }
  frame(dt, raw) {
    if (!this.skin) return; if (this.wave) this.#surge(raw); const w = this.w, v = this.v, { N, HALF } = w, R = Math.random, at = k => [(k % N) * CELL - HALF, Math.floor(k / N) * CELL - HALF], f = this.flow; this.skin.material.uniforms.time.value = v.time; if (this.spout) this.#spout(raw); if (f && this.last && f.t >= f.T + 0.2) return this.end();
    if (f) {
      f.t += raw; const to = stepAt(f.t, f.T, f.S), until = performance.now() + 9; let on = true; while (f.steps < to && on && performance.now() < until) { on = f.step(); for (let i = 0; i < 3 && f.steps < to && on; i++) on = f.step(); }
      const ring = [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N], fresh = []; for (; this.done < f.all.length; this.done++) { const k = f.all[this.done]; if (f.came[k] > 0) fresh.push(k); for (const o of ring) if (!this.seen[k + o]) { this.seen[k + o] = 1; this.live.push(k + o); } } const grew = fresh.length; this.#aim(this.live, f.h, f.d, true); if (grew) this.#tiles(this.live);
      for (const k of fresh) { const top = f.high(k) + 1.6; if (!(w.roof && w.roof[k])) for (let q = -2; q <= 2; q++) for (let o = -2; o <= 2; o++) { const n = k + q * N + o; if (n >= 0 && n < N * N && w.h[n] > 0 && w.h[n] < top && !(w.roof && w.roof[n])) this.black.add(n); } const i = this.trees.get(k); if (i != null) { this.trees.delete(k); this.burns.push([i, 0]); } }
      // sparks and smoke where it runs on, steam where it meets the sea
      const sparks = Math.min(4, fresh.length * 0.25 + 0.4); for (let i = 0; i < sparks; i++) { const k = fresh.length ? fresh[R() * fresh.length | 0] : f.all[R() * f.all.length | 0]; if (k == null || f.d[k] < 0.05 || R() > raw * 30) continue; const [x, z] = at(k); if (f.sea[k] || (f.land[k] < 0.05 && !f.from[k])) { v.bit(x, Math.max(0, f.h[k]) + 0.4, z, { c: '#ffffff', c2: '#c9d2d8', a: 0.9, b: 4.6, life: 2.4, vx: R() - 0.3, vy: 3.2, vz: R() - 0.5 }); if (f.t > this.hiss) { this.hiss = f.t + 0.7; sound.hiss(); } } else if (i & 1) v.bit(x, f.high(k) + 0.3, z, { c: '#ffb52e', c2: '#3c3230', a: 0.5, b: 2.4, life: 1.5, vx: R() - 0.5, vy: 2 + R() * 2, vz: R() - 0.5 }); else v.bit(x, f.high(k) + 0.1, z, { look: 'hard', c: '#ffc84a', c2: '#ff4a10', a: 0.14, b: 0.05, life: 0.9, g: 9, vx: (R() - 0.5) * 5, vy: 3 + R() * 4, vz: (R() - 0.5) * 5 }); }
    }
    if (this.burns && this.burns.length) { this.burns = this.burns.filter(b => { b[1] += dt; const p = w.palms[b[0]]; if (!p) return false; if (R() < dt * 24) v.bit(p.x + R() - 0.5, w.at(p.x, p.z) + R() * (1 + b[1] * 2.4), p.z + R() - 0.5, { c: R() < 0.5 ? '#ffc02e' : '#ff6a1a', c2: '#3a3030', a: 0.7, b: 1.7, life: 0.8, vy: 3.4 }); if (b[1] < 1.6) return true; if (p.up) { p.up = false; v.setPalms(); } return false; }); }
    if (this.black && this.black.size && (this.beat -= raw) < 0) { this.beat = 0.1; const c = v.geo.attributes.color, a = c.array; for (const k of this.black) { const q = 0.4; a[k * 3] += (0.052 - a[k * 3]) * q; a[k * 3 + 1] += (0.036 - a[k * 3 + 1]) * q; a[k * 3 + 2] += (0.042 - a[k * 3 + 2]) * q; } c.clearUpdateRanges(); c.needsUpdate = true; if (!f) this.black.clear(); }
    if (this.live) { const { top, goal } = this, q = 1 - Math.exp(-raw * (f ? 14 : 5)); for (const k of this.live) if (goal[k] > NONE && top[k] !== goal[k]) top[k] += (goal[k] - top[k]) * q; this.pic.needsUpdate = true; if (f) this.age.needsUpdate = true; if (!f && (this.soft -= raw) < 0) { for (const k of this.live) top[k] = goal[k]; this.live = null; } }
    const e = this.embers; if (!f && !w.water && e && e.length) { if (R() < dt * 5) { const k = e[R() * e.length | 0], [x, z] = at(k), y = w.h[k] + w.melt[k]; if (!(w.roof && w.roof[k])) { v.bit(x, y + 0.3, z, { c: '#ffb52e', c2: '#5a4848', a: 0.4, b: 2.1, life: 2.2, vx: 0.4, vy: 2.6 + R() * 1.6 }); for (let i = 0; i < 3; i++) v.bit(x, y + 0.1, z, { look: 'hard', c: '#ffcf52', c2: '#ff4a10', a: 0.12, b: 0.04, life: 0.8, g: 9, vx: (R() - 0.5) * 3, vy: 3 + R() * 2, vz: (R() - 0.5) * 3 }); } } if (this.vents.length && R() < dt * Math.min(9, this.vents.length * 0.5)) { const k = this.vents[R() * this.vents.length | 0], [x, z] = at(k); v.bit(x, Math.max(0, w.h[k]) + 0.5, z, { c: '#ffffff', c2: '#c9d2d8', a: 0.6, b: 2.6, life: 2.2, vx: R() - 0.3, vy: 1.6, vz: R() - 0.5 }); } }
  }
}
