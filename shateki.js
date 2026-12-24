// 射的の店の並び（1階 繕、2階 そばきち・SORAN・まんだら堂・ともえやの階段口）。Blender で作った形（tools/make_shateki.py → assets/shateki/）を、御座之湯と同じ読み方で描く。?shateki=old で前の形（town.js・komono.js・omise.js の teki）に戻る
import * as THREE from 'three';
import { yomu } from './goza.js';
import { SHA, TOMO } from './sanpo.js';
const V75 = SHA.NKO;   // 店の中へ入れる形（v75）：左の引き戸を開け、撃つ台を奥へずらす。?v75=old で前の姿
export { SHATEKI } from './sanpo.js';
// まんだら堂の店の中（v72）。写真（射的の店_実物メモ.md の8）に合わせ、入って右の壁に沿う長い的の棚、左に撃つ台。?v72=old で、正面の奥に棚がある前の姿
const V72 = !/[?&]v72=old/.test(location.search);
export const buildShateki = async o => { await yomu({ ...o, na: 'shateki' }); if (V72) mandara(o.scene); };

// 店の中の座標：a＝左の壁から右へ(0〜3.24m)、y＝床から上、z＝入口から奥へ(0〜5.36m)
const IA = 18.83, W = 3.24, Z = 5.36, F = 11.22, D0 = -2.17;
const wp = (a, y, z) => { const q = SHA.W(IA + a, D0 - z); return [q[0], F + y, q[1]]; };
const wn = (a, y, z) => [-.93564 * a - .35296 * z, y, -.35296 * a + .93564 * z];
const HIKARI = [.7983, .3416];   // 焼いた光の絵のうち、店の中の明るい壁の点。細かい陰は頂点の色で付ける
const SIRO = [679 / 1024, 1 - 282 / 1792];
const muv = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1792, (x + w) / 1024, 1 - y / 1792];
const KABE = muv(266, 1546, 230, 230), KAMI = muv(934, 288, 90, 120), JI = muv(472, 102, 114, 20);

