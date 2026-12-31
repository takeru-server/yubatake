// v172：源泉池の岸の岩（写真 1128-08・1129-19）、滝つぼの岸の岩（1129-15）、池の中の石（1129-20）。?v172=old で前の姿
// 形は3種類だけ（こぶのある丸い溶岩、小さい岩、角ばった岩）。同じ形をまとめて描き、遠い岩は面の少ない形にする。位置・大きさ・色は写真を見て決めた推定
import * as THREE from 'three'; import { V173 } from './toi173.js'; import { V192, OKII, KUDA, TOKO, kado192, takasa, oku192, mat192 } from './iwa192.js'; import { V194 } from './taki194.js'; import { V196, tooku, tsunagu } from './karuku196.js';
export const V172 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v172') === 'old');
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
const TOI = x => x > -5.15 && x < 3.45;   // 湯樋の頭が並ぶ幅

/** 源泉池の岸の地面の高さ。水ぎわから柵の足元へ上がる坂（前は水面より80cm低く、岩のすき間から地面が見えていた） */
export function kishiY(x, z, y, { srcP, SAKU, inside, lineD, H, PW }) {
  if (z > -20.4 || z < -36.4 || x < -11.2 || x > 9.2 || TOI(x) && z > -21.8 || inside(srcP, x, z) || !inside(SAKU, x, z)) return y;
  const d = lineD(srcP, x, z), e = lineD(SAKU, x, z), s = mix(PW - .30, H(x, z) - .40, sst(0, .85, d / (d + e + 1e-6)));
  return mix(y, Math.max(y, s), sst(-20.4, -21.6, z)); }

/** 消す岩。源泉池の岸と池の中、滝つぼの白い柵ぎわと仕切り */
export const kesu172 = (x, z, { SAKU, inside, lineD, KUI }) => z < -20.9 && z > -36.4 && !(TOI(x) && z > -21.2) && inside(SAKU, x, z) || x > -5.7 && x < .9 && z > 28 && z < 33.4 && (x < -1.35 && x > -2.6 || lineD(KUI, x, z) < 1.05);

// 岩の形：玉をいくつかの面で浅く切り、ゆるく波打たせる（v171 の滝の上の岩と同じ作り方）
function katachi(sd, d, kado, fbm) { const p = new THREE.IcosahedronGeometry(1, d).attributes.position, v = new THREE.Vector3(), M = new Map(), T = [], F = [...Array(kado ? 11 : 6)].map((_, i) => { if (kado) { const y = 1 - 2 * (i + .5) / 11 + .22 * (h(sd + i, 64) - .5), a = i * 2.39996 + 1.1 * (h(sd + i, 65) - .5), r = Math.sqrt(Math.max(0, 1 - y * y)); return [r * Math.cos(a), y, r * Math.sin(a), .52 + .34 * h(sd + i, 66)]; } const a = h(sd * 13 + i, 61) * 6.283, y = h(sd * 13 + i, 62) * 1.8 - .9, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a), .50 + .28 * h(sd * 13 + i, 63)]; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const key = v.toArray().map(t => Math.round(t * 1000)).join(); let c = M.get(key);
    if (!c) { for (const [a, b, e, g] of F) { const k = Math.max(0, v.x * a + v.y * b + v.z * e - g) * (kado ? 1 : .72); v.x -= a * k; v.y -= b * k; v.z -= e * k; } const f1 = fbm(v.x * 1.7 + sd, v.y * 1.7, v.z * 1.7) - .47, f2 = fbm(v.x * 4.2 + sd, v.y * 4.2 + 5, v.z * 4.2) - .47; v.multiplyScalar(kado ? 1.30 + .16 * f1 + .16 * f2 : 1.10 + .62 * f1 + .40 * f2); M.set(key, c = { p: v.toArray(), n: [0, 0, 0] }); } T.push(c); }
  const P = [], N = [], K = []; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], u = b.p.map((t, j) => t - a.p[j]), e = c.p.map((t, j) => t - a.p[j]), m = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], l = Math.hypot(...m) || 1; K.push(m.map(t => t / l)); for (const q of [a, b, c]) for (let j = 0; j < 3; j++) q.n[j] += m[j]; }
  T.forEach((c, i) => { const l = Math.hypot(...c.n) || 1, w = kado ? .70 : .45; P.push(...c.p); N.push(...c.n.map((t, j) => t / l * (1 - w) + K[i / 3 | 0][j] * w)); });   // 角ばった岩は、面ごとの向きを多めに残す
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return g; }

