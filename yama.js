// 山びこ温泉まんじゅう（黒い建物の右隣）。寸法はストリートビュー（Google、2026年10月）の3地点から割り出した
// 正面・瓦・側面は、実物の画像を正面から見た形に直した絵を貼る（tools/make_yama.py）
// 推定：正面の壁より奥の建物、右の側面、3枚目の戸、右半分の瓦と格子（左半分のくり返し）
import * as THREE from 'three';
import { hotelKit, TOKI, TOKI_U } from './hotel.js';
import { yamaMise } from './misesaki2.js';
// 昼は絵の色をそのまま画面に出す（仕上げの明るさ調整で元の色に戻るよう、逆向きに計算しておく）。夜は街明かりだけを受け、e の分だけ光る
export const photoMat = (U, wallM) => (map, e) => { const m = new THREE.MeshStandardMaterial({ map, roughness: .85, side: THREE.DoubleSide }); if (e) { m.emissiveMap = map; m.emissive.set(...e); m.emissiveIntensity = 0; m.userData.town = 1; wallM.push(m); }
    m.onBeforeCompile = h => { Object.assign(h.uniforms, TOKI_U(U)); h.uniforms.uNt = U.night; h.fragmentShader = TOKI + `uniform float uNt; vec3 yaLight(vec3 c){ vec3 y=min(c,vec3(.945)), a=2.51-2.43*y, b=.03-.59*y; return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.22; }\n` + h.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( .050, .040, .034 ) * uNt;').replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, yaLight( pow( toki( pow( diffuseColor.rgb, vec3( .4545 ) ), normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ) ), vec3( 2.2 ) ) ), 1. - uNt );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'yama'; return m; };
export function buildYama({ frame, block, put, prism, U, wallM, K: KG }) {
  const { nightWall, push } = hotelKit({ block, put, U, photo: null }), ld = new THREE.TextureLoader(), tx = n => { const t = ld.load('./assets/yama/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  const P = photoMat(U, wallM);
  const tF = tx('front'), front = (m => { m.color.setRGB(1.05, .90, .83); return m; })(P(tF)), sign = P(tF, [.3, .27, .22]), tile = P(tx('kawara')), side = P(tx('side')), C = (color, roughness = .85) => nightWall(new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }));
  const wood = C('#2a2528'), ochre = C('#b8935f'), roof = C('#55565a'), stone = C('#77777a', .9);
  const f = frame([-24.959, 8.152], [-23.963, 3.811]), xz = (s, d) => { const p = f.p(s, 0, d); return [p[0], p[2]]; }, U4 = [[0, 0], [1, 0], [1, 1], [0, 1]], TOP = 14.95, D = -.74;
  const uf = (s, y) => [(s + .3) / 5.3, (y - 5.205) / 9.945], F = (m, Q) => push(f, m, Q, Q.map(q => uf(q[0], q[1]))), R = (m, s0, s1, y0, y1, d0, d1 = d0) => F(m, [[s0, y0, d0], [s1, y0, d0], [s1, y1, d1], [s0, y1, d1]]), S = (s, d0, d1, y0, y1, m = side) => push(f, m, [[s, y0, d0], [s, y0, d1], [s, y1, d1], [s, y1, d0]], [[d0, y0], [d1, y0], [d1, y1], [d0, y1]].map(([d, y]) => [(d + .9) / .9, (y - 5.205) / 9.945]));
  // ---- 正面と側面 ----
  R(front, 0, 4.46, 7.56, TOP, 0); S(0, D, 0, 5.3, TOP); S(4.46, D, 0, 5.3, TOP);
  push(f, ochre, [[0, 7.6, D], [4.46, 7.6, D], [4.46, TOP, D], [0, TOP, D]], U4); push(f, roof, [[0, TOP, D], [4.46, TOP, D], [4.46, TOP, 0], [0, TOP, 0]], U4);
  // 右側面の縦の看板と、奥の白い板張りの棟（CC0写真 1130-10 から計算。左側面と奥行きは推定）
  { const t2 = tx('side2'), s2 = P(t2), q = [[4.475, 8.6, .02], [4.475, 8.6, D + .02], [4.475, TOP, D + .02], [4.475, TOP, .02]]; push(f, s2, q, [[0, 0], [1, 0], [1, 1.058], [0, 1.058]].map(([u, v]) => [u, Math.min(v, 1)]));
    const sid = C('#d6d5cd'), gap = C('#a9a89f'), edge = C('#3a2f2b'); prism([xz(.05, D), xz(4.44, D), xz(4.44, -11.9), xz(.05, -11.9)], 7.6, 14.3, sid, roof); prism([xz(.05, -2.72), xz(4.44, -2.72), xz(4.44, -11.9), xz(.05, -11.9)], 4.6, 7.6, sid, roof); for (const s of [.05, 4.40]) block(f, s, s + .04, 4.6, 7.6, -2.75, D, sid); prism([xz(1.2, -5.4), xz(4.40, -5.4), xz(4.40, -11.6), xz(1.2, -11.6)], 14.3, 15.2, sid, roof); prism([xz(1.2, -3.3), xz(4.2, -3.3), xz(4.2, -5.4), xz(1.2, -5.4)], 14.3, 15.15, C('#77736c'), roof);
    for (let y = 8.5; y < 14.2; y += .3) block(f, 4.43, 4.452, y, y + .018, -11.9, D, gap); for (const y of [14.55, 14.85]) block(f, 4.39, 4.412, y, y + .018, -11.6, -5.4, gap); block(f, 4.2, 4.62, 14.3, 14.42, -8.8, D, edge); block(f, 1, 4.52, 15.2, 15.3, -11.7, -5.3, edge); block(f, 4.4, 4.5, 4.6, 14.3, -11.95, -11.85, edge); }
  // 上の横木の両端、黒い看板（下が少し手前に出る）、照明の付いた横木
  for (const [a, b] of [[-.13, .02], [4.44, 4.58]]) block(f, a, b, 14.62, 14.99, -.12, .1, wood);
  R(sign, .3, 4.12, 10.88, 11.66, .17, .06); for (const s of [.3, 4.12]) push(f, wood, [[s, 10.88, 0], [s, 10.88, .17], [s, 11.66, .06], [s, 11.66, 0]], U4); push(f, wood, [[.3, 11.66, 0], [4.12, 11.66, 0], [4.12, 11.66, .06], [.3, 11.66, .06]], U4);
  block(f, -.11, 4.57, 10.6, 10.84, -.02, .1, wood); R(front, -.11, 4.57, 10.6, 10.84, .104);
  // ---- 瓦の庇：台形の1枚。左右の端と下は板でふさぐ ----
  const K = [[-.06, 7.86, .37], [4.5, 7.86, .37], [3.98, 9.12, .1], [.38, 9.12, .1]]; push(f, tile, K, K.map(([s, y]) => [(s + .3) / 5.3, (y - 7.84) / 1.29]));
  block(f, .38, 3.98, 9.1, 9.2, 0, .1, wood); push(f, wood, [[-.06, 7.84, 0], [4.5, 7.84, 0], [4.5, 7.84, .37], [-.06, 7.84, .37]], U4); for (const i of [0, 1]) { const a = K[i], b = K[3 - i]; push(f, wood, [[a[0], a[1], 0], a, b, [b[0], b[1], 0]], U4); } block(f, -.06, 4.5, 7.82, 7.88, .3, .368, wood);
  // ---- 1階：灯の並ぶ幕板、踏み石、右に立てかけた竹のすだれ。戸・のれん・灯・店の中は misesaki2.js ----
  block(f, 0, 4.46, 7.54, 7.84, -.02, .14, wood); yamaMise(f, { put, U, wallM, K: KG });
  block(f, -.02, 4.48, 4.9, 5.5, -.1, .26, stone);
  R(front, 4.54, 4.96, 5.42, 7.78, .1, -.04); push(f, wood, [[4.54, 5.42, .07], [4.96, 5.42, .07], [4.96, 7.78, -.07], [4.54, 7.78, -.07]], U4);
}