function mandara(scene) {
  const g = { ki: [], mono: [] }, N = { ki: 0, mono: 0 };
  for (const k in g) g[k] = { p: [], n: [], t: [], c: [], i: [] };
  let seed = 7; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647), pick = q => q[rnd(0, q.length) | 0];
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const vert = (m, p, n, t, c) => { const G = g[m], P = wp(p[0], p[1], p[2]), Q = wn(n[0], n[1], n[2]); G.p.push(P[0], P[1], P[2]); G.n.push(Q[0], Q[1], Q[2]); G.t.push(t[0], t[1]); G.c.push(c[0], c[1], c[2]); return N[m]++; };
  const omote = (m, a, b, c, w) => { const G = g[m], P = G.p; a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = (uy * vz - uz * vy) * w[0] + (uz * vx - ux * vz) * w[1] + (ux * vy - uy * vx) * w[2]; if (s > 0) G.i.push(a / 3, b / 3, c / 3); else G.i.push(a / 3, c / 3, b / 3); };   // 表の向き w に合わせて三角を足す
  const tri = (m, a, b, c, n) => omote(m, a, b, c, wn(n[0], n[1], n[2]));
  /** 四角：P=隅、U・V=辺、n=表の向き、uv=[左,下,右,上]、k0・k1=V の始めと終わりの明るさ */
  const quad = (m, P, U, V, n, uv, c, k0 = 1, k1 = k0) => { const v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => vert(m, P.map((p, j) => p + U[j] * s + V[j] * t), n, uv ? [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t] : SIRO, mul(c, t ? k1 : k0))); tri(m, v[0], v[1], v[2], n); tri(m, v[0], v[2], v[3], n); };
  /** 箱：f=描く面（a・A＝左・右、y・Y＝下・上、z・Z＝手前・奥）。木なら長い辺に木目を流す */
  const box = (m, a0, a1, y0, y1, z0, z1, c, f = 'aYz', k0 = 1, k1 = 1) => { const A = [a1 - a0, 0, 0], Y = [0, y1 - y0, 0], S = [0, 0, z1 - z0], r = rnd();
    const face = (P, U, V, n, x, y) => { const l = Math.hypot(...U), h = Math.hypot(...V); quad(m, P, U, V, n, m === 'ki' ? [r, .52, r + l / 2, .52 + Math.min(.4, h / 1.2)] : null, c, x, y); };
    if (f.includes('a')) face([a0, y0, z0], S, Y, [-1, 0, 0], k0, k1); if (f.includes('A')) face([a1, y0, z0], S, Y, [1, 0, 0], k0, k1);
    if (f.includes('z')) face([a0, y0, z0], A, Y, [0, 0, -1], k0, k1); if (f.includes('Z')) face([a0, y0, z1], A, Y, [0, 0, 1], k0, k1);
    if (f.includes('Y')) face([a0, y1, z0], S, A, [0, 1, 0], k1, k1); if (f.includes('y')) face([a0, y0, z0], S, A, [0, -1, 0], k0 * .7, k0 * .7); };
  /** くり返しの絵を張る大きな面 */
  const haru = (P, U, V, n, uv, c, nu, nv, k = () => 1) => { const at = (i, j) => P.map((p, q) => p + U[q] * i / nu + V[q] * j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad('mono', at(i, j), U.map(q => q / nu), V.map(q => q / nv), n, uv, c, k(j / nv), k((j + 1) / nv)); };

  // 床・壁・天井・蛍光灯・天井の際の茶色の縁
  const cr = [1.12, 1.12, 1.10], KI = [2.5, 3.7, 3.2], H = 2.53;
  for (let i = 0; i < 4; i++) { const r = rnd(); quad('ki', [i * .81, .012, 0], [0, 0, Z], [.81, 0, 0], [0, 1, 0], [r, .52, r + Z / 3.6, .97], [1.5, 3.4, 4.9], i > 1 ? .8 : 1, i > 1 ? .7 : 1); }   // 灰色がかった木の床
  haru([0, H, 0], [0, 0, Z], [W, 0, 0], [0, -1, 0], KABE, cr, 4, 2, t => t > .4 && t < .6 ? 1 : .82);
  haru([0, 0, 0], [0, 0, Z], [0, H, 0], [1, 0, 0], KABE, cr, 4, 2, t => .62 + .36 * t); haru([W, 0, 0], [0, 0, Z], [0, H, 0], [-1, 0, 0], KABE, cr, 4, 2, t => .62 + .36 * t); haru([0, 0, Z], [W, 0, 0], [0, H, 0], [0, 0, -1], KABE, cr, 2, 2, t => .55 + .35 * t);
  for (const [z0, z1] of [[.7, 1.9], [3.1, 4.3]]) { box('mono', 1.5, 1.74, H - .07, H, z0, z1, [.9, .9, .88], 'aAzZ'); quad('mono', [1.53, H - .072, z0], [0, 0, z1 - z0], [.18, 0, 0], [0, -1, 0], null, [2.6, 2.6, 2.5]); }
  const cha = [.55, .5, .45]; box('ki', 0, .03, H - .06, H, 0, Z, cha, 'Ay'); box('ki', W - .03, W, H - .06, H, 0, Z, cha, 'ay'); box('ki', 0, W, H - .06, H, Z - .03, Z, cha, 'zy');
  // 奥の壁：濃い色の戸口と、短いのれん
  box('ki', .28, 1.26, 0, 2.02, Z - .05, Z, cha, 'aAzY'); quad('mono', [.35, 0, Z - .055], [.84, 0, 0], [0, 1.95, 0], [0, 0, -1], null, [.05, .05, .06]); for (let i = 0; i < 3; i++) quad('mono', [.36 + i * .28, 1.35, Z - .07], [.265, 0, 0], [0, .6, 0], [0, 0, -1], null, [.05, .11, .30], .8, 1);
  // 左の壁：黒い板と、上の棚の紙。黒い看板「まんだら堂」は、天井から下がる
  box('mono', 0, .03, .55, 1.62, .9, 4.4, [.045, .042, .04], 'AY'); box('ki', 0, .14, 1.74, 1.77, .5, 4.7, KI, 'AYyz', .8); for (let i = 0; i < 22; i++) { const z = .56 + i * .185, h = rnd(.2, .28); quad('mono', [.045, 1.77, z], [0, 0, .15], [0, h, 0], [1, 0, 0], i % 3 ? null : KAMI, pick([[.9, .9, .86], [.9, .88, .8], [.95, .42, .08], [.85, .12, .08], [.95, .75, .1]]), .85, 1); }
  box('mono', .75, 2.05, 2.14, 2.44, 2.5, 2.53, [.05, .05, .05], 'aAyZz'); quad('mono', [.86, 2.17, 2.497], [1.08, 0, 0], [0, .24, 0], [0, 0, -1], JI, [1.5, 1.5, 1.45]);

  // 右の壁：白い戸棚、白い受け台、赤い段4つ。段の前に木の縁
  const S0 = .42, S1 = 5.2, L = S1 - S0, A0 = 2.16;
  box('mono', A0 + .04, W, 0, .80, S0, S1, [.80, .80, .76], 'az', .55, .95); box('ki', A0, A0 + .05, .74, .87, S0 - .02, S1, KI, 'aYz'); quad('mono', [A0 + .05, .865, S0], [0, 0, L], [.36, 0, 0], [0, 1, 0], null, [.92, .91, .88], 1, .72); box('ki', A0, W, .74, .87, S0 - .03, S0, KI, 'az');
  for (let i = 1; i < 10; i++) { const z = S0 + L * i / 10; quad('mono', [A0 + .036, .03, z], [0, 0, .012], [0, .70, 0], [-1, 0, 0], null, [.2, .2, .19]); if (i % 2) for (const q of [-.07, .07]) box('mono', A0 + .015, A0 + .04, .60, .63, z + q - .012, z + q + .012, [.95, .95, .92], 'aYz'); }
  const FUDA = [[.03, .22, .62], [.95, .28, .10], [.35, .75, .12]]; for (let i = 0; i < 9; i++) { const z = S0 + .25 + i * .52; quad('mono', [A0 + .034, rnd(.26, .32), z], [0, .02, .13], [0, .3, .03], [-1, 0, 0], null, FUDA[i % 3]); }
  for (const z of [1.1, 3.2]) quad('mono', [A0 - .004, .755, z], [0, 0, .34], [0, .1, 0], [-1, 0, 0], KAMI, [1, 1, 1]);
  const AKA = [.80, .055, .05], dan = i => [2.52 + .15 * i, 1.0 + .125 * i];
  for (let i = 0; i < 4; i++) { const [a, y] = dan(i); box('mono', a, W, i ? y - .125 : .87, y, S0, S1, AKA, 'az', .5, .95); quad('mono', [a, y + .001, S0], [0, 0, L], [i < 3 ? .15 : W - a, 0, 0], [0, 1, 0], null, AKA, 1, .6); }
  box('ki', 2.47, 2.56, .965, 1.003, S0 - .02, S1, KI, 'aYyz'); quad('mono', [W - .012, 1.37, S0], [0, 0, L], [0, .26, 0], [-1, 0, 0], null, AKA, .75, .5);
  // 段の上の景品の棚2枚、値札、箱・筒・ぬいぐるみ
  const KE = [[.86, .75, .12], [.85, .12, .10], [.10, .30, .75], [.12, .55, .25], [.92, .90, .84], [.88, .35, .55], [.25, .25, .28], [.95, .45, .10], [.45, .70, .90]];
  for (const [y, a] of [[1.62, 2.93], [2.02, 2.98]]) { box('ki', a, W, y, y + .035, S0 - .05, S1 + .05, KI, 'aYyz', .85); for (let z = S0; z < S1 - .1; z += rnd(.13, .24)) quad('mono', [a - .004, y - .045, z], [0, 0, .085], [0, .075, 0], [-1, 0, 0], null, pick([[.75, .95, .10], [.95, .30, .30], [.95, .45, .60], [.75, .95, .10], [.20, .55, .90]]));
    for (let z = S0; z < S1 - .3;) { const c = pick(KE), n = 1 + (rnd() * 4 | 0), w = rnd(.07, .15), h = rnd(.09, y > 2 ? .30 : .25); for (let i = 0; i < n && z < S1 - .16; i++, z += w + .006) { box('mono', a + .05, W - .02, y + .035, y + .035 + h, z, z + w, c, 'aYzZ', .72, 1); quad('mono', [a + .048, y + .035 + h * .3, z + w * .12], [0, 0, w * .76], [0, h * .42, 0], [-1, 0, 0], null, pick(KE)); } z += rnd(.02, .10); } }

  // 的の人形。筒＝道すじ [前, 上, 太さ] に沿う n 角形
  const tube = (o, path, c, n = 5, w = 1) => { let b = -1; path.forEach((q, i) => { const s = path[Math.max(0, i - 1)], e = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, tf = (e[0] - s[0]) / l, tu = (e[1] - s[1]) / l, k = .55 + .45 * Math.min(1, q[1] * 1.6);
      for (let j = 0; j < n; j++) { const t = (j + .5) / n * 6.2832, x = Math.cos(t), y = Math.sin(t), v = vert('mono', o.P(q[0] - tu * y * q[2], q[1] + tf * y * q[2], x * q[2] * w), o.V(-tu * y, tf * y, x), SIRO, mul(q[3] || c, k * (1 + .22 * y * tf))); if (b < 0) b = v; } });
    const M = path.length, G = g.mono; for (let i = 0; i < M - 1; i++) for (let j = 0; j < n; j++) { const p = b + i * n + j, q = b + i * n + (j + 1) % n, r = p + n, s = q + n; for (let e = 0; e < 2; e++) { const x = e ? q : p, y = e ? s : q, h = G.n; omote('mono', x, y, r, [h[x * 3] + h[y * 3] + h[r * 3], h[x * 3 + 1] + h[y * 3 + 1] + h[r * 3 + 1], h[x * 3 + 2] + h[y * 3 + 2] + h[r * 3 + 2]]); } } };
  /** ひれ・角・板：両面の三角 */
  const hire = (o, A, B, C, c) => { for (const s of [1, -1]) { const n = o.V(0, 0, s), v = [A, B, C].map(q => vert('mono', o.P(q[0], q[1], q[2] || 0), n, SIRO, c)); tri('mono', ...v, n); } };
  /** 置き場所：k=大きさ、r=向き（0なら棚に沿って横向き） */
  const oku = (a, y, z, k, r) => { const c = Math.cos(r), s = Math.sin(r), V = (f, u, w) => [-f * s + w * c, u, f * c + w * s]; return { V, P: (f, u, w) => { const q = V(f, u, w); return [a + q[0] * k, y + q[1] * k, z + q[2] * k]; } }; };
  const asi = (o, f, w, h, r, c) => { for (const s of [-1, 1]) { const q = { V: o.V, P: (x, u, v) => o.P(x, u, v + s * w) }; tube(q, [[f + r * .5, 0, r], [f, h * .5, r * .8], [f - r * .3, h, r * 1.15]], c, 4); } };
  const KATA = {
    nisoku(o, c) { tube(o, [[-1.05, .50, .015], [-.62, .44, .06], [-.26, .44, .13], [.04, .50, .17], [.28, .68, .12], [.40, .85, .09], [.52, .94, .11], [.74, .90, .075], [.86, .86, .02]], c, 5, .85); asi(o, .02, .11, .45, .08, c); asi({ V: o.V, P: (f, u, w) => o.P(f + .30, u + .42, w) }, 0, .10, .15, .025, c); },
    kubinaga(o, c) { tube(o, [[-1.1, .22, .015], [-.6, .36, .06], [-.22, .46, .16], [.14, .47, .17], [.38, .64, .09], [.50, .95, .06], [.58, 1.18, .05], [.70, 1.22, .06], [.86, 1.16, .02]], c, 5, .9); asi(o, -.2, .11, .36, .065, c); asi(o, .2, .11, .36, .065, c); },
    tuno(o, c) { tube(o, [[-.85, .22, .015], [-.5, .36, .09], [-.12, .42, .20], [.22, .40, .18], [.36, .46, .25], [.42, .42, .15], [.66, .30, .09], [.80, .24, .02]], c, 5); asi(o, -.25, .13, .28, .07, c); asi(o, .18, .13, .28, .07, c); for (const w of [-.08, .08]) hire(o, [.46, .50, w], [.56, .42, w], [.80, .66, w], [.8, .76, .6]); },
    ho(o, c, d) { tube(o, [[-1, .20, .015], [-.55, .32, .08], [-.15, .38, .16], [.2, .36, .15], [.45, .36, .09], [.66, .36, .08], [.84, .32, .02]], c, 5); asi(o, -.25, .12, .26, .06, c); asi(o, .2, .12, .26, .06, c); for (let i = 0; i < 5; i++) { const f = -.42 + i * .17, h = [.62, .82, .9, .8, .6][i]; hire(o, [f - .10, .46], [f + .11, .46], [f, h], d); } },
    kaiju(o, c, d) { tube(o, [[-1.0, .05, .015], [-.62, .09, .07], [-.32, .22, .15], [-.10, .42, .22], [.02, .66, .18], [.05, .84, .11], [.12, .97, .115], [.28, .95, .075], [.36, .92, .02]], c, 6, .95); asi(o, .02, .14, .34, .10, c); asi({ V: o.V, P: (f, u, w) => o.P(f + .2, u + .56, w) }, 0, .15, .14, .035, c); for (const [f, u, h] of [[-.42, .30, .10], [-.28, .50, .15], [-.17, .70, .14]]) hire(o, [f - .06, u - .10], [f + .10, u + .10], [f - h, u + h * .7], d); for (const w of [-.06, .06]) hire(o, [.08, 1.04, w], [.16, 1.04, w], [.04, 1.2, w], [.8, .76, .6]); },   // 立ち姿の怪獣。決まった作品の形は写していない
    hyotan(o, c) { tube(o, [[0, 0, .20], [0, .10, .29], [0, .30, .32], [0, .50, .20], [0, .57, .16], [0, .72, .22], [0, .90, .17], [0, 1, .03]], c, 7); },
    kinoko(o, c) { const s = [.92, .84, .70]; tube(o, [[0, 0, .24, s], [0, .30, .22, s], [0, .42, .24, s], [0, .43, .46], [0, .62, .42], [0, .85, .22], [0, .92, .03]], c, 6); },
    neko(o, c) { tube(o, [[0, 0, .30], [0, .28, .30], [0, .50, .20], [0, .56, .20], [0, .72, .27], [0, .92, .18], [0, .97, .03]], c, 6); for (const s of [-1, 1]) hire(o, [0, .84, s * .22], [0, .92, s * .06], [0, 1.12, s * .20], c); } };
  const KYO = [[.10, .28, .10], [.55, .38, .10], [.62, .22, .05], [.12, .20, .34], [.40, .34, .20], [.24, .10, .05], [.20, .32, .26], [.70, .55, .18]], KAI = [[.035, .038, .045], [.05, .08, .07], [.30, .05, .04], [.10, .07, .05], [.05, .07, .16]], SMALL = [[.85, .28, .35], [.95, .35, .05], [.20, .65, .12], [.92, .80, .65], [.85, .55, .10]], NEKO = [[.55, .42, .28], [.40, .32, .24], [.75, .68, .55]];
  for (let i = 0; i < 4; i++) { const [a, y] = dan(i); for (let z = S0 + .12, j = i; z < S1 - .06; j++) {
    const r = rnd(); let t, k, c, w; if (i === 3) { t = r < .5 ? 'kaiju' : r < .8 ? 'nisoku' : 'kubinaga'; } else if (j % 6 === 2 && i < 3) t = 'hyotan'; else if (i === 0) t = r < .5 ? 'kinoko' : r < .75 ? 'neko' : 'tuno'; else t = r < .22 ? 'ho' : r < .42 ? 'tuno' : r < .60 ? 'nisoku' : r < .70 ? 'kubinaga' : r < .82 ? 'neko' : 'kinoko';
    if (t === 'hyotan') k = .145, w = .11, c = [.95, .95, .92]; else if (t === 'kinoko') k = rnd(.06, .08), w = .10, c = pick(SMALL); else if (t === 'neko') k = rnd(.10, .13), w = .12, c = pick(NEKO); else if (t === 'kaiju') k = rnd(.12, .155), w = .185, c = pick(KAI); else k = rnd(.095, .125), w = .215, c = pick(KYO);
    const yoko = w > .15, m = rnd() < .5 ? 0 : Math.PI, o = oku(a + .075, y + .002, z + w / 2 - .05, k, yoko ? m + rnd(-.45, .45) : 1.57 + rnd(-.3, .3)); KATA[t](o, c, mul(c, t === 'kaiju' ? 2.2 : 1.5)); z += w + rnd(.0, .035); } }
  // 撃つ台とコルク銃。台は棚と向き合って長く伸び、銃は棚へ向けて置く
  const C0 = V75 ? .96 : .88, C1 = V75 ? 1.50 : 1.44, Q0 = V75 ? 1.45 : .55, Q1 = V75 ? 5.0 : 4.75, DAI = [2.8, 4.4, 4.0];
  box('ki', C0, C1, .80, .85, Q0, Q1, DAI, 'aAYyzZ'); box('ki', C0 + .06, C1 - .06, 0, .80, Q0 + .06, Q1 - .06, mul(DAI, .8), V75 ? 'aAzZ' : 'aAz', .5, .9);
  for (let i = 0; i < 6; i++) { const z = Q0 + .38 + i * (V75 ? .57 : .68), t = rnd(-.10, .10), P = (a, y, w) => [C0 + .14 + a, .885 + y, z + a * t + w], ju = (m, a0, a1, h0, h1, r, c) => { for (const [U, V, n] of [[r, 0, [0, 1, 0]], [0, 1, [0, 0, -1]], [0, -1, [0, 0, 1]]]) { const s = V ? -V * r : 0, p = V ? P(a0, -h0, s) : P(a0, h0, -r), e = V ? P(a1, -h1, s) : P(a1, h1, -r), W2 = V ? [0, h0 * 2, 0] : [0, 0, 2 * r]; quad(m, p, e.map((q, j) => q - p[j]), W2, n, m === 'ki' ? [.1, .55, .4, .6] : null, c, V ? .75 : 1, 1); } };
    if (V75) quad('ki', P(-.10, -.036, -.02), [0, 0, .04], [0, .072, 0], [-1, 0, 0], [.1, .55, .12, .6], [1.2, 1.6, 1.6]);   // 銃の尻：台の左に立つと見える
    ju('ki', -.10, .34, .036, .022, .02, [1.5, 2.0, 2.0]); ju('mono', .34, .72, .011, .010, .010, [.45, .45, .47]); if (i % 2) quad('mono', [C0 + .10, .852, z + .16], [0, 0, .28], [.2, 0, 0], [0, 1, 0], KAMI, [1, 1, 1]); else box('mono', C0 + .08, C0 + .20, .85, .89, z + .2, z + .32, [.72, .50, .26], 'aAYz'); }

  if (V75) {   // 店の中から戸口をふり返ったとき：戸の上の壁、縁、引き戸の裏の下の板（高さは今の戸に合わせた。色は推定）
    haru([.35, 1.83, .012], [2.54, 0, 0], [0, H - 1.83, 0], [0, 0, 1], KABE, cr, 3, 1, t => .62 + .25 * t); box('ki', .35, 2.89, 1.83, 1.90, .012, .05, cha, 'yYZ'); box('ki', 0, W, H - .06, H, .012, .04, cha, 'Zy');
    for (const s of [.35, 2.82]) box('ki', s, s + .07, 0, 1.83, .012, .03, cha, 'aAZ'); }

  let SOTO = null;   // ここから後の点は店の外。焼いた光は、いちばん近い外の壁の点の物を使う
  if (TOMO) {   // ともえやの右端の石段（v80）：左に自然石の積み、右に赤れんがの壁。形はストリートビュー 2026年10月、段の数と奥行きは推定
    SOTO = { mono: N.mono, ki: N.ki }; const { s0, s1, d1, n, y0 } = TOMO, A = s => s - IA, G = y0 - F, K = [.235, .23, .235], q = d1 / n;
    const V104 = !/[?&]v104=old/.test(location.search), CO = muv(742, 424, 126, 126), h4 = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.23) * 43758.55; return v - Math.floor(v); };   // v104：石段に、今ある絵の石の模様を貼る（1色の板に見えたため）。?v104=old で前の姿
    if (V104) for (let i = 0; i < n; i++) { const y = G - G * (i + 1) / n, z = -d1 + i * q + D0, N4 = 4, w = (s1 - s0) / N4; for (let j = 0; j < N4; j++) { const a = A(s0) + (A(s1) - A(s0)) * j / N4, W4 = (A(s1) - A(s0)) / N4, c = mul([1.50, 1.36, 1.20], .90 + .2 * h4(i, j)), uv = v => { const x = h4(i + v, j + 9) * .35, t = h4(i, j + v) * .5, X = CO[2] - CO[0], Y = CO[3] - CO[1]; return [CO[0] + X * x, CO[1] + Y * t, CO[0] + X * (x + .65), CO[1] + Y * (t + .5)]; };
      quad('mono', [a, y - .30, z], [W4, 0, 0], [0, .30, 0], [0, 0, -1], uv(3), mul(c, .8), .5, .95); quad('mono', [a, y, z], [W4, 0, 0], [0, 0, .035], [0, 1, 0], uv(5), mul(c, 1.14)); }
      // 踏み面：約6cmごとの点に濃淡を付け、石のまだらにする（まだらの形は推定）。奥は蹴上げの陰で暗い
      const NX = 28, NZ = 4, D4 = i < n - 1 ? q : q - .015, up = [0, 1, 0], P4 = []; for (let k = 0; k <= NZ; k++) for (let j = 0; j <= NX; j++) { const u = j / NX, v = k / NZ, g = (.62 + .72 * h4(i * 31 + j, k * 7 + 3)) * (.9 + .2 * h4(i, j / 7 | 0)) * (i < n - 1 ? 1 - .36 * v * v : 1); P4.push(vert('mono', [A(s0) + (A(s1) - A(s0)) * u, y, z + .035 + D4 * v], up, [CO[0] + (CO[2] - CO[0]) * Math.abs((u * 3 + i * .37) % 2 - 1), CO[1] + (CO[3] - CO[1]) * (.1 + .5 * h4(i, 77) + .35 * v)], mul([1.80, 1.64, 1.46], g))); }
      for (let k = 0; k < NZ; k++) for (let j = 0; j < NX; j++) { const o = k * (NX + 1) + j, e = o + NX + 1; tri('mono', P4[o], P4[e], P4[o + 1], up); tri('mono', P4[o + 1], P4[e], P4[e + 1], up); } }
    else for (let i = 0; i < n; i++) { const y = G + (0 - G) * (i + 1) / n, z = -d1 + i * q + D0, k = rnd(.88, 1.08); box('mono', A(s0), A(s1), y - .30, y, z, D0 + .02, mul(K, k), 'zY', .62, .8); box('mono', A(s0), A(s1), y - .05, y + .002, z - .025, z + .03, mul(K, k * 1.12), 'zY', .9, 1); }   // 段の縁は少し明るい
    for (const a of [s0 - .02, s1 + .02]) quad('mono', [A(a), G - .3, D0 - d1], [0, 0, d1], [0, .3 - G, 0], [a < s1 ? -1 : 1, 0, 0], null, mul(K, .7), .6, 1);
    const IS = [[.20, .165, .145], [.26, .235, .225], [.155, .145, .15], [.28, .22, .185]]; for (let y = G - .25, j = 0; y < .02; j++) { const h = Math.min(rnd(.16, .27), .08 - y); for (let d = -.05; d < .62 - Math.max(0, y + .45) * .5;) { const l = rnd(.2, .34), o = rnd(0, .06); box('mono', A(s0 - .50 - o), A(s0 - .015), y + .012, y + h, D0 - d - l, D0 - d - .015, pick(IS), 'aAzYZ', .6, 1); d += l; } y += h; }
    { const U = s1 + .12, L = .95, wh = [.62, .61, .60]; box('mono', A(U), A(U + L), G - .1, G + .62, D0 - .72, D0 - .16, wh, 'aAzZ', .6, 1); quad('mono', [A(U), G + .57, D0 - .72], [L, 0, 0], [0, 0, .56], [0, 1, 0], null, [.09, .07, .05]);   // 右の白い植木鉢と、低い針葉樹（左右の位置は±0.5m）
      const c = [A(U + L / 2), 0, D0 - .44]; if (V104) for (let j = 0; j < 17; j++) for (let i = 0; i < 15; i++) {   // v104：細い葉の束を数を増やして重ね、先ほど明るく、長さをばらつかせる（形は推定）
        const t = i * .4189 + j * 2.4 + h4(i, j) * .3, r = (.46 * (1 - j / 18) + .03) * (.72 + .42 * h4(j, i)), y = G + .60 + j * .070 + .04 * h4(i, j + 3), x = Math.cos(t), z = Math.sin(t), e = .030 + .022 * (1 - j / 17), g = .65 + .7 * h4(i + 5, j), m = [x * .6, .75, z * .6], T = [c[0], y + .10, c[2]], k = [c[0] + x * r, y - .03 - .05 * h4(j, i + 7), c[2] + z * r], o = [c[0] + x * r * .62 - z * e, y + .035, c[2] + z * r * .62 + x * e], b = [c[0] + x * r * .62 + z * e, y + .035, c[2] + z * r * .62 - x * e];
        const V = (p, l) => vert('mono', p, m, SIRO, mul([.060, .088, .036], g * l)), q0 = V(T, .35), q1 = V(o, .85), q2 = V(b, .85), q3 = V(k, 1.45); tri('mono', q0, q1, q2, m); tri('mono', q1, q3, q2, m); }
      else for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const t = i * .698 + j * .5, r = .50 * (1 - j / 9.5), y = G + .62 + j * .125, x = Math.cos(t), z = Math.sin(t), g = rnd(.7, 1.3), n = [x * .6, .7, z * .6], T = [c[0], y + .16, c[2]], B = [c[0] + x * r - z * .09, y - .05, c[2] + z * r + x * .09], E = [c[0] + x * r + z * .09, y - .05, c[2] + z * r - x * .09], v = [T, B, E].map(p => vert('mono', p, n, SIRO, mul([.055, .085, .035], g))); tri('mono', ...v, n); tri('mono', ...[T, B, E].map(p => vert('mono', p, [-n[0], n[1], -n[2]], SIRO, mul([.04, .06, .028], g))), [-n[0], -.7, -n[2]]); } }
    const P = (s, w, y1) => box('ki', A(s - w), A(s + w), -.02, y1, D0 + .06 - w, D0 + .06 + w, [1.0, 1.05, 1.1], 'aAzZY'); P(s0 - .10, .07, 1.21); }

  // 前の棚・台・壁を外し、上で作った形をつなぐ。描く回数も材質も増えない
  for (const m in g) { const o = scene.getObjectByName('shateki_' + m); if (!o) continue; const G = o.geometry, p = G.attributes.position.array; if (V75) hiku(m, p); if (TOMO) saku(m, p); const n0 = p.length / 3, B = g[m], ix = G.index.array, keep = [];
    const s = new Float32Array(n0); for (let i = 0; i < n0; i++) { const x = p[i * 3] + 14.47, z = p[i * 3 + 2] + 53.12, a = -.93564 * x - .35296 * z, d = .35296 * x - .93564 * z, y = p[i * 3 + 1]; s[i] = a > 18.81 && a < 22.09 && y > 11.2 && y < 13.8 && d < -2.15 && d > -6.95 ? d : 9; }
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [s[ix[i]], s[ix[i + 1]], s[ix[i + 2]]]; if (!(Math.max(a, b, c) < 0 && Math.min(a, b, c) < -2.6)) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    const nn = N[m], cat = (k, f) => { const A = G.attributes[k], T = A.array.constructor, a = new T(A.array.length + nn * A.itemSize); a.set(A.array); f(a, A.array.length); G.setAttribute(k, new THREE.BufferAttribute(a, A.itemSize, A.normalized)); };
    cat('position', (a, i) => a.set(B.p, i)); cat('normal', (a, i) => { for (let j = 0; j < nn; j++) { const l = 127 / (Math.hypot(B.n[j * 3], B.n[j * 3 + 1], B.n[j * 3 + 2]) || 1); for (let q = 0; q < 3; q++) a[i + j * 3 + q] = Math.round(B.n[j * 3 + q] * l); } }); cat('uv', (a, i) => a.set(B.t, i)); cat('color', (a, i) => a.set(B.c, i)); cat('aL', (a, i) => { let q = 0, best = 1e9; if (SOTO) for (let j = 0; j < n0; j++) { const x = p[j * 3] + 14.47, z = p[j * 3 + 2] + 53.12, e = Math.abs(-.93564 * x - .35296 * z - 21) + 6 * Math.abs(.35296 * x - .93564 * z - .02) + 2 * Math.abs(p[j * 3 + 1] - 10); if (e < best) best = e, q = j; } for (let j = 0; j < nn; j++) if (SOTO && j >= SOTO[m]) { a[i + j * 2] = a[q * 2]; a[i + j * 2 + 1] = a[q * 2 + 1]; } else { a[i + j * 2] = HIKARI[0] * 65535; a[i + j * 2 + 1] = HIKARI[1] * 65535; } }); cat('aG', () => {});
    for (const q of B.i) keep.push(q + n0); G.setIndex(new THREE.BufferAttribute(new (n0 + nn > 65535 ? Uint32Array : Uint16Array)(keep), 1)); G.boundingSphere = G.boundingBox = null; console.log('v72', m, '点', n0, '→', n0 + nn, '面', ix.length / 3, '→', keep.length / 3); }
}