/** 岩を、低い所から順に積む。大きい岩を先に置き、すき間を小さい岩で埋める。戻り値 [x, y, z, 大きさ, 縦の割合, 番号] */
function tsumu([x0, x1, z0, z1], naka, soko, ue, S, sd, saki = []) { const st = .07, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), Y = new Float32Array(nx * nz), B = new Float32Array(nx * nz).fill(-99), L = [], C = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * st, z = z0 + (j + .5) * st, r = naka(x, z); if (r <= .05) continue; const k = j * nx + i; B[k] = Y[k] = soko(x, z); if (r > .1) C.push([x, z, r, k]); }
  const at = (x, z) => { const i = Math.floor((x - x0) / st), j = Math.floor((z - z0) / st); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; }; let q = 0;
  const nose = (x, z, y, s, ky) => { const R = Math.ceil(s / st), i0 = Math.floor((x - x0) / st), j0 = Math.floor((z - z0) / st); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const I = i0 + i, J = j0 + j, r2 = (i * i + j * j) * st * st / (s * s); if (r2 >= 1 || I < 0 || J < 0 || I >= nx || J >= nz) continue; const k = J * nx + I; if (B[k] > -90) Y[k] = Math.max(Y[k], y + s * ky * .92 * Math.sqrt(1 - r2)); } };
  for (const [x, z, w, t, r] of saki) { const k = at(x, z); if (k < 0 || B[k] < -90) continue; const s = w * .70, ky = t * .68 / s, y = B[k] + t * .42; L.push([x, y, z, s, ky, ++q, r]); nose(x, z, y, s * .92, ky); }   // v192：写真の大きい岩を先に置く
  for (const [n, a, b] of S) for (let t = 0; t < n; t++) { const s = mix(a, b, h(++q, sd)), ky = (.72 + .30 * h(q, sd + 1)) * (s > .29 ? 1.28 : 1); let best = null;
    for (let e = 0; e < 9; e++) { const c = C[Math.floor(h(q * 9 + e, sd + 2) * C.length)]; if (!c || c[2] < s * 1.12 + .02) continue; let m = 0, w = 0; for (const [dx, dz] of [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]]) { const k = at(c[0] + dx * s, c[1] + dz * s); if (k >= 0 && B[k] > -90) { m += Y[k]; w++; } } m /= w || 1; const f = m - B[c[3]]; if (!best || f < best.f) best = { c, m, f }; }
    if (!best) continue; const [x, z] = best.c, y = best.m + s * ky * .30; if (y + s * ky * .9 > ue(x, z)) continue; L.push([x, y, z, s, ky, q]);
    const R = Math.ceil(s / st), i0 = Math.floor((x - x0) / st), j0 = Math.floor((z - z0) / st); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const I = i0 + i, J = j0 + j, r2 = (i * i + j * j) * st * st / (s * s); if (r2 >= 1 || I < 0 || J < 0 || I >= nx || J >= nz) continue; const k = J * nx + I; if (B[k] > -90) Y[k] = Math.max(Y[k], y + s * ky * .92 * Math.sqrt(1 - r2)); } }
  // 上に積んだ岩でほぼ隠れた岩は描かない（見えている升が14%未満）
  return Object.assign(L.filter(([x, y, z, s, ky]) => { const R = Math.ceil(s / st), i0 = Math.floor((x - x0) / st), j0 = Math.floor((z - z0) / st); let a = 0, n = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const I = i0 + i, J = j0 + j, r2 = (i * i + j * j) * st * st / (s * s); if (r2 >= 1 || I < 0 || J < 0 || I >= nx || J >= nz) continue; const k = J * nx + I; n++; if (B[k] < -90 || y + s * ky * .92 * Math.sqrt(1 - r2) > Y[k] - .012) a++; } return a >= n * .14; }).sort((a, b) => a[1] - b[1]).map((e, t, A) => {   // 抜いた岩の上に載っていた岩は、下の岩か地面に触れるまで下げる
    const [x, y, z, s, ky] = e, k = at(x, z); let u = k >= 0 && B[k] > -90 ? B[k] : y; for (let i = 0; i < t; i++) { const c = A[i], dx = c[0] - x, dz = c[2] - z, l = c[3] * .9 + s * .3; if (dx * dx + dz * dz >= l * l) continue; const d = Math.sqrt(dx * dx + dz * dz); u = Math.max(u, c[1] + c[3] * c[4] * .85 * Math.sqrt(Math.max(0, 1 - (Math.max(0, d - s * .3) / c[3]) ** 2))); }
    e[1] = Math.min(y, u + s * ky * .62); return e; }), { men: { Y, B, x0, z0, st, nx, nz } }); }

