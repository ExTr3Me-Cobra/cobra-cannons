// Colors that Samsung's browser leaves alone, taken over from Cobra Keys. Its forced dark mode turns bright backgrounds, borders and dark words of a page around, whatever
// the page asks for, but not a picture (a canvas). So in that browser alone, every element with such colors gets a canvas behind its words, painted with the very colors its
// style asks for (cx: a canvas; px, pxb, pxt, pxh ...: what is hidden of the element itself). It follows by itself: whatever changes on the page is looked at again before the
// next picture of the screen. What it cannot see are ::before and ::after, so nothing with a color of its own that matters is made with those.
import { note } from './diag.js?v=2701010606';
const $ = id => document.getElementById(id);
const skin = { on: /SamsungBrowser/.test(navigator.userAgent), of: new WeakMap(), live: new Set(), ro: null, mo: null, timer: 0, pics: new Map(), drawn: new Map(), icons: new WeakMap(), edges: new WeakMap(), flames: new Set(), again: () => {} };
const skinNot = 'canvas, svg, svg *, video, input, select, option, textarea, script, style, link, br';
const skinRgb = s => { const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(s || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
const skinLit = (s, least) => { const c = skinRgb(s); return !!c && Math.max(c[0], c[1], c[2]) * c[3] >= least; };
/** Splits at the commas (or spaces) that stand outside every bracket. */
function skinParts(s, at = ',') { const out = ['']; let deep = 0; for (const ch of s) { if (ch === '(') deep++; if (ch === ')') deep--; if (ch === at && !deep) out.push(''); else out[out.length - 1] += ch; } return out.map(x => x.trim()).filter(Boolean); }
/** One gradient as the browser writes it: { kind, repeat, head, stops: [[color, place, unit], ...] }, or null for one that is not painted here. */
function skinGrad(s) {
  const m = /^(repeating-)?(linear|radial|conic)-gradient\((.*)\)$/.exec(s); if (!m) return null; const parts = skinParts(m[3]), head = /^(rgba?\(|transparent)/.test(parts[0]) ? '' : parts.shift(), stops = [];
  for (const p of parts) { const bits = skinParts(p, ' '), col = bits.shift(); if (!skinRgb(col)) return null; if (!bits.length) stops.push([col, null, '%']); for (const b of bits) { const q = /^(-?[\d.]+)(%|px|deg)$/.exec(b); if (!q) return null; stops.push([col, +q[1], q[2]]); } }
  return stops.length > 1 ? { kind: m[2], repeat: !!m[1], head, stops } : null;
}
const CSS_ = `  .px { background-color: transparent !important; background-image: none !important; } .px, .pxb { isolation: isolate; } .pxb { border-color: transparent !important; } .pxp { position: relative; } .pxn { transition: none !important; } .pxo { overflow: clip !important; overflow-clip-margin: border-box; }
  .pxh { box-shadow: none !important; } .pxt { -webkit-text-stroke-color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .pxt :not(.pxt) { -webkit-text-fill-color: currentcolor; } .pxw { -webkit-text-fill-color: transparent !important; }
  canvas.cx { position: absolute !important; display: block !important; z-index: -1 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; max-width: none !important; max-height: none !important; min-width: 0 !important; border-radius: 0 !important; opacity: 1 !important; animation: none !important; transform: none !important; pointer-events: none !important; } canvas.cx.ring { z-index: auto !important; }
  .pxi { isolation: isolate; } .pxg { object-position: -9999px -9999px !important; background: transparent !important; } .pxs > :not(.pxf) { visibility: hidden !important; } .pxf, .pxf canvas { visibility: inherit; display: block; }`;
function skinStops(stops, full) {
  const at = stops.map(([c, n, u]) => [c, n == null ? null : u === '%' ? n / 100 : u === 'deg' ? n / 360 : n / full]); if (at[0][1] == null) at[0][1] = 0; if (at[at.length - 1][1] == null) at[at.length - 1][1] = 1;
  for (let i = 1; i < at.length; i++) { if (at[i][1] == null) { let k = i; while (at[k][1] == null) k++; const from = at[i - 1][1], step = (at[k][1] - from) / (k - i + 1); for (let j = i; j < k; j++) at[j][1] = from + step * (j - i + 1); } at[i][1] = Math.max(at[i][1], at[i - 1][1]); }
  return at;
}
function skinFill(x, q, w, h) {
  const put = (gr, stops) => { let last = null; for (const [c, p] of stops) { if (p < 0) { last = c; continue; } if (last && p > 0) gr.addColorStop(0, last); last = null; gr.addColorStop(Math.min(1, p), c); } if (last) gr.addColorStop(0, last); return gr; };
  const spot = s => { const m = /at (-?[\d.]+)(%|px) (-?[\d.]+)(%|px)/.exec(s); return m ? [m[2] === '%' ? w * m[1] / 100 : +m[1], m[4] === '%' ? h * m[3] / 100 : +m[3]] : [w / 2, h / 2]; };
  if (q.kind === 'linear') {
    const m = /^(-?[\d.]+)deg/.exec(q.head), to = { 'to right': 90, 'to left': 270, 'to top': 0, 'to bottom': 180 }[q.head], a = (m ? +m[1] : to == null ? 180 : to) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(h * dy), cx = w / 2, cy = h / 2;
    return put(x.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2), skinStops(q.stops, len));
  }
  const [cx, cy] = spot(q.head); if (q.kind === 'conic') { const st = skinStops(q.stops, 1), end = st[st.length - 1][1], all = []; for (let k = 0; k < (q.repeat && end > 0 ? Math.ceil(1 / end) : 1); k++) for (const [c, p] of st) if (k * end + p <= 1) all.push([c, k * end + p]); return put(x.createConicGradient(-Math.PI / 2, cx, cy), all); }
  const r = Math.max(1, Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))); return put(x.createRadialGradient(cx, cy, 0, cx, cy, r), skinStops(q.stops, r));
}
/** What an element looks like by its own style, read while nothing of it is hidden. Null: nothing that needs painting. */
/** Looks at an element again once a picture it needs is there. */
function skinWhen(img, el) { if (img.skinned) return img.skinned.add(el); const all = img.skinned = new Set([el]), done = () => { delete img.skinned; for (const e of all) skin.again(e); }; img.addEventListener('load', done, { once: true }); img.addEventListener('error', () => { delete img.skinned; }, { once: true }); }
/** A picture as a background. Gives null where it is of a kind that is left alone. */
function skinUrl(g, size, el) {
  const m = /^url\("(.*)"\)$/.exec(g), at = m && m[1]; if (!at || at.length > 60000 || !/^(cover|contain|auto|100% 100%)$/.test(size)) return null;
  let img = skin.pics.get(at); if (!img) { img = new Image(); img.src = at; if (skin.pics.size > 300) skin.pics.clear(); skin.pics.set(at, img); } if (!img.complete) { skinWhen(img, el); return null; }
  return img.naturalWidth ? { img, size } : null;
}
/** Draws a picture into a box the way the page would. */
function skinPic(x, img, how, w, h) { const a = img.naturalWidth, b = img.naturalHeight, k = how === 'cover' ? Math.max(w / a, h / b) : how === 'contain' ? Math.min(w / a, h / b) : how === 'auto' || how === 'none' ? 1 : 0, iw = k ? a * k : w, ih = k ? b * k : h; x.imageSmoothingQuality = 'high'; x.drawImage(skinVec(img), (w - iw) / 2, (h - ih) / 2, iw, ih); }
/** Every shape of an icon with its place and its colors, or null where it holds something that is not known here. Samsung's browser changes the colors in a picture made of shapes even while it is drawn on a canvas, so the shapes are drawn one by one. */
function skinShapes(root, box) {
  const out = [], base = root.getScreenCTM(); if (!base || Math.abs(base.a * base.d - base.b * base.c) < 1e-6) return null; const back = base.inverse();
  const url = s => { const m = /^url\("?#([^")]+)"?\)/.exec(s); return m && (root.querySelector('#' + CSS.escape(m[1])) || $(m[1])); };
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('.pxf, defs, symbol')) continue; const tag = e.localName; if (/^(g|title|desc|defs)$/.test(tag)) { if (getComputedStyle(e).maskImage !== 'none' && getComputedStyle(e).maskImage) return null; continue; } let path = '', from = e, m = back.multiply(e.getScreenCTM()); const f = getComputedStyle(e); if (f.clipPath !== 'none') return null; if (f.visibility === 'hidden' && !root.classList.contains('pxs') || f.display === 'none') continue;
    if (tag === 'use') { from = $((e.getAttribute('href') || '').slice(1)); if (!from || from.localName !== 'path') return null; }
    const v = n => from[n].baseVal.value, arc = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
    if (from.localName === 'path') path = from.getAttribute('d'); else if (tag === 'circle') path = arc(v('cx'), v('cy'), v('r'), v('r')); else if (tag === 'ellipse') path = arc(v('cx'), v('cy'), v('rx'), v('ry')); else if (tag === 'line') path = `M${v('x1')} ${v('y1')}L${v('x2')} ${v('y2')}`;
    else if (tag === 'polyline' || tag === 'polygon') path = 'M' + e.getAttribute('points') + (tag === 'polygon' ? 'z' : ''); else if (tag !== 'rect') return null;
    let clear = 1; for (let q = e; q !== root; q = q.parentElement) clear *= +getComputedStyle(q).opacity;
    const ink = (s, more) => { if (s === 'none') return null; const g = url(s); if (!g) return skinRgb(s) ? [s, +more] : null; if (g.localName !== 'linearGradient') return null; const b = e.getBBox(), at = n => g[n].baseVal.valueInSpecifiedUnits / (g[n].baseVal.unitType === 2 ? 100 : 1); return [{ line: [b.x + at('x1') * b.width, b.y + at('y1') * b.height, b.x + at('x2') * b.width, b.y + at('y2') * b.height], stops: [...g.querySelectorAll('stop')].map(t => [t.offset.baseVal, getComputedStyle(t).stopColor]) }, +more]; };
    out.push({ m: [m.a, m.b, m.c, m.d, m.e, m.f].map(n => +n.toFixed(4)), path, rect: tag === 'rect' ? [v('x'), v('y'), v('width'), v('height'), Math.max(v('rx'), v('ry'))] : 0, clear, fill: ink(f.fill, f.fillOpacity), even: f.fillRule === 'evenodd' || from.getAttribute('fill-rule') === 'evenodd', stroke: parseFloat(f.strokeWidth) ? ink(f.stroke, f.strokeOpacity) : null, wide: parseFloat(f.strokeWidth), cap: f.strokeLinecap, join: f.strokeLinejoin, dash: f.strokeDasharray === 'none' ? [] : f.strokeDasharray.split(/[ ,]+/).map(parseFloat), off: parseFloat(f.strokeDashoffset) || 0 });
  }
  return out;
}
function skinDraw(x, list, kx, ky, box) {
  const color = ([c, a]) => { if (typeof c === 'string') return c; const g = x.createLinearGradient(...c.line); for (const [at, col] of c.stops) g.addColorStop(at, col); return g; };
  for (const o of list) {
    x.setTransform(kx, 0, 0, ky, -box.x * kx, -box.y * ky); x.transform(...o.m); let p; if (o.rect) { p = new Path2D(); p.roundRect(...o.rect); } else p = new Path2D(o.path);
    if (o.fill) { x.globalAlpha = o.clear * o.fill[1]; x.fillStyle = color(o.fill); x.fill(p, o.even ? 'evenodd' : 'nonzero'); }
    if (o.stroke) { x.globalAlpha = o.clear * o.stroke[1]; x.strokeStyle = color(o.stroke); x.lineWidth = o.wide; x.lineCap = o.cap; x.lineJoin = /^(round|bevel)$/.test(o.join) ? o.join : 'miter'; x.miterLimit = 4; x.setLineDash(o.dash); x.lineDashOffset = o.off; x.stroke(p); }
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
}
/** A picture that is made of shapes (a face nobody chose, a bot, the crown), drawn the same way. Gives the picture itself for every other kind. */
function skinVec(img) {
  const at = img.currentSrc || img.src; if (!at.startsWith('data:image/svg+xml')) return img; let c = skin.drawn.get(at); if (c) return c;
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;width:256px'; d.innerHTML = decodeURIComponent(at.slice(at.indexOf(',') + 1)); const el = d.firstElementChild; document.body.appendChild(d);
  try { const box = el.viewBox.baseVal; el.setAttribute('width', 256); el.setAttribute('height', 256 * box.height / box.width); const list = skinShapes(el, box); if (list) { c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * box.height / box.width); skinDraw(c.getContext('2d'), list, c.width / box.width, c.height / box.height, box); } } finally { d.remove(); }
  skin.drawn.set(at, c || img); return c || img;
}
/** An icon: painted once as a picture, which then lies in the icon itself, in place of its lines. */
function skinIcon(el) {
  const had = skin.icons.get(el), mine = el.querySelector('.pxf'); if (mine && (!had || had.f !== mine)) mine.remove(); el.classList.remove('pxs'); const box = el.viewBox && el.viewBox.baseVal; if (!box || !box.width) return;
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) { if (had) el.classList.add('pxs'); return; } if (el.querySelector('foreignObject:not(.pxf), animate, animateTransform') ) { if (had) { had.f.remove(); skin.icons.delete(el); } return; }
  let moves = false; for (const a of el.getAnimations({ subtree: true })) { if (a.effect.getComputedTiming().endTime === Infinity) { if (a.effect.target !== el) moves = true; } else if (a.playState === 'running') a.finished.then(() => skin.again(el)).catch(() => {}); } if (moves) skin.flames.add(el); else skin.flames.delete(el);
  const d = Math.min(3, devicePixelRatio || 1), k = Math.max(d * Math.max(el.clientWidth || r.width, 1) / box.width, Math.sqrt(20000 / (box.width * box.height))), cw = Math.min(2048, Math.round(box.width * k)), ch = Math.min(2048, Math.round(box.height * k));
  const reel = el.closest('#reels') && cw + el.innerHTML; if (reel && !had) { let pic = skin.pics.get(reel); if (!pic) { const all = skinShapes(el, box); if (all) { pic = document.createElement('canvas'); pic.width = cw; pic.height = ch; skinDraw(pic.getContext('2d'), all, cw / box.width, ch / box.height, box); if (skin.pics.size > 60) skin.pics.clear(); skin.pics.set(reel, pic); } } if (pic) return put(null, x => x.drawImage(pic, 0, 0)); }
  const list = skinShapes(el, box); if (!list) { if (had) { had.f.remove(); skin.icons.delete(el); } return; } const text = cw + ' ' + ch + JSON.stringify(list); if (had && had.text === text && had.f.parentNode === el) { el.classList.add('pxs'); return; }
  put(text, x => skinDraw(x, list, cw / box.width, ch / box.height, box));
  function put(text, draw) { let f = had && had.f; if (!f) { f = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject'); f.setAttribute('class', 'pxf'); f.appendChild(document.createElement('canvas')); }
  skin.icons.set(el, { f, text }); for (const [n, v] of [['x', box.x], ['y', box.y], ['width', box.width], ['height', box.height]]) f.setAttribute(n, v);
  const c = f.firstChild; c.width = cw; c.height = ch; c.style.cssText = `width:${box.width}px;height:${box.height}px`; draw(c.getContext('2d')); if (f.parentNode !== el) el.appendChild(f); el.classList.add('pxs'); }
}
/** The edge and the hard shadow of big letters, if they have them. */
const skinEdge = (f, p) => { const n = parseFloat(f.webkitTextStrokeWidth) || 0; if (!n) return null; const shut = p.closest('.pxt'); if (shut && skin.edges.has(shut)) return skin.edges.get(shut); const e = skinEdgeNow(f, n); skin.edges.set(p, e); return e; };      // (read before it is hidden, and kept)
const skinEdgeNow = (f, n) => { const m = /^(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px/.exec(f.textShadow); return { n, c: f.webkitTextStrokeColor, drop: m && [m[1], +m[2], +m[3]] }; };
/** Words whose color would be changed: dark ones, and those with a real color. White and gray ones stay as they are. */
const skinHue = c => !!c && c[3] >= 0.05 && (Math.max(c[0], c[1], c[2]) < 140 || Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) >= 40);
const skinCut = (e, f) => { if (f.textOverflow !== 'ellipsis' || !e.clientWidth) return false; const x = skin.pen || (skin.pen = document.createElement('canvas').getContext('2d')); x.font = `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; return x.measureText(e.textContent.trim()).width > e.clientWidth - parseFloat(f.paddingLeft) - parseFloat(f.paddingRight) + 1; };
/** The element that is to paint these words when nothing around them paints: the block they stand in. */
function skinInk(p) {
  let host = null; for (let e = p; e && e !== document.body; e = e.parentElement) { const f = getComputedStyle(e), o = skin.of.get(e); if (o && !o.v.ring && !o.v.dim && (o.v.back || o.v.ink || o.v.rim)) return null; if (o && o.v.dim) return e;      /* a dark box on a bright one: its words lie on it, not under it */ if (!host && !/^(inline|contents)$/.test(f.display)) host = e; if (host && (f.animationName !== 'none' || /auto|scroll/.test(f.overflowY + f.overflowX))) return host === e && e.scrollHeight > e.clientHeight + 1 ? null : host; }
  return host;
}
function skinRead(el) {
  const f = getComputedStyle(el), v = {}; if (f.display === 'contents') return null;
  v.fade = /background|border|all/.test(f.transitionProperty) && f.transitionDuration.split(',').some(t => parseFloat(t) > 0); v.words = f.webkitBackgroundClip === 'text' || f.backgroundClip === 'text';
  const sizes = skinParts(f.backgroundSize), layers = f.backgroundImage === 'none' ? [] : skinParts(f.backgroundImage).filter(g => g !== 'none').map((g, i) => /^url\(/.test(g) ? skinUrl(g, sizes[i % sizes.length], el) : skinGrad(g)); if (layers.includes(null)) return v.fade ? { none: true, fade: true } : null;
  v.color = f.backgroundColor; v.layers = layers; v.pulse = false; v.moves = /bulbs|sheen/.test(f.animationName); v.size = sizes[0]; v.sizes = sizes; v.spots = skinParts(f.backgroundPosition); v.drop = /glow|tease/.test(f.animationName) ? [] : skinDrops(f.boxShadow);
  v.back = skinLit(v.color, 60) || v.pulse || layers.some(q => q.img || q.stops.some(([c]) => skinLit(c, q.kind === 'conic' ? 40 : 30))); v.dim = !v.back && (skinLit(v.color, 10) || layers.some(q => q.stops.some(([c]) => skinLit(c, 10)))); if (v.dim) v.back = true;
  v.edge = [['Top', 0], ['Right', 1], ['Bottom', 2], ['Left', 3]].map(([n]) => [f['border' + n + 'Style'] === 'none' ? 0 : parseFloat(f['border' + n + 'Width']) || 0, f['border' + n + 'Color'], f['border' + n + 'Style']]);
  v.rim = v.edge.some(([w, c, how]) => w && /solid|dashed/.test(how) && skinLit(c, 30)) && !(v.edge.some(e => !skinRgb(e[1]) || skinRgb(e[1])[3] === 0) && v.edge.some((e, i) => e[0] > 5));
  if (el.tagName === 'IMG') { v.back = v.dim = false; v.ring = true; if (f.animationName === 'none' && f.display !== 'none') { if (el.complete && el.naturalWidth) { v.pic = true; v.fit = f.objectFit; v.clear = +f.opacity; v.tint = f.filter; } else if (!el.complete) skinWhen(el, el); } }      // (a picture cannot hold a canvas: the ring around it lies beside it, in the same place)
  if (!v.back && !v.rim && !v.pic && !v.drop.length) return v.fade ? { none: true, fade: true } : null;
  v.round = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(n => f['border' + n + 'Radius'].split(' ')[0]); v.still = f.position === 'static'; v.shut = /hidden|clip/.test(f.overflowX) || /hidden|clip/.test(f.overflowY); v.rolls = /auto|scroll/.test(f.overflowY + f.overflowX);
  return v;
}
/** Takes the paint off an element again. */
/** The hard shadows of an element: under it (buttons, cards) and rings inside it. Soft ones stay with the page. */
function skinDrops(s) { if (!s || s === 'none') return []; const out = []; for (const p of skinParts(s)) { const m = /^(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px( inset)?$/.exec(p); if (!m || +m[4]) return []; if (m[6]) { if (+m[5]) out.push({ inner: true, c: m[1], wide: +m[5] }); } else if (+m[2] || +m[3]) out.push({ c: m[1], x: +m[2], y: +m[3] }); } return out; }
function skinOff(el) { const o = skin.of.get(el); if (o) { o.c.remove(); skin.ro.unobserve(el); skin.of.delete(el); skin.live.delete(el); for (const p of o.said) p.classList.remove('pxt'); } el.classList.remove('px', 'pxb', 'pxp', 'pxo', 'pxw', 'pxi', 'pxg', 'pxh'); }
/** Looks at these elements and everything in them, and paints what needs it. */
function skinLook(roots) {
  const all = new Set(); for (const r of roots) { if (!r.isConnected || !r.matches) continue; if (!r.matches(skinNot) && r !== document.body) all.add(r); for (const el of r.querySelectorAll('*')) if (!el.matches(skinNot)) all.add(el); }
  for (const r of roots) if (r.isConnected && r.querySelectorAll) for (const c of r.querySelectorAll('canvas.cx')) if (!c.classList.contains('page') && ((c.classList.contains('ring') ? [...c.parentNode.children].map(e => skin.of.get(e)).find(o => o && o.c === c) : skin.of.get(c.parentNode)) || {}).c !== c) c.remove();      // (a copy of an element brings a copy of its canvas)
  for (const el of all) if (el.classList.contains('px') || el.classList.contains('pxb') || el.classList.contains('pxg')) el.classList.remove('px', 'pxb', 'pxg', 'pxo');
  const got = [], todo = []; for (const el of all) got.push([el, skinRead(el)]);
  for (const [el, v] of got) {
    if (v && v.fade) el.classList.add('pxn'); if (!v || v.none || (v.rolls && el.scrollHeight > el.clientHeight + 1)) { if ((skin.of.has(el) && !skin.of.get(el).v.ink) || (el.classList.contains('pxp') && !skin.of.has(el))) skinOff(el); continue; }
    take(el, v);
  }
  // words that nothing around them paints
  const inks = new Set(); for (const el of all) { const o = skin.of.get(el); if (!o || !o.v.ink) if (![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; if (o && o.v.ink) { inks.add(el); continue; } const look = getComputedStyle(el); if (!skinHue(skinRgb(look.color)) && !skinEdge(look, el) || el.closest('.pxw')) continue; const h = skinInk(el); if (h && h !== document.body && !h.matches(skinNot)) inks.add(h); }
  for (const el of inks) { const o = skin.of.get(el); if (o && !o.v.ink) { if (o.v.dim) o.v.dim = false; continue; } const f = getComputedStyle(el); take(el, { ink: true, edge: ['Top', 'Right', 'Bottom', 'Left'].map(n => [f['border' + n + 'Style'] === 'none' ? 0 : parseFloat(f['border' + n + 'Width']) || 0, '', '']), round: ['0px', '0px', '0px', '0px'], still: f.position === 'static', back: false, rim: false, layers: [] }); }
  function take(el, v) {
    let o = skin.of.get(el);
    if (!o) {
      if (v.still && !v.ring) { if (!el.classList.contains('pxp') && [...el.querySelectorAll('*')].some(k => k.offsetParent && !el.contains(k.offsetParent) && getComputedStyle(k).position === 'absolute')) return; el.classList.add('pxp'); }
      o = { c: document.createElement('canvas'), said: [] }; o.c.className = 'cx'; o.c.setAttribute('aria-hidden', 'true'); skin.of.set(el, o); skin.ro.observe(el);
    } else if (v.still && !v.ring) el.classList.add('pxp');      // its classes were written anew (className = ...): without this one its picture would lie over the whole screen
    if (v.ring) { let to = el; if (v.pic) while (to.previousElementSibling && !to.previousElementSibling.matches('canvas') && getComputedStyle(to.previousElementSibling).position === 'absolute') to = to.previousElementSibling; if (v.pic ? o.c.nextSibling !== to && !(o.c.parentNode === el.parentNode && o.c.compareDocumentPosition(el) & 4) : o.c.previousSibling !== el) { if (v.pic) to.before(o.c); else el.after(o.c); } o.c.classList.add('ring'); el.classList.toggle('pxg', !!v.pic); } else if (o.c.parentNode !== el) el.appendChild(o.c); o.v = v; el.classList.toggle('px', v.back); el.classList.toggle('pxi', !!v.ink); el.classList.toggle('pxb', v.rim); el.classList.toggle('pxh', !!(v.drop && v.drop.length)); el.classList.toggle('pxo', v.rim && (v.shut || v.rolls)); el.classList.toggle('pxw', !!v.words);
    if (v.moves || v.pulse) skin.live.add(el); else skin.live.delete(el); todo.push(el);
  }
  const size = todo.map(el => [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop]), words = todo.map((el, i) => { const { v } = skin.of.get(el); return size[i][0] && !v.ring && !v.dim ? skinRows(el, !!v.words) : null; });      // everything is measured before anything is painted
  todo.forEach((el, i) => skinPaint(el, false, size[i], words[i]));
  const icons = new Set(); for (const r of roots) if (r.isConnected && r.querySelectorAll) { if (r.closest('svg')) icons.add(r.closest('svg')); for (const e of r.querySelectorAll('svg')) icons.add(e); } for (const e of icons) if (!e.querySelector('symbol')) skinIcon(e);
  if ((skin.live.size || skin.flames.size) && !skin.timer) skin.timer = setInterval(() => { for (const el of [...skin.live]) { if (!el.isConnected) skin.live.delete(el); else if (!document.hidden && el.offsetWidth && getComputedStyle(el).visibility !== 'hidden') skinPaint(el, true); } for (const el of [...skin.flames]) { if (!el.isConnected) skin.flames.delete(el); else if (!document.hidden) skinIcon(el); } skin.mo.takeRecords(); if (!skin.live.size && !skin.flames.size) { clearInterval(skin.timer); skin.timer = 0; } }, 33);
}
function skinPaint(el, again, size, words) {
  const o = skin.of.get(el); if (!o) return; const v = o.v, [w, h, left, top] = size || [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop], c = o.c; if (!w || !h) return;
  const [bt, br, bb, bl] = v.edge.map(e => e[0]), d = Math.min(3, devicePixelRatio || 1); let k = Math.max(v.dim ? 1 : d, Math.sqrt(20000 / (w * h))); k = Math.min(k, Math.sqrt(2.4e6 / (w * h)));      // (never tiny: a small canvas would be drawn as a part of the page again)
  const cw = Math.max(1, Math.min(4096, Math.round(w * k))), ch = Math.max(1, Math.min(4096, Math.round(h * k))); const m = o.room = v.ring || v.words ? 0 : Math.max(0, ...(v.drop || []).filter(d => !d.inner).map(d => Math.max(Math.abs(d.x), Math.abs(d.y)) + 1), words && words.lines.some(l => l.edge) || again && o.room ? 9 : 0), pw_ = cw + Math.round(2 * m * cw / w), ph_ = ch + Math.round(2 * m * ch / h); if (c.width !== pw_ || c.height !== ph_) { c.width = pw_; c.height = ph_; }
  if (v.ring) { const s = c.style; s.left = left + 'px'; s.top = top + 'px'; s.width = w + 'px'; s.height = h + 'px'; }
  else if (!again) { const s = c.style; s.left = -bl - m + 'px'; s.top = -bt - m + 'px'; s.width = `calc(100% + ${bl + br + 2 * m}px)`; s.height = `calc(100% + ${bt + bb + 2 * m}px)`; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(cw / w, 0, 0, ch / h, m * cw / w, m * ch / h);
  let r = v.round.map(s => s.endsWith('%') ? Math.min(w, h) * parseFloat(s) / 100 : parseFloat(s) || 0); const f = Math.min(1, w / Math.max(1, r[0] + r[1], r[2] + r[3]), h / Math.max(1, r[1] + r[2], r[3] + r[0])); r = r.map(n => n * f);
  const box = () => { x.beginPath(); x.roundRect(0, 0, w, h, r); }, inner = () => x.roundRect(bl, bt, Math.max(0, w - bl - br), Math.max(0, h - bt - bb), r.map((n, i) => Math.max(0, n - [Math.max(bt, bl), Math.max(bt, br), Math.max(bb, br), Math.max(bb, bl)][i])));
  const fill = () => {
    x.fillStyle = v.color; x.fillRect(0, 0, w, h); const pw = w - bl - br, ph = h - bt - bb, m = /^([\d.]+)%/.exec(v.size), wide = m ? pw * m[1] / 100 : pw, off = m && wide !== pw ? (pw - wide) * parseFloat(getComputedStyle(el).backgroundPositionX) / 100 : 0;
    for (const q of [...v.layers].reverse()) { const tile = /^([\d.]+)px ([\d.]+)px$/.exec(v.sizes[v.layers.indexOf(q)] || ''); if (tile && !q.img) { const [tx, ty] = skinParts(getComputedStyle(el).backgroundPosition)[v.layers.indexOf(q)].split(' ').map(parseFloat), tw = +tile[1]; for (let at = bl + tx % tw - tw; at < w; at += tw) { x.save(); x.translate(at, bt + ty); x.beginPath(); x.rect(0, 0, tw, +tile[2]); x.clip(); x.fillStyle = skinFill(x, q, tw, +tile[2]); x.fillRect(0, 0, tw, +tile[2]); x.restore(); } continue; } x.save(); x.translate(bl, bt); if (q.img) skinPic(x, q.img, q.size, pw, ph); else if (wide === pw) { x.fillStyle = skinFill(x, q, pw, ph); x.fillRect(-bl, -bt, w, h); } else for (let at = off - Math.ceil((off + bl) / wide) * wide; at < pw + br; at += wide) { x.save(); x.translate(at, 0); x.fillStyle = skinFill(x, q, wide, ph); x.fillRect(0, -bt, wide + 0.5, h); x.restore(); } x.restore(); }
  };
  if (v.words) { if (!again || !o.lines) o.lines = skinWords(o, words || skinRows(el, true)); fill(); const t = o.t || (o.t = document.createElement('canvas')); t.width = cw; t.height = ch; const y = t.getContext('2d'); y.setTransform(cw / w, 0, 0, ch / h, 0, 0); y.fillStyle = '#fff'; skinSay(y, o.lines, true); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'source-over'; return; }      // (letters filled with a gradient)
  if (v.pic) { x.save(); x.beginPath(); inner(); x.clip(); x.translate(bl, bt); x.globalAlpha = v.clear; if (v.tint !== 'none') x.filter = v.tint; skinPic(x, el, v.fit, w - bl - br, h - bt - bb); x.restore(); }
  for (const d of v.drop || []) if (!d.inner) { x.save(); x.translate(d.x, d.y); box(); x.fillStyle = d.c; x.fill(); x.restore(); }
  if (v.back) { x.save(); box(); x.clip(); fill(); x.restore(); }
  for (const d of [...v.drop || []].reverse()) if (d.inner) { x.save(); x.beginPath(); inner(); x.clip(); x.strokeStyle = d.c; x.lineWidth = 2 * d.wide; x.beginPath(); inner(); x.stroke(); x.restore(); }
  if (v.rim) {
    const real = v.edge.filter(e => e[0]), same = real.every(e => e[1] === real[0][1]);
    if (v.edge[0][2] === 'dashed') { x.strokeStyle = v.edge[0][1]; x.lineWidth = bt; x.setLineDash([bt * 3, bt * 3]); x.beginPath(); x.roundRect(bt / 2, bt / 2, w - bt, h - bt, r.map(n => Math.max(0, n - bt / 2))); x.stroke(); x.setLineDash([]); }
    else if (same) { box(); inner(); x.fillStyle = real[0][1]; x.fill('evenodd'); }
    else [[0, 0, w, 0, w - br, bt, bl, bt], [w, 0, w, h, w - br, h - bb, w - br, bt], [w, h, 0, h, bl, h - bb, w - br, h - bb], [0, h, 0, 0, bl, bt, bl, h - bb]].forEach((p, i) => { if (!v.edge[i][0]) return; x.save(); x.beginPath(); x.moveTo(p[0], p[1]); for (let n = 2; n < 8; n += 2) x.lineTo(p[n], p[n + 1]); x.closePath(); x.clip(); box(); inner(); x.fillStyle = v.edge[i][1]; x.fill('evenodd'); x.restore(); });
  }
  if (!v.ring && !v.dim) { if (!again || !o.lines) o.lines = skinWords(o, words || skinRows(el, false)); skinSay(x, o.lines); }
  else if (o.said.length) o.lines = skinWords(o, { lines: [], said: new Set() });      // it was bright and is dark now: its words show themselves again
}
/** (skinWords: hides on the page what is painted instead.) Dark words on a bright background would be turned light. They are painted as well: every line of them as it lies on the page. */
function skinWords(o, { lines, said }) { for (const p of o.said) if (!said.has(p)) p.classList.remove('pxt'); for (const p of said) p.classList.add('pxt'); o.said = [...said]; return lines; }
/** How far an element is turned and how much it is scaled, with everything around it: [cos, sin, scale]. */
function skinTurn(el) { let a = 1, b = 0; for (let e = el; e && e !== document.body; e = e.parentElement) { const f = getComputedStyle(e); for (const m of [f.transform, f.rotate !== 'none' && f.rotate ? `rotate(${f.rotate})` : 'none', f.scale !== 'none' && f.scale ? `scale(${f.scale})` : 'none']) if (m && m !== 'none') { const q = new DOMMatrix(m), n = q.a * a - q.b * b; b = q.b * a + q.a * b; a = n; } } const k = Math.hypot(a, b) || 1; return [a / k, b / k, k]; }
function skinRows(el, every) {
  const lines = [], bound = el.getBoundingClientRect(), [co, si, k] = skinTurn(el), turned = Math.abs(si) > 0.001 && Math.abs(co) > 0.8, box = turned ? { left: 0, top: 0 } : bound, mx = bound.left + bound.width / 2, my = bound.top + bound.height / 2, flat = r => { if (!turned || !r) return r; const c = Math.abs(co), s = Math.abs(si), q = c * c - s * s, w = Math.max(0, (r.width * c - r.height * s) / q), h = (r.height * c - r.width * s) / q, x = r.left + r.width / 2 - mx, y = r.top + r.height / 2 - my, X = x * co + y * si + el.offsetWidth * k / 2, Y = y * co - x * si + el.offsetHeight * k / 2; return { left: X - w / 2, top: Y - h / 2, width: w, height: h }; }, said = new Set(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
  if (el.childNodes.length - (el.querySelector(':scope > canvas.cx') ? 1 : 0) === 1 && el.firstChild.nodeType === 3 && el.getAnimations().length && el.offsetHeight) {      // it spins or falls: its place on the screen says nothing, so the words go where the style puts them
    const f = getComputedStyle(el), c = skinRgb(f.color), n = p => parseFloat(f[p]) || 0, s = el.firstChild.data.trim(), box = /flex|grid/.test(f.display), x = skin.pen || (skin.pen = document.createElement('canvas').getContext('2d')), font = `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; if (!s || !every && (el.classList.contains('pxw') || !skinHue(c) && !skinEdge(f, el))) return { lines, said }; x.font = font; const m = x.measureText(s), tall = n('lineHeight') || n('fontSize') * 1.2;
    if (/center/.test(f.textAlign + (box ? f.justifyContent + f.placeItems : '')) && m.width <= el.offsetWidth) return { lines: [{ top: 0, x: (el.offsetWidth - m.width) / 2, y: box && /center/.test(f.alignItems) ? (el.offsetHeight - tall) / 2 : n('borderTopWidth') + n('paddingTop'), h: tall, s, f: font, c: f.color, a: 1, gap: f.letterSpacing, up: f.textTransform, edge: skinEdge(f, el) }], said: new Set([el]) };
  }
  for (let n; (n = walk.nextNode());) {
    const p = n.parentElement; if (!n.data.trim() || p.closest('svg')) continue; let own = p; while (own !== el && !(q => q && !q.v.ring && !q.v.dim)(skin.of.get(own))) own = own.parentElement; if (own !== el) continue;
    const f = getComputedStyle(p), c = skinRgb(f.color); if (!every && !skinHue(c) && !skinEdge(f, p) || p.classList.contains('pxw') && p !== el ) continue; let clear = 1; for (let q = p; q !== el; q = q.parentElement) clear *= +getComputedStyle(q).opacity; said.add(p);
    if (skinCut(p, f) && !turned) { const r = p.getBoundingClientRect(), x = skin.pen || (skin.pen = document.createElement('canvas').getContext('2d')), font = `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`, left = parseFloat(f.borderLeftWidth) + parseFloat(f.paddingLeft), room = p.clientWidth - parseFloat(f.paddingLeft) - parseFloat(f.paddingRight); x.font = font; let t = n.data.trim(); while (t && x.measureText(t + '…').width > room) t = t.slice(0, -1); lines.push({ top: r.top, x: (r.left - box.left) / k + left, y: (r.top - box.top) / k, h: r.height / k, s: t + '…', f: font, c: f.color, a: clear, gap: f.letterSpacing, up: f.textTransform, edge: skinEdge(f, p) }); continue; }
    let line = null; for (let i = 0; i < n.data.length;) { const step = n.data.codePointAt(i) > 0xffff ? 2 : 1; range.setStart(n, i); range.setEnd(n, i + step); const r = flat(range.getClientRects()[0]); const ch = n.data.slice(i, i + step); i += step; if (!r || !r.height) continue; if (!line || Math.abs(line.top - r.top) > r.height / 2) { if (!r.width) continue; lines.push(line = { top: r.top, x: (r.left - box.left) / k, y: (r.top - box.top) / k, h: r.height / k, s: '', f: `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`, c: f.color, a: clear, gap: f.letterSpacing, up: f.textTransform, edge: skinEdge(f, p) }); } line.s += ch; }
  }
  return { lines, said };
}
function skinSay(x, lines, plain) {
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  for (const l of lines) { x.font = l.f; if ('letterSpacing' in x) x.letterSpacing = l.gap === 'normal' ? '0px' : l.gap; const s = l.up === 'uppercase' ? l.s.toUpperCase() : l.s.replace(/\s+/g, ' '), m = x.measureText(s), up = m.fontBoundingBoxAscent, all = up + m.fontBoundingBoxDescent; const y = l.y + (l.h - all) / 2 + up; x.globalAlpha = l.a; if (l.edge && !plain) { x.lineJoin = 'miter'; x.miterLimit = 4; x.lineWidth = l.edge.n; const d = l.edge.drop; if (d) { x.fillStyle = x.strokeStyle = d[0]; x.strokeText(s, l.x + d[1], y + d[2]); x.fillText(s, l.x + d[1], y + d[2]); } x.strokeStyle = l.edge.c; x.strokeText(s, l.x, y); } if (!plain) x.fillStyle = l.c; x.fillText(s, l.x, y); }
  x.globalAlpha = 1; if ('letterSpacing' in x) x.letterSpacing = '0px';
}
/** Starts it, in Samsung's browser only. */
export function skinStart() {
  if (!skin.on || !window.ResizeObserver || !CanvasRenderingContext2D.prototype.roundRect) return;
  { const t = document.createElement('style'); t.id = 'skinCss'; t.textContent = CSS_; const old = $('skinCss'); if (old) old.remove(); document.head.append(t); }
  const stop = e => { try { skin.mo.disconnect(); skin.ro.disconnect(); clearInterval(skin.timer); for (const c of document.querySelectorAll('canvas.cx, .pxf')) c.remove(); for (const k of ['pxh', 'pxi', 'pxg', 'pxs', 'px', 'pxb', 'pxt', 'pxo', 'pxw', 'pxn', 'pxp']) for (const el of document.querySelectorAll('.' + k)) el.classList.remove(k); } catch (e2) {} skin.on = false; note('error', 'paint: ' + (e && e.stack || e)); };      // never in the way: at the first trouble the page is as it was
  skin.again = el => safe(() => { if (el.isConnected) skinLook([el.parentElement && el.parentElement !== document.body && el.tagName === 'IMG' ? el.parentElement : el]); });
  const safe = go => { if (!skin.on) return; try { go(); } catch (e) { return stop(e); } skin.mo.takeRecords(); };
  skin.ro = new ResizeObserver(list => safe(() => { const over = []; for (const { target } of list) { const o = skin.of.get(target); if (o && o.v.rolls && target.scrollHeight > target.clientHeight + 1) over.push(target); else skinPaint(target); } if (over.length) skinLook(over); }));      // (one that has to scroll now is left to the page)
  skin.mo = new MutationObserver(list => safe(() => {
    const roots = new Set(), said = new Set(), host = n => { let el = n && n.nodeType === 1 ? n : n && n.parentElement; const first = el; while (el && el !== document.body && !(q => q && !q.v.ring && !q.v.dim)(skin.of.get(el))) el = el.parentElement; if (el && skin.of.has(el)) said.add(el); else if (first && first !== document.body) roots.add(first); };
    for (const m of list) {
      const t = m.target; if (t.nodeType === 1 && t.matches(skinNot)) { const v = t.closest('svg'); if (v && !t.closest('.pxf')) roots.add(v); continue; }
      if (m.type === 'characterData') host(t); else if (m.type === 'childList') { for (const n of m.addedNodes) if (n.nodeType === 1 && !n.classList.contains('cx') && !n.classList.contains('pxf')) roots.add(n); if ([...m.removedNodes].some(n => n.nodeType === 1 && n.classList.contains('cx'))) roots.add(t); host(t); }
      else if (m.attributeName === 'style') { if (skin.of.has(t) ? /background|border|color/.test(t.getAttribute('style') || '') : /background|border/.test(t.getAttribute('style') || '')) roots.add(t); }
      else roots.add((m.attributeName === 'class' || t.tagName === 'IMG') && t.parentElement && t.parentElement !== document.body && !t.classList.contains('screen') ? t.parentElement : t);
    }
    for (const r of [...roots]) for (let p = r.parentElement; p; p = p.parentElement) if (roots.has(p)) { roots.delete(r); break; }
    if (roots.size) skinLook(roots); for (const el of said) if (el.isConnected) skinPaint(el);
  }));
  safe(() => skinLook([document.body])); document.fonts && document.fonts.ready.then(() => safe(() => skinLook([document.body]))); skin.mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'disabled', 'hidden', 'aria-pressed', 'aria-expanded', 'aria-disabled', 'transform'] });
  if (window.LIVE) LIVE.off(() => { skin.on = false; skin.ro.disconnect(); skin.mo.disconnect(); });
}
