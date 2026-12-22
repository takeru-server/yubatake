// 平の家の右隣、山形屋根が2つ並ぶ黒い建物（湯畑草菴）。寸法はストリートビュー（Google、2026年10月）の3地点から割り出した
// 推定：奥行き（8m）、店の中の奥、北側の側面の下のほう
import * as THREE from 'three';
import { hotelKit } from './hotel.js';
import { photoKit, KURO } from './photo.js';
import { photoMat } from './yama.js';
import { asphalt } from './michi.js';
export const kuroPhoto = photoKit(KURO);
export function buildKuro({ frame, block, put, prism, U, wallM, scene, H }, K) {
  const { nightWall, push } = hotelKit({ block, put, U, photo: new URLSearchParams(location.search).get('photo') === '0' ? null : kuroPhoto });
  const M = (color, roughness = .8, o = {}) => nightWall(new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...o })), top = { defines: { STANDARD: '', PH_TOP: '' } };
  const wood = M('#2b2523'), back = M('#1b1817', .9), cream = M('#c9a679', .85), white = M('#d3cdbf', .8), plas = M('#a6a9ad', .85), tile = M('#83868a', .55, top), stone = M('#77777a', .9), side = M('#3a3432', .85), panel = M('#cfccc6', .7), dark = M('#15120f', .95), floor = M('#6f625c', .9), inn = M('#2c2723', .8, { emissive: '#c98a50', emissiveIntensity: 0 }), red = M('#a8483a', .7), orange = M('#d08a3c', .7);
  // 撮影地点から見えない店の奥と路地の塀：写っている部分を延ばして作った絵（tools/make_oku.py、推定）
  const oku = n => { const t = new THREE.TextureLoader().load('./assets/kuro/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return M('#ffffff', .85, { map: t }); }, hei = oku('hei');
  const lamp = M('#e4ddd0', .7, { emissive: '#ffe9c8', emissiveIntensity: 0 }); // 夜に光る店の奥（奥の絵がそのまま明るくなる）
  for (const m of [lamp, inn]) { m.userData.town = 1; wallM.push(m); }
  const f = frame([-26.26, 15.42], [-24.79, 7.556]), U4 = [[0, 0], [1, 0], [1, 1], [0, 1]], D = -8, xz = (s, d) => { const p = f.p(s, 0, d); return [p[0], p[2]]; };
  const W = (m, s0, s1, y0, y1, d) => push(f, m, [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]], U4), S = (m, s, d0, d1, y0, y1) => push(f, m, [[s, y0, d0], [s, y0, d1], [s, y1, d1], [s, y1, d0]], U4), poly = (m, Q, d) => { for (let i = 1; i + 1 < Q.length; i++) push(f, m, [[...Q[0], d], [...Q[i], d], [...Q[i + 1], d], [...Q[i + 1], d]], U4); };
  const WU = (m, s0, s1, y0, y1, d, a, b) => { const u = s => (s - a) / (b - a), v = y => (y - 5.7) / 3; push(f, m, [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]], [[u(s0), v(y0)], [u(s1), v(y0)], [u(s1), v(y1)], [u(s0), v(y1)]]); };
  const disc = (s, y, d, r, m, r0 = 0, h = .05) => { const g = r0 ? new THREE.RingGeometry(r0, r, 40) : new THREE.CircleGeometry(r, 40); g.rotateY(f.ry); g.translate(...f.p(s, y, d)); put(g, m); const c = new THREE.CylinderGeometry(r, r, h, 40, 1, true); c.rotateX(Math.PI / 2); c.rotateY(f.ry); c.translate(...f.p(s, y, d - h / 2)); put(c, m); };

  // 2階の格子：実物の画像を正面向きに直した絵（tools/make_kuro.py）
  const flat = n => { const t = new THREE.TextureLoader().load('./assets/kuro/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const m = photoMat(U, wallM)(t); m.userData.ph = 1; return m; }, koushi = (m => { const f0 = m.onBeforeCompile; m.onBeforeCompile = h => { f0(h); h.fragmentShader = h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb*=mix(.09,1.,smoothstep(.10,.34,l)); }'); }; m.customProgramCacheKey = () => 'koushi'; return m; })(flat('koushi')), dai = flat('dai'), uk = (s, y) => [(s + 1.75) / 8.05, (y - 8.65) / 6.7];
  const polyK = (Q, d) => { for (let i = 1; i + 1 < Q.length; i++) { const T = [Q[0], Q[i], Q[i + 1], Q[i + 1]]; push(f, koushi, T.map(q => [...q, d]), T.map(q => uk(...q))); } };
  // ---- 山形の棟が2つ。c=中心、a・b=左右の端、w=丸窓の位置 ----
  for (const [c, a, b, w] of [[-.02, -1.68, 1.63, .24], [4.45, 2.68, 6.2, 4.44]]) {
    const hw = Math.max(c - a, b - c), Y = 13.58, A = 15.26, line = s => A - Math.abs(s - c) / hw * (A - Y);
    prism([xz(a + .02, -.2), xz(b - .02, -.2), xz(b - .02, D), xz(a + .02, D)], 8.8, Y, side, tile); poly(side, [[a, Y], [b, Y], [c, A]], D); W(back, a, b, 8.8, Y, -.185);
    // 縦格子・丸窓・丸い飾り：1枚の平らな面に実物の画像を映す（桟を立体にすると、側面に画像が伸びて太い縞になり、CGらしく見えた）
    polyK([[a, 8.95], [b, 8.95], [b, Y], [c, A], [a, Y]], 0); for (const s of [a, b]) S(wood, s, -.3, 0, 8.8, Y);
    for (const [p, q] of [[a, a + .3], [b - .3, b]]) { block(f, p, q, 5.6, 8.95, -.3, .015, wood); block(f, p - .05, q + .05, 5.0, 6.33, -.36, .06, stone); } block(f, a, b, 8.68, 8.97, -.3, .03, wood); polyK([[a, 8.68], [b, 8.68], [b, 8.97], [a, 8.97]], .034);
    disc(c + .02, 14.13, .012, .47, lamp, 0, .01);
    // 白い破風（2段）と瓦屋根
    const tp = 15.98, tY = 13.9, o = 2.04 / 1.68 * hw, P = (g, t) => { const s = c + g * hw * (1 - t) + g * 0, u = [c, A + (tp - A) * t], v = [c + g * (hw + (o - hw) * t), Y + (tY - Y) * t]; return [u, v]; };
    for (const g of [-1, 1]) { const st = [[0, .42, .2], [.42, .76, .29], [.76, 1, .37]]; for (const [t0, t1, d] of st) { const [u0, v0] = P(g, t0), [u1, v1] = P(g, t1); push(f, white, [[...u0, d], [...v0, d], [...v1, d], [...u1, d]], U4); push(f, white, [[...u0, 0], [...v0, 0], [...v0, d], [...u0, d]], U4); push(f, white, [[...v0, d], [...v0, D], [...v1, D], [...v1, d]], U4); }
      const [u, v] = P(g, 1); push(f, white, [[c + g * hw, Y, .2], [c + g * hw, Y, D], [...v, D], [...v, .2]], U4); push(f, tile, [[...u, .42], [...v, .42], [...v, D], [...u, D]].map(q => [q[0], q[1] + .07, q[2]]), U4); push(f, tile, [[...u, .42], [...v, .42], [v[0], v[1] + .07, .42], [u[0], u[1] + .07, .42]], U4);
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]), an = Math.atan2(v[1] - u[1], v[0] - u[0]); for (let d = .36; d > D; d -= .27) { const q = new THREE.CylinderGeometry(.05, .05, l, 6, 1); q.rotateZ(an - Math.PI / 2); q.rotateY(f.ry); q.translate(...f.p((u[0] + v[0]) / 2, (u[1] + v[1]) / 2 + .09, d)); put(q, tile); } }
    block(f, c - .13, c + .13, tp + .02, tp + .3, D, .44, tile); block(f, c - .17, c + .17, tp, tp + .42, .36, .5, tile);
  }
  // 棟のあいだの板壁、紋、谷の樋
  W(cream, 1.6, 2.72, 5.6, 13.75, -.35); disc(2.2, 11.99, -.338, .3, lamp, 0, .01); prism([xz(1.6, -.36), xz(2.72, -.36), xz(2.72, D), xz(1.6, D)], 5, 13.6, side, tile); block(f, 1.95, 2.35, 13.6, 13.78, D, -.1, wood);
  // 両脇：白い箱（室外機の目隠し）
  for (const [s0, s1] of [[6.18, 6.34], [-1.86, -1.66]]) block(f, s0, s1, 9.66, 11.85, -.52, -.1, panel);

  // ---- 1階：柱の奥へ引っ込んだ店先 ----
  push(f, floor, [[-1.7, 5.74, .05], [6.3, 5.74, .05], [6.3, 5.74, -2.4], [-1.7, 5.74, -2.4]], U4); block(f, -1.7, 6.3, 4.4, 5.735, -2.4, .04, stone); push(f, dark, [[-1.7, 8.72, 0], [6.2, 8.72, 0], [6.2, 8.72, -2.4], [-1.7, 8.72, -2.4]], U4); prism([xz(-1.66, -2.42), xz(6.18, -2.42), xz(6.18, D), xz(-1.66, D)], 4.4, 8.8, side, tile);
  S(side, 6.19, -2.42, -.3, 4.6, 8.8); block(f, 6.25, 7.35, 4.6, 8.3, -1.7, -1.55, side); W(hei, 6.2, 7.4, 5.0, 8.3, -1.54);
  S(back, -1.62, -2.4, -.3, 5.7, 8.7); S(wood, 1.42, -2.4, -.3, 5.7, 8.7); S(plas, 2.9, -2.4, -.3, 5.7, 8.7); S(plas, 6.0, -2.4, -.55, 5.7, 8.7);
  // 店の中（2026年10月の画面では品物や張り紙が見える。並びと品物は推定。以前は写真を延ばした絵で、近くで見るとちぎれて見えた）
  { const L = [-1.6, 1.4, 5.76, 8.66, 2.02], A = [2.92, 5.98, 5.76, 8.66, 2.27], { M: E } = K, y = 5.76; K.heya(f, L, { oku: 'oku', hd: 'hako', mg: 'zakka', no: 1, nh: 1 }); K.mise(f, -1.4, -.2, y, .78, -.95, -1.5, 'fukuro', 1); K.shima(f, .15, 1.25, y, 1.5, -1.35, -1.85, 'zakka'); block(f, -1.55, 1.38, 7.98, 8.1, -1.02, -.94, wood); K.men(f, E.kan, 'menu', -1.3, -.05, 7.3, 7.95, -.93, 2); K.noren(f, 'noD', .1, 1.35, 7.45, 7.95, -.93); for (const s of [-1, .1, 1]) K.tama(f, s, 8.2, -.6, .08);
    K.heya(f, A, { oku: 'kissa', hd: 'menu', mg: 'hako', no: 1, nh: 1 }); for (const [a, b] of [[2.95, 3.7], [5.2, 5.95]]) { block(f, a, b, y, y + .5, -.95, -.85, wood); K.men(f, K.gara, null, a, b, y + .5, 8.1, -.88); for (const s of [a, b - .06]) block(f, s, s + .06, y, 8.1, -.95, -.84, wood); } block(f, 2.93, 5.97, 8.06, 8.2, -.96, -.82, wood); K.noren(f, 'noD', 3.78, 5.14, 7.45, 8.04, -.86); K.shima(f, 3.1, 3.9, y, 1.1, -1.5, -2.0, 'hako'); for (const s of [3.5, 4.45, 5.4]) K.tama(f, s, 8.25, -.5, .08); }
  // 店先の物：家の形の看板、長いす、ソフトクリーム、立て看板、品物の台
  block(f, 1.8, 2.6, 5.75, 7.22, -.2, .04, wood); W(red, 1.92, 2.48, 6.5, 7.15, .05); for (const c of [2.0, 2.4]) for (const g of [-1, 1]) push(f, white, [[c, 7.55, .1], [c + g * .24, 7.27, .1], [c + g * .24, 7.18, .1], [c, 7.45, .1]], U4);
  block(f, -1.6, -.32, 6.0, 6.08, .3, .72, wood); for (const s of [-1.55, -.42]) block(f, s, s + .06, 5.3, 6.0, .34, .68, wood);
  { const c = (r0, r1, y0, y1, m) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 20, 1); g.translate(...f.p(-.78, (y0 + y1) / 2, -.27)); put(g, m); }; c(.09, .16, 5.74, 6.36, orange); c(.19, .17, 6.36, 6.56, white); c(.16, .12, 6.56, 6.74, white); c(.1, .02, 6.74, 6.95, white); }
  for (const [s0, m] of [[-.46, panel], [.05, panel]]) { push(f, m, [[s0, 5.5, .92], [s0 + .5, 5.5, .92], [s0 + .5, 6.72, .74], [s0, 6.72, .74]], U4); push(f, m, [[s0, 5.5, .5], [s0 + .5, 5.5, .5], [s0 + .5, 6.72, .72], [s0, 6.72, .72]], U4); }
  block(f, 5.0, 5.82, 6.5, 6.56, -.5, .1, wood); block(f, 5.05, 5.78, 6.56, 6.62, -.45, .05, wood); push(f, dai, [[5.05, 6.625, .05], [5.78, 6.625, .05], [5.78, 6.66, -.45], [5.05, 6.66, -.45]], U4); for (const s of [5.05, 5.72]) block(f, s, s + .05, 5.5, 6.5, -.25, -.2, wood);

  // ---- 店の前：石畳・白い線・車道・足元の影。石畳は約11cm角で、溝の向きが1つおきに変わる（ストリートビューを真上から見た形に直して確かめた） ----
  const mesh = (Ds, S, col, m, up) => { const p = [], uv = [], c = [], I = [], n = Ds.length; S.forEach((s, i) => Ds.forEach((d, j) => { const q = f.p(s, 0, d); p.push(q[0], H(q[0], q[2]) + up, q[2]); uv.push(s / 1.84, d / 1.84); c.push(1, 1, 1, col(s, d)); if (i && j) { const a = (i - 1) * n + j - 1, b = a + n; I.push(a, a + 1, b, b, a + 1, b + 1); } })); const g = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', p, 3], ['uv', uv, 2], ['color', c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; scene.add(o); };
  const T = (n, srgb) => { const t = new THREE.TextureLoader().load('./assets/kuro/' + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, G = (a, n, k) => new THREE.MeshStandardMaterial({ map: T(a, 1), normalMap: T(n), normalScale: new THREE.Vector2(k, k), roughness: .86, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const R = (a, b, st) => Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => a + i * st), e = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), ends = s => e((s + 3.2) / 1.6) * e((13 - s) / 3), Q = R(-3.2, 13, .4);
  mesh(R(2.3, 8.3, .4), Q, (s, d) => ends(s) * e((8.3 - d) / 3.2), asphalt(G('asph', 'asphN', .7)), .035); mesh(R(-.4, 2.4, .2), Q, ends, G('ishi', 'ishiN', .9), .045);
  mesh([2.38, 2.5], Q, s => ends(s) * .55, new THREE.MeshStandardMaterial({ color: '#b9babb', roughness: .9, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), .055);
  const ao = new THREE.MeshBasicMaterial({ color: '#0b0a0c', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); mesh([-.1, .1, .25, .45, .75, 1.2], R(-1.9, 6.5, .2), (s, d) => .62 * Math.exp(-Math.max(d, 0) * 3.2) * e((s + 1.9) / .3) * e((6.5 - s) / .3) * (d > 1.1 ? 0 : 1), ao, .06); mesh([.2, .3, .5, .7, .95, 1.1], R(-1.7, .7, .1), (s, d) => .5 * e((d - .2) / .2) * e((1.1 - d) / .25) * e((s + 1.7) / .2) * e((.7 - s) / .2), ao, .062);
}