/** 源泉池の岸。naka：ふちまでの近い方の距離（水の中へは20cmまで） */
export function kishiL({ srcP, SAKU, inside, lineD, H, PW, ground }) { const oki = V192 ? [...KUDA, ...TOKO] : [[5.95, -27.9], [5.62, -28.7], [7.02, -22.95], [4.72, -31.9], [4.86, -31.55]];   // 茶色の管と投光器を埋めない（okimono.js）
  const naka = (x, z) => { if (z > -20.75 || !inside(SAKU, x, z)) return 0; const e = lineD(SAKU, x, z) - .10; if (TOI(x) && z > -23) return 0; if (inside(srcP, x, z)) return lineD(srcP, x, z) > .16 ? 0 : e; return e; };
  const soko = (x, z) => inside(srcP, x, z) ? PW - .13 : Math.max(kishiY(x, z, 0, { srcP, SAKU, inside, lineD, H, PW }), ground(x, z), PW - .25) + .04;
  const ue = (x, z) => { const e = lineD(SAKU, x, z); let y = H(x, z) + (e < .55 ? .26 : .42); for (const [a, b] of oki) if (Math.hypot(x - a, z - b) < .55) y = Math.min(y, H(a, b) + .34); return Math.max(y, PW + .30); };
  // 湯樋の頭の前は、細長い山にして積む（写真 1129-20・1130-09）
  const M0 = V192 && V194 ? [[24, .21, .30], [84, .15, .22], [120, .09, .15], [40, .06, .09]] : V192 ? [[13, .25, .35], [44, .16, .25], [110, .10, .16], [80, .06, .10]] : [[56, .20, .30], [110, .12, .19], [100, .07, .12]];
  const mae = tsumu([-5.4, 3.7, -22.6, -21.4], (x, z) => TOI(x) || x < 3.7 ? Math.min(z + 22.5, -21.48 - z) + .16 : 0, (x, z) => V194 && V192 ? PW - .10 + .30 * sst(-22.3, -21.75, z) : PW - .10 + .12 * Math.exp(-(((z + 21.98) / .27) ** 2)), () => PW + (V194 && V192 ? .92 : .74), M0, 23);
  const L = tsumu([-11.2, 9.2, -36.4, -20.6], naka, soko, ue, V192 ? [[14, .26, .36], [70, .17, .24], [640, .11, .175], [760, .06, .11]] : [[34, .30, .43], [300, .17, .27], [540, .11, .18], [380, .07, .11]], 11, V192 ? OKII : []); return Object.assign(L.concat(mae), { men: [L.men, mae.men] }); }

// 池の中の石（位置と幅は写真から計算した前の値のまま）。[x, z, 水ぎわの幅, 明るさ]
const IKE = [[2.5, -26.16, .42, .75], [1.72, -26.3, .30, 1.5], [.77, -27.1, .32, 1.4], [.01, -26.83, .32, .9], [.72, -27.93, .43, 1.6], [1.68, -27.46, .22, 1.5], [1.84, -28.07, .22, 1.2], [-2.3, -27.65, .20, 1.7], [3.41, -22.8, .4, 1.5], [-.13, -30.12, .38, 1.7]];

