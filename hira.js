// 平の家（そば・宿）と、後ろの高い棟。寸法はストリートビュー（Google、2026年10月）の3地点から割り出した
// 推定：後ろの棟の右半分と奥行き、右の側面、入口の中
import * as THREE from 'three';
import { hotelKit } from './hotel.js';
import { photoKit, HIRA } from './photo.js';
import { kit } from './kanban.js';
import { V55 } from './yado55.js';
import { hiraMise } from './misesaki2.js';
export const hiraPhoto = photoKit(HIRA);
export function buildHira({ frame, block, put, prism, U, H, road, wallM, K }) {
  const { nightWall, sf, greyG, push, pane, sash, pipe, rnd, tx } = hotelKit({ block, put, U, photo: new URLSearchParams(location.search).get('photo') === '0' ? null : hiraPhoto });
  const M = (color, roughness = .75, o = {}) => nightWall(new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...o })), nor = r => tx('shops/clay_plaster_nor.jpg', 0, r), yel = M('#f2c470', .9, { normalMap: nor([3, 3]) }), wood = M('#3a2822'), tile = M('#4e525a', .5, { defines: { STANDARD: '', PH_TOP: '' } }), white = M('#d9d5c8', .8), stone = M('#6e716c', .85), dark = M('#1c1714', .9), red = M('#a3203a', .85), board = M('#dedacb', .7), frameM = M('#23262e', .6), pave = M('#6b6a69', .95), slate = M('#3b3230', .7, { defines: { STANDARD: '', PH_TOP: '' } });
  const f = frame([-27.93, 25.65], [-26.37, 18.47]), L = f.L, G = 5.72, U4 = [[0, 0], [1, 0], [1, 1], [0, 1]], xz = (s, d) => { const p = f.p(s, 0, d); return [p[0], p[2]]; }, W = (m, s0, s1, y0, y1, d) => push(f, m, [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]], U4), poly = (m, Q, d) => { for (let i = 1; i + 1 < Q.length; i++) push(f, m, [[...Q[0], d], [...Q[i], d], [...Q[i + 1], d], [...Q[i + 1], d]], U4); };
  // 斜めの瓦屋根（先の丸い瓦を並べる）
  const eave = (s0, s1, yf, df, yb, rows = 1) => { const t = .1, T = [[s0, yf, df], [s1, yf, df], [s1, yb, 0], [s0, yb, 0]], B = T.map(q => [q[0], q[1] - t, q[2]]); push(f, tile, T, U4); push(f, wood, [B[3], B[2], B[1], B[0]], U4); push(f, tile, [B[0], B[1], T[1], T[0]], U4); push(f, wood, [B[1], [s1, yf - t, 0], T[2], T[1]], U4); push(f, wood, [[s0, yf - t, 0], B[0], T[0], T[3]], U4);
    const l = Math.hypot(df, yb - yf), a = Math.atan2(yb - yf, df); for (let s = s0 + .1; s < s1; s += .27) { const c = new THREE.CylinderGeometry(.05, .05, l, 8, 1); c.rotateX(Math.PI / 2); c.rotateX(a); c.rotateY(f.ry); c.translate(...f.p(s, (yf + yb) / 2 + .02, df / 2)); put(c, tile); } };
  // 切妻屋根（正面が三角）。上の面・白い軒裏・黒い縁
  const gable = (sL, yL, sA, yA, sR, yR, d0, d1, t) => { for (const [a, ya, b, yb] of [[sL, yL, sA, yA], [sA, yA, sR, yR]]) { push(f, slate, [[a, ya, d1], [b, yb, d1], [b, yb, d0], [a, ya, d0]], U4); push(f, white, [[a, ya - t, d0], [b, yb - t, d0], [b, yb - t, d1], [a, ya - t, d1]], U4); push(f, frameM, [[a, ya - t, d1], [b, yb - t, d1], [b, yb, d1], [a, ya, d1]], U4); push(f, frameM, [[b, yb - t, d0], [a, ya - t, d0], [a, ya, d0], [b, yb, d0]], U4); } for (const [s, y] of [[sL, yL], [sR, yR]]) push(f, frameM, [[s, y - t, d0], [s, y - t, d1], [s, y, d1], [s, y, d0]], U4); };
  const win = (s0, s1, y0, y1, d, n, k = 3, on = rnd() < .5) => { pane(f, s0, s1, y0, y1, d - .06, k, on); sash(f, s0, s1, y0, y1, -d + .06, [...Array(n - 1)].map((_, i) => (i + 1) / n), frameM, .05); };

  // ---- 手前の棟（3階建て、切妻） ----
  prism([xz(0, -.12), xz(L, -.12), xz(L, -9), xz(0, -9)], 8.6, 15.15, yel, slate); prism([xz(.36, -3.6), xz(L, -3.6), xz(L, -9), xz(0, -9), xz(0, -1.6), xz(.36, -1.6)], 4.4, 8.6, wood, slate);
  W(yel, 0, L, 8.6, 10.25, 0); W(yel, 0, L, 11.3, 13.3, 0); poly(yel, [[0, 14.55], [L, 14.55], [L, 15.4], [3.55, 16.85], [0, 15.4]], 0); push(f, yel, [[0, 8.6, -.12], [0, 8.6, 0], [0, 15.2, 0], [0, 15.2, -.12]], U4); push(f, yel, [[L, 8.6, 0], [L, 8.6, -.12], [L, 15.2, -.12], [L, 15.2, 0]], U4);
  for (const [y0, y1, a] of [[10.25, 11.3, 6.1], [13.3, 14.55, 6.5]]) { W(yel, 0, .28, y0, y1, 0); W(yel, 3.12, 4.28, y0, y1, 0); W(yel, a, L, y0, y1, 0); win(.28, 3.12, y0, y1, -.05, 4, 1); win(4.28, a, y0, y1, -.05, 2, 1); }
  gable(-.72, 15.42, 3.55, 17.1, 7.95, 15.42, -9, .45, .3); W(wood, 1.6, 5.6, 16.02, 16.06, .02);
  // 2階・3階の張り出し：梁、縦格子の手すり、柱、瓦のひさし、のれん
  for (const [y, top, edge, rl] of [[9.5, 11.62, 11.72, .74], [12.42, 14.7, 14.8, .76]]) { const d = .32; block(f, .05, 6.65, y, y + .28, 0, d, wood); block(f, .05, 6.65, y + rl - .07, y + rl, d - .1, d - .02, wood); block(f, .05, 6.65, y + .3, y + .34, d - .09, d - .03, wood); for (let s = .14; s < 6.6; s += .125) block(f, s, s + .06, y + .28, y + rl - .05, d - .085, d - .04, wood); for (const s of [.05, 3.32, 6.53]) block(f, s, s + .12, y + .2, top, d - .13, d - .01, wood); block(f, .05, 6.65, top - .16, top, d - .13, d - .01, wood); eave(-.28, 6.92, edge, .52, edge + .24); }
  const { hata, e: eK } = kit({ put, U });
  // のぼり旗：左の角「そばうどん」、右「群馬の地酒」、1階の入口の両脇に細い旗2本。字は写真で読めた言葉を自分で描いた。布の揺れ方と竿は推定
  for (const [k, a, b, y0, y1, d, g] of [['hata1', -.30, .20, 9.72, 11.62, .56, .05], ['hata2', 6.10, 6.62, 9.72, 11.6, .56, -.06], ['hata3', 5.42, 5.72, 7.14, 8.28, .58, .03], ['hata3', 7.12, 7.42, 7.36, 8.42, .5, -.48]]) { hata(f, k, a, b, y0, y1, d, { nage: g, nami: .06 }); block(f, a - .05, a - .025, y0 - .25, y1 + .12, d - .012, d + .012, frameM); block(f, a - .05, b + .03, y1 + .005, y1 + .025, d - .01, d + .01, frameM); block(f, a - .05, a - .025, y1 - .3, y1 - .27, .1, d, frameM); }
  // 看板：屋号の板と、縦の行灯看板（正面と右側面）
  push(f, wood, [[2.82, 12.02, .36], [4.76, 12.02, .36], [4.76, 12.6, .46], [2.82, 12.6, .46]], U4); block(f, 2.84, 4.74, 12.04, 12.58, 0, .36, wood);
  block(f, 6.9, 7.62, 9.5, 14.35, -.02, .12, board); block(f, 7.42, 7.62, 9.5, 14.35, -.79, .12, board); for (const y of [9.47, 11.02, 12.72, 14.33]) block(f, 6.84, 7.66, y, y + .07, -.83, .15, frameM); for (const [s, d] of [[6.86, .13], [7.63, .13], [7.63, -.81]]) block(f, s, s + .05, 9.4, 14.5, d - .05, d + .02, frameM);
  for (const s of [1.55, 5.68]) { block(f, s - .08, s + .08, 9.1, 9.32, .06, .22, frameM); block(f, s - .02, s + .02, 9.3, 9.4, 0, .16, frameM); }

  // ---- 1階：瓦のひさし、のれん、窓、石の腰壁、奥まった入口、品書きの板 ----
  eave(-.95, 8.05, 8.72, .55, 8.86); block(f, -.6, 7.9, 8.42, 8.6, .1, .22, wood); push(f, wood, [[-.1, 8.05, .22], [5.35, 8.05, .22], [5.35, 8.62, .22], [-.1, 8.62, .22]], U4); push(f, wood, [[5.35, 8.45, .1], [L, 8.45, .1], [L, 8.65, .1], [5.35, 8.65, .1]], U4);
  const c0 = xz(5.33, .22), c1 = xz(5.78, -.32), ch = frame(c0, c1), rt = frame(c1, xz(5.78, -3.6)); for (const [p, s0, s1] of [[f, .36, 5.33], [ch, 0, ch.L], [rt, 0, rt.L]]) { const d = p === f ? .22 : 0, R = (m, a, b, y0, y1, e = 0) => push(p, m, [[a, y0, d + e], [b, y0, d + e], [b, y1, d + e], [a, y1, d + e]], U4); R(stone, s0, s1, 4.6, 6.38, .03); push(p, stone, [[s0, 6.38, d], [s0, 6.38, d + .03], [s1, 6.38, d + .03], [s1, 6.38, d]], U4); R(yel, s0, s1, 6.38, 6.98); R(wood, s0, s1, 6.98, 7.08, .02); }
  W(wood, .36, 1.02, 6.38, 8.1, .24); for (let y = 6.5; y < 8.1; y += .2) block(f, .36, 1.02, y, y + .015, .22, .255, dark); push(f, wood, [[.36, 4.6, -1.6], [.36, 4.6, .24], [.36, 8.6, .24], [.36, 8.6, -1.6]], U4);
  for (const [a, b, n] of [[1.02, 2.7, 2], [2.86, 4.42, 2], [4.58, 5.33, 1]]) sash(f, a, b, 7.08, 8.08, -.26, [...Array(n - 1)].map((_, i) => (i + 1) / n), frameM, .05); for (const s of [2.7, 4.42]) block(f, s, s + .16, 6.38, 8.1, .2, .26, wood); for (const p of [ch, rt]) { sash(p, .0, p === ch ? p.L : 1.2, 7.08, 8.08, .02, [], frameM, .05); } push(rt, wood, [[1.2, 7.08, 0], [rt.L, 7.08, 0], [rt.L, 8.6, 0], [1.2, 8.6, 0]], U4); push(ch, wood, [[0, 8.08, 0], [ch.L, 8.08, 0], [ch.L, 8.6, 0], [0, 8.6, 0]], U4);
  W(dark, 5.7, L, 5.6, 8.6, -3.55); push(f, dark, [[7.28, 5, .1], [7.28, 5, -3.6], [7.28, 8.6, -3.6], [7.28, 8.6, .1]], U4); push(f, dark, [[5.35, 8.5, -3.6], [L, 8.5, -3.6], [L, 8.5, .2], [5.35, 8.5, .2]], U4);
  eK(f, 'noren', 5.62, 7.12, 7.88, 8.44, .31, 0); for (const s of [-.12, 1.6, 3.52, 5.45, 7.2]) block(f, s, s + .13, 8.34, 8.5, .28, .4, board);
  hiraMise(f, { put, U, wallM, K, H }, { rt });   // 品書き板・生け花・のれん・コーン・客席
  // 左の脇：勝手口の低い屋根
  prism([xz(-1.05, -2.6), xz(0, -2.6), xz(0, -9), xz(-1.05, -9)], 4.4, 8.0, wood, slate); push(f, slate, [[-1.2, 7.95, -9], [-1.2, 7.95, -2.4], [0, 8.6, -2.4], [0, 8.6, -9]], U4);
  for (const [d, y] of [[-7.2, 13.4], [-7.2, 10.6], [-3.6, 13.3], [-3.6, 10.5]]) { push(f, dark, [[-.01, y, d - .25], [-.01, y, d + .25], [-.01, y + .95, d + .25], [-.01, y + .95, d - .25]], U4); }

  // ---- 後ろの高い棟 ---- 位置・高さ・段違いの形・右側の窓は、ストリートビューとCC0写真 1130-10 の2方向から計算。左側と裏は推定
  { const D = -7.1, s0 = -.7, s1 = 8.5, c = 3.7, e = 20.65, T1 = -17.1, T2 = -22.1, B = -27.5, box = (a, b, d0, d1, y0, y1) => prism([xz(a, d0), xz(b, d0), xz(b, d1), xz(a, d1)], y0, y1, yel, slate);
    box(s0, s1, D, T1, 4.4, e); box(s0 + 1, s1, T1, B, 4.4, e); box(4.9, s1, T1, T2, e, 24.0); poly(yel, [[s0, e], [s1, e], [c, 22.2]], D); gable(s0 - .65, 21.02, c, 22.48, s1 + .5, 21.02, T1 + .02, D + .55, .24); gable(s0 + .4, 20.98, c, 22.3, s1 + .45, 20.98, B - .3, T1, .22);
    gable(3.9, 25.0, 4.0, 25.02, s1 + .55, 24.05, T2 - .35, T1 + .75, .2); poly(yel, [[4.9, 24], [s1, 24], [4.9, 24.85]], T1); poly(yel, [[s1, 24], [4.9, 24], [4.9, 24.85]], T2);
    block(f, -1, 4.9, 23.55, 24.35, T1 - .3, T1, yel); block(f, -1, -.6, 21, 24.35, T1 - 4, T1, yel);
    for (let s = s0 + .9; s < s1 - .7; s += .16) { const h = 22.05 - Math.abs(s - c) * .31; if (h > 20.85) block(f, s, s + .07, 20.85, h, D, D + .05, wood); }
    for (const [a, b] of [[-.1, 2.2], [5.9, 8.25]]) { win(a, b, 18.85, 20.1, D + .1, 2, 1); block(f, a - .1, b + .1, 18.2, 18.28, D, D + .45, wood); for (const y of [18.42, 18.58, 18.74]) block(f, a - .1, b + .1, y, y + .04, D + .38, D + .42, wood); win(a, a + .9, 15.9, 17.0, D + .1, 1, 1); }
    win(5.75, 7.1, 22.4, 23.5, T1 + .02, 1, 1);
    // v55：南の窓はガラスと白いカーテン（写真 1130-10・1130-12）。kind 0＝全部カーテン、2＝左半分だけ、3＝開いている。夜は今までどおり消えたまま
    const fm = frame(xz(s1 + .025, 0), xz(s1 + .025, -30)), minami = (d0, d1, y0, y1) => { const a = -d0, b = -d1, n = b - a > 1 ? 2 : 1, k = b - a < 1 ? [3] : y0 === 22.75 ? [2, 3] : y0 === 19.1 && d0 === -18.05 ? [3, 3] : [0, 0]; for (let i = 0; i < n; i++) pane(fm, a + (b - a) * i / n, a + (b - a) * (i + 1) / n, y0, y1, 0, k[i], false); };
    const R = (d0, d1, y0, y1) => { const s = s1 + .02; if (V55) minami(d0, d1, y0, y1); else push(f, dark, [[s, y0, d0], [s, y0, d1], [s, y1, d1], [s, y1, d0]], U4); for (const [a, b, y, z] of [[d1 - .05, d0 + .05, y0 - .05, y0 + .03], [d1 - .05, d0 + .05, y1 - .03, y1 + .05], [d1 - .05, d1 + .03, y0, y1], [d0 - .03, d0 + .05, y0, y1], [(d0 + d1) / 2 - .03, (d0 + d1) / 2 + .03, y0, y1]]) block(f, s1, s1 + .06, y, z, a, b, wood); };
    R(-9.9, -11.9, 19.1, 20.1); R(-18.05, -19.5, 22.75, 23.65); R(-20.7, -21.1, 23.0, 23.75); R(-18.05, -19.55, 19.1, 20.0); R(-22.4, -22.8, 19.0, 19.7); R(-24.1, -26, 18.7, 20.15); block(f, s1, s1 + .4, 18.3, 18.65, -26.1, -24, wood); for (const d of [-9.9, -14, -18.05, -24.1]) for (const y of [15.6, 12.6]) R(d, d - 1.6, y, y + 1.1);
    for (const d of [-9.5, -13.5, -18.5, -23.5]) for (const y of [10.5, 13.6, 16.8]) push(f, dark, [[s0 - .02 + (d < T1 ? 1 : 0), y, d - .5], [s0 - .02 + (d < T1 ? 1 : 0), y, d + .5], [s0 - .02 + (d < T1 ? 1 : 0), y + 1.1, d + .5], [s0 - .02 + (d < T1 ? 1 : 0), y + 1.1, d - .5]], U4);
    const q = new THREE.CylinderGeometry(.05, .05, 16, 8, 1, true); q.translate(...f.p(s0 + .1, 12.6, D + .08)); put(q, greyG ?? board); }

  // ---- 店の前の石畳（店は道より高いので、なだらかに下ろす） ----
  { const S = [-7, -5, -3, -1.2, 1, 3.2, 5.4, 7.4, 8.6, 10.5], Ds = [-3.6, .2, 2.1, 3.6, 5.6, 8, 10.5], at = (s, d) => { const p = f.p(s, 0, d), h = H(p[0], p[2]) + .03, e = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), k = e(1 - (d - 2.1) / 8.4) * e((s + 7) / 5.8) * e((10.5 - s) / 1.9); return [p[0], h + (Math.max(G, h) - h) * k, p[2]]; }, A = [[], []], B = [[], []]; for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < Ds.length; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const p = at(S[i + a], Ds[j + b]), q = j < 1 && S[i] >= -1.2 && S[i] < 7 ? 0 : 1; A[q].push(...p); B[q].push(p[0] * .3, p[2] * .3); } for (const q of [0, 1]) { const v = A[q], t = B[q], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.computeVertexNormals(); put(g, q ? road : pave); } }
}
