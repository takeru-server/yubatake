// ホテル一井（客室棟・洋風の低い建物）と、1階の売店・カフェの中。形は tools/make_ichiikan.py → assets/ichiikan/・assets/ichiimise/（スマホ用は名前の後ろに _s）、読み方は御座之湯（goza.js）と同じ
// ?ichii=old で前の形（ichii.js と ichiba.js の buildMise）に戻る。店先は2026年10月のストリートビューの姿（自動販売機・傘・日よけは無い）
// 描く回数：建物1回、店2回、窓ガラス1回（前から同じ材質）、店のガラス・網の模様・枠・貼り物・敷物で5回。寸法と、確認できた事・推定の区別は 一井_実物メモ.md
import * as THREE from 'three';
import { yomu } from './goza.js';
import { hotelKit } from './hotel.js'; import { V189 } from './sanpo.js'; import { V197, MISE197 } from './taki197.js';
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const ICHIIKAN = Q.get('ichii') !== 'old';
const DY = .35, KEN = [41.66, 36.62, 31.58, 26.54, 21.5, 16.46, 11.42, 6.38], WC = [4.32, 9.03, 14.6, 19.25, 24.74, 29.46], YY = 6.78, YT = 8.95;   // make_ichiikan.py と同じ値。変えるときは両方直す
export async function buildIchiikan({ frame, block, put, U, scene, plain }) {
  const na = window.KARUI ? '_s' : '', F = frame([33.547, -51.34], [33.02, -17.18]), p = frame([29.77, -51.43], [29.1, -7.19]), q = frame([29.1, -7.19], [59.9, -9.5]);
  await Promise.all(['ichiikan', 'ichiimise'].map(n => yomu({ scene, U, na: n + na })));
  // 窓ガラス：奥のカーテンが見る角度でずれる今の材質を、新しい窓の位置に置く。夜に灯る窓の割合は推定
  const { pane, rnd } = hotelKit({ block, put, U }), g = (f, a, b, y0, y1, d, id, on) => pane(f, a, b, y0 + DY, y1 + DY, d, id, on);
  for (const c of WC) for (let r = 0; r < 5; r++) { const y = 31.41 - 2.87 * r; g(F, c, c + 3.09, y - 1.57, y, -.19, [0, 0, 1, 2, 1, 0, 3][rnd() * 7 | 0], rnd() < .42); }
  for (const [a, b] of [[13.3, 18], [19.05, 23.13], [24.14, 28.32], [29.3, 33.9]]) g(F, a, b, 15.5, 16.93, .02, 3, rnd() < .7);   // こげ茶の枠の帯窓
  for (const c of [...KEN.slice(1), 1.96]) { const w = c < 2 ? 1.36 : 1.89; g(p, c - w, c + w, 10.67, 12.42, -.29, 3, false); }   // 正面2階：夜に灯るのは右端の1間だけ（夜の写真 1128-16 で、右から3間を確認。その左は推定）。右端は部屋の中まで作り、下の透明なガラスを置く
  for (let i = 0; i < 6; i++) g(q, .8 + 5.04 * i, 4.5 + 5.04 * i, 10.67, 12.42, -.297, 3, i < 2);
  // 店の黒い枠のガラス。下の約1.25mは、白い小さなひし形をつないだ網の模様（ストリートビュー2026年10月で確認。入口の自動ドアには無い）
  { const y1 = YT + DY, G = -1.75, waku = plain('#17181a', .4), gl = new THREE.MeshStandardMaterial({ color: '#0c1114', transparent: true, opacity: .20, roughness: .06, metalness: 0, envMapIntensity: 2, depthWrite: false }), cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const t = cv(128, 64, k => { k.strokeStyle = 'rgba(214,224,220,.92)'; k.lineWidth = 6; for (const [x, y] of [[32, 32], [96, 32], [0, 0], [64, 0], [128, 0], [0, 64], [64, 64], [128, 64]]) { k.beginPath(); k.moveTo(x - 25, y); k.lineTo(x, y - 12); k.lineTo(x + 25, y); k.lineTo(x, y + 12); k.closePath(); k.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // ガラスの貼り物：左上＝「酒」、右上＝赤い丸に白い花、左下＝自動ドアの三角、右下＝黄緑と白の貼り紙（字は読めないので線だけ）
    const hari = cv(512, 512, k => { k.fillStyle = '#f2f2ee'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 210px "Hiragino Mincho ProN","Yu Mincho",serif'; k.fillText('酒', 128, 132); k.fillStyle = '#b8282c'; k.beginPath(); k.arc(384, 128, 118, 0, 7); k.fill(); k.fillStyle = '#f4f0ea'; for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(384 + 54 * Math.cos(i * 1.0472), 128 + 54 * Math.sin(i * 1.0472), 24, 0, 7); k.fill(); }
      k.beginPath(); k.moveTo(128, 290); k.lineTo(208, 420); k.lineTo(48, 420); k.fill(); k.fillRect(48, 440, 160, 34); k.fillStyle = '#a9c43c'; k.fillRect(262, 262, 116, 240); k.fillStyle = '#f4f4f0'; k.fillRect(390, 262, 116, 240); k.fillStyle = 'rgba(40,50,40,.6)'; for (let y = 290; y < 480; y += 26) { k.fillRect(276, y, 60 + y % 27, 7); k.fillRect(404, y, 50 + y % 31, 7); } });
    const ami = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .7 }), har = new THREE.MeshStandardMaterial({ map: hari, transparent: true, alphaTest: .3, depthWrite: false, roughness: .7 }); gl.userData.noShadow = ami.userData.noShadow = har.userData.noShadow = 1;
    const haru = (f, s0, s1, c0, c1, d, [u0, v0, u1, v1]) => { const P = [], T = [], a = [[s0, c0, u0, v0], [s1, c0, u1, v0], [s1, c1, u1, v1], [s0, c1, u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...f.p(a[i][0], a[i][1], d)); T.push(a[i][2], a[i][3]); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); h.computeVertexNormals(); put(h, har); }, SAKE = [0, .5, .5, 1], HANA = [.5, .5, 1, 1], SAN = [0, 0, .5, .5], KAMI = [.5, 0, 1, .5];
    const men = (m, a, b, c0, c1, d, u) => { const v = [[a, c0], [b, c0], [b, c1], [a, c1]], P = [], T = []; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p.p(v[i][0], v[i][1], d)); T.push(u ? v[i][0] / .2 : +(i % 3 > 0), u ? (v[i][1] - c0) / .1 : +(i > 1)); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); h.computeVertexNormals(); put(h, m); };
    men(gl, KEN[0] - 1.89, KEN[0] + 1.89, 10.67 + DY, 12.42 + DY, -.27);
    // 1階の6間（右から）：酒の売り場・土産・入口・土産・カフェ・カフェの入口。戸の割りはストリートビュー2026年10月。横の位置は±0.3mほどの見込み。5〜6間目の割りは推定
    for (const [i, c0] of KEN.slice(0, 6).entries()) { const y0 = YY + DY + (i > 3 ? .15 : 0), a = c0 - 1.89, b = c0 + 1.89, W = b - a, iri = i === 2 || i === 5, sen = (s, w = .028) => block(p, s - w, s + w, y0, y1, G - .03, G + .03, waku), yoko = (c, d) => block(p, a, b, c, d, G - .035, G + .035, waku), C = [0, ...[[.386], [.43, .88], [.22, .85], [.24, .72], [.34, .67], [.28, .74]][i], 1].map(t => a + W * t);
      yoko(y1 - .07, y1); yoko(y0, y0 + .04); C.forEach((s, j) => sen(j === 0 ? s + .028 : j === C.length - 1 ? s - .028 : s));
      for (let j = 0; j + 1 < C.length; j++) { men(gl, C[j], C[j + 1], y0, y1, G); if (!(iri && j === 1)) men(ami, C[j] + .03, C[j + 1] - .03, y0 + .05, 8.2, G + .006, 1); }
      if (iri) { const m = (C[1] + C[2]) / 2; block(p, C[1], C[2], y1 - .22, y1 - .07, G - .05, G + .05, waku); sen(m, .035); if (i === 2) for (const x of [m - .32, m + .32]) haru(p, x - .07, x + .07, y0 + 1.12, y0 + 1.26, G + .012, SAN); }
      if (i === 2) { haru(p, C[0] + .12, C[1] - .12, y0 + 1.30, y0 + 1.80, G + .012, KAMI); block(p, C[1] + .3, C[2] - .3, y0 + .012, y0 + .03, G + .15, G + 1.15, plain('#a89a80', .95)); }   // 貼り紙と、薄い茶の敷物
      if (i === 0) { haru(p, b - .62, b - .14, y0 + 1.42, y0 + 1.90, G + .012, SAKE); haru(p, a + .30, a + .80, y0 + 1.40, y0 + 1.90, G + .012, HANA); } }
    haru(q, 1.0, 1.45, 8.45, 8.90, .035, SAKE); }   // 右の面の、角の近くの「酒」
  // 焼いた形の材質の手直し
  const kaeru = (n, k, F2) => { const o = scene.getObjectByName(`${n}${na}_${k}`); if (!o) return; const m = o.material, f = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.roughness = .9; m.shadowSide = THREE.DoubleSide;
    m.onBeforeCompile = (s, r) => { f.call(m, s, r); F2((a, b) => { if (!s.fragmentShader.includes(a)) console.warn('ichiikan.js：書き足す場所が見つからない', a); s.fragmentShader = s.fragmentShader.replace(a, () => b); }); }; m.customProgramCacheKey = () => (k === 'ki' ? k0 : `${n}${na}_mono`) + (n === 'ichiimise' ? 'M' : ''); m.needsUpdate = true; };
  const onaji = kae => { kae('vMapUv-vec2(0.,.2142857)', 'vMapUv'); };   // 夜に光る所：goza.js は絵の別の場所から色を取る。ここでは同じ場所の色を使う
  kaeru('ichiikan', 'mono', kae => { onaji(kae); kae('#include <map_fragment>', 'diffuseColor*=texture2D(map,vMapUv,.6);');   // 遠くの縦みぞのちらつきを減らす
    if (V189) kae('#include <color_fragment>', `#include <color_fragment>
      if(vNy>.9){ vec3 q=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; if(q.y<7.7&&q.x>25.&&q.x<34.&&q.z>-52.&&q.z<-7.){ vec2 u=q.zx/vec2(.9,.6), i=floor(u), f=.5-abs(fract(u)-.5), w=fwidth(u)+1e-4, g=smoothstep(vec2(0.),w+vec2(.004,.006),f-vec2(.006,.009)); float h=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5);
        diffuseColor.rgb=mix(vec3(.062,.066,.074),vec3(.092,.098,.108),h)*mix(vec3(1.75,1.35,.95),vec3(1.),gN)*mix(.35,1.,g.x*g.y); } }`);   // 昼の日陰は空の青が乗って紺色に見えるので、昼だけ青を抜く（強さは推定）   // v189：店の前の床は模様の無い真っ黒な面に見えたので、角の歩道（town.js の nishi186）と同じ黒い石の板の色と目地にする（黒い石の板はストリートビューで確認。板の大きさは推定）
    kae('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN*diffuseColor.rgb*vec3(.050,.040,.034);'); });   // 夜の壁：ほかの建物と同じ弱い街明かり（一井だけの灯りがあるかは未確認）
  // 店の中は、昼も灯りが点いている（写真 1130-02 で、昼に電球色の点の灯りが見える）。昼の強さは推定
  // v74：カフェ（z=-27.5 より南）だけ昼の灯りを強くする。写真に中は写らないので、強さは「外から机といすが分かる」ことで決めた推定
  const V74 = Q.get('v74') !== 'old', CAFE = V74 ? '((vec4(-vViewPosition,0.)*viewMatrix).z+cameraPosition.z<-27.5?.85:.36)' : '.36';
  const hiru = kae => { kae('totalEmissiveRadiance+=gN*yo*', `totalEmissiveRadiance+=max(gN,${CAFE})*yo*`); };
  kaeru('ichiimise', 'mono', kae => { hiru(kae); if (V197) kae('#include <color_fragment>', '#include <color_fragment>\n' + MISE197); kae('1.35*vec3(1.,.80,.56)', '1.35*vec3(1.,.95,.84)');   // 店の灯りは白い（夜の写真 1128-16）
    kae('totalEmissiveRadiance+=gN*vG.x', `totalEmissiveRadiance+=max(gN,${CAFE.replace('.36', '.45')})*vG.x`); onaji(kae); }); kaeru('ichiimise', 'ki', hiru);
}
