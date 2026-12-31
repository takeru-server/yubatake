// 壁から石が突き出た黒い建物（山びこの右隣）。輪郭と石の位置は、ストリートビュー（Google、2026年10月）の2地点から読み取った（tools/make_hex.py）
// 推定：左端の幅約1m（山びこの陰）、奥行き、右の側面、屋根の色
import { saki } from './yomi.js';
import * as THREE from 'three'; import { V192 } from './iwa192.js';
import { hotelKit } from './hotel.js';
import { photoMat } from './yama.js';
import { V55 } from './yado55.js';
import { hexMise } from './misesaki2.js';
const V76 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v76') !== 'old';   // 頼朝の側の壁の長い石と、1階の開いた売り場。?v76=old で前の姿
export async function buildHex({ frame, block, put, U, wallM, H, K }) {
  const J = await (await saki('./assets/hex/hex.json')).json(), { nightWall, push } = hotelKit({ block, put, U, photo: null }), t = new THREE.TextureLoader().load('./assets/hex/wall.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const wall = photoMat(U, wallM)(t), C = (color, roughness = .9) => nightWall(new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide })), dark = C('#2e2d31'), roof = C('#3f4147', .8), face = C('#7b7a78'), rock = C('#77767a'), wood = C('#6f675f'), steel = C('#4a4a4e', .5);
  const kuro = C('#17171a'), isi = (V192 ? ['#7f7d79', '#6a6866', '#94918b', '#f0ece2', '#fbf7ec'] : ['#c9c6c0', '#aeaba8', '#dcd8cf']).map(c => C(c));   // v55：壁は黒い面、石は白っぽい石を1つずつ間をあけて置く（写真 1130-10・1130-12）
  const f = frame([-24.335, 1.45], [-22.934, -4.384]), uf = (s, y) => [(s + 1.2) / 6.8, (y - 5.2) / 9], U4 = [[0, 0], [1, 0], [1, 1], [0, 1]], D = -12.4, O = J.out;
  // 正面：輪郭どおりに切った1枚に、実物から取り出した絵を貼る。側面は輪郭を奥へ延ばす
  const g = new THREE.ShapeGeometry(new THREE.Shape(O.map(p => new THREE.Vector2(...p)))), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, ...uf(p.getX(i), p.getY(i)));
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(f.e[0], 0, f.e[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.n[0], 0, f.n[1])).setPosition(f.A[0], 0, f.A[1])); put(g, V55 ? kuro : wall);
  O.forEach((a, i) => { const b = O[(i + 1) % O.length]; push(f, i < 2 ? roof : dark, i >= 2 && i < 5 ? [[...a, -.55], [...b, -.55], [...b, D], [...a, D]] : [[...a, 0], [...b, 0], [...b, D], [...a, D]], U4); });
  // 石：絵の中の石と同じ位置に立体の石を置き、同じ絵を映す
  // v192：白く光る石は、屋根の下の縁・下の壁の一番上の段・右の縁の2列だけ。ほかは日陰の濃い灰色（写真 1130-10）
  const heri = (s, y) => { const L = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((s - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(s - a[0] - u * t, y - a[1] - v * t); }; return y > 9.98 && y < 10.35 || y > 11.3 && L([1.65, 13.65], [3.85, 11.35]) < .72 || y > 8.7 && y < 10 && L([4.85, 9.88], [4.05, 8.3]) < .80; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const oita = []; for (const [s, y, a, b] of J.stones) { if (V55) { if (oita.some(([p, q]) => Math.abs(p - s) < .36 && Math.abs(q - y) < .16)) continue; oita.push([s, y]); } const q = new THREE.IcosahedronGeometry(1, 1), P = q.attributes.position, V = q.attributes.uv, k = 1 + rnd() * .3; for (let i = 0; i < P.count; i++) { const x = P.getX(i), v = P.getY(i), z = P.getZ(i), j = 1 + .12 * Math.sin(x * 5 + s * 9) * Math.cos(v * 4 + y * 7), S = s + x * a * j, Y = y + v * b * j; V.setXY(i, ...uf(s + x * a * .8, y + v * b * .8)); P.setXYZ(i, ...f.p(V55 ? s + x * a * j * .72 : S, V55 ? y + v * b * j * .86 : Y, z * (V55 ? .12 : .13) * k * j)); } q.computeVertexNormals(); { const r = rnd(); put(q, V55 ? isi[V192 && heri(s, y) ? 3 + (r * 2 | 0) : r * 3 | 0] : wall); } }
  // 右の壁：手前の灰色の面と、横に並ぶ石。段の数と間隔はCC0写真 1130-10 から読み取った（1つずつの位置は推定）
  for (let i = 2; i < 5; i++) { const a = O[i], b = O[i + 1]; push(f, face, [[...a, 0], [...b, 0], [...b, -.55], [...a, -.55]], U4); }
  { const R = O.slice(2, 9), at = y => { for (let i = 0; i + 1 < R.length; i++) { const [a, b] = [R[i], R[i + 1]]; if (y <= a[1] && y >= b[1]) return a[0] + (b[0] - a[0]) * (a[1] - y) / (a[1] - b[1] || 1); } return null; };
    // v76：壁から長く突き出す石。段は縦0.48m・横0.64mおきで、1段下がるごとに手前へ約0.2mずれる（写真 1129-03・1130-12 から計算）。突き出し約0.4mは影の長さからの推定
    if (V76) for (let r = 0; r < 7; r++) for (let n = 0; n < 19; n++) { const d = -1.2 - n * .64 + r * .2 + (rnd() - .5) * .10, y = 11.0 - r * .48 + Math.max(0, r - 3) * .05 * -d * .4 + (rnd() - .5) * .08, s = at(y); if (s === null || d > -.75 || d < -12 || y < 7.95) continue;
      const q = new THREE.IcosahedronGeometry(1, 1), P = q.attributes.position, k = .88 + rnd() * .3, L = .22 + rnd() * .07, u = rnd() * 6, tl = (rnd() - .5) * .3; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), j = 1 + .16 * Math.sin(a * 4 + u) * Math.cos(b * 5 + u * 2) + .08 * Math.sin(c * 7 + u), w = .78 + .22 * a; P.setXYZ(i, ...f.p(s + .15 + a * L * j, y + b * .095 * k * j * w + a * .05, d + c * .13 * k * j * w + a * tl * .2)); } q.computeVertexNormals(); put(q, rock); }
    else for (let r = 0; r < 8; r++) for (let d = -.95 - (r % 2) * .1; d > -11.5; d -= .47) { const y = 11.1 - r * .41 + (rnd() - .5) * .08 + Math.max(0, r - 4) * .05 * -d * .4, s = at(y); if (s === null) continue; const q = new THREE.IcosahedronGeometry(1, 0), P = q.attributes.position, k = .85 + rnd() * .4, e = d + (rnd() - .5) * .1; for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f.p(s + P.getX(i) * .11 * k, y + P.getY(i) * .085 * k, e + P.getZ(i) * .13 * k)); q.computeVertexNormals(); put(q, rock); } }
  // 張り出しの下の1階：腰壁、ガラスの窓と戸、品書きの板（CC0写真 1130-12 では張り出しの下が暗く、人と日傘に隠れる。形は推定）
  { const q = d => { const p = f.p(1.62, 0, d); return [p[0], p[2]]; }, w = frame(q(-.9), q(-11.3)), Y = 5.62, T = 7.56, o = .84, kabe = dark, kiW = steel, shiro = face;
    const bays = [0, 1, 2, 3].map(i => { const a = .2 + i * 2.55, dr = i === 1 || i === 3; return [a, a + 2.3, dr ? Y + .04 : Y + .72, dr, V76 && i < 2]; }); /* 5番目＝開いた売り場（戸も窓も無い） */ hexMise(f, w, bays, { put, U, wallM, K, H });   // 店の中・傘・白い台・立て看板
    block(w, 0, w.L, 5.2, Y + .03, 0, o - .06, kabe); block(w, 0, w.L, T - .17, T + .06, 0, o - .06, kabe); for (const [a, b] of [[0, .2], ...(V76 ? [] : [[2.5, 2.75]]), [5.05, 5.3], [7.6, 7.85], [10.15, w.L]]) block(w, a, b, 5.2, T, 0, o - .06, kabe); block(w, -.02, w.L, T - .16, T + .06, 0, o + .04, kiW); for (let i = 0; i < 4; i++) { const a = .2 + i * 2.55, b = a + 2.3, dr = i === 1 || i === 3; if (V76 && i < 2) { const e = i ? b : b + .25; block(w, a, e, 5.2, Y + .84, o - .5, o - .04, kabe); block(w, a, e, Y + .84, Y + .89, o - .54, o + .02, wood); continue; } const y0 = dr ? Y + .04 : Y + .72; block(w, a, b, 5.2, y0, dr ? 0 : o - .04, o + .02, dr ? face : kiW); const n = dr ? 2 : 4; for (let k = 0; k <= n; k++) { const s = a + (b - a) * k / n; block(w, s - .035, s + .035, y0, T - .16, o - .03, o + .05, wood); } for (const y of dr ? [y0 + .06, y0 + .8] : [y0 + .03, y0 + .62]) block(w, a, b, y - .03, y + .03, o - .03, o + .045, wood); if (!dr) { block(w, a + .1, a + .62, Y + .1, Y + .66, o, o + .05, shiro); block(w, a + .15, a + .57, Y + .48, Y + .6, o + .045, o + .055, dark); for (let k = 0; k < 4; k++) block(w, a + .16, a + .5, Y + .16 + k * .07, Y + .18 + k * .07, o + .045, o + .055, dark); } }
    for (const s of [.08, ...(V76 ? [] : [2.62]), 5.17, 7.72, 10.2]) block(w, s - .06, s + .06, 5.2, T, 0, o + .06, dark); }
  // 木の台と細長い机
  block(f, 0, 2.25, 5.55, 5.72, 0, .82, wood); for (const s of [.1, 1.1, 2.1]) block(f, s, s + .1, 5, 5.56, .05, .74, wood); block(f, .1, 1.7, 6.66, 6.73, .02, .4, wood); block(f, .1, .17, 5.72, 7.75, .3, .37, steel);
  for (const s of [.7, 1.2]) { block(f, s - .16, s + .16, 6.36, 6.4, .45, .77, steel); for (const [a, b] of [[-.14, .47], [.11, .47], [-.14, .72], [.11, .72]]) block(f, s + a, s + a + .03, 5.72, 6.36, b, b + .03, steel); }
}
