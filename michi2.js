// 道まわりの足りなかった物：柵の足元の溝ぶた、西の道の白線と店との境、南の広場の横断歩道と「止まれ」、標識、波形の木の台。?michi2=old で無くなる（michi.js は平の家の前の車道で、別の物）
// 位置の根拠：【計算】＝写真2枚の向きが交わる所、または写真と地図から出した値　【推定】＝大きさや並びを目分量で決めた値。くわしい一覧は 担当の進み_1223.md
import * as THREE from 'three';
import { daiHaba } from './ichiba.js';
import { V58 } from './hiroba58.js';
import { V52, yuka52, buildYuka52, v52Kabe } from './yuka52.js';
const Q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
const V67 = Q.get('v67') !== 'old';
export const MICHI2 = Q.get('michi2') !== 'old';
const F32 = THREE.Float32BufferAttribute, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// 線を横へ off だけずらす（正＝進む向きの右手、x と z の平面で (-dz, dx)）。角は2辺の向きを平均する
const zurasu = (L, off) => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], e = i ? len(a, p) : 1, f = i < L.length - 1 ? len(p, b) : 1; let u = i ? (p[0] - a[0]) / e : 0, v = i ? (p[1] - a[1]) / e : 0; if (i < L.length - 1) { u += (b[0] - p[0]) / f; v += (b[1] - p[1]) / f; } const l = Math.hypot(u, v), n = [-v / l, u / l], c = i && i < L.length - 1 ? Math.max(.6, l / 2) : 1; return [p[0] + n[0] * off / c, p[1] + n[1] * off / c]; });
const kizamu = (L, st) => { const R = [[...L[0], 0]]; let s = 0; for (let i = 1; i < L.length; i++) { const l = len(L[i - 1], L[i]), n = Math.max(1, Math.ceil(l / st)); for (let k = 1; k <= n; k++) R.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k / n, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k / n, s + l * k / n]); s += l; } return R; };

// ---- 場所と大きさ ----
const HEN = [[-19.13, 2.9], [-17.28, -6.8], [-11.97, -35.65], [-11.29, -37.83]];                    // 西の歩道の縁（地図の線）
// 白線：歩道の縁から車道側へ約1m【計算】。平の家の前の実物が約1.0m外、写真 1128-08 で月乃井の前に見える線も x≒-14（縁から約1m）。両端は、平の家の前の実物と同じように歩道側へ曲げた【推定】
const SEN = V52 ? [[-19.16, 7.75], [-19.2, 7.0], [-19.46, 5], [-19.66, 2.4], [-19.6, -.4], [-19.26, -3], [-18.7, -5.8], [-17.9, -8.9], [-12.97, -35.7], ...(V58 ? [[-12.36, -37.75]] : [[-12.35, -37.6], [-11.55, -38.0]])] : [[-17.0, -6.95], [-17.72, -7.35], [-18.05, -8.1], [-12.97, -35.7], [-12.35, -37.6], [-11.55, -38.0]];
// 店と車道の境：灰色の細い石の帯。写真 1128-08 で、うまいもの処の前に見える。幅と店からの距離は【推定】、段の高さは確かめられないので付けない
const SAKAI = [[-21.3, -9.3], [-19.75, -16.4], [-18.55, -23.1], [-17.3, -31.0], [-16.9, -35.0], [-15.6, -40.5]];
// 木の杭（点検台帳121）は足さない：写真 1128-08 と 1130-12 では、杭を約2.1mおきに続けた場所に、杭が写っていない。今ある杭は平の家の前の6本（michi.js）だけ
// 波形の木の台：写真 1130-10 と 1130-12 で、柵のすぐ外に人が座って並ぶ所（z=-11〜-18）【計算】。台の形は一井の前の台（2026年10月）と同じとみた【推定】
const DAI = [{ c: [-13.0, -16.6], a: .02, L: 1.9, W: 1.0 }, { c: [-12.95, -12.55], a: -.05, L: 1.6, W: 1.05 }];
// 横断歩道：位置と向きは地図（OSM way 955567266）。縞の幅45cm・長さ3mは、ふつうの横断歩道の大きさ【推定】
const ODAN = { a: V58 ? [-7.7, -56.4] : [-5.62, -55.5], b: V58 ? [-9.8, -51.7] : [-7.72, -50.7], w: .45, L: 3.0 };
// 「止まれ」と停止線：中央通りから湯畑の道へ出る手前（点検台帳106の場所と、地図の道の線）。字の大きさは【推定】
const TOMARE = { c: [-3.35, -51.0], u: [.888, .46], h: 3.9, w: 1.25, sen: [-1.05, -49.85], sw: 2.7 };
// 標識：c=柱の足元、y=いちばん上の札の中心の高さ（地面から）、ita=上から順に [絵, 向き(x,z), 直径か幅, 高さ, 上からの下がり, 柱からのずれ（x,z。腕で支える）]
const MARU = .45, JITEN = [.40, .17];
export const HYOSHIKI = [
  { c: [-14.93, -50.58], y: 3.05, ita: [['shin', [.98, .1], .60, .60, 0], ['jiten', [.98, .1], .46, .21, .43]] },                                 // 進入禁止1【計算：1128-08 と 1130-02 の交わる所。直径0.6m】
  { c: [-9.07, -49.14], y: 3.2, ita: [['shin', [.725, .689], MARU, MARU, 0], ['jiten', [.725, .689], ...JITEN, .33], ['ao', [-.69, .72], MARU, MARU, .22, [-.5, -.08]], ['jiten', [-.69, .72], ...JITEN, .55, [-.5, -.08]]] },   // 進入禁止2と、直進・右折だけの青い札【計算：同じ2枚】
  { c: [-26.02, 17.17], y: 2.88, ita: [['n20', [.85, .52], .41, .41, 0], ['chu', [.85, .52], .41, .41, .425]] },                                       // 平の家とナカヨシ堂の間【計算：ストリートビュー5枚。直径0.41m】
  { c: [-17.9, -30.3], y: 2.75, ita: [['n20', [.26, .965], .43, .43, 0], ['chu', [.26, .965], .43, .43, .44]] },                                        // うまいもの処と月乃井の間【1方向＋推定】
  { c: [30.0, -5.3], y: 3.1, ita: [['n20', [-.97, .26], .43, .43, 0], ['chu', [-.97, .26], .43, .43, .44]] },                                           // 一井の角【1方向＋推定】
  { c: [26.5, -1.3], y: 3.35, ita: [['ippo', [-.675, -.738], .72, .38, 0], ['jiten', [-.675, -.738], .46, .23, .32]] }];                                // 西の河原通りの一方通行【1方向＋推定】
