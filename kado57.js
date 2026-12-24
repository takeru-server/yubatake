// 滝の下の角：苔のついた石の柵（「東京 軽井沢」の板つき）、広場の側へくぼむ黒い石の3段、御影石の記念の石、道の鉄ぶた、山びこの右の TIGRE の板。?v57=old で前の姿
// 形・色・場所はストリートビュー（Google 撮影、2026年10月）の3地点の見る向きを重ねた計算。TIGRE は投稿写真（2026年4月）を見ただけ
// 推定：高さと厚み（柵 約1.55m を人の背と比べた）、石の1個ずつの割り、段の高さ（3Dの道と広場の差に合わせ1段約10cm。実物はもう少し高い）、TIGRE の板の奥行きの位置
// 字は読めた物だけ（東京 軽井沢、TIGRE）。柱の寄進者の名と、記念の石の広場の側の字は入れていない
// 描く回数：全部で1回
import * as THREE from 'three';
import { YUKA_GLSL } from './yuka52.js'; import { V64 } from './hiroba58.js';
const V67 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v67') !== 'old';
export const V57 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v57') !== 'old';
const V113 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v113') !== 'old';   // v113：滝の広場の南端の、四角く切れた明るい舗装の縁をなじませる。?v113=old で前の姿
const F32 = THREE.Float32BufferAttribute, L0 = [.62, 42.3], R0 = [3.5, 41.22];   // 入口の左右の太い柱の真ん中
const HIDARI = [L0, [-.36, 42.54], [-2.83, 42.71], [-4.53, 42.36], [-6.39, 41.37], [-7.74, 39.29], [-10.97, 33.41], [-11.25, 30.32]], MIGI = [R0, [5.3, 40.25], [6.93, 39.11], [8.41, 37.42], [9.17, 35.23], [9.53, 32.95]];
const ISHI = [[4.1, 40.2], [4.95, 39.75]];   // 記念の石の柱（低い方、高い方）
/** v74：写真 1130-12 とストリートビュー2026年10月の2つの向きから、TIGRE の板は山びこのすぐ右（前の場所は約6m南だった） */
const TIG = (typeof location === 'undefined' || new URLSearchParams(location.search).get('v74') !== 'old') ? [-23.775, 1.69] : [-23.05, -4.75];
export const v57Kabe = () => !V57 ? [] : [{ p: [L0, HIDARI[1]], w: .2 }, { p: [R0, [3.66, 41.13]], w: .2 }, { p: MIGI.slice(-2), w: .21 }, { p: ISHI, w: .17 }, { p: [[TIG[0] + .09, TIG[1] - .374], [TIG[0] - .09, TIG[1] + .374]], w: .08 }];

// ---- 入口の3段：t=入口の幅の向き、d=広場の側へ
const W = Math.hypot(R0[0] - L0[0], R0[1] - L0[1]), u = [(R0[0] - L0[0]) / W, (R0[1] - L0[1]) / W], n = [u[1], -u[0]], C = [(L0[0] + R0[0]) / 2, (L0[1] + R0[1]) / 2], HW = W / 2 - .17;
const TD = (x, z) => [(x - C[0]) * u[0] + (z - C[1]) * u[1], (x - C[0]) * n[0] + (z - C[1]) * n[1]], XZ = (t, d) => [C[0] + u[0] * t + n[0] * d, C[1] + u[1] * t + n[1] * d];
const YUMI = [[0, 1.05], [.2, 1.40], [.38, 1.74]].map(([e, a]) => { const s = a - e, r = (HW * HW + s * s) / (2 * s); return t => a - r + Math.sqrt(Math.max(0, r * r - t * t)); }), YK = .07, YD = [.175, .28, .385];   // 段の弓なりの線、くぼみの床と各段の高さ
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
let sage = V57;   // 地面の三角形を作る間だけ、くぼみの下を深く下げる
export const sageOwari = () => { sage = false; };
/** 地面の高さ y を、くぼみと段の高さに直す（歩く高さもこれを使う） */
export function kado57Y(x, z, y) {
  if (!V57 || x < -1 || x > 5 || z < 38 || z > 44) return y; const [t, d] = TD(x, z), a = Math.abs(t); if (a > 1.95 || d < -.75 || d > 1.9) return y;
  if (sage) return a < HW + .02 && d > -.1 && d < YUMI[2](Math.min(a, HW)) + .12 ? -.35 : a < 1.95 && d <= -.1 && d > -.75 ? mix(y, YK - .03, sst(-.75, -.2, d) * sst(1.95, HW, a)) - .03 : y;
  if (d <= 1e-6) return mix(y, YK, sst(-.7, 0, d) * sst(1.95, HW, a)); if (a > HW) return y; if (d < YUMI[0](t)) return YK; if (d < YUMI[1](t)) return YD[0]; return d < YUMI[2](t) ? YD[1] : y;
}