/** 通路の柵のうち、石段の口にかかる所を、口の左の柱まで縮める（v80） */
function saku(m, p) { if (m !== 'ki') return; const e = TOMO.s0 - .10; let n = 0; for (let i = 0; i < p.length; i += 3) { const x = p[i] + 14.47, z = p[i + 2] + 53.12, s = -.93564 * x - .35296 * z, d = .35296 * x - .93564 * z, y = p[i + 1] - F; if (s > e && s < 25 && d > -.2 && d < .06 && y > -.05 && y < 1.3) { p[i] += .93564 * (s - e); p[i + 2] += .35296 * (s - e); n++; } } console.log('v80 柵', n); }

/** 左の引き戸（下の板・右の縁・貼り紙）を、真ん中の戸の後ろへ93cm引く。焼いた光は元の場所の物のまま */
function hiku(m, p) { let n = 0; for (let i = 0; i < p.length; i += 3) { const x = p[i] + 14.47, z = p[i + 2] + 53.12, s = -.93564 * x - .35296 * z - 19.18, d = .35296 * x - .93564 * z + 2.07, y = p[i + 1] - F, e = .004;
  const ok = m === 'ki' ? d > -.15 && d < -.03 && (y > .02 && y < 1.85 && s > .85 - e && s < .92 + e && d > -.145 && d < -.055 || y > .03 && y < .27 && s > -e && s < .9 + e && d > -.105 && d < -.055) : y > 1.2 && y < 1.73 && s > .12 && s < .52 && d > -.065 && d < -.035;
  if (ok) { p[i] -= .93564 * .93; p[i + 2] -= .35296 * .93; n++; } } console.log('v75 戸', m, n); }