if (V67) HYOSHIKI.push({ c: [-8.36, 47.31], y: 3.3, hashira: 0, ita: [['hidari', [.55, .835], .62, .62, 0, [-.24, .16]], ['ue', [.55, .835], .40, .76, .02, [.22, -.14]], ['ue', [-.2, -.98], .40, .76, .02, [.22, -.14]]] });   // 大東舘の角の街灯に付いた青い札2枚【場所と高さは計算：ストリートビュー 2026年10月の2地点。丸い札の矢印の形は読めず推定】。柱は街灯（main.js）
const ROMA = { c: [-13.19, 15.06], y: 3.23, n: [.995, -.095], u: [.095, .995] };   // ロマンティック街道の案内標識【計算：1130-11 と 1130-12 の交わる所。2枚の高さの差は約0.2m】。u=写真で左の腕の向き
// 丸いふた2つ（大東舘_実物メモ 5節の計算。茶色で放射の模様）と、滝下通りの奥へ続く縦の溝ぶた（始まりは計算、奥の向きと長さは道の線に沿わせた推定）
const MARUF = [[-8.5, 43.95, .18], [-3.4, 47.6, .14]], OKU = V52 ? null : [[-2.45, 55.85], [-3.0, 59.3], [-5.0, 64.0]];   // OKU は実物に無い（ストリートビュー2026年10月。台帳114）ので、?v52=old のときだけ描く
// 白線の内側に石を足す範囲：LINE=白線（z>7.4 は hyouji.webp の線を読んだ値）、HEN3=今の石畳の端（形から測った値）
const LINE = [[-14.68, 23.0], [-16.5, 18], [-17.14, 16], [-17.83, 14], [-18.46, 12], [-18.89, 10], [-19.12, 8], ...SEN.slice(1, 9), [-12.0, -37.75]], HEN3 = [[-13.77, 23], [-14.82, 20], [-16.18, 16], [-17.44, 12], [-18.71, 8], [-18.96, 6], [-19.14, 4], [-18.93, 2], [-17.28, -6.8], ...HEN.slice(2)];
const MIZO_W = .30, MIZO_D = .37;   // 溝ぶたの幅と、柵の線からの距離【推定】

/** 歩く人がぶつかる物。main.js の __app.sanpo.kabe に足す。溝ぶた・白線・ふたは入れない */
export const michi2Kabe = () => !MICHI2 ? [] : [...v52Kabe(), ...HYOSHIKI.map(h => ({ p: [h.c, h.c], w: .05 })), { p: [ROMA.c, ROMA.c], w: .07 },
  ...DAI.map(({ c: [x, z], a, L, W }) => { const u = Math.sin(a), v = Math.cos(a), q = L - .5 * W; return { p: [[x - u * q, z - v * q], [x + u * q, z + v * q]], w: .6 * W }; })];

