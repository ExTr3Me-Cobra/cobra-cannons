// Less to draw, and nobody sees a difference.
import * as T from './lib/three.js?h=865732442';
/** Many things of one kind that stand all over the map, in squares: a square that is out of sight is not drawn, and neither is its shadow when that cannot be seen. To use like one InstancedMesh whose things stay about where they are. spots: [[x, z], ...]. */
export class Herd {
  constructor(geo, look, spots, side = 62) {
    const at = new Map(); this.place = spots.map(([x, z]) => { const s = Math.floor(x / side + 0.5) + ',' + Math.floor(z / side + 0.5); if (!at.has(s)) at.set(s, []); const l = at.get(s); l.push(0); return [l, l.length - 1]; });
    this.geometry = geo; this.group = new T.Group(); const of = new Map(); for (const l of at.values()) { const m = new T.InstancedMesh(geo, look, l.length); of.set(l, m); this.group.add(m); } for (const p of this.place) p[0] = of.get(p[0]); const all = this.group.children; this.instanceMatrix = { set needsUpdate(v) { for (const m of all) { m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; } } };
  }
  setMatrixAt(i, m) { const [q, n] = this.place[i]; q.setMatrixAt(n, m); }
  set castShadow(v) { for (const m of this.group.children) m.castShadow = v; }
  set receiveShadow(v) { for (const m of this.group.children) m.receiveShadow = v; }
  set visible(v) { this.group.visible = v; }
  get visible() { return this.group.visible; }
}
/** Makes one mesh of all that hang in this group and look the same. Only for parts that do not move by themselves. */
export function fuse(g) {
  const kinds = new Map(); for (const m of [...g.children]) if (m.isMesh && !m.isInstancedMesh) { if (!kinds.has(m.material)) kinds.set(m.material, []); kinds.get(m.material).push(m); }
  for (const [look, list] of kinds) { if (list.length < 2) continue; const P = [], Q = []; for (const m of list) { m.updateMatrix(); const e = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; e.applyMatrix4(m.matrix); P.push(...e.attributes.position.array); Q.push(...e.attributes.normal.array); g.remove(m); m.geometry.dispose(); } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(Q), 3)); const one = new T.Mesh(geo, look); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; g.add(one); }
}
/** Gives back what the graphics chip holds for everything in here: the shapes, where the copies stand, and the pictures that belong to it alone. */
export function free(stage, keep) { stage.traverse(m => { if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); for (const k of m.material ? [m.material].flat() : []) if (k.map && !keep.has(k.map)) k.map.dispose(); }); }
