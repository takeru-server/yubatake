// 湯畑の南側の遠景。写真の画素を、撮影位置から見た面に貼る（tools/make_minami.py）。奥行きは推定
import * as THREE from 'three';
import { photoMat } from './yama.js';
import { hotelKit } from './hotel.js';
export async function buildMinami({ put, block, U, wallM, H }) {
  const J = await (await fetch('./assets/minami/minami.json')).json(), t = new THREE.TextureLoader().load('./assets/minami/minami.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const m = photoMat(U, wallM)(t), { nightWall } = hotelKit({ block, put, U, photo: null }), C = {}, F = THREE.Float32BufferAttribute;
  const geo = (P, V, mt) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new F(P, 3)); g.setAttribute('uv', new F(V, 2)); g.computeVertexNormals(); put(g, mt); };
  for (const o of J) { const v = o.v, T = THREE.ShapeUtils.triangulateShape(v.map(q => new THREE.Vector2(q[3] * 3.8, q[4])), []), ix = T.flat(); geo(ix.flatMap(i => v[i].slice(0, 3)), ix.flatMap(i => v[i].slice(3)), m); if (!o.d) continue;
    const c = C[o.c] ??= nightWall(new THREE.MeshStandardMaterial({ color: o.c, roughness: .9, side: THREE.DoubleSide })), P = [], y0 = Math.min(...v.map(q => q[1])); const mx = v.reduce((s, q) => s + q[0], 0) / v.length + 8.15, mz = v[0][2] - 6.55, l = Math.hypot(mx, mz), dx = mx / l * o.d, dz = mz / l * o.d; v.forEach((a, i) => { const b = v[(i + 1) % v.length]; P.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0] + dx, b[1], b[2] + dz, a[0], a[1], a[2], b[0] + dx, b[1], b[2] + dz, a[0] + dx, a[1], a[2] + dz); });   // 奥行きは撮影位置から遠ざかる向きへ
    geo(P, Array(P.length / 3 * 2).fill(0), c);
    // 人で見えない足元：暗い壁で地面まで
    if (/壁|塔$|棟$|御座之湯$|覆い屋|店$|家$|小屋$/.test(o.n)) { const L = v.filter(q => q[1] < y0 + 1.2), x0 = Math.min(...L.map(q => q[0])), x1 = Math.max(...L.map(q => q[0])), z = v[0][2], g = Math.min(H(x0, z), H(x1, z)) - .5; if (y0 > g) { const q = new THREE.BoxGeometry(x1 - x0, y0 - g, o.d * .9); q.translate((x0 + x1) / 2, (y0 + g) / 2, z - o.d * .5 - .3); put(q, C['#2b2522'] ??= nightWall(new THREE.MeshStandardMaterial({ color: '#5a554d', roughness: .95 }))); } } }
}