export function buildMichi2({ scene, put, H, ground, U, woodMat, kiM, wallM, hikari, pave, saku, karui }) {
  if (!MICHI2) return;
  yuka52(pave, U); buildYuka52({ scene, ground, U, hikari });   // 歩道と滝の前の床の模様、黒い杭、木の水盤
  const yL = scene.userData.yLow, T4 = THREE.Matrix4, plain = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  // 地面に沿う面：描いている地面の三角形より必ず up だけ上に置く。角が沈まないよう、まわり4点の高い方を使う
  const yUe = (x, z, up) => Math.max(yL(x, z), yL(x - .06, z), yL(x + .06, z), yL(x, z - .06), yL(x, z + .06)) + up;
  // 平の家の前（z>0.5）は、店の前の道のアスファルトの面（H の約3.4cm上）が重なるので、それより上に出す
  const nori = (x, z, y, up) => V52 && z > .5 && z < 24 && x < -13 ? Math.max(y, H(x, z) + up * Math.min(1, (z - .5) / 2.5)) : y;
  const katachi = () => { const P = [], N = [], T = [], I = [], X = {}; return { P, N, T, I, X, ten(x, y, z, u, v, n = [0, 1, 0]) { P.push(x, y, z); N.push(...n); T.push(u, v); return P.length / 3 - 1; }, men(a, b, c, d) { const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [A, B, C] = [p(a), p(b), p(c)], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], k = (e[1] * f[2] - e[2] * f[1]) * N[a * 3] + (e[2] * f[0] - e[0] * f[2]) * N[a * 3 + 1] + (e[0] * f[1] - e[1] * f[0]) * N[a * 3 + 2]; k > 0 ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); },
    deki(...at) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('normal', new F32(N, 3)); g.setAttribute('uv', new F32(T, 2)); for (const [k, s] of at) g.setAttribute(k, new F32(X[k], s)); g.setIndex(I); return g; } }; };
  const st = karui ? .4 : .25;

  // ---- 溝ぶた：1枚の帯。格子のすき間と板の厚みは、見る向きから計算して描く（形は作らない）。遠くでは平均の色になり、ちらつかない ----
  { const g = katachi(), mizo = (L, w) => { const A = kizamu(zurasu(L, -w / 2), st), n = A.length, L2 = zurasu(L, 0), B = []; { const M = kizamu(L2, st); const C = zurasu(M.map(p => [p[0], p[1]]), -w / 2), D = zurasu(M.map(p => [p[0], p[1]]), w / 2); M.forEach((p, i) => { const q = M[Math.min(M.length - 1, i + 1)], r = M[Math.max(0, i - 1)], l = len(r, q), u = [(q[0] - r[0]) / l, (q[1] - r[1]) / l]; B.push([C[i], D[i], p[2], u]); }); }
      let m = null; for (const [c, d, s, u] of B) { const yM = (x, z) => Math.max(yUe(x, z, .016), yUe(x + .11, z, .016), yUe(x - .11, z, .016), yUe(x, z + .11, .016), yUe(x, z - .11, .016), H(x, z) + .014), yc = yM(...c), yd = yM(...d), nc = [u[1], 0, -u[0]], nd = [-u[1], 0, u[0]], k = [g.ten(c[0], yc, c[1], s, 0), g.ten(d[0], yd, d[1], s, w), g.ten(c[0], yc, c[1], s, 0, nc), g.ten(c[0], yc - .06, c[1], s, 0, nc), g.ten(d[0], yd, d[1], s, 0, nd), g.ten(d[0], yd - .06, d[1], s, 0, nd)]; for (let i = 0; i < 6; i++) (g.X.aU ??= []).push(u[0], u[1], w * (i < 2 ? 1 : -1)); if (m) for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) g.men(m[a], m[b], k[b], k[a]); m = k; } };
    mizo(zurasu(saku, MIZO_D), MIZO_W); if (OKU) mizo(OKU, .32);
    for (const [x, z, r] of MARUF) { const n = 20, c = g.ten(x, yUe(x, z, .012), z, 0, 0); (g.X.aU).push(1, 0, 9); for (let i = 0; i <= n; i++) { const a = i / n * 6.28319, X = Math.cos(a) * r, Z = Math.sin(a) * r; g.ten(x + X, yUe(x + X, z + Z, .012), z + Z, X / r, Z / r); g.X.aU.push(1, 0, 9); if (i) g.I.push(c, c + i + 1, c + i); } }
    const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0 }); m.onBeforeCompile = s => { s.uniforms.m2W = U.tW;
      s.vertexShader = 'attribute vec3 aU; varying vec2 gU; varying vec4 gD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gU=uv; { vec3 v=position-cameraPosition; gD=vec4(dot(v.xz,aU.xy),dot(v.xz,vec2(-aU.y,aU.x)),v.y,aU.z); }');
      s.fragmentShader = 'varying vec2 gU; varying vec4 gD; uniform sampler2D m2W;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + MIZO_GLSL); };
    m.customProgramCacheKey = () => 'michi2mizo'; const o = new THREE.Mesh(g.deki(['aU', 3]), hikari ? hikari(m, 'm2z') : m); o.name = 'michi2_mizo'; o.receiveShadow = true; scene.add(o); }

  // ---- 白線・横断歩道・止まれ：1つの形と1枚の小さな絵（字の型）。すり減りと汚れは計算で付ける ----
  { const g = katachi(), obi = (L, w, k = 0, ds = st) => { const M = kizamu(L, ds), C = zurasu(M.map(p => [p[0], p[1]]), -w / 2), D = zurasu(M.map(p => [p[0], p[1]]), w / 2); let m = null; M.forEach((p, i) => { const q = [C[i], D[i]].map((c, j) => { g.X.aK ??= []; g.X.aK.push(k); return g.ten(c[0], nori(...c, yUe(...c, .014), .056), c[1], .02 + .06 * j, .97); }); if (m) g.men(m[0], m[1], q[1], q[0]); m = q; }); };
    obi(SEN, .15); obi(SAKAI, .30, 1);
    { const { a, b, w, L } = ODAN, l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], n = Math.round((l + w) / (2 * w)); for (let i = 0; i < n; i++) { const t = (l - w) * i / (n - 1) + w / 2, c = [a[0] + d[0] * t, a[1] + d[1] * t]; obi([[c[0] - e[0] * L / 2, c[1] - e[1] * L / 2], [c[0] + e[0] * L / 2, c[1] + e[1] * L / 2]], w); } }
    { const { c, u, h, w, sen, sw } = TOMARE, e = [-u[1], u[0]], n = 12, m = 4; obi([[sen[0] - e[0] * sw / 2, sen[1] - e[1] * sw / 2], [sen[0] + e[0] * sw / 2, sen[1] + e[1] * sw / 2]], .35);
      const b = g.P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const t = (j / n - .5) * h, s = (i / m - .5) * w, x = c[0] + u[0] * t + e[0] * s, z = c[1] + u[1] * t + e[1] * s; g.ten(x, yUe(x, z, .014), z, .25 + .5 * i / m, .02 + .9 * j / n); g.X.aK.push(0); if (i && j) { const q = b + j * (m + 1) + i; g.men(q - m - 2, q - m - 1, q, q - 1); } } }   // 車から見て、止が奥・れが手前
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; { const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 512); c.fillStyle = '#fff'; c.fillRect(0, 0, 40, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; [...'止まれ'].forEach((t, i) => { c.save(); c.translate(128, 41 + 153.6 * (i + .5)); c.scale(1, 1.18); c.font = '700 122px "Hiragino Sans","Yu Gothic UI","Meiryo","Noto Sans JP",sans-serif'; c.fillText(t, 0, 4); c.restore(); }); }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ color: '#b9b8b2', roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { m2W: U.tW, m2N: U.night, m2T: { value: t } }); s.vertexShader = 'attribute float aK; varying float gK; varying vec2 gU, gX;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gU=uv; gK=aK; gX=position.xz;'); s.fragmentShader = 'varying float gK; varying vec2 gU, gX; uniform sampler2D m2W, m2T; uniform float m2N;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + SEN_GLSL); };
    m.customProgramCacheKey = () => 'michi2sen'; const o = new THREE.Mesh(g.deki(['aK', 1]), m); o.name = 'michi2_sen'; o.receiveShadow = true; o.renderOrder = V52 ? 1.6 : 1; scene.add(o); }

  // ---- 歩道の縁と白線の間（約1m）：今の歩道と同じ石畳を足す ----
  if (pave) { const g = katachi(), A = kizamu(V52 ? LINE : SEN.slice(2, 5), st), W = kizamu(V52 ? HEN3 : HEN, .1), near = p => { let m = 1e9, r; for (const q of W) { const d = len(p, q); if (d < m) { m = d; r = q; } } return r; }; let m = null; for (const p of V52 ? A : [[-17.35, -7.1], [-17.75, -7.4], ...A, [-12.0, -37.75]]) { const q0 = near(p), hiro = V52 ? Math.max(0, Math.min(1, (p[1] - .8) / 1.6, (21.5 - p[1]) / 1.5)) * 1.7 : 0, k = (V52 ? [-2, -1, 0, .35, .7, 1] : [0, .35, .7, 1]).map(t => { const j = t < 0; if (j) { const x = q0[0] + .12 + (t < -1 ? hiro + .06 : hiro), z = q0[1]; return g.ten(x, t < -1 ? yUe(x, z, -.03) : nori(x, z, yUe(x, z, .004), .046), z, x * .3, z * .3); } const x = q0[0] + .12 + (p[0] - q0[0] - .12) * t, z = q0[1] + (p[1] - q0[1]) * t; return g.ten(x, nori(x, z, yUe(x, z, t ? .007 : .004), .046), z, x * .3, z * .3); }); if (m) for (let i = 0; i < k.length - 1; i++) g.men(m[i], m[i + 1], k[i + 1], k[i]); m = k; }
    const n = g.P.length / 3; g.X.color = Array(n * 3).fill(1); g.X.wet = Array(n).fill(.1); const o = new THREE.Mesh(g.deki(['color', 3], ['wet', 1]), pave); o.name = 'michi2_ishi'; o.receiveShadow = true; scene.add(o); }

  // ---- 波形の木の台：短い板を横に並べる。灰色にあせた木 ----
  { const ki = kiM || woodMat('#fff', .92), kage = plain('#15130f', 1), v0 = kiM ? .4 : 0; if (!kiM) ki.color.setRGB(1.75, 1.95, 2.15);
    for (const { c: [x, z], a, L, W } of DAI) { const y = Math.max(...[-1, 0, 1].map(k => ground(x + Math.sin(a) * k * L * .8, z + Math.cos(a) * k * L * .8))), wd = t => daiHaba(t) * W, M = new T4().makeTranslation(x, y, z).multiply(new T4().makeRotationY(a)), n = Math.round(2 * L / .125);
      for (let i = 0; i < n; i++) { const s = -L + (i + .5) * 2 * L / n, w = wd(s / L); if (w > .12) { const b = new THREE.BoxGeometry(w * 2, .045, .117), u = b.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * w * 1.4 + i * .37, u.getY(k) * .11 + i * .137); put(b, ki, M.clone().multiply(new T4().makeTranslation(0, .40 + .002 * (i % 3), s))); } }
      for (const [o, h0, h1, mt] of [[.012, .33, .41, ki], [-.2, -.2, .34, kage]]) { const P = [], V = [], m = karui ? 36 : 60, q = k => { const e = k / m * 6.28319, t = Math.cos(e), w = Math.max(wd(t) + o, 0); return [Math.sign(Math.sin(e + 1e-6)) * w, t * (L + o)]; }; for (let i = 0; i < m; i++) { const A = q(i), B = q(i + 1); P.push(A[0], h0, A[1], B[0], h0, B[1], B[0], h1, B[1], A[0], h0, A[1], B[0], h1, B[1], A[0], h1, A[1]); V.push(i / 9, v0, i / 9 + .1, v0, i / 9 + .1, v0 + .1, i / 9, v0, i / 9 + .1, v0 + .1, i / 9, v0 + .1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uv', new F32(V, 2)); g.computeVertexNormals(); { const n = g.attributes.normal, p = g.attributes.position; if (n.getX(3) * p.getX(3) + n.getZ(3) * p.getZ(3) < 0) { for (let i = 0; i < p.count; i += 3) for (const v of [p, n, g.attributes.uv]) { const s = v.itemSize, r = v.array; for (let k = 0; k < s; k++) [r[(i + 1) * s + k], r[(i + 2) * s + k]] = [r[(i + 2) * s + k], r[(i + 1) * s + k]]; } g.computeVertexNormals(); } } put(g, mt, M); } } }

  // ---- 標識：絵は1枚の板にまとめて自分で描く ----
  { const K = karui ? .5 : 1, cv = document.createElement('canvas'); cv.width = 1024 * K; cv.height = 768 * K; const c = cv.getContext('2d'); c.scale(K, K); hyoshikiE(c);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffe2c0', emissiveIntensity: 0, roughness: .55 }); Object.assign(m.userData, { town: 1, hiru: 0, yoru: .10 }); wallM.push(m);
    const kage = plain('#4a3a32', .7), ura = plain('#8c8d8c', .6), aka = plain('#8c5a4b', .8), gin = plain('#85827d', .4, .35), tetu = plain('#4b2f25', .7), Y = new THREE.Vector3(0, 1, 0);
    const uv = (g, k) => { const [x, y, w, h] = E_[k], u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + 1 + u.getX(i) * (w - 2)) / 1024, 1 - (y + 1 + (1 - u.getY(i)) * (h - 2)) / 768); return g; };
    const cyl = (r, a, b, mt, n = 10) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n); put(g, mt, new T4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new THREE.Vector3(1, 1, 1))); };
    for (const { c: [x, z], y, ita, hashira } of HYOSHIKI) { const g0 = ground(x, z), top = g0 + y; if (hashira !== 0) cyl(.032, new THREE.Vector3(x, g0 - .1, z), new THREE.Vector3(x, top + ita[0][3] / 2 + .03, z), kage, karui ? 7 : 10);
      for (const [k, [nx, nz], w, h, sg, [ox, oz] = [0, 0]] of ita) { if (ox && w === h) cyl(.016, new THREE.Vector3(x, top - sg, z), new THREE.Vector3(x + ox, top - sg, z + oz), kage, 6); const maru = w === h, M = new T4().makeTranslation(x + ox + nx * .048, top - sg, z + oz + nz * .048).multiply(new T4().makeRotationY(Math.atan2(nx, nz))), g = maru ? new THREE.CircleGeometry(w / 2, karui ? 20 : 32) : new THREE.PlaneGeometry(w, h); put(uv(g, k), m, M); const b = maru ? new THREE.CircleGeometry(w / 2, karui ? 20 : 32) : new THREE.PlaneGeometry(w, h); b.rotateY(Math.PI); b.translate(0, 0, -.006); put(b, ura, M); } }
    if (V67) { // 養神堂の横の青い旗（高さ約1.9m）。大きさはストリートビュー 2026年10月の1地点の計算。計算した場所 (-4.85, 52.85) は3Dの湯元館の壁の中になるので、滝の側の壁の前へ約1.5m動かした
      const x = -4.9, z = 51.35, y = ground(x, z), n = [.8, -.6], s = [n[1], -n[0]], p = (d, h) => new THREE.Vector3(x + s[0] * d, y + h, z + s[1] * d), M = new T4().makeRotationY(Math.atan2(n[0], n[1])), e = p(0, 1.13); cyl(.012, p(-.235, .06), p(-.235, 2.03), ura, 6); cyl(.008, p(-.235, 1.99), p(.215, 1.99), ura, 5); cyl(.15, p(-.235, 0), p(-.235, .07), ura, 12);
      for (const k of [0, Math.PI]) put(uv(new THREE.PlaneGeometry(.44, 1.68), 'hata'), m, M.clone().multiply(new T4().makeRotationY(k)).setPosition(e.x, e.y, e.z)); }
    { const { c: [x, z], y, n: [nx, nz], u: [ux, uz] } = ROMA, g0 = ground(x, z), p = (s, h, d = 0) => new THREE.Vector3(x + ux * s + nx * d, g0 + h, z + uz * s + nz * d), r = Math.atan2(nx, nz), q = karui ? 16 : 24;   // 銀色の十字の柱に、赤茶の厚い丸い札3枚と、鉄の飾りで下げた板
      cyl(.05, p(0, -.1), p(0, y + .42), gin, 12); cyl(.042, p(-.4, y), p(1.18, y), gin, 12); for (let k = 0; k < 4; k++) { const g = new THREE.TorusGeometry(.13, .045, 6, 6, Math.PI / 2), a = k * Math.PI / 2; g.translate(-.13, -.13, 0); g.rotateZ(a); const e = p(0, y); put(g, gin, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); }   // 腕の付け根は丸く広がる（写真 1130-11）
     
      for (const [k, s, h] of [['kusatsu', 0, .56], ['nikko', 1.34, .02], [null, -.55, 0]]) { const o = p(s, y + h); cyl(.185, o.clone().addScaledVector(new THREE.Vector3(nx, 0, nz), -.1), o.clone().addScaledVector(new THREE.Vector3(nx, 0, nz), .1), aka, q); const g = uv(new THREE.CircleGeometry(.182, q), k ?? 'muji'), e = p(s, y + h, .103); put(g, m, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); }
      const bd = (w, h, d, mt, s, yy, o = 0) => { const e = p(s, yy, o); put(new THREE.BoxGeometry(w, h, d), mt, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); }; bd(.60, .42, .035, aka, .52, y - .43); { const e = p(.52, y - .43, .02); put(uv(new THREE.PlaneGeometry(.58, .40), 'roma'), m, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); }
      bd(.62, .018, .02, tetu, .52, y - .205); for (const s of [.30, .45, .60, .75]) { const e = p(s, y - .125), g = new THREE.TorusGeometry(.062, .009, 4, karui ? 9 : 14); put(g, tetu, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); } for (const h of [-.32, -.47]) { const e = p(.14, y + h), g = new THREE.TorusGeometry(.062, .009, 4, karui ? 9 : 14); put(g, tetu, new T4().makeTranslation(e.x, e.y, e.z).multiply(new T4().makeRotationY(r))); } } }
}
// 絵の中の場所 [左, 上, 幅, 高さ]
const E_ = { shin: [0, 0, 256, 256], n20: [256, 0, 256, 256], chu: [512, 0, 256, 256], ao: [768, 0, 256, 256], ippo: [0, 256, 512, 270], jiten: [512, 256, 256, 112], roma: [512, 384, 384, 264], kusatsu: [0, 528, 240, 240], nikko: [240, 528, 240, 240], muji: [912, 400, 100, 100], ue: [500, 652, 60, 114], hidari: [600, 652, 114, 114], hata: [914, 504, 108, 262] };
/** 標識の絵。字は写真で読めた物だけ：「自転車を除く」（1128-08）、「20」、「草津」「日光」「ロマンティッシェ シュトラーセ」（1130-11 と点検台帳）。右の丸い札と、一方通行の補助板の2行目は読めないので入れていない */
function hyoshikiE(c) { const ji = '"Hiragino Sans","Yu Gothic UI","Meiryo","Noto Sans JP",sans-serif', maru = (k, r, f) => { const [x, y, w] = E_[k]; c.fillStyle = f; c.beginPath(); c.arc(x + w / 2, y + w / 2, r, 0, 7); c.fill(); }, moji = (t, x, y, px, f, haba, w = 700) => { c.font = `${w} ${px}px ${ji}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y, haba); };
  const shiro = '#d9d8d2', aka = '#a8262a', ao = '#1d4f9e'; c.fillStyle = '#7d7d7b'; c.fillRect(0, 0, 1024, 768);
  maru('shin', 130, shiro); maru('shin', 121, aka); c.fillStyle = shiro; c.fillRect(24, 108, 208, 42);
  maru('n20', 130, shiro); maru('n20', 124, '#b8332f'); maru('n20', 92, '#dedcd6'); moji('20', 384, 134, 128, '#2f6fb0', 150);
  maru('chu', 130, shiro); maru('chu', 124, '#b8332f'); maru('chu', 94, '#2556a4'); c.save(); c.translate(640, 128); c.rotate(Math.PI / 4); c.fillStyle = '#b8332f'; c.fillRect(-98, -14, 196, 28); c.restore();
  maru('ao', 130, shiro); maru('ao', 122, ao); c.save(); c.translate(896, 128); c.fillStyle = shiro; c.strokeStyle = shiro; c.lineWidth = 24; c.beginPath(); c.moveTo(-40, 92); c.lineTo(-40, 14); c.lineTo(-2, -14); c.lineTo(-2, -40); c.moveTo(-40, 14); c.lineTo(34, 14); c.stroke(); for (const [x, y, r] of [[-2, -98, 0], [86, 30, Math.PI * .62]]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(0, 0); c.lineTo(36, 54); c.lineTo(-36, 54); c.fill(); c.restore(); } c.restore();
  c.fillStyle = shiro; c.fillRect(0, 256, 512, 270); c.fillStyle = ao; c.fillRect(9, 265, 494, 252); c.fillStyle = shiro; c.beginPath(); for (const [x, y] of [[42, 391], [225, 300], [225, 362], [470, 362], [470, 420], [225, 420], [225, 482]]) c.lineTo(x, y); c.fill();
  c.fillStyle = shiro; c.fillRect(512, 256, 256, 112); c.strokeStyle = '#77776f'; c.lineWidth = 3; c.strokeRect(518, 262, 244, 100); moji('自転車を除く', 640, 314, 38, '#26282b', 226);
  const nuri = (x, y, w, h) => { c.fillStyle = '#8c5a4b'; c.fillRect(x, y, w, h); }, hori = (t, x, y, px, haba) => { moji(t, x + 2, y + 3, px, '#c98f78', haba); moji(t, x, y, px, '#53241b', haba); };   // 彫った字：下に明るい縁
  nuri(512, 384, 384, 264); c.strokeStyle = '#6b3428'; c.lineWidth = 5; c.strokeRect(520, 392, 368, 248); hori('ロマンティッシェ', 704, 486, 46, 330); hori('シュトラーセ', 704, 556, 46, 260);
  for (const [k, t] of [['kusatsu', '草津'], ['nikko', '日光'], ['muji', '']]) { const [x, y, w] = E_[k]; nuri(x, y, w, w); c.strokeStyle = '#6b3428'; c.lineWidth = w * .02; c.beginPath(); c.arc(x + w / 2, y + w / 2, w * .44, 0, 7); c.stroke(); if (t) hori(t, x + w / 2, y + w / 2 + 6, 84, 176); }
  if (V67) { c.fillStyle = shiro; c.fillRect(500, 652, 60, 114); c.fillStyle = ao; c.fillRect(503, 655, 54, 108); c.fillStyle = shiro; c.fillRect(524, 690, 12, 62); c.beginPath(); c.moveTo(530, 664); c.lineTo(548, 696); c.lineTo(512, 696); c.fill();
    maru('hidari', 57, shiro); maru('hidari', 53, ao); c.strokeStyle = shiro; c.lineWidth = 11; c.beginPath(); c.moveTo(676, 746); c.lineTo(676, 716); c.quadraticCurveTo(676, 698, 656, 698); c.lineTo(640, 698); c.stroke(); c.fillStyle = shiro; c.beginPath(); c.moveTo(616, 698); c.lineTo(644, 678); c.lineTo(644, 718); c.fill();
    c.fillStyle = '#c9d6e6'; c.fillRect(914, 504, 108, 262); c.fillStyle = '#2452a8'; c.fillRect(914, 504, 108, 16); c.fillRect(914, 676, 108, 90); [...'ロキソニン'].forEach((t, i) => moji(t, 988, 540 + i * 29, 30, '#2452a8', 34)); [...'痛みに速効'].forEach((t, i) => moji(t, 940, 536 + i * 20, 17, '#2452a8', 20)); c.fillStyle = '#e4e8ee'; c.fillRect(930, 694, 76, 28); }
  c.fillStyle = 'rgba(60,52,44,.05)'; for (let i = 0; i < 260; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12543.21, f = v => v - Math.floor(v); c.fillRect(f(a) * 1024, f(b) * 768, 3 + f(a * 3) * 10, 12 + f(b * 7) * 50); } }   // 雨の筋の汚れ
/** 溝ぶた（gU.x=長さ方向, gU.y=幅方向。gD=見る向き）。板は4cmおき・厚み8mm・高さ38mm、長さ方向の棒は10cmおき、1mごとに継ぎ目【推定】 */
export const MIZO_GLSL = `{ vec2 q=gU; float w=gD.w, n=textureLod(m2W,q*vec2(.31,.9)+.17,2.).r, n2=textureLod(m2W,q*vec2(2.3,3.1),1.).g; vec3 sabi=mix(vec3(.056,.035,.024),vec3(.165,.096,.060),smoothstep(.25,.75,n))*(.72+.56*n2);
  if(w>8.){ float r=length(q), a=atan(q.y,q.x), f=fwidth(r)+1e-4, l=smoothstep(.0,.35,sin(a*18.)*(1.-smoothstep(.25,.9,f*18.)))*step(.22,r)*step(r,.82); diffuseColor.rgb=mix(vec3(.105,.072,.050)*(.75+.5*n),vec3(.040,.030,.024),max(l*.8,smoothstep(.90-f,.90,r)*(1.-smoothstep(.95,.95+f,r)))); }
  else if(w<0.) diffuseColor.rgb=sabi*.5;
  else { const float P=.040, B=.008, D=.038; float px=fwidth(q.x)+1e-5, fy=fwidth(q.y)+1e-5, e=min(q.y,w-q.y), sx=mod(q.x,1.), s=min(sx,1.-sx); vec2 dr=gD.xy/max(-gD.z,.04);
    float g=mod(q.x,P)-B, on=smoothstep(-px*.6,px*.6,-g)+smoothstep(P-B-px*.6,P-B+px*.6,g);                    /* 板の上の面 */
    float to=dr.x>0.?(P-B-g):g, h=to/max(abs(dr.x),1e-3), hit=1.-step(D,h);                                     /* すき間をのぞいて、板の横の面に当たる深さ */
    vec2 qd=q+dr*D; float bo=1.-smoothstep(.004,.004+fy,abs(mod(q.y+.05,.10)-.05)-.0), bo2=1.-smoothstep(.004,.006+fy,abs(mod(qd.y+.05,.10)-.05));
    vec3 soko=mix(vec3(.010,.009,.008),vec3(.030,.024,.018),smoothstep(.55,.8,textureLod(m2W,(q+dr*.22)*1.7,2.).b)), yoko=sabi*mix(.55,.10,clamp(h/D,0.,1.)), c=mix(mix(soko,sabi*.35,bo2),yoko,hit); c=mix(c,sabi*1.05,clamp(max(on,bo*.9),0.,1.));
    float mieru=clamp(abs(dr.x)*D/(P-B),0.,1.); vec3 hei=mix(soko,sabi*.34,mieru)*(1.-B/P-.07)+sabi*(B/P+.07); c=mix(c,hei,smoothstep(.22,.55,px/P));      /* 遠くは平均の色 */
    float wa=max(1.-smoothstep(.022,.022+fy*1.2,e),1.-smoothstep(.014,.014+px*1.2,s)); c=mix(c,sabi*1.2,wa*(1.-.5*smoothstep(.1,.4,fy))); c=mix(c,vec3(.012),(1.-smoothstep(.003,.003+px,s))*(1.-smoothstep(.02,.08,px))); diffuseColor.rgb=c; } }`;
/** 白線（gK=0）と、店との境の石の帯（gK=1）。すり減り・ひび・タイヤの汚れ。夜は隣の白線（ichiba.js）と同じ明るさ */
export const SEN_GLSL = `{ float a=texture2D(m2W,gX*.9).r*.6+texture2D(m2W,gX*3.1).g*.4, b=texture2D(m2W,gX*.23+.4).b, k=texture2D(m2W,gX*7.3).r;
  if(gK<.5){ float t=smoothstep(.35,.65,texture2D(m2T,gU).r); diffuseColor.rgb*=mix(vec3(.62,.60,.56),vec3(1.),smoothstep(.3,.62,b))*(.90+.2*k); diffuseColor.a*=t*(smoothstep(.36,.56,a)*.60+.20)*mix(.62,1.,smoothstep(.28,.5,k+b*.3)); }
  else { diffuseColor.rgb=mix(vec3(.17,.165,.155),vec3(.30,.29,.27),a)*(.8+.4*k); float x=fract((gX.x*.18-gX.y*.984)/.6), f=fwidth(gX.y)+1e-4; diffuseColor.rgb*=1.-.55*(1.-smoothstep(.02,.03+f,min(x,1.-x)))*(1.-smoothstep(.1,.4,f)); diffuseColor.a=.92; }
  if(m2N>.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,.60,.27)*(gK<.5?.24:.12); }`;