function moji() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#5f4838'; g.fillRect(0, 0, 648, 224); g.strokeStyle = 'rgba(20,14,10,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, 642, 218); g.fillStyle = '#d9d6cc';
  g.beginPath(); for (const [x, y] of [[26, 112], [92, 62], [84, 96], [186, 96], [186, 130], [84, 130], [92, 164]]) g.lineTo(x, y); g.fill();
  g.font = '600 92px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif'; g.fillText('東京', 276, 116, 172); g.fillText('軽井沢', 514, 116, 240);
  g.fillStyle = '#29292c'; g.fillRect(664, 0, 232, 256); g.save(); g.beginPath(); g.arc(780, 88, 56, 0, 7); g.clip(); g.fillStyle = '#9a9a98'; g.fillRect(700, 0, 160, 160); g.strokeStyle = '#29292c'; g.lineWidth = 9;
  for (const k of [-36, -13, 10, 33]) { g.beginPath(); g.moveTo(780 + k - 62, 88 + k * .9 + 50); g.quadraticCurveTo(780 + k + 6, 88 + k * .9 + 8, 780 + k + 62, 88 + k * .9 - 52); g.stroke(); } g.restore();
  g.fillStyle = '#a5a4a1'; g.font = '600 40px "Times New Roman","Hiragino Mincho ProN",serif'; [...'TIGRE'].forEach((s, i) => g.fillText(s, 696 + i * 42, 204));
  if (V67) { // 記念の石の広場の側：黒い文字板と、黒い四角の模様。字は読めないので細い線の並びに、模様は作品の写しにならないよう、無関係な弧の寄せ集めにした
    g.fillStyle = '#17181b'; g.fillRect(900, 0, 124, 256); g.fillStyle = 'rgba(196,194,186,.62)'; for (let i = 0; i < 13; i++) for (let x = 912; x < 1010 - (i % 4 === 3 ? 40 : 0);) { const w = 3 + (i * 7 + x * 3) % 6; g.fillRect(x, 12 + i * 8.3, w, 3.6); x += w + 2.5; }
    g.strokeStyle = '#c9c7bf'; g.lineCap = 'round'; for (const [x, y, r, a, b, w] of [[944, 176, 17, .4, 3.9, 5], [976, 200, 24, 3.4, 5.6, 6], [958, 222, 14, 5.2, 8.4, 5], [992, 168, 10, 1.2, 4.6, 4], [986, 228, 12, 2.6, 5.0, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const E_KYO = [0, 0, 648, 224], E_TIG = [664, 0, 232, 256];

export function buildKado57({ scene, ground, H, U, hikari }) {
  if (!V57) return;
  const P = [], N = [], T = [], K = [], CL = [], co = new THREE.Color(), rs = i => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1; let no = 0;
  // 種類 K：0=苔のつく切り石 1=柱・笠石 2=御影石 3=波の床 4=段の立ち上がり 5=字の絵 6=網目の鉄ぶた 7=丸い鉄ぶた 8=セメント 9=白線 10=黒い板 11=色つきの丸ぶた 12=壁ぎわの波の帯（v67）
  const tri = (a, b, c, ta, tb, tc, k, col, nn) => { co.set(col); const q = nn || (() => { const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), r = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...r) || 1; return r.map(v => v / l); })(); for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) { P.push(...p); N.push(...q); T.push(...t); K.push(k); CL.push(co.r, co.g, co.b); } };
  const yon = (a, b, c, d, ta, tb, tc, td, k, col, nn) => { tri(a, b, c, ta, tb, tc, k, col, nn); tri(a, c, d, ta, tc, td, k, col, nn); };
  // 箱：真ん中の底 O=[x,y,z]、e=長さの向き。y は端ごとの高さ y0,y1（坂）。hh=高さ、ue=上の面の奥（広場の側）を下げる量
  const hako = (A, B, w, h, k, col, { ue = 0, uv = null, mae = 0 } = {}) => { const l = Math.hypot(B[0] - A[0], B[2] - A[2]), e = [(B[0] - A[0]) / l, (B[2] - A[2]) / l], m = [-e[1], e[0]], s = rs(no++) * 9, q = (E, r, v) => [E[0] + m[0] * r * w / 2, E[1] + v, E[2] + m[1] * r * w / 2], a = q(A, 1, 0), b = q(B, 1, 0), c = q(B, 1, h - (ue < 0 ? -ue : 0)), d = q(A, 1, h - (ue < 0 ? -ue : 0)), a2 = q(A, -1, 0), b2 = q(B, -1, 0), c2 = q(B, -1, h - (ue > 0 ? ue : 0)), d2 = q(A, -1, h - (ue > 0 ? ue : 0));
    const f = (p, r, t, v, x, y) => yon(p, r, t, v, [s, s], [s + x, s], [s + x, s + y], [s, s + y], k, col);
    if (uv && mae > 0) { const [X, Y, Wd, Hh] = uv, U0 = X / 1024, U1 = (X + Wd) / 1024, V0 = 1 - (Y + Hh) / 256, V1 = 1 - Y / 256; yon(a, b, c, d, [U0, V0], [U1, V0], [U1, V1], [U0, V1], 5, '#fff'); } else f(a, b, c, d, l, h);
    f(b2, a2, d2, c2, l, h); f(b, b2, c2, c, w, h); f(a2, a, d, d2, w, h); f(d, c, c2, d2, l, w); };
  const nagasa = p => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  const marumeru = p => { const g = (i, t) => { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; return [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); }, r = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 24; k++) r.push(g(i, k / 24)); r.push(p.at(-1)); return r; };
  const michi = p => { const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { L: S.at(-1), at: s => { s = Math.min(S.at(-1), Math.max(0, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [mix(p[i - 1][0], p[i][0], t), mix(p[i - 1][1], p[i][1], t)]; } }; };
  const IRO = ['#958c7f', '#8b8275', '#9d9385', '#837a6e'], sen = [];
  for (const [G, ita] of [[HIDARI, [-2.2, 42.65]], [MIGI, [5.47, 40.16]]]) {
    const m = michi(marumeru(G)), n0 = Math.round(m.L / .3), hs = Array.from({ length: n0 + 1 }, (_, i) => H(...m.at(i * m.L / n0))), yy = s => { let a = 0, w = 0; for (let k = -4; k <= 4; k++) { const i = Math.min(n0, Math.max(0, s / m.L * n0 + k)), j = Math.min(n0 - 1, Math.floor(i)), g = Math.exp(-k * k / 7); a += g * mix(hs[j], hs[j + 1], i - j); w += g; } return a / w; }, V = (s, h) => { const q = m.at(s); return [q[0], yy(s) + h, q[1]]; };
    sen.push(m); const kr = G === HIDARI ? 1 : -1;   // 道の側
    for (let r = 0; r < 2; r++) for (let s = r ? 0 : -.0, i = 0; s < m.L - .02; i++) { let e = s + (.72 + .42 * rs(i * 3 + r * 7 + (kr > 0 ? 50 : 0))) * (r && !i ? .6 : 1); if (m.L - e < .35) e = m.L; const h0 = r ? .325 : -.25, k = .004 + .012 * rs(i + r * 31); for (let a = s; a < e - .001; a += .5) { const b = Math.min(e, e - a < .75 ? e : a + .5); hako(V(a + (a === s ? .006 : 0), h0), V(b - (b === e ? .006 : 0), h0), .42 + k * 2, r ? .325 : .568, 0, IRO[(i * 3 + r) % 4]); if (b === e) break; } s = e; }
    for (let s = 0; s < m.L; s += .5) hako(V(s, -.2), V(Math.min(m.L, s + .5), -.2), .38, .84, 1, '#2e2a24');   // 目地の奥
    const np = Math.round((m.L - .3) / .27); for (let i = 1; i <= np; i++) { const s = .16 + i * (m.L - .3) / np, a = V(s - .08, .64), b = V(s + .08, .64); a[1] = b[1] = yy(s) + .64; hako(a, b, .17 + .012 * rs(i), .76, 1, IRO[(i * 5 + 1) % 4]); }
    for (let s = .16, i = 0; s < m.L - .01; i++) { let e = s + 1.35 + .4 * rs(i + 90); if (m.L - e < .5) e = m.L; for (let a = s; a < e - .001;) { const b = e - a < .7 ? e : a + .45; hako(V(a, 1.375), V(b - (b === e ? .005 : 0), 1.375), .29, .13, 1, IRO[(i + 2) % 4]); hako(V(a, 1.50), V(b - (b === e ? .005 : 0), 1.50), .23, .05, 1, IRO[(i + 2) % 4]); a = b; } s = e; }
    { const a = m.at(0), b = m.at(.3), l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l * .17, (b[1] - a[1]) / l * .17], y = yy(0); hako([a[0] - e[0], y - .25, a[1] - e[1]], [a[0] + e[0], y - .25, a[1] + e[1]], .46, .90, 0, IRO[1]); hako([a[0] - e[0], y + .65, a[1] - e[1]], [a[0] + e[0], y + .65, a[1] + e[1]], .34, .97, 1, IRO[0]); }
    { let bs = 0, bd = 9; for (let s = 0; s < m.L; s += .05) { const q = m.at(s), d = Math.hypot(q[0] - ita[0], q[1] - ita[1]); if (d < bd) { bd = d; bs = s; } } const a = m.at(bs - .49), b = m.at(bs + .49), l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l * .115 * -kr, (b[0] - a[0]) / l * .115 * -kr], y = yy(bs) + .90, A = [a[0] + o[0], y, a[1] + o[1]], B = [b[0] + o[0], y, b[1] + o[1]]; kr > 0 ? hako(B, A, .04, .335, 1, '#463529', { uv: E_KYO, mae: 1 }) : hako(A, B, .04, .335, 1, '#463529', { uv: E_KYO, mae: 1 }); }
  }
  // 記念の石：灰白の御影石。頭は広場の側へ下がる
  { const [a, b] = ISHI, l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y = ground(...a) - .05, V = (q, s) => [q[0] + e[0] * s, y, q[1] + e[1] * s], G = '#dcd8cc';
    hako(V(a, .14), V(a, -.14), .28, 1.85, 2, G, { ue: -.11 }); hako(V(b, .15), V(b, -.15), .30, 2.45, 2, G, { ue: -.21 });
    if (V67) { const o = [a[0] + e[0] * l / 2, a[1] + e[1] * l / 2], ita = (y0, h, w, r, [X, Y, Wd, Hh]) => { const q = (s, v, d) => [o[0] + e[0] * s + e[1] * d, y + v, o[1] + e[1] * s - e[0] * d], u0 = X / 1024, u1 = (X + Wd) / 1024, v0 = 1 - (Y + Hh) / 256, v1 = 1 - Y / 256; hako(q(w / 2, y0, r), q(-w / 2, y0, r), .05, h, 10, '#1b1c1f'); const d = r + .027; yon(q(w / 2 - .012, y0 + .012, d), q(-w / 2 + .012, y0 + .012, d), q(-w / 2 + .012, y0 + h - .012, d), q(w / 2 - .012, y0 + h - .012, d), [u0, v0], [u1, v0], [u1, v1], [u0, v1], 5, '#fff'); }; ita(1.12, .76, .58, .10, [902, 4, 120, 116]); ita(.36, .58, .54, .185, [902, 132, 120, 120]); }
    const M = 12, w = l - .29, m = [-e[1], e[0]], o = [a[0] + e[0] * .14, a[1] + e[1] * .14], q = (s, h, r) => [o[0] + e[0] * s + m[0] * r, y + h, o[1] + e[1] * s + m[1] * r], top = s => 1.94 + .14 * Math.sin(Math.PI * s / w); hako(q(0, 0, 0), q(w, 0, 0), .34, .98, 2, '#cbc7bb');
    for (let i = 0; i < M; i++) { const s = w * i / M, t = w * (i + 1) / M; for (const r of [.08, -.08]) { const A = [q(s, 1.10, r), q(t, 1.10, r), q(t, top(t), r), q(s, top(s), r)], B = [[s, 0], [t, 0], [t, top(t)], [s, top(s)]]; r > 0 ? yon(...A, ...B, 2, G) : yon(A[1], A[0], A[3], A[2], B[1], B[0], B[3], B[2], 2, G); } yon(q(s, top(s), .08), q(t, top(t), .08), q(t, top(t), -.08), q(s, top(s), -.08), [s, 0], [t, 0], [t, .16], [s, .16], 2, G); yon(q(t, 1.10, .08), q(s, 1.10, .08), q(s, 1.10, -.08), q(t, 1.10, -.08), [t, 0], [s, 0], [s, .16], [t, .16], 2, G); } }

  // ---- 床：men=見えている地面の高さ
  const yLow = scene.userData.yLow, kubomi = (x, z) => { const [t, d] = TD(x, z); return Math.abs(t) < 2.15 && d > -1 && d < 2.6; }, men = (x, z) => kubomi(x, z) ? Math.max(ground(x, z), TD(x, z)[1] < -.75 ? yLow(x, z) : -9) + .012 : yLow(x, z) + .012;
  const yuka = (f, a, b, nu, nv, k, col, up = 0, uvf = null) => { const g = (i, j) => { const [x, z, s, t] = f(i / nu, j / nv); return [[x, men(x, z) + up, z], uvf ? [s, t] : [x, z]]; }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = g(i, j), B = g(i, j + 1), Cc = g(i + 1, j + 1), D = g(i + 1, j); const s = (B[0][2] - A[0][2]) * (D[0][0] - A[0][0]) - (B[0][0] - A[0][0]) * (D[0][2] - A[0][2]) > 0; s ? yon(A[0], B[0], Cc[0], D[0], A[1], B[1], Cc[1], D[1], k, col) : yon(D[0], Cc[0], B[0], A[0], D[1], Cc[1], B[1], A[1], k, col); } };
  const flat = (f, y) => (i, j) => { const [t, d] = f(i, j), [x, z] = XZ(t, d); return [[x, y, z], [x, z]]; }, itaY = (f, y, nu, nv) => { const g = flat(f, y); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [g(i / nu, j / nv), g(i / nu, (j + 1) / nv), g((i + 1) / nu, (j + 1) / nv), g((i + 1) / nu, j / nv)]; yon(...q.map(v => v[0]).reverse(), ...q.map(v => v[1]).reverse(), 3, '#fff'); } };
  const tv = v => mix(-HW, HW, v), NT = 28; yuka((a, b) => XZ(mix(-2.1, 2.1, a), mix(-.88, 0, b)), 0, 0, 24, 8, 3, '#fff', .006);
  itaY((a, b) => [tv(a), YUMI[0](tv(a)) * b], YK + .012, NT, 4); itaY((a, b) => [tv(a), mix(YUMI[0](tv(a)), YUMI[1](tv(a)), b)], YD[0] + .012, NT, 1); itaY((a, b) => [tv(a), mix(YUMI[1](tv(a)), YUMI[2](tv(a)), b)], YD[1] + .012, NT, 1);
  yuka((a, b) => XZ(tv(a), mix(YUMI[2](tv(a)) + .003, 2.6, b)), 0, 0, NT, 5, 3, '#fff', .008); for (const s of [-1, 1]) yuka((a, b) => XZ(s * mix(HW, 2.12, a), mix(.2, 2.6, b)), 0, 0, 4, 10, 3, '#fff', .008);
  YUMI.forEach((f, k) => { let s = 0; const y0 = (k ? YD[k - 1] : YK) - .03, y1 = YD[k] + .012; for (let i = 0; i < NT; i++) { const a = -Math.cos(Math.PI * i / NT) * HW, b = -Math.cos(Math.PI * (i + 1) / NT) * HW, p = XZ(a, f(a)), q = XZ(b, f(b)), l = Math.hypot(p[0] - q[0], p[1] - q[1]); yon([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [s, 0], [s + l, 0], [s + l, y1 - y0], [s, y1 - y0], 4, '#fff'); s += l; } });
  // 柵の外の足元の波の床と、その外の白線
  const soto = (m, s, d, kr) => { const a = m.at(s - .15), b = m.at(s + .15), c = m.at(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [c[0] + (b[1] - a[1]) / l * d * kr, c[1] - (b[0] - a[0]) / l * d * kr]; };
  sen.forEach((m, i) => { const kr = i ? -1 : 1, S0 = i ? .5 : .5, S1 = i ? m.L - 3.5 : 9.2, k = Math.round((S1 - S0) / .2); yuka((a, b) => soto(m, mix(S0, S1, a), mix(.2, .78, b), kr), 0, 0, k, 3, 3, '#fff'); yuka((a, b) => { const s = mix(i ? .1 : .3, S1, a); return [...soto(m, s, mix(.78, .92, b), kr), s, b]; }, 0, 0, k, 1, 9, '#c9c8c2', .012, 1); });
  yuka((a, b) => { const p = soto(sen[0], .3, mix(.78, .92, b), 1), q = [1.72, mix(42.62, 42.76, b)]; return [mix(p[0], q[0], a), mix(p[1], q[1], a), a * 1.2, b]; }, 0, 0, 6, 1, 9, '#c9c8c2', .012, 1); yuka((a, b) => { const p = [2.62, mix(42.24, 42.38, b)], q = soto(sen[1], .1, mix(.78, .92, b), -1); return [mix(p[0], q[0], a), mix(p[1], q[1], a), a, b]; }, 0, 0, 6, 1, 9, '#c9c8c2', .012, 1);
  if (V67) { // 大東舘の壁ぎわ：波の模様の帯と、車道との境の白線。白線の場所はストリートビュー（2026年10月）の1地点から計算、帯の壁の側は3Dの壁に合わせた
    const S = michi([[-9.95, 45.2], [-9.85, 44.1], [-11.1, 41.2], [-12.4, 38.5], [-13.6, 35.9], [-14.9, 33.6]]), K = michi([[-11.3, 44.6], [-11.62, 43.7], [-12.9, 40.5], [-13.8, 38.2], [-14.55, 36.3], [-16.0, 34.4]]), q = (a, b) => { const p = S.at(S.L * a), r = K.at(K.L * a); return [mix(p[0], r[0], b), mix(p[1], r[1], b)]; }, w = .13 / 1.4;
    yuka((a, b) => [...q(a, b), a * S.L, b * 1.4], 0, 0, 48, 5, 12, '#fff', .004, 1); yuka((a, b) => [...q(a, -b * w), a * S.L, b], 0, 0, 48, 1, 9, '#c9c8c2', .012, 1); }
  // ふた
  const shikaku = (c, e, w, l, k, col, up, m = 6) => { const q = [-e[1], e[0]]; yuka((a, b) => { const s = (a - .5) * w, t = (b - .5) * l; return [c[0] + q[0] * s + e[0] * t, c[1] + q[1] * s + e[1] * t, s, t]; }, 0, 0, m, m, k, col, up, 1); }, maru = (c, r, k, col, up, kado = 28) => { for (let i = 0; i < kado; i++) { const a = i / kado * 6.28319, b = (i + 1) / kado * 6.28319, p = (w, h) => { const x = c[0] + Math.cos(w) * r * h, z = c[1] + Math.sin(w) * r * h; return [[x, men(x, z) + up, z], [Math.cos(w) * h, Math.sin(w) * h]]; }, O = p(0, 0), A = p(a, .5), B = p(b, .5), D = p(a, 1), F = p(b, 1); tri(O[0], B[0], A[0], O[1], B[1], A[1], k, col); yon(A[0], B[0], F[0], D[0], A[1], B[1], F[1], D[1], k, col); } };
  const e1 = [.54, .84]; shikaku([2.85, 44.0], e1, 1.04, 1.52, 8, '#6f6d68', .004); for (const s of [-.34, .34]) shikaku([2.85 + e1[0] * s, 44 + e1[1] * s], e1, .86, .67, 6, '#5b514a', .012);
  shikaku([4.0, 42.62], e1, .78, .98, 10, '#3f3e3d', .004); for (const s of [-.24, .24]) shikaku([4.0 + e1[0] * s, 42.62 + e1[1] * s], e1, .70, .44, 8, '#6a6864', .009);
  shikaku([2.15, 42.1], [.6, .8], .74, .84, 10, '#2a2c30', .010); shikaku([2.15, 42.1], [.6, .8], .69, .79, 4, '#fff', .014);
  maru([2.7, 41.22], .205, 11, '#fff', .006); for (const c of [[-2.54, 46.0], [-1.89, 46.5]]) maru(c, .105, 7, '#9a6660', .008, 16);
  { const p = [[-.04, 49.24], [.9, 49.5], [2.05, 49.36], [2.77, 50.56], [1.81, 52.61], [1.3, 52.91], [.4, 52.4], [-.55, 52.13]], c = [1.1, 51.05]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], q = (r, t) => { const x = mix(c[0], mix(a[0], b[0], t), r), z = mix(c[1], mix(a[1], b[1], t), r); return [[x, men(x, z) + .003, z], [x, z]]; }; for (let j = 0; j < 7; j++) for (let k = 0; k < 6; k++) { const g = [q(j / 7, k / 6), q((j + 1) / 7, k / 6), q((j + 1) / 7, (k + 1) / 6), q(j / 7, (k + 1) / 6)]; yon(...g.map(v => v[0]).reverse(), ...g.map(v => v[1]).reverse(), 8, '#908d86'); if (V113 && j > 2) { const e = [j / 7, (j + 1) / 7].map(r => 8 + .45 * Math.max(0, (r - .45) / .55)); K.splice(K.length - 6, 6, e[0], e[1], e[1], e[0], e[1], e[0]); } } } }   // v113：縁へ行くほど8から8.45へ増やし、縁を欠けさせて車道になじませる
  shikaku([1.31, 51.03], [-.27, .96], .75, 1.3, 6, '#7a675b', .012); maru([.7, 49.32], .16, 7, '#6b6966', .010, 18); maru([1.76, 53.68], .56, 8, '#8d8b85', .006, 8); maru([1.76, 53.68], .35, 7, '#5c6670', .014);
  if (V64) {   // 南の広場のふた（v64）。形・色・場所はストリートビュー 2026年10月（計算は tools/v64/sokuryo64.py）。模様の細部は推定
    maru([8.07, -47.94], .37, 7, '#b09a80', .010); maru([7.52, -46.25], .37, 8, '#6d655b', .006); maru([7.52, -46.25], .335, 6, '#a88f7a', .012); maru([6.84, -46.19], .165, 7, '#b5745c', .010, 20);
    { const p = [[6.3, -47.83], [7.31, -48.13], [7.5, -46.82], [6.42, -46.74]], q = (a, b) => [mix(mix(p[0][0], p[1][0], a), mix(p[3][0], p[2][0], a), b), mix(mix(p[0][1], p[1][1], a), mix(p[3][1], p[2][1], a), b)]; yuka((a, b) => [...q(a, b), a, b], 0, 0, 6, 6, 8, '#5f5e5a', .004, 1); }   // 四角い、濃い灰色のふた
    maru([-5.78, -45.45], .19, 7, '#8b8780', .010, 20);
    const e2 = [.31, -.951]; shikaku([-7.63, -47.36], e2, .82, 1.04, 8, '#a8a297', .012); for (const s of [-.255, .255]) shikaku([-7.63 + e2[0] * s, -47.36 + e2[1] * s], e2, .74, .47, 6, '#8d7a6c', .017); }
  // TIGRE の板：山びこの右の建物の脇、生け垣の端の手前。道の側を向く
  { const f = [.2335, -.9723], c = TIG, y = H(...c) - .04, v = s => [c[0] + f[0] * s, y, c[1] + f[1] * s], w = .385; hako(v(w), v(-w), .07, 2.0, 10, '#141416'); const o = [.9723 * .037, .2335 * .037], q = (s, h) => [c[0] + f[0] * s + o[0], y + h, c[1] + f[1] * s + o[1]], [X, Y, Wd, Hh] = E_TIG, a = X / 1024, b = (X + Wd) / 1024, d = 1 - (Y + Hh) / 256; yon(q(-.31, 1.25), q(.31, 1.25), q(.31, 1.93), q(-.31, 1.93), [a, d], [b, d], [b, 1], [a, 1], 5, '#fff'); }

  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', CL, 3], ['shu', K, 1]]) g.setAttribute(k, new F32(a, s));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), tM = moji(); m.onBeforeCompile = s => { s.uniforms.t57 = U.tW; s.uniforms.m57 = { value: tM }; s.vertexShader = 'attribute float shu; varying float vS; varying vec2 vT; varying float vYy;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=shu; vT=uv; vYy=normal.y;');
    s.fragmentShader = 'varying float vS; varying vec2 vT; varying float vYy; uniform sampler2D t57, m57; float ypM=0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float k=floor(vS+.5), px=max(fwidth(vT.x),fwidth(vT.y))+1e-5; vec3 a=texture2D(t57,vT*.43).rgb, b=texture2D(t57,vT*2.3+.31).rgb; float r=length(vT); vec3 mj=texture2D(m57,vT).rgb;
    if(k<1.5){ float d=a.r*.55+b.g*.45; diffuseColor.rgb*=mix(.62,1.32,smoothstep(.25,.75,d))*mix(1.,1.18,smoothstep(.5,1.,vYy)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.050,.045),smoothstep(.45,.75,a.g*.6+b.r*.4)*.5);
      if(k<.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.105,.028)*(.6+.8*b.r),smoothstep(.44,.66,texture2D(t57,vHk*.21+vT.yx*.11).b*.55+a.b*.45)*.75); }
    else if(k<2.5){ vec2 g1=floor(vT*140.), g2=floor(vT*67.+g1.yx*.013); float h1=fract(sin(dot(g1,vec2(127.1,311.7)))*43758.5), h2=fract(sin(dot(g2,vec2(269.5,183.3)))*43758.5), q=mix(1.,.42,step(.84,h1))*mix(1.,.60,step(.86,h2))*mix(.92,1.12,h2); diffuseColor.rgb*=mix(.90,q,smoothstep(.010,.004,px))*mix(.88,1.10,a.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.08),smoothstep(.60,.72,texture2D(t57,vec2(vT.x*1.7,vT.y*.12)).r)*.28); }
    else if(k<3.5){ ${YUKA_GLSL('t57')} diffuseColor.rgb*=vec3(.90,.98,1.12); }
    else if(k<4.5){ float j=abs(fract(vT.x/.21)-.5); diffuseColor.rgb=vec3(.085,.094,.110)*mix(.6,1.5,a.r*.6+b.g*.4)*(1.-.55*smoothstep(.46,.485,j)); }
    else if(k<5.5){ diffuseColor.rgb=mj*mix(.72,1.10,a.r); }
    else if(k<6.5){ vec2 q=vT/.055; q=vec2(q.x+q.y,q.x-q.y); vec2 c=abs(fract(q)-.5); float f=smoothstep(.7,.2,px/.055); diffuseColor.rgb*=mix(.80,mix(.38,1.25,smoothstep(.30,.42,max(c.x,c.y))),f)*mix(.75,1.2,a.r); }
    else if(k<7.5){ float w=atan(vT.y,vT.x), g=abs(fract(r*5.)-.5)*2., h=abs(fract(w*4.77+floor(r*5.)*.5)-.5)*2.; diffuseColor.rgb*=mix(.45,1.3,smoothstep(.25,.6,min(g,h)))*mix(.8,1.15,a.r)*(r>.90?.55:1.); }
    else if(k<8.5){ diffuseColor.rgb*=mix(.72,1.18,a.r*.5+b.g*.5); ${V113 ? 'float e=(vS-8.)/.45; if(e>.02){ if(e+(a.g*.6+b.r*.4-.5)*1.7>.72) discard; diffuseColor.rgb*=mix(1.,.62,smoothstep(.1,.8,e)); }' : ''} }
    else if(k<9.5){ float w=texture2D(t57,vHk*3.7).r*.5+texture2D(t57,vHk*9.1).g*.5; diffuseColor.rgb*=mix(.38,1.,smoothstep(.26,.50,w)); }
    else if(k<10.5){ diffuseColor.rgb*=mix(.85,1.15,a.r); }
    else if(k>11.5){ float ph=(vT.y+.06*sin(vT.x*5.)+.03*sin(vT.x*11.+vT.y*4.))/.075, s=mix(.6,smoothstep(.10,.26,abs(fract(ph)-.5)),smoothstep(.6,.2,px/.075)); diffuseColor.rgb=vec3(.21,.205,.20)*mix(.40,1.15,s)*mix(.75,1.2,a.r*.5+b.g*.5); }
    else { float w=atan(vT.y,vT.x), h=smoothstep(.2,.35,abs(fract(w*2.865)-.5)*2.); vec3 c=r>.92?vec3(.10):r>.62?mix(vec3(.42,.33,.26),vec3(.30,.045,.04),h):r>.56?vec3(.10):mix(vec3(.40,.33,.25),vec3(.10,.20,.27),smoothstep(.45,.55,texture2D(t57,vT*.6+.1).r)); diffuseColor.rgb=c*mix(.8,1.1,b.r); } }`); if (V64) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(abs(vS-5.)<.5&&vT.x<.64) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.86)*.36*hkN;');   // 夜の「東京 軽井沢」の字：この板の夜の写真は無い。夜の写真 1128-16 の別の標識の白い矢印（約130/255）と同じくらいに見える明るさ
  }; m.customProgramCacheKey = () => 'kado57';
  const o = new THREE.Mesh(g, hikari ? hikari(m, 'k57') : m); o.name = 'kado57'; o.castShadow = o.receiveShadow = true; scene.add(o);
}
