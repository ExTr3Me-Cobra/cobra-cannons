// Stones that fly out of a crater, bounce, roll and lie there for a while. Only for the eye: nothing in the rules knows of them, and every screen has its own.
import * as T from './lib/three.js?h=865732442';
const MOST = 220;
export class Stones {
  constructor(w, stage) {
    this.w = w; this.list = []; const g = new T.SphereGeometry(0.5, 5, 4).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 0.82 + 0.3 * Math.sin(Math.round(x * 50) * 1.3 + Math.round(y * 50) * 2.1 + Math.round(z * 50) * 0.7); p.setXYZ(i, x * s * 1.25, y * s * 0.85, z * s); } g.computeVertexNormals();
    const m = this.m = new T.InstancedMesh(g, new T.MeshLambertMaterial(), MOST); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; m.setColorAt(0, new T.Color(1, 1, 1)); this.o = new T.Object3D(); this.c = new T.Color(); stage.add(m);
  }
  /** One more, of size s and color [r, g, b] as the land is painted. The oldest makes room. */
  add(x, y, z, vx, vy, vz, s, c) { if (this.list.length >= MOST) this.list.shift(); this.list.push({ x, y, z, vx, vy, vz, s, c, a: Math.random() * 6, b: Math.random() * 6, wa: (Math.random() - 0.5) * 14, wb: (Math.random() - 0.5) * 14, t: 0, life: 3.5 + Math.random() * 3 }); }
  get moving() { return this.list.some(q => !q.lies || q.t > q.life - 0.6); }
  step(dt) {
    const { w, o, m, c } = this; if (!this.list.length) { if (m.visible) m.visible = false; return; }
    for (const q of this.list) {
      q.t += dt; if (q.lies) { if (!q.dug) { const y = w.at(q.x, q.z, q.y); if (y < q.y - q.s * 0.5 - 0.2) q.lies = false; } continue; }      // the ground went from under it
      q.vy -= 18 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.wa * dt; q.b += q.wb * dt; const y = w.at(q.x, q.z, q.y + 1) + q.s * 0.3, hot = w.liquid(q.x, q.z, q.y); if ((q.y < 0 && y < 0) || (hot != null && q.y < hot)) { q.t = 99; continue; }
      if (q.y > y) continue; const fast = -q.vy; if (y - q.y > 1.5) { q.vx *= -0.4; q.vz *= -0.4; q.x += q.vx * dt * 2; q.z += q.vz * dt * 2; if (w.at(q.x, q.z, q.y + 1) > q.y + 1) q.t = 99; continue; }      /* against a wall: back */
      q.y = y; if (fast < 2.2) { const n = w.normal(q.x, q.z); if (n.y > 0.8 && Math.hypot(q.vx, q.vz) < 1.2) { q.lies = true; continue; } q.vy = 0; q.vx = q.vx * 0.86 + n.x * 0.9; q.vz = q.vz * 0.86 + n.z * 0.9; } else { q.vy = fast * 0.34; q.vx *= 0.6; q.vz *= 0.6; } q.wa *= 0.7; q.wb *= 0.7;
    }
    this.list = this.list.filter(q => q.t < q.life); let i = 0; for (const q of this.list) { o.position.set(q.x, q.y, q.z); o.rotation.set(q.a, q.b, 0); o.scale.setScalar(q.s * Math.min(1, (q.life - q.t) / 0.6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i++, c.setRGB(...q.c)); }
    m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
}
