// 自分で描いた看板・店内・旗の絵（assets/town/kanban.jpg、描き方は tools/make_kanban.js）を貼る物をまとめた。写真は使っていない
// セブン-イレブンの正面、閉業した「湯畑横丁 銀の鈴」（?mukashi=0 で消える）、手洗乃湯3か所、平の家の旗
import * as THREE from 'three';
export const KB = { juwari: [0, 0, 640, 280], gin: [0, 290, 560, 230], mado: [0, 530, 640, 420], tenpura: [650, 0, 740, 380], iriguchi: [650, 390, 540, 560], eigyo: [1400, 0, 180, 560], menu: [1590, 0, 260, 620], chochin: [1860, 0, 188, 188], tate1: [1860, 198, 90, 420], tate2: [1955, 198, 90, 420],
  obi7: [1200, 630, 848, 90], kan7: [1200, 730, 640, 130], kaku7: [1850, 730, 198, 200], maku7: [1200, 870, 640, 60], nai7: [0, 960, 1000, 420], to7: [1010, 960, 380, 420], tearai: [1400, 940, 190, 460], siraki: [1486, 1322, 96, 72], tile: [1600, 940, 256, 256], ita: [1600, 1200, 256, 256],
  hata1: [1866, 940, 140, 540], hata2: [0, 1490, 150, 540], nihachi: [160, 1490, 160, 540], noren: [330, 1490, 700, 250], hata3: [1040, 1490, 110, 420] };
