// 山本館・奈良屋の外の壁（v55）。写真の貼り付けをやめて、白壁・黒い柱・腰の帯・窓・手すりを1つずつ形で作る
// 位置と高さはCC0写真 1128-03 を正面向きに直して読んだ（tools/v55/make_yado.py、担当の進み_1223.md の v55）。推定：一井に隠れる南の面の左40%、東と北の裏
// 描く回数：一色の部材は全部で1回、窓と看板の絵（assets/town/yado55.webp）で1回。写真の貼り付け6枚分は減る。?v55=old で前の姿
import * as THREE from 'three'; import { V106, V110 } from './kyotsu.js';
// v110：軒の先の白い点（垂木の小口。写真 1128-03 に写る）は1辺5.6cm。画面で約3画素より小さくなると点の数が変わってちらつくので、軒の黒へ少しずつ消す。色 #cfd0cc で見分ける
const T110 = new THREE.Color('#cfd0cc'), TEN110 = V110 ? `\n#ifndef USE_MAP\n { float t1 = 1. - step( .003, distance( diffuseColor.rgb, vec3( ${[T110.r, T110.g, T110.b].map(v => v.toFixed(5))} ) ) ), t2 = length( fwidth( vViewPosition.xy ) ) * .7071; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .013, .011, .010 ), t1 * smoothstep( .016, .040, t2 ) ); }\n#endif` : '';
export const V55 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v55') !== 'old';
const AT = { kage: [4, 4, 240, 240], rece: [260, 4, 240, 240], sora: [516, 4, 240, 240], nara: [772, 4, 240, 240], hansha: [4, 260, 240, 240], honten: [12, 532, 112, 480], kan: [152, 532, 456, 146], naraya: [642, 532, 126, 386] };
export function yado55({ block, geo, U }) {
  // 日陰の明るさは、写真 1128-03 の白壁の色（111,140,190）に合わせた。東側の低い所を暗くする式（hotel.js の KAGE）は、写真より暗くなるので掛けない
  const kage = m => { m.onBeforeCompile = h => { h.uniforms.uNt = U.night; h.fragmentShader = 'uniform float uNt;\n' + h.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( .050, .040, .034 ) * uNt;').replace('#include <color_fragment>', '#include <color_fragment>' + TEN110).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= mix( vec3( 1.5, 1.75, 2.1 ), vec3( 1. ), uNt );'); }; m.customProgramCacheKey = () => 'yado55'; return m; };
  const iro = c => kage(new THREE.MeshStandardMaterial({ color: c, roughness: .8, side: THREE.DoubleSide }));
  const M = { siro: iro('#dcd9d2'), ran: iro('#b7ae9c'), kuro: iro('#1b1817'), ko: iro('#2a2422'), be: iro('#b79269'), hai: iro('#7a6d69'), obi: iro('#6a5c56'), ana: iro('#151517'), ten: iro('#cfd0cc'), cha: iro('#4a372b'), ishi: iro('#8d8778') };
  const t = new THREE.TextureLoader().load('./assets/town/yado55.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const E = kage(new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: THREE.DoubleSide }));
  const uv = (k, u, v) => { const [x, y, w, h] = AT[k]; return [(x + 1 + u * (w - 2)) / 1024, 1 - (y + 1 + (1 - v) * (h - 2)) / 1024]; }, Q6 = [0, 1, 2, 0, 2, 3];
  const quad = (f, m, s0, s1, y0, y1, d) => { const q = [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]; geo(Q6.flatMap(i => f.p(...q[i], d)), Q6.flatMap(i => q[i]), m); };
  const e = (f, k, s0, s1, y0, y1, d) => { const q = [[s0, y0, 0, 0], [s1, y0, 1, 0], [s1, y1, 1, 1], [s0, y1, 0, 1]]; geo(Q6.flatMap(i => f.p(q[i][0], q[i][1], d)), Q6.flatMap(i => uv(k, q[i][2], q[i][3])), E); };
  const poly = (f, m, Q, d) => { for (let i = 1; i + 1 < Q.length; i++) geo([Q[0], Q[i], Q[i + 1]].flatMap(q => f.p(...q, d)), [0, 0, 1, 0, 1, 1], m); };
  const kabe = (f, s0, s1, y0, y1, m = M.siro) => block(f, s0, s1, y0, y1, .02, .05, m);
  // 窓ガラスのまわりに黒い枠
  const mado = (f, k, s0, s1, y0, y1, w = .05, d = .06) => { e(f, k, s0, s1, y0, y1, .035); for (const [a, b, c, g] of [[s0 - w, s0, y0 - w, y1 + w], [s1, s1 + w, y0 - w, y1 + w], [s0, s1, y0 - w, y0], [s0, s1, y1, y1 + w]]) block(f, a, b, c, g, .02, d, M.kuro); };
  // 軒の先の白い点（垂木の小口）
  const ten = (f, s0, s1, y, d) => { const n = Math.round((s1 - s0) / .21); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; quad(f, M.ten, s - .028, s + .028, y - .028, y + .028, d); } };

  function yamamoto(w, s) {
    const dai = [2.8, 0, -2.85];   // 階ごとの高さの差（2階が基準）
    const tesuri = (f, a, b, y) => { block(f, a, b, y - .04, y + .05, .05, .32, M.ko); block(f, a, b, y + .50, y + .57, .25, .32, M.ko); block(f, a, b, y + .10, y + .14, .26, .30, M.ko); for (let x = a + .06; x < b; x += .135) block(f, x - .022, x + .022, y + .05, y + .5, .27, .30, M.ko); };
    // 窓の1区間：a〜b、P＝ガラスの [左,右,絵]、n＝欄間の数。y＝手すりの下
    const ku = (f, a, b, y, P, n, siroRan = M.ran) => { block(f, a, b, y - .05, y + 1.55, .0, .03, M.kuro); for (const [p, q, k] of P) mado(f, k, p, q, y + .57, y + 1.27, .03, .07); block(f, a, b, y + 1.29, y + 1.39, .03, .1, M.kuro); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n + .07, q = a + (b - a) * (i + 1) / n - .07; poly(f, siroRan, [[p, y + 1.42], [q, y + 1.42], [q, y + 1.65], [p + .16, y + 1.65], [p + .04, y + 1.58]], .055); } tesuri(f, a, b, y); };
    dai.forEach((o, i) => { const y = 11.3 + o, L = w.L;   // 西の面（湯畑の側）
      kabe(w, .14, .86, y - .52, y + (i === 2 ? 1.28 : 1.34)); kabe(w, .14, .86, y + 1.42, y + 1.63, M.ran);
      block(w, .0, .12, y - .7, y + 1.75, 0, .1, M.kuro); block(w, .86, .97, y - .7, y + 1.75, 0, .09, M.kuro); block(w, .12, .9, y + 1.34, y + 1.42, .03, .08, M.kuro);
      const k3 = ['hansha', 'kage', 'hansha', 'hansha', 'sora', 'sora', 'sora', 'sora'], k2 = ['rece', 'rece', 'kage', 'rece', 'kage', 'rece', 'kage', 'kage'], k1 = ['hansha', 'hansha', 'rece', 'rece', 'rece', 'rece', 'kage', 'kage'];
      const X = [[1.0, 1.86], [1.98, 2.80], [2.92, 3.78], [3.88, 4.74], [4.93, 5.52], [5.62, 6.20], [6.30, 6.90], [6.99, 7.58]]; ku(w, .97, 7.7, y, X.map((q, j) => [...q, [k3, k2, k1][i][j]]), 4); block(w, 4.78, 4.88, y - .55, y + 1.7, .03, .11, M.kuro);
      kabe(w, 1.0, 4.76, y - .54, y - .1); kabe(w, 4.90, 7.68, y - .54, y - .1);
      // 階段の間：白い壁の前に、背の高さがばらばらの縦板の手すり
      if (i < 2) { kabe(w, 8.0, 8.52, y + .5, y + 1.28); kabe(w, 8.66, 9.08, y + .5, y + 1.28); kabe(w, 8.7, 9.12, y + 1.45, y + 1.66, M.ran); for (let j = 0; j < 9; j++) { const x = 7.78 + j * .235; block(w, x, x + .15, y - .6, y + .28 + [.0, .12, .2, .05, .14, .08, .1, .04, .22][j], .3, .36, M.ko); } block(w, 7.7, 10.05, y - .02, y + .08, .27, .31, M.ko); block(w, 7.7, 10.05, y - .62, y - .5, .0, .4, M.ko); for (const x of [7.72, 8.56, 9.95]) block(w, x, x + .13, y - .7, y + 1.75, 0, .16, M.kuro);
        ku(w, 10.0, L - .02, y, [[10.2, 10.88, 'kage'], [11.15, 11.78, 'rece'], [12.05, 12.62, 'rece']], 2); mado(w, i ? 'rece' : 'sora', 9.22, i ? 9.68 : 9.88, y + .57, y + 1.27, .03); kabe(w, 10.02, L - .06, y - .54, y - .1); }
      else { kabe(w, 7.8, 8.3, y + .4, y + 1.6); kabe(w, 11.75, 12.65, y + .42, y + 1.45); block(w, 11.95, 12.45, y + .9, y + 1.3, .05, .2, M.ko); block(w, 10.1, L, y + .24, y + .34, 0, .5, M.hai); for (let x = 8.9; x < 11.6; x += .13) block(w, x, x + .05, y + .4, y + 1.35, .03, .07, M.ko); }
      // 南の面（写真で左に見える面）。左40%は一井に隠れるので、見える所の並びをくり返した推定
      const S = s.L; block(s, S - .74, S, y - .7, y + 1.75, 0, .09, M.kuro); block(s, S - .12, S, y - .7, y + 1.75, 0, .13, M.kuro);
      if (i < 2) { for (const [a, b] of [[2.45, 5.4], [7.4, 10.34]]) { const u = (b - a) / 4; ku(s, a, b, y - .02, [0, 1, 2, 3].map(j => [a + u * j + .09, a + u * (j + 1) - .09, (j + i) % 3 ? 'kage' : 'rece']), 3); kabe(s, a + .02, b, y - .5, y - .1); } for (const [a, b] of [[.6, 2.3], [5.58, 7.22]]) { kabe(s, a, b, y - .5, y + 1.32); block(s, a - .13, a, y - .7, y + 1.75, 0, .1, M.kuro); block(s, b, b + .13, y - .7, y + 1.75, 0, .1, M.kuro); for (const yy of [0, .55]) block(s, b - .02, b + .18, y + yy - .03, y + yy + .05, .02, .16, M.kuro); }
        e(s, 'honten', S - .60, S - .16, y - .26, y + 1.62, .135); block(s, S - .62, S - .14, y - .28, y + 1.64, .09, .13, M.kuro); }
      else if (V106) { // v106：道の側の1階。石の台、白い壁、茶色の格子窓と手すり、上に小さい白い欄間（ストリートビュー 2026年10月、地点 Z-StViByAZSdslzKeKPgGw。左の角から約4mまで。その先は同じ並びのくり返しで推定）。s 4.45〜6.55 の下は、のれんの入口なので残す
        const K = M.cha, B = (a, b, c, d, z, m) => block(s, a, b, c, d, 0, z, m), pt = (a, y0 = 7.0) => B(a - .06, a + .06, y0, 10.2, .23, M.kuro);
        for (const [a, b] of [[.05, 4.45], [6.55, 10.95]]) { B(a, b, 5.9, 6.98, .24, M.ishi); B(a, b, 6.98, 7.06, .22, K); for (const x of [a + .05, a + 1.32, b - 1.0, b - .05]) pt(x); }
        for (const [a, b] of [[.13, 1.3], [3.52, 4.33], [6.63, 7.8], [10.02, 10.83]]) { B(a, b, 7.06, 8.42, .19, M.siro); B(a, b, 8.42, 8.48, .21, K); B(a, b, 8.48, 9.5, .19, M.siro); }
        for (const [a, b] of [[1.43, 3.39], [7.93, 9.89]]) B(a, b, 7.06, 7.95, .19, M.siro);
        for (const [a, b, z] of [[1.43, 3.39, .19], [4.55, 6.45, .10], [7.93, 9.89, .19]]) { B(a, b, 7.95, 9.5, z - .02, M.kuro); for (let i = 0; i < 4; i++) { const w = (b - a) / 4, p = a + w * i + .05, q = a + w * (i + 1) - .05; e(s, i % 3 ? 'rece' : 'kage', p, q, 8.05, 9.42, z); } for (let x = a; x < b + .01; x += (b - a) / 12) block(s, x - .018, x + .018, 8.0, 9.46, z, z + .05, K); for (const y of [8.0, 8.7, 9.42]) block(s, a, b, y, y + .05, z, z + .06, K);
          for (const y of [8.0, 8.24, 8.46]) block(s, a, b, y, y + .05, z + .18, z + .24, K); for (let i = 0; i < 5; i++) { const x = a + .03 + (b - a - .06) * i / 4; block(s, x - .03, x + .03, 7.95, 8.55, z + .02, z + .25, K); } }
        for (const [a, b] of [[.05, 4.45], [4.45, 6.55], [6.55, 10.95]]) { B(a, b, 9.5, 9.6, .23, K); B(a, b, 10.02, 10.2, .23, M.kuro); const n = Math.round((b - a) / .62), w = (b - a) / n; for (let i = 0; i < n; i++) { B(a + w * i + .05, a + w * (i + 1) - .05, 9.6, 10.02, .19, M.siro); B(a + w * i - .04, a + w * i + .05, 9.6, 10.02, .22, M.kuro); } } }
      else { for (const [a, b] of [[5.4, 6.05], [6.55, 7.12], [.6, 1.25]]) kabe(s, a, b, y - .3, y + 1.4); ku(s, 7.4, 10.34, y, [0, 1, 2, 3].map(j => [7.49 + .735 * j, 7.49 + .735 * j + .56, 'kage']), 3); kabe(s, 7.42, 10.32, y - .45, y - .1); kabe(s, 2.45, 5.3, y - .3, y - .02); block(s, 2.4, 5.35, y, y + 1.4, .0, .04, M.kuro); }
    });
    ten(w, -1, w.L + 1, 15.82, 1.106); ten(s, -1.5, s.L + 1, 15.82, 1.106); for (const y of [12.89, 10.24]) { ten(w, -1.0, 7.3, y, 1.106); ten(w, 10, w.L + .25, y - .1, 1.106); ten(s, .1, s.L + 1, y, 1.106); }
  }
  // 塔：黒い柱、下は空の映る大きなガラス、上は白壁
  function tou(tw, ts) { for (const [f, H, P] of [[tw, [0, 1.75, tw.L], [.87, 2.65]], [ts, [0, 1.47, 2.97, ts.L], [.71, 2.17, 3.67]]]) {
      quad(f, M.kuro, 0, f.L, 18.85, 20.75, .02); for (let i = 0; i + 1 < H.length; i++) { const a = H[i] + .07, b = H[i + 1] - .07, c = P[i]; kabe(f, a, b, 20.0, 20.68); e(f, 'sora', a, c - .025, 18.95, 19.88, .04); e(f, 'sora', c + .025, b, 18.95, 19.88, .04); }
      for (const x of H) block(f, Math.max(0, x - .07), Math.min(f.L, x + .07), 18.85, 20.75, 0, .09, M.kuro); block(f, 0, f.L, 19.89, 19.99, 0, .08, M.kuro); }
    e(tw, 'kan', 1.08, 2.9, 20.06, 20.72, .185); block(tw, 1.05, 2.93, 20.03, 20.75, .1, .18, M.kuro); }
  // 奈良屋：f＝湯畑の側（丸窓の面）、s＝山本館の側
  function nara(f, s) {
    const L = f.L, dan = (a, b, y0, y1, m, d = .05) => block(f, a, b, y0, y1, 0, d, m);
    dan(.12, L, 14.66, 16.3, M.be, .03); poly(f, M.be, [[.1, 16.3], [L, 16.18], [6.1, 16.66], [.1, 16.66]], .03); dan(.12, L, 11.7, 13.92, M.be, .03);
    dan(0, L, 13.95, 14.64, M.obi, .07); dan(0, L, 14.62, 14.7, M.kuro, .1); dan(0, L, 13.89, 13.96, M.kuro, .1); dan(0, L, 16.24, 16.38, M.kuro, .1); dan(0, L, 10.95, 11.7, M.obi, .09);
    dan(0, L, 5, 10.95, M.hai, .03); dan(0, .5, 5, 10.95, M.hai, .12); dan(2, L, 5, 10.1, M.ana, .05);
    for (const x of [2.2, 4.25, 5.7, 7.35]) dan(x - .06, x + .06, 14.66, 16.3, M.kuro, .1); dan(-.05, .16, 10.95, 16.6, M.kuro, .13); dan(L - .16, L, 5, 16.2, M.kuro, .12);
    // 丸窓：厚い黒い輪の奥に、空の映るガラス
    const c = [3.3, 15.2], n = 36, r = .66, R = .77, P = (a, q, d) => f.p(c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, d); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q4 = (A, B, C, D) => geo([...A, ...B, ...C, ...A, ...C, ...D], [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], M.kuro); q4(P(a, r, .2), P(b, r, .2), P(b, R, .2), P(a, R, .2)); q4(P(a, R, .2), P(b, R, .2), P(b, R, .03), P(a, R, .03)); q4(P(a, r, .05), P(b, r, .05), P(b, r, .2), P(a, r, .2)); geo([...P(0, 0, .05), ...P(a, r, .05), ...P(b, r, .05)], [uv('sora', .5, .5), uv('sora', .5 + Math.cos(a) * .48, .5 + Math.sin(a) * .48), uv('sora', .5 + Math.cos(b) * .48, .5 + Math.sin(b) * .48)].flat(), E); }
    block(f, 2.32, 4.6, 16.02, 16.12, .05, .5, M.kuro); for (const x of [2.45, 4.35]) block(f, x, x + .08, 15.75, 16.02, .05, .4, M.kuro);
    block(f, .16, .82, 14.2, 16.18, .08, .18, M.kuro); e(f, 'naraya', .18, .80, 14.24, 16.14, .186);
    // 山本館の側：灰色の壁の出っぱりに、背の高い2枚のガラス窓が2段
    const a = 2.55, b = s.L - .27; block(s, a, b, 10.95, 16.5, 0, .3, M.hai); block(s, b, s.L, 5, 16.5, 0, .14, M.kuro); for (const [p, q, y0, y1, m] of [[3.17, 5.08, 14.42, 16.36, 4.2], [3.05, 5.06, 11.36, 13.26, 4.4]]) { block(s, p - .08, q + .08, y0 - .08, y1 + .08, .28, .31, M.kuro); e(s, 'nara', p, m - .04, y0, y1, .325); e(s, 'nara', m + .04, q, y0, y1, .325); block(s, m - .05, m + .05, y0, y1, .3, .36, M.kuro); block(s, p - .08, q + .08, y0 - .1, y0, .3, .38, M.kuro); }
    block(s, 0, b, 5, 10.95, 0, .04, M.hai); block(s, 2.6, 5.0, 9.45, 10.7, .04, .06, M.ana); block(s, 2.6, 5.0, 10.02, 10.08, .04, .12, M.hai); block(s, 2.2, b, 9.2, 9.36, .04, .22, M.hai); block(s, 2.2, b, 5, 9.0, .04, .06, M.ana);
  }
  return { yamamoto, tou, nara, M };
}
