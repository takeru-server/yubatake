// 湯畑の南側。奥の建物（源泉閣の2階から上・山門・石段）は、写真の画素を撮影位置から見た面に貼る（tools/make_minami.py）。奥行きは推定
// 歩いて近づける建物（白旗源泉・白旗の湯・御座之湯・道ばたの東屋・源泉閣の1階）は形で作った。輪郭は地図、高さと色はCC0写真 1130-02。
// 写真で人に隠れている下半分、側面・裏、白旗源泉と白旗の湯の細かい形は、ネットの写真で見た特徴からの推定
import { saki, V88, V103, ODORI } from './yomi.js'; import { KOUTOU } from './hotel.js';
import * as THREE from 'three';
import { photoMat } from './yama.js'; import { V98 } from './kyotsu.js';
import { hotelKit } from './hotel.js';
import { MINAMI, V75 } from './sanpo.js';
import { kit } from './kanban.js';
import { GOZA, buildGoza } from './goza.js'; import { SHATEKI, buildShateki } from './shateki.js'; import { YUJI, buildYuji } from './yuji.js'; import { NAKA, buildNaka } from './naka.js'; import { teri } from './teri.js';
const F32 = THREE.Float32BufferAttribute;
// 筆文字の看板・幕・説明板・旗を1枚にまとめた絵（描き方は tools/make_fude.js。写真は使っていない）。fude_e は夜の明かりの絵（下から照らす）
const E = { kan: [0, 0, 1024, 200], maku: [0, 210, 1024, 290], setsu: [0, 510, 330, 440], annai: [340, 510, 420, 440], otoko: [770, 510, 250, 150], onna: [770, 670, 250, 150], hata: [0, 960, 170, 480] }, EH = 1448;
let fM; export function fudeMat(wallM) { if (fM) return fM; const T = n => { const t = new THREE.TextureLoader().load('./assets/minami/' + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; fM = new THREE.MeshStandardMaterial({ map: T('fude.webp'), emissiveMap: T('fude_e.jpg'), emissive: '#fff', emissiveIntensity: 0, roughness: .85, alphaTest: .5, side: THREE.DoubleSide }); fM.userData.town = 1; wallM.push(fM); return fM; }
export const uvE = (k, u, v) => { const [x, y, w, h] = E[k]; return [(x + 1 + u * (w - 2)) / 1024, 1 - (y + 1 + (1 - v) * (h - 2)) / EH]; };

export const KAKI = [];   // 石積みの上の植え込みの位置。葉は main.js が茂みとまとめて描く
export async function buildMinami({ put, block, U, wallM, H, frame, roof, prism, plain, C, lean, scene }) {
  const J = await (await saki('./assets/minami/minami.json')).json(), t = new THREE.TextureLoader().load('./assets/minami/minami.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const m = photoMat(U, wallM)(t, [.19, .135, .085]), { nightWall } = hotelKit({ block, put, U, photo: null }), K = {};
  const geo = (P, V, mt) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uv', new F32(V, 2)); g.computeVertexNormals(); put(g, mt); };
  const TSUKURU = /^(覆い屋|御座之湯|小さい屋根|白旗の湯の塔|白黒の棟|入口の棟|東屋の小屋|紅葉|石段)/;   // 形で作るので、写真の切り抜きは使わない（白黒の棟は草津館で、town.js に形がある）
  for (const o of J) { if (TSUKURU.test(o.n) || V75 && o.n === '山門') continue; const v = o.v, T = THREE.ShapeUtils.triangulateShape(v.map(q => new THREE.Vector2(q[3] * 3.8, q[4])), []), ix = T.flat(); geo(ix.flatMap(i => v[i].slice(0, 3)), ix.flatMap(i => v[i].slice(3)), m); if (!o.d) continue;
    const c = K[o.c] ??= nightWall(new THREE.MeshStandardMaterial({ color: o.c, roughness: .9, side: THREE.DoubleSide })), P = []; const mx = v.reduce((s, q) => s + q[0], 0) / v.length + 8.15, mz = v[0][2] - 6.55, l = Math.hypot(mx, mz), dx = mx / l * o.d, dz = mz / l * o.d; v.forEach((a, i) => { const b = v[(i + 1) % v.length]; P.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0] + dx, b[1], b[2] + dz, a[0], a[1], a[2], b[0] + dx, b[1], b[2] + dz, a[0] + dx, a[1], a[2] + dz); });   // 奥行きは撮影位置から遠ざかる向きへ
    geo(P, Array(P.length / 3 * 2).fill(0), c); }
  const ki = plain('#57504a'), usu = plain('#7b6048'), cha = plain('#6b3f26'), koi = plain('#2c2420'), ishi = plain('#87837a'), ishi2 = plain('#746f66'), shiro = plain('#d9d5c8'), kiiro = plain('#d8bd7c'), eM = fudeMat(wallM), KT = kit({ put, U });
  const shoji = plain('#d6cdb4'); shoji.emissive.set('#ffb469'); shoji.emissiveIntensity = 0; shoji.userData.town = 1; wallM.push(shoji);   // 障子・格子戸：夜は中の明かりが透ける
  const xy = (f, s, d) => { const p = f.p(s, 0, d); return [p[0], p[2]]; }, gy = (f, s, d = 0) => H(...xy(f, s, d));
  const e = (f, k, s0, s1, y0, y1, d) => { const q = [[s0, y0, 0, 0], [s1, y0, 1, 0], [s1, y1, 1, 1], [s0, y1, 0, 1]], i = [0, 1, 2, 0, 2, 3]; geo(i.flatMap(j => f.p(q[j][0], q[j][1], d)), i.flatMap(j => uvE(k, q[j][2], q[j][3])), eM); };
  const maru = (p, q, r, mt) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), o = new THREE.Object3D(); o.position.copy(A).lerp(B, .5); o.lookAt(B); o.updateMatrix(); put(new THREE.CylinderGeometry(r * .94, r, A.distanceTo(B), 10).rotateX(Math.PI / 2), mt, o.matrix); };   // 丸太
  // 板張りの壁：石の土台、縦の板の押さえ、上下の横木
  const ita = (f, s0, s1, y0, y1, d = 0, mt = ki) => { const g = Math.min(gy(f, s0), gy(f, s1)) - .4, b = Math.max(gy(f, s0) + .3, gy(f, s1) + .3, y0); block(f, s0, s1, g, b, d - .12, d + .05, ishi); block(f, s0, s1, b, y1, d - .1, d, mt); const n = Math.max(1, Math.round((s1 - s0) / .42)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; block(f, s - .02, s + .02, b, y1, d, d + .025, koi); } for (const y of [b + .05, y1 - .06]) block(f, s0, s1, y - .06, y + .06, d, d + .05, koi); return b; };
  // 引き違いの戸・格子の窓
  const mado = (f, s0, s1, y0, y1, n, d = .03, mt = C.glass, w = koi) => { block(f, s0, s1, y0, y1, d - .03, d, mt); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; block(f, s - .03, s + .03, y0, y1, d - .02, d + .05, w); } for (const y of [y0, (y0 + y1) / 2, y1]) block(f, s0 - .04, s1 + .04, y - .03, y + .03, d - .02, d + .05, w); };
  const bai = (f, P, d, mt) => { for (let i = 1; i + 1 < P.length; i++) geo([P[0], P[i], P[i + 1]].flatMap(q => f.p(q[0], q[1], d)), Array(6).fill(0), mt); };
  const mawari = (P, fn) => { let a = 0; P.forEach(([x, z], i) => { const [u, v] = P[(i + 1) % P.length]; a += x * v - u * z; }); (a > 0 ? P.slice().reverse() : P).forEach((p, i, R) => { const f = frame(p, R[(i + 1) % R.length]); if (f.L > .8) fn(f, i); }); };
  const chochin = (f, s, y, d, r = .17) => { const g = new THREE.SphereGeometry(r, 14, 9).toNonIndexed(); g.scale(1, 1.05, 1); g.rotateY(f.ry); g.translate(...f.p(s, y, d)); put(...KT.kutsu(g, 'chochin', KT.mC)); block(f, s - .05, s + .05, y + r, y + r + .05, d - .05, d + .05, koi); block(f, s - .008, s + .008, y + r, y + r + .3, d - .008, d + .008, koi); };
  const hikari = [];   // 夜、地面に落ちる明かり [frame, s0, s1, 手前の長さ, 強さ]

  /** 光泉寺の山門（v75）。柱4本・3つの間・切妻の屋根。形と色はストリートビュー（2025年4月、投稿者 柳条休月。見ただけ）、柱の間隔と高さはCC0写真 1130-02 から計算。奥行き3.6m・部材の太さ・彫り物の形は推定。奥の境内は作っていない
   *  g の座標：s=左の端から右へ（真ん中が3）、d=石段の側へ。柱の真ん中の列の線が d=0 */
  function sanmon(f, y, dan, ishi2) {
    const g = frame(xy(f, f.L + 1.175, -3), xy(f, f.L + 1.175, 3)), aka = plain('#8a1c20'), siro = shiro, X = [.765, 1.92, 4.08, 5.235], D = 3.6, b = (s0, s1, y0, y1, d0, d1, m) => block(g, s0, s1, y + y0, y + y1, d0, d1, m);
    b(-.6, 6.6, -2.6, -.005, -D - .7, -.42, ishi2); b(-.6, 6.6, -.1, .004, -D - .7, -.42, dan);   // 門の下の石の床
    for (const d of [0, -D / 2, -D]) for (const s of X) { b(s - .12, s + .12, .06, 3.1, d - .12, d + .12, aka); b(s - .19, s + .19, -.02, .07, d - .19, d + .19, ishi2); }
    // 正面と裏の横の木、まん中の間の上の彫り物の代わりの白い筋、軒下の暗い板
    for (const [d, k] of [[0, 1], [-D, -1]]) { b(.55, 5.45, 2.30, 2.54, d - .08, d + .08, aka); b(.5, 5.5, 3.0, 3.2, d - .1, d + .1, aka); b(.765, 5.235, 2.54, 3.0, d - .06, d - .02, koi); if (k < 0) continue;
      b(2.04, 3.96, 2.265, 2.30, .05, .09, siro); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) b(3 + q * (.62 + i * .1) - .035, 3 + q * (.62 + i * .1) + .035, 2.36 + (i % 2) * .05, 2.41 + (i % 2) * .05, .08, .092, siro);
      b(2.18, 3.82, 2.60, 2.95, -.02, .03, koi); b(2.12, 3.88, 2.95, 2.99, -.02, .06, aka); for (const s of [2.12, 3.82]) b(s, s + .06, 2.56, 2.97, -.02, .06, aka); }
    // 柱の上の白い組み物（正面だけ2段）と、両端へ出る木の鼻
    for (const s of X) { b(s - .17, s + .17, 2.44, 2.55, .06, .30, siro); b(s - .09, s + .09, 2.26, 2.44, .10, .24, siro); b(s - .10, s + .10, 2.88, 3.0, .08, .34, siro); b(s - .06, s + .06, 2.70, 2.88, .08, .22, aka); }
    for (const q of [-1, 1]) for (const d of [0, -D]) { b(3 + q * 2.60 - .13, 3 + q * 2.60 + .13, 2.36, 2.48, d - .05, d + .05, siro); b(3 + q * 2.52 - .10, 3 + q * 2.52 + .10, 2.88, 3.0, d - .05, d + .05, siro); }
    // 両わきの間：下は赤い縦の柵、上は白い枠と網の奥の暗がり（中の像は見えないので作っていない）
    for (const s0 of [X[0] + .12, X[2] + .12]) { const s1 = s0 + X[1] - X[0] - .24, n = 6; b(s0, s1, .0, .16, -.09, .07, aka); b(s0, s1, .74, .82, -.02, .05, aka); for (let i = 0; i < n; i++) { const c = s0 + (s1 - s0) * (i + .5) / n; b(c - .045, c + .045, .16, .98, .0, .035, aka); b(c - .025, c + .025, .98, 1.04, .0, .035, aka); }
      b(s0, s1, .16, 2.30, -.16, -.13, koi); for (const s of [s0, s1 - .035]) b(s, s + .035, 1.0, 2.28, -.12, -.07, siro); for (const h of [1.62, 2.25]) b(s0, s1, h, h + .035, -.12, -.07, siro); }
    // 通り抜けの両わきと、外側の壁
    for (const s of X) { const w = s === X[1] || s === X[2]; b(s - .04, s + .04, .1, w ? 3.0 : 3.1, -D + .1, -.1, aka); for (const h of [.12, 1.05, 2.36]) b(s - .075, s + .075, h, h + .14, -D + .1, -.1, aka); }
    b(X[1], X[2], 2.86, 2.92, -D + .06, -.08, koi); for (let i = 0; i < 6; i++) b(X[1], X[2], 2.76, 2.86, -.45 - i * .54 - .04, -.45 - i * .54 + .04, aka); for (let i = 1; i < 5; i++) b(X[1] + i * .432 - .03, X[1] + i * .432 + .03, 2.79, 2.86, -D + .1, -.1, aka);   // 格子の天井
    // 屋根：棟が正面と平行な切妻。瓦は今ある材質
    const R = frame(xy(g, X[3], 0), xy(g, X[3], -D)), W = X[3] - X[0], ye = y + 3.62, yr = y + 4.74, ov = 1.02, k = (yr - ye) / (D / 2); roof(R, 0, D, ye, yr, W + .66, { ov, fo: .66, th: .2, edge: aka });
    for (const d of [.02, -W - .02]) { bai(R, [[-.1, ye - .5], [D + .1, ye - .5], [D + .1, ye], [D / 2, yr], [-.1, ye]], d, aka); block(R, D / 2 - .07, D / 2 + .07, ye - .2, yr, d - .05, d + .05, aka); block(R, 0, D, ye - .06, ye + .08, d - .06, d + .06, aka); }
    { const o = new THREE.Object3D(), bo = (p, q, w, h, m) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q); o.position.copy(A).lerp(B, .5); o.lookAt(B); o.updateMatrix(); put(new THREE.BoxGeometry(w, h, A.distanceTo(B)), m, o.matrix); };   // 垂木：先が白い。手前だけ2段
      const n = 27, yy = (d, o) => ye - k * d - o; for (let i = 0; i < n; i++) { const s = X[0] - .56 + (W + 1.12) * i / (n - 1), T = (d0, d1, o, w, h, m) => bo(g.p(s, yy(d0, o), d0), g.p(s, yy(d1, o), d1), w, h, m); T(-.05, .93, .06, .07, .08, aka); T(.93, .955, .06, .075, .085, siro); T(-.05, .60, .17, .07, .08, aka); T(.60, .625, .17, .075, .085, siro); }
      for (const q of [-1, 1]) for (const [d0, d1] of [[-D / 2, 1.0], [-D / 2, -D - 1.0]]) { const s = 3 + q * (W / 2 + .67), h = d => yr - k * Math.abs(d + D / 2) + .02; bo(g.p(s, h(d0), d0), g.p(s, h(d1), d1), .045, .2, aka); bo(g.p(s, h(d0) + .115, d0), g.p(s, h(d1) + .115, d1), .055, .04, siro); } }   // 破風板と、その上の白い縁
    // 両わきの黄土色の低い塀と、黒い手すり
    for (const [a, c] of [[-1.2, .5], [5.5, 6.95]]) { b(a, c, -.1, .42, -.34, -.2, C.yellow); b(a, c, .42, .48, -.37, -.17, koi); for (const h of [.72, .98]) b(a, c, h, h + .05, -.30, -.25, koi); for (const s of [a, (a + c) / 2, c - .05]) b(s, s + .05, .45, 1.03, -.30, -.25, koi); }
  }

  { // ---- 山門へ上がる石段 ---- 石の段、両脇の石垣と笠石、手すり。上下の端はCC0写真 1130-02 から計算、段の数・石垣の高さは推定
    const f0 = frame([3.9, -89.9], [9.1, -109.6]), f = V103 ? frame(xy(f0, ODORI.s0, 0), xy(f0, ODORI.s1, 0)) : f0 /* v103：石段の下端と上端を奥へ。手前の5段と踊り場は f0 のまま */, L = f.L, y0 = V103 ? ODORI.y(ODORI.s0) : gy(f, 0) - .02, y1 = V103 ? 18 : 17.86, n = 54, dy = (y1 - y0) / n, t = L / n, Y = s => y0 + dy * (Math.floor(s / t) + 1), dan = plain('#8b877e'), W = 1.72; for (const q of [dan]) { q.emissive.set('#1d150c'); q.emissiveIntensity = 0; q.userData.town = 1; wallM.push(q); }   // 夜は足元が見えるだけの明かり（灯の位置は推定なので、灯そのものは置かない）
    for (let i = 0; i < n; i++) { const s = i * t, y = y0 + dy * (i + 1); block(f, s, s + t + .05, y - dy - .12, y, -W, W, i % 2 ? dan : ishi2); for (const g of [-1, 1]) block(f, s, s + t, y - .16, y + .14, g < 0 ? -W - .42 : W, g < 0 ? -W : W + .42, dan); }
    for (const g of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i * L / 16, b = a + L / 16, d = g * (W + .36), lo = Math.min(gy(f, a, d), gy(f, b, d)) - .4, hi = Y(a), se = g < 0 ? [-W - .32, -W] : [W, W + .32]; block(f, a, b, lo, hi - .02, ...se, ishi2); for (let y = lo, r = 0; y < hi; y += .56, r++) { const q = (Math.sin(i * 12.9 + r * 78.2 + g) * 43758.5 % 1 + 1) % 1, u = Math.max(0, a - (r % 2) * L / 32); block(f, u + .012, u + L / 16 - .012, y, Math.min(hi + .1, y + .54), g < 0 ? -W - .34 - q * .07 : W, g < 0 ? -W : W + .34 + q * .07, q < .4 ? ishi : q < .75 ? ishi2 : ki); } }
    if (V88) { // v88：石段の手前の5段と舗装の踊り場、両脇の斜めの縁石、両側の街灯。形は投稿 2025年4月の画像（見ただけ）、幅5.5m・段の寸法・灯の形は推定
      const isi = plain('#a39f95'), asu = plain(V98 ? '#8f8b82' : '#55534f')/* v98：踊り場は明るい灰色の舗装（投稿 2025年4月の画像を見ただけ） */, kage = plain('#7d7a72'), top = 9.775, y9 = 8.8, h = (top - y9) / 5, X = i => -4.1 + i * .46; { const f = f0; for (let i = 0; i < 5; i++) { const y = y9 + h * (i + 1), b = i === 4 ? -1.8 : X(i + 1) + .06; block(f, X(i) + .03, b, y9 - .5, y - .05, -3, 2.5, kage); for (let d = -3, j = i % 2; d < 2.49; j++) { const e = Math.min(2.5, d + (j % 2 ? 1.15 : 1.75)); block(f, X(i), b, y - .13, y, d + .006, e - .006, (i + j) % 3 ? isi : dan); d = e; } }
      if (V103) { // v103：踊り場の石畳。石の間は1.5cm低い目地の面。両脇は低い縁石で、奥で石段の幅まで狭める
        const G = ODORI.s0, up = (P, m) => geo([0, 1, 2, 0, 2, 3].flatMap(k => f.p(...P[k])), Array(12).fill(0), m), S = [-1.8, -1.1, -.4, .3, .95, 1.6, 2.15, 2.6, 3.05, 3.6, 4.1, 4.6, 5.1, 5.7, G + .02];   // up：上向きの面は (s0,d0)(s0,d1)(s1,d1)(s1,d0) の順
        for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], ya = ODORI.y(a), yb = ODORI.y(b), A = [ODORI.l(a), ODORI.r(a)], B = [ODORI.l(b), ODORI.r(b)], M = (k, s, t) => t ? B[0] + (B[1] - B[0]) * k : A[0] + (A[1] - A[0]) * k, w = A[1] - A[0], g = .007; up([[a, ya - .015, A[0]], [a, ya - .015, A[1]], [b, yb - .015, B[1]], [b, yb - .015, B[0]]], kage);
          for (let u = i % 2 ? -.55 : 0, j = 0; u < w; j++) { const e = u + [1.15, .9, 1.3][(i + j) % 3], k0 = Math.max(0, u + g) / w, k1 = Math.min(w, e - g) / w; if (k1 - k0 > .02) up([[a + g, ya, M(k0, a, 0)], [a + g, ya, M(k1, a, 0)], [b - g, yb, M(k1, b, 1)], [b - g, yb, M(k0, b, 1)]], (i * 5 + j * 3) % 7 < 3 ? isi : asu); u = e; }
          for (const q of [0, 1]) { const h = .16, o = q ? .22 : -.22, a0 = A[q], b0 = B[q]; up([[a, ya + h, a0], [a, ya + h, a0 + o], [b, yb + h, b0 + o], [b, yb + h, b0]], isi); up([[a, ya - .1, a0], [b, yb - .1, b0], [b, yb + h, b0], [a, ya + h, a0]], isi); up([[a, y9 - .5, a0 + o], [b, y9 - .5, b0 + o], [b, yb + h, b0 + o], [a, ya + h, a0 + o]], isi); } } }
      else block(f, -1.82, .04, y9 - .5, top - .004, -3, 2.5, asu); for (const d of [-3.22, 2.5]) { if (!V103) block(f, -1.82, .04, y9 - .5, top + .16, d, d + .22, isi); const P = [[-4.3, y9 - .4], [-4.3, y9 + .14], [-1.82, top + .16], [-1.82, y9 - .4]]; for (const e of [d, d + .22]) geo([0, 1, 2, 0, 2, 3].flatMap(k => f.p(P[k][0], P[k][1], e)), Array(12).fill(0), isi); geo([[-4.3, y9 + .14, d], [-4.3, y9 + .14, d + .22], [-1.82, top + .16, d + .22], [-4.3, y9 + .14, d], [-1.82, top + .16, d + .22], [-1.82, top + .16, d]].flatMap(q => f.p(...q)), Array(12).fill(0), isi); block(f, -4.32, -4.28, y9 - .4, y9 + .14, d, d + .22, isi); } }
      const tetsu = plain('#4a4644', .5); for (const [, y, , s, d] of KOUTOU) { block(f, s - .035, s + .035, Y(s) - .1, y - .14, d - .035, d + .035, tetsu); block(f, s - .11, s + .11, y - .14, y + .16, d - .11, d + .11, scene.userData.mTou ?? shoji); block(f, s - .16, s + .16, y + .16, y + .21, d - .16, d + .16, tetsu); block(f, s - .07, s + .07, y + .21, y + .28, d - .07, d + .07, tetsu); } }
    const gin = plain('#b3b4b0', .5); for (const d of V88 ? [.9] : [-W - .2, W + .2]) { for (const h of [.55, 1.0]) maru(f.p(.2, y0 + h + dy, d), f.p(L, y1 + h, d), .03, gin); for (let i = 0; i <= 14; i++) { const s = .2 + (L - .25) * i / 14, y = Math.min(y1, Y(s)); block(f, s - .03, s + .03, y, y + 1.0, d - .03, d + .03, gin); } }
    block(f, L, L + 1.6, 15.4, y1, -4.2, 4.0, ishi2); block(f, L, L + 1.6, y1 - .14, y1 + .01, -4.3, 4.1, dan);
    if (V75) sanmon(f, y1 + .01, dan, ishi2); }

  { // ---- 白旗源泉 ---- 丸太と角材の、壁のない切妻の小屋。中に石で囲った源泉
    const f = GOZA ? frame([5.53, -83.88], [11.31, -80.06]) : frame([6.5, -83.0], [12.7, -78.9]), L = f.L, D = 3.95, G = Math.min(gy(f, 0), gy(f, L), gy(f, 0, -D), gy(f, L, -D)), g = Math.max(gy(f, 0), gy(f, L)), ey = 11.05, ry = 12.75, B = 10.98;
    if (!GOZA) {   // 小屋の形。新しい小屋は御座之湯と一緒に Blender で作った（tools/make_goza.py）
    roof(f, 0, L, ey, ry, D, { ov: .95, fo: .95, edge: usu });
    for (const d of [0, -D]) { for (const s of [0, L]) { const y = gy(f, s, d); maru(f.p(s, y - .2, d), f.p(s, B, d), .15, usu); block(f, s - .24, s + .24, y - .3, y + .16, d - .24, d + .24, ishi); } maru(f.p(-.55, B, d), f.p(L + .55, B, d), .16, usu); block(f, 1.9, L - 1.9, 11.78, 11.94, d - .08, d + .08, usu); maru(f.p(L / 2, B, d), f.p(L / 2, ry - .05, d), .11, usu); for (const a of [.27, .73]) { maru(f.p(L * a, B, d), f.p(L * a, 11.85, d), .09, usu); maru(f.p(L * a, B + .1, d), f.p(L / 2, 11.85, d), .06, usu); } for (const [s, q] of [[0, .75], [L, -.75]]) maru(f.p(s, 10.2, d), f.p(s + q, B, d), .07, usu); }
    for (const s of [0, L]) maru(f.p(s, B, .5), f.p(s, B, -D - .5), .13, usu); maru(f.p(L / 2, ry - .1, .8), f.p(L / 2, ry - .1, -D - .5), .12, usu); for (const a of [.27, .73]) maru(f.p(L * a, 11.86, .6), f.p(L * a, 11.86, -D - .5), .08, usu);
    block(f, L / 2 - 1.45, L / 2 + 1.45, 11.12, 11.74, .16, .24, usu); e(f, 'kan', L / 2 - 1.4, L / 2 + 1.4, 11.16, 11.70, .25); e(f, 'maku', .16, L - .16, 9.72, 10.84, .06);
    // 縦格子の低い木の柵
    for (const [w, b] of [[f, L], [frame(xy(f, L, 0), xy(f, L, -D)), D], [frame(xy(f, 0, -D), xy(f, 0, 0)), D], [frame(xy(f, L, -D), xy(f, 0, -D)), L]]) { const n = Math.round(b / .16); for (let i = 0; i <= n; i++) { const s = b * i / n, q = i % 8 ? .025 : .05, y = gy(w, s); block(w, s - q, s + q, y - .2, y + (i % 8 ? .9 : 1.0), -q, q, usu); } for (let i = 0; i < 4; i++) { const p = b * i / 4, q = b * (i + 1) / 4, c = gy(w, (p + q) / 2); for (const h of [.2, .78]) block(w, p, q, c + h - .035, c + h + .035, -.045, -.02, usu); } }
    }
    // 石で囲った四角い源泉。青白く濁った湯
    const s0 = GOZA ? 1.0 : 1.25, s1 = L - s0, d0 = -.75, d1 = -D + .55, top = g + .42; for (const [a, b, c, d] of [[s0 - .35, s1 + .35, d0, d0 + .35], [s0 - .35, s1 + .35, d1 - .35, d1], [s0 - .35, s0, d1, d0], [s1, s1 + .35, d1, d0]]) block(f, a, b, G - .4, top, c, d, ishi); for (let i = 0; i < 26; i++) { const q = Math.abs(Math.sin(i * 91.7) * 43758.5) % 1, r = .16 + q * .14, u = i / 26, s = i % 2 ? s0 - .3 + u * (s1 - s0 + .6) : (i % 4 ? s0 - .3 : s1 + .3), d = i % 2 ? (i % 4 === 1 ? d0 + .3 : d1 - .3) : d1 + u * (d0 - d1), k = new THREE.IcosahedronGeometry(r, 1); k.scale(1.25, .7, 1); k.rotateY(q * 6); k.translate(...f.p(s, top - .02, d)); put(k, ishi); }
    // 湯の面：青白い濁り、ゆっくり流れる揺れ、底から湧く所の波紋と泡、浅い角度ほど強い映り込み（湧く所の位置と細かい見た目は推定）
    { const q = new THREE.BufferGeometry(), Q = [[s0, d0], [s1, d0], [s1, d1], [s0, d0], [s1, d1], [s0, d1]], nu = plain('#34332f', .25); q.setAttribute('position', new THREE.Float32BufferAttribute(Q.flatMap(([s, d]) => f.p(s, top - .13, d)), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(Q.flatMap(([s, d]) => [s - s0, d - d1]), 2));
      const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { ...U, bx: { value: new THREE.Vector2(s1 - s0, d0 - d1) } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; varying vec2 vQ; void main(){ vP=position; vQ=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform float night,time; uniform sampler2D tW; uniform vec2 bx; varying vec3 vP; varying vec2 vQ;
        void main(){ vec3 V=normalize(cameraPosition-vP); vec4 a=textureLod(tW,vQ*.21+vec2(.010,.017)*time,4.5), b=textureLod(tW,vQ*.55-vec2(.021,-.013)*time,4.); vec2 g=(vec2(a.r,b.r)-.5)*.20+(vec2(b.g,a.g)-.5)*.10; float aw=0., mo=0.;
          for(int i=0;i<3;i++){ float k=float(i); vec2 d=vQ-bx*vec2(.24+.27*k,.42+.20*sin(k*2.4+.6)); d+=(a.rg-.5)*.18; float r=length(d)+1e-4; g+=d/r*sin(r*21.-time*(5.2+k*.7)+k*2.)*exp(-r*1.5)*.17; mo+=exp(-r*r*3.2); aw+=smoothstep(.34,.05,r)*smoothstep(.46,.64,texture2D(tW,d*1.3+vec2(k*.37,-time*.13)).g); }
          vec3 N=normalize(vec3(g.x,1.,g.y)); float F=.03+.97*pow(1.-max(dot(N,V),0.),4.), e=min(min(vQ.x,bx.x-vQ.x),min(vQ.y,bx.y-vQ.y)), ni=smoothstep(.30,.72,textureLod(tW,vQ*.11+a.rg*.05-time*.004,4.5).r*.6+b.g*.4);
          vec3 c=mix(vec3(.13,.235,.24),vec3(.235,.345,.345),ni*.7+mo*.3); c=mix(c*vec3(.62,.70,.66),c,smoothstep(0.,.30,e)); c+=vec3(.16,.18,.175)*min(aw,1.);
          float so=smoothstep(.28,.86,.5+N.x*1.5+N.z*2.1+(a.g-.5)*.5); vec3 sk=mix(vec3(.10,.09,.08),vec3(.50,.60,.72),so*.8); c=mix(c,sk,min(F*1.15,.70)); vec3 nt=c*vec3(.20,.16,.12)+vec3(.80,.50,.22)*so*so*F*.35; gl_FragColor=vec4(mix(c,nt,night),1.); }` })); scene.add(m);
      for (const [a, b, c, d] of [[s0, s1, d0 - .012, d0], [s0, s1, d1, d1 + .012], [s0, s0 + .012, d1, d0], [s1 - .012, s1, d1, d0]]) block(f, a, b, top - .3, top - .055, c, d, nu); }   // 湯に触れて黒くぬれた石の内側
    block(f, s0 + .4, s0 + .62, G, top + .12, d1 + .5, d1 + .72, usu); block(f, s0 + .4, s1, top - .06, top + .1, d1 + .5, d1 + .72, usu);
    if (!GOZA) {
    // 右の柱の説明板と、白いちょうちん。前の石畳
    block(f, L - 1.0, L - .28, g + .95, g + 1.9, .1, .14, usu); e(f, 'setsu', L - .98, L - .3, g + .98, g + 1.87, .145); for (const s of [.45, L - .45]) chochin(f, s, 10.72, .42, .2);
    const dan = plain('#96918a'), P = frame(xy(f, -.6, 1.5), xy(f, L + .6, 1.5)), w = (L + 1.2) / 9; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const a = i * w, y = gy(P, a + w / 2, -.7), o = (i * 7 + j * 5) % 3 * .004; block(P, a + .012, a + w - .012, y - .3, y + .055 + o, -.48 * j - .47, -.48 * j - .012, (i + j) % 3 ? dan : ishi); }
    }
    if (!GOZA) hikari.push([f, .2, L - .2, 2.4, .9]); }

  { // ---- 白旗の湯 ---- 黒っぽい木の平屋。正面に男湯・女湯の小さな切妻の玄関が2つ、屋根の中央に湯気抜き、左奥に黄みの壁の塔
    const P = [[20.4, -62.0], [20.7, -50.3], [12.5, -49.5], [12.3, -61.7]], n = frame([12.5, -49.5], [20.7, -50.3]), D = 12.0, ey = 10.25, r = 12.2;
    mawari(P, f => { const b = ita(f, 0, f.L, 0, ey); if (f.n[0] > -.5) for (let s = 1.0; s + 1.5 < f.L; s += 2.7) mado(f, s, s + 1.4, b + 1.05, b + 1.7, 5, .04, shoji); });
    roof(n, 0, n.L, ey, r, D, { ov: .85, fo: .7 }); for (const d of [0, -D + .05]) { bai(n, [[0, ey], [n.L, ey], [n.L / 2, r]], d, shiro); for (const k of [.28, .5, .72]) block(n, n.L * k - .05, n.L * k + .05, ey, ey + (r - ey) * (k === .5 ? 1 : .56), d - .04, d + .05, koi); block(n, 0, n.L, ey - .08, ey + .1, d - .05, d + .06, koi); }
    { const c = n.L / 2, a = c - .95, b = c + .95, u = frame(xy(n, a, -4.9), xy(n, b, -4.9)); mawari([[a, -4.9], [b, -4.9], [b, -7.1], [a, -7.1]].map(q => xy(n, ...q)), w => { block(w, 0, w.L, 11.2, 13.1, -.08, 0, koi); for (let y = 12.45; y < 13.05; y += .13) block(w, .08, w.L - .08, y, y + .03, 0, .07, ki); for (const s of [0, w.L]) block(w, s - .06, s + .06, 11.2, 13.1, -.05, .09, ki); }); roof(u, 0, u.L, 13.1, 13.75, 2.2, { ov: .45, fo: .4 }); for (const d of [0, -2.2]) bai(u, [[0, 13.1], [u.L, 13.1], [u.L / 2, 13.7]], d, ki); }
    // 玄関（左＝女湯、右＝男湯は推定）
    for (const [A, B, k] of [[[10.7, -58.3], [11.1, -54.65], 'onna'], [[11.02, -53.45], [11.5, -49.35], 'otoko']]) { const f = frame(A, B), L = f.L, g = Math.min(gy(f, 0), gy(f, L)) - .3, y = Math.max(gy(f, 0), gy(f, L)) + .32, e0 = 9.92, c = L / 2;
      roof(f, 0, L, e0, 11.05, 3.4, { ov: .5, fo: .55 }); bai(f, [[0, e0], [L, e0], [c, 11.0]], .02, shiro); block(f, c - .05, c + .05, e0, 11.0, .02, .08, koi); block(f, -.1, L + .1, e0 - .16, e0 + .06, -.08, .11, koi); for (const q of [-1, 1]) maru(f.p(c + q * .95, e0, .05), f.p(c, 10.5, .05), .045, koi);
      for (const s of [0, L]) { block(f, s - .09, s + .09, g, e0, -.09, .09, koi); block(f, s - .14, s + .14, g, y + .1, -.14, .14, ishi); }
      for (const [s0, s1] of [[0, .75], [L - .75, L]]) { block(f, s0, s1, g, y, -.06, .03, ishi); block(f, s0, s1, y, y + .95, -.05, .02, ki); mado(f, s0 + .08, s1 - .08, y + .98, e0 - .2, 4, .02, shoji); }
      block(f, 0, L, g, y, -1.7, -.02, ishi); block(f, .1, L - .1, y - .02, e0, -.86, -.8, ki); mado(f, .85, L - .85, y + .02, y + 1.95, 8, -.76, shoji); block(f, c - .03, c + .03, y, y + 1.95, -.76, -.68, koi); block(f, .02, L - .02, e0 - .03, e0 + .02, -1.6, 0, koi);
      for (const w of [frame(xy(f, L, 0), xy(f, L, -1.6)), frame(xy(f, 0, -1.6), xy(f, 0, 0))]) ita(w, 0, w.L, 0, e0);
      e(f, k, .8, L - .8, e0 - .68, e0 - .12, .13); block(f, .76, L - .76, e0 - .14, e0 - .11, .11, .15, koi); chochin(f, L - .4, e0 - .5, .3, .15);
      for (let i = 0; i < 2; i++) block(f, .7, L - .7, g, y - .16 * (i + 1) + .02, .02 + .34 * i, .36 + .34 * i, usu); for (const s of [.66, L - .66]) { block(f, s - .03, s + .03, g, y + .8, .66, .72, koi); block(f, s - .03, s + .03, y, y + .86, .03, .09, koi); maru(f.p(s, y + .84, .06), f.p(s, y + .72, .74), .028, koi); }
      hikari.push([f, .2, L - .2, 2.2, 1]); }
    { const f = frame([12.44, -54.75], [12.5, -53.5]), y = gy(f, .6); block(f, .06, 1.19, y + .75, y + 1.98, .04, .12, usu); e(f, 'annai', .1, 1.15, y + .8, y + 1.93, .125); for (const s of [.1, 1.12]) block(f, s, s + .06, y - .2, y + 2.05, .02, .1, koi); }
    const X0 = 12.42, X1 = 15.5, Z0 = -58.6, Z1 = -61.75, b = 11.45, h = 14.15; mawari([[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], f => { block(f, 0, f.L, 10, b, -.1, .01, ki); block(f, 0, f.L, b, h, -.1, 0, kiiro); for (let i = 0; i <= 5; i++) { const s = f.L * i / 5, w = i % 5 ? .04 : .1; block(f, s - w, s + w, i % 5 ? b : 10, h, 0, .06, koi); } for (let y = b; y < h + .1; y += .45) block(f, 0, f.L, y - .035, y + .035, 0, .05, koi); });
    const g = frame([X0, Z0], [X1, Z0]); roof(g, 0, g.L, h, 15.35, Z0 - Z1, { ov: .7, fo: .6 }); for (const d of [0, Z1 - Z0]) bai(g, [[0, h], [g.L, h], [g.L / 2, 15.3]], d, koi);
  }
  for (const [x, z] of MINAMI.kui) { const y = H(x, z), g = new THREE.CylinderGeometry(.10, .11, 1.0, 12); g.translate(x, y + .3, z); put(g, usu); const q = new THREE.CylinderGeometry(.075, .10, .05, 12); q.translate(x, y + .82, z); put(q, koi); }   // 木の車止め

  if (!YUJI) { // ---- 道ばたの東屋（前の物。?yuji=old） ---- 写真の左、源泉閣の手前
    const f = frame([-16.0, -62], [-13.3, -62]), D = 2.4, y = H(-14.6, -63); roof(f, 0, f.L, 10.35, 11.55, D, { ov: .45, fo: .5 }); for (const d of [0, -D]) { bai(f, [[0, 10.35], [f.L, 10.35], [f.L / 2, 11.5]], d, usu); block(f, -.1, f.L + .1, 10.17, 10.35, d - .08, d + .08, usu); for (const s of [0, f.L]) block(f, s - .09, s + .09, gy(f, s, d) - .3, 10.3, d - .09, d + .09, usu); } for (const s of [0, f.L]) block(f, s - .06, s + .06, 10.17, 10.35, -D, 0, usu);
    block(f, .1, f.L - .1, y - .3, 10.17, -2.42, -2.34, usu); for (const s of [.4, 1.35, 2.3]) block(f, s - .03, s + .03, y - .2, 10.17, -2.34, -2.3, koi); block(f, .2, f.L - .2, y + .4, y + .47, -2.2, -1.7, cha); for (const s of [.4, 2.3]) block(f, s - .05, s + .05, y - .3, y + .4, -2.1, -1.8, cha); }

  if (SHATEKI) await buildShateki({ scene, U });
  if (YUJI) await buildYuji({ scene, U }); if (NAKA) await buildNaka({ scene, U });
  if (GOZA) { await buildGoza({ scene, U }); teri({ scene, U }); }
  else { // ---- 御座之湯（前の物。?goza=old） ---- 正面の線は地図、窓と三角の壁の並びは写真。1階・側面・右の棟は推定
    const F = frame([9.3, -88.4], [31.2, -76.6]), xz = (s, d) => xy(F, s, d), onaji = (w, f, k) => Math.abs(w.n[0] - k * f.n[0]) + Math.abs(w.n[1] - k * f.n[1]) < .2, g = 8.4, L = 9.4, D = 19, ey = 15.2, r = 17.75, Q = [xz(0, 0), xz(L, 0), xz(L, -D), xz(0, -D)], c = L / 2;
    prism(Q, g, ey, shiro, koi); roof(F, 0, L, ey, r, D, { ov: 1.0, fo: 1.0, edge: cha }); for (const d of [.02, -D]) bai(F, [[0, ey], [L, ey], [c, r]], d, shiro);
    block(F, -.1, L + .1, ey - .32, ey + .02, -.05, .14, cha); for (const s of [0, L * .27, L * .73, L]) block(F, s - .12, s + .12, 11.3, ey + (s > .1 && s < L - .1 ? 1.3 : 0), 0, .12, cha); block(F, 0, L, 11.2, 11.55, 0, .14, cha);
    mado(F, .35, L - .35, 11.95, 14.35, 9, .06, C.glass, cha); block(F, .12, L - .12, 11.5, 11.95, 0, .07, cha); block(F, .12, L - .12, 14.35, ey - .3, 0, .07, cha);
    bai(F, [[c - 1.45, ey + .15], [c + 1.45, ey + .15], [c + 1.45, ey + .85], [c, 17.0], [c - 1.45, ey + .85]], .04, C.glass); for (const s of [-1.45, -.5, .5, 1.45]) block(F, c + s - .04, c + s + .04, ey + .1, ey + (Math.abs(s) > 1 ? .9 : 1.4), .04, .1, cha); for (const q of [-1, 1]) maru(F.p(c + q * 1.5, ey + .86, .07), F.p(c, 17.05, .07), .05, cha); block(F, c - 1.5, c + 1.5, ey + .08, ey + .17, .04, .1, cha);
    block(F, 0, L, g, 9.5, 0, .1, ishi); block(F, 0, L, 9.5, 11.2, .0, .05, cha); mado(F, .4, 2.6, 9.2, 10.95, 5, .125); mado(F, 3.0, 6.0, 8.9, 10.95, 6, .125, shoji); mado(F, 6.4, 9.0, 9.2, 10.95, 5, .125); lean(F, -.2, L + .2, 11.05, 1.1, undefined, .32); hikari.push([F, 2.6, 6.4, 2.4, .8]);
    mawari(Q, w => { if (onaji(w, F, 1)) return; for (const y of [g + 1.1, 11.4, ey - .15]) block(w, 0, w.L, y - .1, y + .1, 0, .07, cha); block(w, 0, w.L, g, g + 1, 0, .09, ishi); const q = w.L / 8; for (let i = 0; i <= 8; i++) { block(w, i * q - .08, i * q + .08, g + 1, ey, 0, .08, cha); if (i < 8) for (const [a, b] of [[12.1, 13.9], [9.7, 10.9]]) mado(w, i * q + .35, (i + 1) * q - .35, a, b, 4, .05, C.glass, cha); } });
    // 右の棟：屋根の棟が正面と平行。上に一段高い赤茶の屋根
    const A = L, B = 24.8, E1 = 16.4, R = frame(xz(B, -1.2), xz(B, -15)), W = [xz(A, -1.2), xz(B, -1.2), xz(B, -15), xz(A, -15)]; prism(W, g, E1, cha, koi); mawari(W, w => { if (onaji(w, R, -1)) return; block(w, 0, w.L, g, 9.6, 0, .1, ishi); block(w, 0, w.L, 11.7, 13.0, 0, .03, shiro); for (const y of [11.6, 13.05, 16.2]) block(w, 0, w.L, y - .1, y + .1, 0, .08, koi); for (let s = .5; s + 1.8 < w.L; s += 2.3) { mado(w, s, s + 1.7, 9.85, 11.3, 4, .05); mado(w, s, s + 1.7, 13.5, 15.7, 4, .05); } });
    roof(R, 0, R.L, E1, 19.3, B - A, { ov: 1.0, fo: .6, edge: cha }); for (const d of [0, A - B]) bai(R, [[0, E1], [R.L, E1], [R.L / 2, 19.2]], d, shiro); lean(F, A, B + .3, 11.0, .6, undefined, .3);
    const T = frame(xz(L + 5.4, -5), xz(L + 5.4, -11)); block(T, 0, 6, 18, 19.9, -4.6, 0, cha); roof(T, 0, 6, 19.9, 21.0, 4.6, { ov: .5, fo: .5, edge: cha }); for (const d of [.01, -4.61]) bai(T, [[0, 19.9], [6, 19.9], [3, 20.95]], d, cha); }

  { // ---- 源泉閣の1階 ---- 写真では人で隠れている。戸・腰壁・軒下の布は推定
    const f = frame([YUJI ? -12.6 : -14.75, -86.95], [-3.7, -86.95]), g = H(-9, -87) - .6, y = 11.6; block(f, 0, f.L, g, y, -6, -.02, koi); block(f, 0, f.L, g, 9.6, 0, .1, ishi); for (let s = .25; s + 1.9 < f.L; s += 2.15) { mado(f, s, s + 1.75, 9.62, y - .5, 5, .08, s > 4 && s < 8 ? shoji : C.glass); block(f, s + .1, s + 1.65, y - .5, y - .1, .3, .32, shiro); } for (const s of [0, f.L / 2, f.L]) block(f, s - .1, s + .1, g, y, 0, .16, koi); hikari.push([f, 1, 9, 2, .6]); }

  { // ---- 奥へ進めない所の区切り ---- 地図の石積み（高さは推定）と植え込み。道の所は低い木の柵（木の柵は実物には無い）
    const ha = plain('#3d4a2c', .95), ha2 = plain('#4c5733', .95), ha3 = plain('#56643a', .95); ha3.side = ha2.side = THREE.DoubleSide;
    for (const P of MINAMI.ki) for (let i = 0; i + 1 < P.length; i++) { const f = frame(P[i], P[i + 1]), n = Math.max(1, Math.round(f.L / 1.5)); for (let j = 0; j <= n; j++) { const a = f.L * j / n; block(f, a - .055, a + .055, gy(f, a) - .3, gy(f, a) + .92, -.055, .055, usu); if (j === n) break; const b = f.L * (j + 1) / n, c = gy(f, (a + b) / 2); for (const h of [.36, .74]) block(f, a, b, c + h - .045, c + h + .045, -.03, .03, usu); } }
    const P = YUJI ? [] : MINAMI.ishi; for (let i = 0; i + 1 < P.length; i++) { const f = frame(P[i], P[i + 1]), n = Math.max(1, Math.round(f.L / .62)); for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) { const o = k * .3, a = Math.max(0, f.L * j / n - o), b = f.L * (j + 1) / n - o, q = Math.abs(Math.sin(j * 12.9 + i * 7.1 + k * 3.3) * 43758.5) % 1, c = gy(f, a); block(f, a + .012, b - .012, c + (k ? .3 : -.3), c + (k ? .58 : .29) + q * .03, -.28, .06 + q * .05, q < .4 ? ishi2 : ishi); }
      for (let j = 0; j < f.L / .75; j++) { const s = (j + .5) * .75, q = Math.abs(Math.sin(j * 12.9 + i * 7.1) * 43758.5) % 1; for (const d of [-.7, -1.5]) { const p = f.p(s + (d < -1 ? .4 : 0), 0, d - q * .3), r = .42 + q * .2; KAKI.push([p[0], H(p[0], p[2]) + r * .5 + .1, p[2], r * 1.12, r * 1.0, r * 1.12]); } } } }

  { // 夜、足元に落ちる明かり（光源は増やさず、明るい絵を重ねる）
    const P = [], V = [], n = 4; for (const [f, a, b, l, k] of hikari) for (let i = 0; i < n; i++) { const q = (u, v) => { const p = f.p(a + (b - a) * u, 0, v * l); return [p[0], H(p[0], p[2]) + .075, p[2], u, v, k]; }, Q = [q(i / n, 0), q((i + 1) / n, 0), q((i + 1) / n, 1), q(i / n, 1)]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...Q[j].slice(0, 3)); V.push(...Q[j].slice(3)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('a', new F32(V, 3)); const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: { n: U.night }, vertexShader: 'attribute vec3 a; varying vec3 u; void main(){u=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 u; uniform float n; void main(){ float a=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x)*pow(max(0.,1.-u.y),1.6)*u.z; gl_FragColor=vec4(vec3(.30,.21,.11)*a*n,1.); }' })); q.renderOrder = 2; scene.add(q); }
}