const F32 = THREE.Float32BufferAttribute, KARUI = typeof window !== 'undefined' && window.KARUI;
const V116 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v116') !== 'old';
let mL, mD, mN, mC;   // mC=ちょうちん（夜、内側から明るく光る）
//   // mL=夜に光る、mD=光らない、mN=ガラスの奥の店内（昼は暗め、夜は明るい）
export const uvK = (k, u, v) => { const [x, y, w, h] = KB[k], e = 2; return [(x + e + u * (w - 2 * e)) / 2048, 1 - (y + e + (1 - v) * (h - 2 * e)) / 2048]; };
export function kanbanMat(U) {
  if (mL) return { mL, mD, mN, mC }; const t = new THREE.TextureLoader().load('./assets/town/kanban.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = KARUI ? 4 : 8;
  const mk = (k, day, dif = 1) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: .75, side: THREE.DoubleSide }); m.onBeforeCompile = h => { h.uniforms.uNt = U.night; h.fragmentShader = 'uniform float uNt;\n' + h.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(${day.toFixed(3)}),${k},uNt); diffuseColor.rgb *= ${dif.toFixed(2)};`); }; m.customProgramCacheKey = () => 'kanban' + k; return m; };
  mC = mk('vec3(3.0,2.25,1.45)', .16); mL = mk('vec3(1.05,.92,.72)', .10); mD = mk('vec3(.060,.050,.042)', 0); mN = mk('vec3(.80,.72,.58)', .10, .42); mN.roughness = .25; return { mL, mD, mN, mC }; }
// 面の部品：f=town.js の frame（s=横, y=高さ, d=手前）
export function kit({ put, U }) { const M = kanbanMat(U);
  const quad = (P, UV, m) => { const g = new THREE.BufferGeometry(), i = [0, 1, 2, 0, 2, 3]; g.setAttribute('position', new F32(i.flatMap(j => P[j]), 3)); g.setAttribute('uv', new F32(i.flatMap(j => UV[j]), 2)); g.computeVertexNormals(); put(g, m); };
  const e = (f, k, s0, s1, y0, y1, d, lit) => quad([f.p(s0, y0, d), f.p(s1, y0, d), f.p(s1, y1, d), f.p(s0, y1, d)], [uvK(k, 0, 0), uvK(k, 1, 0), uvK(k, 1, 1), uvK(k, 0, 1)], lit === 2 ? M.mN : lit ? M.mL : M.mD);
  // 旗：上から下へ、少し膨らませた布。裏は字が裏返る（布なので）
  const hata = (f, k, s0, s1, y0, y1, d, { nage = 0, nami = .05, n = 6 } = {}) => { for (let i = 0; i < n; i++) { const q = v => { const a = Math.sin(v * 5.2 + s0) * nami * (1 - v), b = nage * (1 - v); return [f.p(s0 + b, y0 + (y1 - y0) * v, d + a), f.p(s1 + b, y0 + (y1 - y0) * v, d - a * .7)]; }, v0 = i / n, v1 = (i + 1) / n, [A, B] = q(v0), [D, C] = q(v1); quad([A, B, C, D], [uvK(k, 0, v0), uvK(k, 1, v0), uvK(k, 1, v1), uvK(k, 0, v1)], M.mD); } };
  const kutsu = (g, k, m) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...uvK(k, u.getX(i), u.getY(i))); return [g, m]; };   // 部品の絵の位置を、まとめた絵の中へ移す
  return { quad, e, hata, kutsu, uvK, ...M }; }

// セブン-イレブンの正面は seven.js

// ---- 湯畑横丁 銀の鈴 ---- 閉業した店。ユーザーの希望で、店があったころの姿を入れた（ほかの建物は2025〜26年）。形は夜の写真1枚から。入口を湯畑側の面(k0)、大きな窓を南の面(k1)とみたのは、屋根の形と3つの面の並びからの推定
export function buildGin({ k0, k1, k2, Y, put, block, plain, C, U, scene, dy }) { const { e, kutsu, mL, mD, quad } = kit({ put, U }), hikari = [], kuro = plain('#1b1c1e', .7), ki = plain('#7d5630'), wd = plain('#a87842'), kawara = plain('#33363a', .6), L = k0.L, K = k1.L;
  const chochin = (f, s, y, d, r = .17) => { const g = new THREE.SphereGeometry(r, 14, 9).toNonIndexed(); g.scale(1, 1.08, 1); g.rotateY(f.ry); g.translate(...f.p(s, y, d)); put(...kutsu(g, 'chochin', mC)); hikari.push(...f.p(s, y + dy, d + .06)); block(f, s - .05, s + .05, y + r, y + r + .05, d - .05, d + .05, kuro); };
  // 入口の面：左に入口、右に立て看板
  block(k0, .012, L - .012, Y, 7.5, -.06, .02, kuro); e(k0, 'iriguchi', .95, 3.1, Y + .02, 7.5, .03, 2); block(k0, .88, .96, Y, 7.52, .02, .1, kuro); block(k0, 3.09, 3.17, Y, 7.52, .02, .1, kuro); e(k0, 'eigyo', 3.35, 4.05, Y + .1, 7.62, .12, 0); block(k0, 3.3, 4.1, Y + .06, 7.66, .03, .11, wd);
  const U4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const s of [1.0, 3.35]) { const w = .42; quad([k0.p(s - w, 7.5, .5), k0.p(s, 7.72, .5), k0.p(s, 7.76, .02), k0.p(s - w, 7.54, .02)], U4, kawara); quad([k0.p(s, 7.72, .5), k0.p(s + w, 7.5, .5), k0.p(s + w, 7.54, .02), k0.p(s, 7.76, .02)], U4, kawara); block(k0, s - .04, s + .04, 7.68, 7.8, .02, .53, kawara); block(k0, s - .3, s - .25, 7.44, 7.52, .02, .45, ki); block(k0, s + .25, s + .3, 7.44, 7.52, .02, .45, ki); }
  e(k0, 'gin', 1.15, 3.05, 7.58, 8.3, .1, 1); block(k0, 1.12, 3.08, 7.55, 8.33, .03, .09, ki);
  for (let i = 0; i < 5; i++) chochin(k0, .35 + i * 1.02, 8.17, .52); chochin(k0, .2, 7.3, .3, .15);
  // 大きな窓の面
  block(k1, .012, K - .012, Y, 7.5, .0, .06, kuro); e(k1, 'mado', .3, 2.45, 6.28, 7.42, .07, 2); block(k1, .25, 2.5, Y + .12, 6.28, .06, .16, wd); block(k1, .22, 2.53, 6.24, 6.31, .06, .3, wd); for (const s of [.25, 2.45]) block(k1, s, s + .05, 6.28, 7.45, .06, .14, kuro); e(k1, 'menu', 2.58, 3.12, Y + .22, 7.42, .1, 1); block(k1, 2.55, 3.15, Y + .18, 7.46, .05, .095, wd);
  for (let i = 0; i < 3; i++) chochin(k1, .55 + i * .82, 7.68, .34);
  // 右へ続く面
  for (let i = 0; i < 6; i++) chochin(k2, .3 + i * .72, 7.62, .3, .16);
  // 屋根の上の看板。後ろに支えの棒
  const T = (f, k, s0, s1, y0, y1, d) => { block(f, s0 - .03, s1 + .03, y0 - .03, y1 + .03, d - .1, d - .01, kuro); e(f, k, s0, s1, y0, y1, d, 1); for (const s of [s0 + .2, s1 - .25]) block(f, s, s + .05, y0 - .5, y0, d - .1, d - .05, kuro); };
  T(k0, 'juwari', .7, 3.2, 8.85, 9.95, .12); T(k1, 'tenpura', .15, K - .1, 9.2, 10.74, .5);
  for (let i = 0; i < 4; i++) { const s = .7 + i * 1.25; block(k2, s, s + .06, 8.0, 10.25, -.52, .3, kuro); for (const [o, a, b] of [[-.014, .28, -.5], [.074, -.5, .28]]) quad([k2.p(s + o, 8.05, a), k2.p(s + o, 8.05, b), k2.p(s + o, 10.2, b), k2.p(s + o, 10.2, a)], U4.map(q => uvK(i % 2 ? 'tate2' : 'tate1', ...q)), mD); }
  // ソフトクリームの置物
  // v116：低い塀に刺さってコーンの先が表へ出ていたので、塀の内側（塀から約0.12m）へ移し、白い台に立てた。クリームは渦の筋が下から上へ回る1枚の形。台の形は推定。?v116=old で前の姿
  if (V116) { const or = plain('#c98a35', .6), sh = plain('#efece4', .5), n = 16, mawasu = (L, m, ne = 0) => { const p = [], I = [], [x, , z] = k0.p(1.25, 0, .28); L.forEach(([r, h], j) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = ne ? ((a / (Math.PI * 2) + j / ne) % 1 + 1) % 1 : 0, R = r * (ne ? .80 + .24 * Math.sqrt(Math.sin(q * Math.PI)) : 1); p.push(x + Math.cos(a) * R, Y + h, z + Math.sin(a) * R); if (j) { const b = (j - 1) * n, c = j * n, k = (i + 1) % n; I.push(b + i, c + i, b + k, b + k, c + i, c + k); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(p, 3)); g.setAttribute('uv', new F32(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); put(g.toNonIndexed(), m); };
    mawasu([[.17, 0], [.17, .05], [.10, .09], [.075, .30], [.115, .34], [.09, .36]], sh); mawasu([[.07, .33], [.145, .74], [.17, .75], [.17, .85], [.13, .86]], or);
    const C = [[.155, .85]]; for (let j = 1; j <= 13; j++) { const t = j / 13; C.push([Math.max(.004, .19 * (1 - t) ** .72 * (1 + .25 * t)), .85 + .52 * t]); } mawasu(C, sh, 3.6); }
  else { const [x, , z] = k0.p(.5, 0, .5), st = (a, b, h, y, m) => { const g = new THREE.CylinderGeometry(a, b, h, 14); g.translate(x, y + h / 2, z); put(g, m); }, or = plain('#c98a35', .6), sh = plain('#efece4', .5); st(.17, .12, .5, Y, or); st(.21, .19, .12, Y + .5, or); [[.21, .15], [.185, .14], [.15, .13], [.11, .12], [.06, .13]].reduce((y, [r, h]) => { st(r * .72, r, h, y, sh); return y + h - .015; }, Y + .6); }
  // 夜、店の前の地面に落ちる明かり（光源は増やさず、明るい絵を重ねる）
  const P = [], V = [], q = (f, s, d, u, v) => [...f.p(s, Y + dy + .03, d), u, v]; for (const [f, s0, s1] of [[k0, -.3, L], [k1, 0, K + .2]]) { const Q = [q(f, s0, 0, 0, 0), q(f, s1, 0, 1, 0), q(f, s1, 1.8, 1, 1), q(f, s0, 1.8, 0, 1)]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...Q[i].slice(0, 3)); V.push(...Q[i].slice(3)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uv', new F32(V, 2)); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: { n: U.night }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float n; void main(){ float a=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x)*pow(max(0.,1.-u.y),1.6); gl_FragColor=vec4(vec3(.34,.24,.13)*a*n,1.); }' })); m.renderOrder = 2; scene.add(m);
  // ちょうちんのまわりの光のにじみ（夜だけ。1回の描画にまとめる）
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new F32(hikari, 3)); const hm = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { n: U.night, px: scene.userData.px ?? { value: 900 } }, vertexShader: 'uniform float n,px; varying float nr; void main(){ vec4 e=modelViewMatrix*vec4(position,1.); nr=mix(.35,1.,smoothstep(3.,16.,-e.z)); gl_PointSize=min(px*1.15/-e.z,260.)*step(.01,n); gl_Position=projectionMatrix*e; }', fragmentShader: 'uniform float n; varying float nr; void main(){ float d=length(gl_PointCoord-.5)*2., a=exp(-d*d*4.5)-.011; if(a<=0.) discard; gl_FragColor=vec4(vec3(.52,.34,.17)*a*n*nr,1.); }' })); hm.renderOrder = 3; scene.add(hm); }

// ---- 手洗乃湯 ---- 位置は地図の3点（看板の位置）、形はネットで見た写真を元にした推定。置く場所は石の柵のすぐ外へ寄せた
const V74 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v74') !== 'old';
export const TEARAI = [[13.1, -2.2, 2.95], [-11.65, -10.3, -1.5], [-1.02, 38.5, -.39]];   // x, z, 正面の向き
export function buildTearai({ scene, H, U }) { const M = kanbanMat(U), P = [], N = [], V = [], W = [], T4 = THREE.Matrix4;
  const add = (g, k, mt, A) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mt); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mt); if (A) { A.push(v.x, v.y, v.z); continue; } P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); V.push(...uvK(k, u.getX(i), u.getY(i))); } };
  TEARAI.forEach(([x, z, r], ii) => { const y = H(x, z), B = new T4().makeRotationY(r).setPosition(x, y, z), b = (k, w, h, d, X, Y, Z, A) => add(new THREE.BoxGeometry(w, h, d), k, B.clone().multiply(new T4().makeTranslation(X, Y, Z)), A);
    if (!ii) { b('', 1.32, .004, .92, 0, .86, 0, W); for (const g of [-1, 1]) for (const s of [-.27, .27]) { b('', .07, .006, .20, s, 1.172, g * .30, W); b('', .07, .30, .03, s, 1.02, g * .415, W); b('', .10, .10, .06, s, .91, g * .42, W); } } else if (ii === 1 && V74) {   // 西：湯と木の札。石は ichiba.js（写真 1130-12・1129-03、ストリートビュー 2026年10月）
    b('', 1.16, .004, .36, 0, .855, .12, W); for (const s of [-.21, .21]) b('', .05, .17, .02, s, .92, .10, W); for (const [s, w] of [[-.50, .07], [-.34, .05], [-.10, .06], [.11, .09], [.33, .06], [.50, .05]]) b('', w, .36, .006, s, .975, -.254, W);
    b('tile', .15, 1.30, .15, .92, .55, 0); b('siraki', .035, .62, .16, .985, .84, 0);   // 左の端の、小さい屋根つきの柱
    { const w = .13, r = .05, y1 = 1.46, S = new THREE.Shape(); S.moveTo(-w, -.2); S.lineTo(w, -.2); S.lineTo(w, y1 - r); S.quadraticCurveTo(w, y1, w - r, y1); S.lineTo(r - w, y1); S.quadraticCurveTo(-w, y1, -w, y1 - r); S.lineTo(-w, -.2); const o = new THREE.ExtrudeGeometry(S, { depth: .05, bevelEnabled: false, curveSegments: 3 }), p = o.attributes.position, u = o.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.min(.98, Math.max(.02, p.getX(i) / (2 * w) + .5)), Math.min(.98, Math.max(.02, (p.getY(i) + .2) / 1.66))); add(o, 'siraki', B.clone().multiply(new T4().makeTranslation(-1.2, 0, -.275)));
      for (const [d, a] of [[-.279, Math.PI], [-.221, 0]]) add(new THREE.PlaneGeometry(.245, .60), 'tearai', B.clone().multiply(new T4().makeTranslation(-1.2, 1.09, d)).multiply(new T4().makeRotationY(a))); }   // 角の丸い白木の札。字は細かくて読めず、名前は地図から
    return; } else {   // 一井の向かいの1つは石の台（ichiba.js）
    b('tile', 1.75, .5, 1.0, 0, -.17, 0); b('ita', 1.4, .6, .62, 0, .34, 0); b('tile', 1.6, .05, .82, 0, .66, 0); for (const s of [-1, 1]) { b('tile', 1.6, .13, .09, 0, .74, s * .365); b('tile', .09, .13, .64, s * .755, .74, 0); } b('ita', 1.4, .02, .62, 0, .70, 0);
    b('tile', .3, .5, .3, 0, .93, 0); for (const s of [-1, 1]) { b('ita', .34, .05, .1, s * .3, 1.0, 0); b('ita', .34, .05, .02, s * .3, 1.04, .05); b('ita', .34, .05, .02, s * .3, 1.04, -.05); b('', .035, .32, .085, s * .482, .885, 0, W); b('', .05, .05, .11, s * .488, 1.03, 0, W); b('', .3, .006, .08, s * .32, 1.035, 0, W); } b('', 1.42, .004, .64, 0, .745, 0, W); }
    for (const s of [-.2, .2]) b('ita', .06, 1.8, .06, 1.2 + s, .85, -.1); b('ita', .5, 1.04, .05, 1.2, 1.25, -.1); add(new THREE.PlaneGeometry(.44, 1.0), 'tearai', B.clone().multiply(new T4().makeTranslation(1.2, 1.25, -.06))); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('normal', new F32(N, 3)); g.setAttribute('uv', new F32(V, 2)); const m = new THREE.Mesh(g, M.mD); m.castShadow = m.receiveShadow = true; scene.add(m);
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new F32(W, 3)); const mw = new THREE.Mesh(w, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, tW: U.tW, night: U.night }, vertexShader: 'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; uniform float time,night; uniform sampler2D tW; void main(){ float a=texture2D(tW,vec2((p.x+p.z)*1.7,p.y*.8+time*.9)).r, b=texture2D(tW,p.xz*1.3+time*.05).g; vec3 c=mix(vec3(.30,.40,.38),vec3(.70,.78,.76),smoothstep(.4,.7,a*.6+b*.4)); gl_FragColor=vec4(c*mix(.8,.10,night),.46+.42*smoothstep(.45,.75,a)); }' })); mw.renderOrder = 2; scene.add(mw); }