export function buildKishi172(o) { const { scene, fbm, U, teri, tDt, tJr, PW, POOL, SAKU, inside, lineD, KUI, iwaL, iwaWakeru, karui } = o, R = [], G = [];
  // 前の岩を抜く
  const nuku = (M, K, n) => { let c = 0; for (let i = 0; i < n; i++) { if (kesu172(M[i * 16 + 12], M[i * 16 + 14], o)) continue; if (c !== i) { M.copyWithin(c * 16, i * 16, i * 16 + 16); K.copyWithin(c * 3, i * 3, i * 3 + 3); } c++; } return c; }, sumi = new Set(); let nuita = 0;
  for (const e of iwaL) { if (!/^iwa/.test(e.m.material.customProgramCacheKey())) continue; const n = nuku(e.M, e.K, e.n); nuita += e.n - n; e.n = n; for (const m of [e.m, e.lo]) { sumi.add(m); m.count = n; } e.m.instanceMatrix.array.set(e.M); e.m.instanceColor.array.set(e.K); }
  scene.traverse(m => { if (!m.isInstancedMesh || sumi.has(m) || !m.instanceColor || !/^iwa/.test(m.material.customProgramCacheKey())) return; const n = nuku(m.instanceMatrix.array, m.instanceColor.array, m.count); nuita += m.count - n; m.count = n; });
  // 置く岩：[種類, x, y, z, 横, 縦, 奥, 向き, 傾き1, 傾き2, 明るさ]
  const KL = kishiL(o);
  if (V192) for (const [x, y, z, s, ky, q, r] of KL) { const mae = TOI(x) && z > -23, b = h(q, 32), dai = r !== undefined, k = dai || s > .27 && h(q, 31) < .4 || mae && s > .17 && h(q, 31) < .45 ? 0 : s > .115 ? 2 : 1, v = dai ? mix(.24, .34, b) : k === 0 ? mix(.40, .62, b) : mae ? mix(.6, 1.05, b) : b < .05 ? 2.0 : b < .22 ? 1.4 : mix(.7, 1.25, h(q, 38)), cha = h(q, 39);   // 大きい岩ほど黒く、中くらいの岩は灰茶（写真 1129-19 で 62,61,68 と 88,83,85）
    G.push([k, x, y, z, s * mix(.95, 1.25, h(q, 33)), s * ky * (k ? 1.05 : 1.12), s * mix(.80, 1.05, h(q, 34)), dai ? r : 6.283 * h(q, 35), h(q, 36) - .5, h(q, 37) - .5, v * (mae ? V194 ? k ? b < .16 ? 2.4 : 1.35 : 1.9 : k ? .85 : 1.2 : 1), k === 0 ? [.97, 1, 1.12] : mae ? [.98, 1, 1.07] : [1 + .10 * cha, 1, 1.10 - .12 * cha]]); }
  else for (const [x, y, z, s, ky, q] of KL) { const mae = TOI(x) && z > -23, k = s > .29 ? h(q, 31) < .7 ? 2 : q % 2 : h(q, 31) < .60 ? 2 : q % 2, b = h(q, 32), nure = 1 - sst(.02, .22, y - PW);
    G.push([k, x, y, z, s * mix(.95, 1.28, h(q, 33)), s * ky * (k === 2 ? 1.12 : 1), s * mix(.88, 1.08, h(q, 34)), 6.283 * h(q, 35), (h(q, 36) - .5) * .9, (h(q, 37) - .5) * .9, (b < .07 ? 2.1 : b < .24 ? 1.5 : mix(.65, 1.20, h(q, 38))) * (mae ? 1.25 : 1) * mix(1, .62, nure), mae ? [1, 1, 1] : x > 3 || z < -32 ? (t => [mix(1, 1.85, t), mix(1, 1.6, t), mix(1, 1.25, t)])(sst(-23.6, -26.2, z)) : [1.2, 1.1, 1]]); }
  const wakeru = () => { if (V192) { for (let i = KL.length; i < G.length; i++) G[i][0] = G[i][4] < .17 ? 1 : 2; return; } for (const g of G) g[0] = g[4] < .17 ? 1 : g[0] === 2 ? 2 : 0; };   // 種類1＝小さい岩だけ。面をさらに減らす
  wakeru(); const nI = G.length;
  IKE.forEach(([x, z, w, c], i) => G.push([2, x, PW - w * .02, z, w * .58, w * .31, w * .42, 1.1 + i * 2.1, .15 * (h(i, 41) - .5), .2 * (h(i, 42) - .5), c, [1.35, 1.1, .85]]));
  { // 滝つぼの岸：角ばった大岩2つ、柵ぎわの小石の山、湯の当たる所を仕切る黒い石の列
    const kui = (x, z) => lineD(KUI, x, z), O = [V173 ? [-.30, 31.74, .84, .56, .50, .27, 2.0] : [-.62, 31.62, .84, .56, .50, .1, 2.0], [-4.24, 31.64, .92, .46, .47, -.93, 2.9]]; for (const [x, z, a, b, c, r, v] of O) G.push([2, x, POOL + b * .42, z, a, b, c, r, 0, .06, v, [1.06, 1, .92]]);
    if (V173) for (const [x, z, a, r] of [[-3.45, 32.38, .46, .2], [-2.80, 32.36, .50, 1.4], [-2.15, 32.22, .48, 2.3], [-1.55, 32.05, .44, .7]]) G.push([2, x, POOL + .03, z, a, .30, a * .78, r, 0, 0, 1.5, [1.06, 1, .92]]);   // v173：小石の山の芯。小石は、この上から水ぎわへ積む
    const oo = (x, z) => Math.min(...O.map(([a, b, l, , w, r]) => { const c = Math.cos(r), n = Math.sin(r), X = x - a, Z = z - b; return Math.hypot((X * c - Z * n) / l, (X * n + Z * c) / w) - .9; }));
    for (const [x, y, z, s, ky, q] of tsumu([-5.4, 1, 30.6, 33.1], (x, z) => inside(o.pond, x, z) && kui(x, z) < (x > -3.7 && x < -1.4 ? V173 ? 1.45 : 1.15 : .85) && oo(x, z) > 0 && (z > 31.3 || x < -4.2) && x < -1.0 ? Math.min(kui(x, z) - .05, .3) : 0, (x, z) => V173 && x > -3.7 && x < -1.3 ? POOL - .10 + .34 * (1 - sst(.45, 1.15, kui(x, z))) : POOL - .12 + .12 * (1 - sst(.1, 1.1, kui(x, z))), () => POOL + .75, V173 ? [[34, .16, .26], [90, .10, .16], [90, .055, .09]] : [[26, .17, .25], [70, .10, .16], [80, .05, .09]], 57)) G.push([h(q, 43) < .75 ? 2 : q % 2, x, y, z, s * 1.12, s * ky, s, 6.283 * h(q, 44), (h(q, 45) - .5) * .8, (h(q, 46) - .5) * .8, mix(.9, 2.6, h(q, 47)) * mix(1, .6, 1 - sst(.0, .12, y - POOL))]);
    for (let i = 0; i < 40; i++) { const f = i / 39, u = h(i, 48), s = i % 4 === 0 ? .20 + .07 * u : .10 + .08 * u; G.push([i % 5 < 3 ? 2 : i % 2, -1.68 - .55 * f + .09 * Math.sin(i * 2.4) + (h(i, 49) - .5) * .26, POOL + .03 + (i % 3 === 2 ? .13 : 0), 28.45 + 4.0 * f + (h(i, 50) - .5) * .12, s * 1.15, s * .85, s, 6.283 * h(i, 51), .3 * (h(i, 52) - .5), .3 * (h(i, 53) - .5), .55 + .5 * h(i, 54)]); } }
  { const I = G.splice(nI, IKE.length); wakeru(); G.push(...I); }
  // 描き方。絵は、前からある砂利と細かい凹凸の2枚だけを使う
  const mt = V192 ? mat192({ teri, tDt, tY: takasa(KL.men, PW), U, PW, POOL }) : new THREE.MeshStandardMaterial({ roughness: .9 }); if (!V192) { mt.customProgramCacheKey = () => 'iwa172'; mt.onBeforeCompile = s => { teri(s); Object.assign(s.uniforms, { tDt, tJr, uS172: U.uSd, nt172: U.night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIw,vIn; varying vec2 vSL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ mat3 m=mat3(instanceMatrix); vec3 l=m*position, t=instanceMatrix[3].xyz; vIw=l+t; vIn=mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1]))*normal; vSL=vec2(fract(sin(dot(floor(t*64.),vec3(.129898,.78233,.37719)))*437.585),l.y/pow(abs(determinant(m)),.3333)); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vIw,vIn; varying vec2 vSL; uniform sampler2D tDt; uniform sampler2D tJr; uniform vec3 uS172; uniform float nt172; vec3 kt_=vec3(0.); float nr_=0.;
      vec4 dom172(sampler2D t,vec3 p,vec3 w,vec3 x,vec3 y){ return w.x>max(w.y,w.z)?textureGrad(t,p.zy,x.zy,y.zy):w.y>w.z?textureGrad(t,p.xz,x.xz,y.xz):textureGrad(t,p.xy,x.xy,y.xy); }
      float ana172(vec3 p,float c){ vec3 u=p*26.; u+=1.9*sin(u.yzx*.47); float a=sin(u.x)*sin(u.y)*sin(u.z); u=u.zxy*2.3+1.7; return max(smoothstep(.24,.52,a),c*smoothstep(.28,.55,sin(u.x)*sin(u.y)*sin(u.z))); }`).replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 n=normalize(vIn), w=abs(n), p=vIw+vSL.x*3.7, X=dFdx(vIw), Y=dFdy(vIw), L=(uS172-n*dot(uS172,n))*.013; float zf=vViewPosition.z, f=1.-smoothstep(7.,20.,zf), f2=.75*(1.-smoothstep(4.,11.,zf));
        float d=dom172(tDt,p*.8,w,X,Y).r, d2=dom172(tDt,(p+L)*.8,w,X,Y).r; vec3 j=dom172(tJr,p*1.7,w,X*1.7,Y*1.7).rgb*5.2; float jl=dot(j,vec3(.333)), o=ana172(p,f2);
        vec3 c=mix(vec3(.018,.018,.019),vec3(.185,.183,.180),smoothstep(.26,.82,d*.72+jl*.20))*mix(.75,1.3,vSL.x);
        c=mix(c,vec3(.30,.30,.29),smoothstep(.62,.92,d*.55+jl*.22+.30*n.y+.18*fract(vSL.x*7.3))*.65);   // 乾いた上の面の白っぽい粉
        float hy=vIw.y-(vIw.z>0.?${POOL.toFixed(2)}:${PW.toFixed(2)})+(d-.5)*.07; nr_=1.-smoothstep(.015,.075,hy); c*=mix(1.,.45,nr_);
        c=mix(c,vec3(.42,.42,.33),(1.-smoothstep(.0,.03,abs(hy-.012)))*.35);   // 水ぎわの湯の花
        c*=(1.-.66*o*f)*mix(.30,1.,smoothstep(-.75,.30,vSL.y)); kt_=L/.013*((ana172(p+L,f2)-o)*-.42*f+(d2-d)*2.2); diffuseColor.rgb=c*(vIw.z>0.?mix(1.,.40,nt172):1.); }   // 滝つぼは夜の投光器が近く、白く飛ぶので下げる`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.42,nr_);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { kt_*=min(1.,.34/max(length(kt_),1e-6)); normal=normalize(normal-(viewMatrix*vec4(kt_,0.)).xyz); }`); }; }
  const ob = new THREE.Object3D(), c = new THREE.Color(); ob.rotation.order = 'YXZ';
  for (let k = 0; k < 3; k++) { const L = G.filter(g => g[0] === k), sd = [3.1, 8.7, 5.3][k], m = new THREE.InstancedMesh(V192 ? kado192(k, [3, 1, 2][k], fbm) : katachi(sd, karui ? [2, 1, 3][k] : k === 1 ? 2 : 3, k > 0, fbm), mt, L.length); L.forEach(([, x, y, z, a, b, e, r, t1, t2, v, w = [1, 1, 1]], i) => { if (V192) { m.setMatrixAt(i, oku192(ob.matrix, L[i], i)); m.setColorAt(i, c.setRGB(v * w[0], v * w[1], v * w[2])); return; } ob.position.set(x, y, z); ob.scale.set(a, b, e); ob.rotation.set(t1, r, t2); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); m.setColorAt(i, c.setRGB(v * w[0], v * w[1], v * w[2])); });
    m.name = 'iwa172'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); if (karui) { let lg = V192 ? kado192(k, [2, 0, 1][k], fbm) : katachi(sd, k === 1 ? 0 : 1, k > 0, fbm); if (V196 && V192 && k !== 1) { const [g, a, b] = tsunagu(lg, kado192(k, [1, , 0][k], fbm)), H = []; for (const f of [z => z < 0, z => z >= 0]) { const B = new THREE.Box3(); L.forEach(e => { if (f(e[3])) B.expandByPoint(ob.position.set(e[1], e[2], e[3])); }); if (!B.isEmpty()) H.push(B); } tooku(lg = g, a, b, H, 12); }   // v196：池の岸と滝つぼの岸のどちらからも12mより遠い時は、面を4分の1にした形
      iwaWakeru(m, lg, 3.6); iwaL.at(-1).lo.name = 'iwa172'; } R.push(m); }
  return { nuita, oita: G.length, R, mt192: V192 && mt }; }
