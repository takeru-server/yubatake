// 店の中の細かい陳列（ちちや・本多）。Blender で作って光を焼いた形（tools/make_misenaka.py → assets/misenaka/）を、近づいたときだけ読む。?misenaka=old で前の絵（omise.js）のまま
// 1店＝1ファイル（形・絵・光が全部入り）で、名前に中身の番号が付く。どれを読むかは list.json に書いてあるので、古い絵と新しい形が混ざることはない
// 描く回数は1店2回（中身、ガラス）。同じ形の商品は、ファイルには1つだけ入れ、置く場所の表から広げて1つの網にする（1個ずつ描くより回数が少ない）
import * as THREE from 'three';
import { hodoku } from './yomi.js';
import { chikaku, sagasu, shomen } from './chikaku.js';
export const D = './assets/misenaka/', BAN = 1;   // BAN＝読めるファイルの作り方の番号
const KATA = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, f4: Float32Array };
/** ファイルを開く。途中で切れた物・番号の違う物・作り方の違う物は、使わずに失敗にする */
export function hiraku(ab, na) { const v = new DataView(ab); if (ab.byteLength < 12 || v.getUint32(0, false) !== 0x4d534e31) throw new Error('店の中のファイルではない'); const h = v.getUint32(4, true), n = v.getUint32(8, true); if (ab.byteLength !== 12 + h + n) throw new Error('ファイルが途中で切れている');
  const J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 12, h))); if (J.v !== BAN) throw new Error('作り方の番号が違う ' + J.v); if (na && na.split('.')[1] !== J.kumi) throw new Error('組の番号が違う ' + na); return { J, B: hodoku(ab.slice(12 + h), J.tz) }; }
/** ひな形を置く場所の表で広げ、1つの網にする（make_misenaka.py の hiraku と同じ計算） */
export function hirogeru({ J, B }) { const r = k => { const [o, n, t] = J.H[k]; return new KATA[t](B, o, n); }, N = J.nv, P = new Float32Array(N * 3), Nn = new Int8Array(N * 4), UV = new Uint16Array(N * 2), C = new Uint8Array(N * 4), Lu = new Uint16Array(N * 2), A = new Uint8Array(N * 4), I = new (N > 65535 ? Uint32Array : Uint16Array)(J.ni);
  const p = r('p'), n = r('n'), u = r('uv'), c = r('c'), k = r('k'), lu = r('lu'), on = r('on'), ix = r('i'), v = r('v'), ns = p.length / 3; let q = ns, t = ix.length; I.set(ix); UV.set(u); Lu.set(lu);
  for (let i = 0; i < ns; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = J.mn[j] + p[i * 3 + j] * J.sc[j]; Nn[i * 4 + j] = n[i * 3 + j]; C[i * 4 + j] = c[i * 3 + j]; } A[i * 4 + 2] = k[i]; A[i * 4 + 3] = on[i] ? 255 : 0; }
  const pp = r('pp'), pn = r('pn'), pu = r('pu'), pi = r('pi'), it = r('it'), ip = r('ip'), ic = r('ic'), iu = r('iu');
  for (let m = 0; m < it.length; m++) { const [o, nv, io, ni] = J.PR[it[m]], [X, Y, Z, ry, rx, sx, sy, sz] = ip.subarray(m * 8, m * 8 + 8), a = Math.cos(ry), b = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx), u0 = iu[m * 4], v0 = iu[m * 4 + 1], du = iu[m * 4 + 2] - u0, dv = iu[m * 4 + 3] - v0;
    for (let i = 0; i < nv; i++) { const w = q + i, g = (o + i) * 3, x = pp[g] * sx, y = pp[g + 1] * sy, z = pp[g + 2] * sz, y1 = e * y - f * z, z1 = f * y + e * z; P[w * 3] = X + a * x + b * z1; P[w * 3 + 1] = Y + y1; P[w * 3 + 2] = Z - b * x + a * z1;
      const nx = pn[g] / sx, ny = pn[g + 1] / sy, nz = pn[g + 2] / sz, l = 127 / (Math.hypot(nx, ny, nz) || 1), n1 = e * ny - f * nz, n2 = f * ny + e * nz; Nn[w * 4] = Math.round((a * nx + b * n2) * l); Nn[w * 4 + 1] = Math.round(n1 * l); Nn[w * 4 + 2] = Math.round((a * n2 - b * nx) * l);
      UV[w * 2] = Math.round(u0 + pu[(o + i) * 2] / 65535 * du); UV[w * 2 + 1] = Math.round(v0 + pu[(o + i) * 2 + 1] / 65535 * dv); for (let j = 0; j < 3; j++) C[w * 4 + j] = ic[m * 4 + j]; A[w * 4 + 2] = ic[m * 4 + 3]; }
    for (let i = 0; i < ni; i++) I[t++] = pi[io + i] + q; q += nv; }
  if (q !== N || t !== J.ni) throw new Error('点の数が合わない'); for (let i = 0; i < N; i++) { A[i * 4] = v[i * 2]; A[i * 4 + 1] = v[i * 2 + 1]; }
  return { P, N: Nn, UV, C, Lu, A, I, g: r('g') }; }
const eZu = async (B, [o, n]) => { const url = URL.createObjectURL(new Blob([new Uint8Array(B, o, n)], { type: 'image/webp' })); try { const i = new Image(); i.src = url; await i.decode(); return i; } finally { URL.revokeObjectURL(url); } };
// 明るさ：空の光（hi）は昼の空の明るさに掛け、店の灯り（yo）は昼も弱く足す（写真 1128-08 では、昼でも店の中が黄色く光っている）。灯りの強さは推定で、前の絵の明るさに合わせた
const HIRU = .30, YORU = .80;
function zairyo(J, map, tL, U, uF) { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .62 }); m.onBeforeCompile = h => { Object.assign(h.uniforms, { tL: { value: tL }, gN: U.night, uF, uM: { value: new THREE.Vector4(J.hi, J.yo / J.yh, HIRU, YORU) } });
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL; attribute vec4 aV; varying vec2 vL; varying vec4 vV; varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vV=aV; vNy=normal.y;');
    const kae = (a, b) => { if (!h.fragmentShader.includes(a)) console.warn('misenaka.js：書き足す場所が見つからない', a); h.fragmentShader = h.fragmentShader.replace(a, () => b); };
    kae('#include <common>', '#include <common>\nuniform sampler2D tL; uniform float gN,uF; uniform vec4 uM; varying vec2 vL; varying vec4 vV; varying float vNy; vec2 mHY;');
    kae('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uF<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=uF) discard;');
    kae('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=${J.cm.toFixed(1)}; mHY=mix(vV.xy,vec2(texture2D(tL,vec2(vL.x*.5,vL.y)).r,texture2D(tL,vec2(vL.x*.5+.5,vL.y)).r),step(.5,vV.w)); mHY*=mHY*uM.xy;`);
    kae('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(min(mix(mHY.y,sqrt(mHY.y),.4),2.6)*mix(uM.z,uM.w,gN)*vec3(1.,.84,.62)+vV.z*mix(1.3,2.2,gN)*vec3(1.,.86,.62));');
    kae('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float a=min(mix(mHY.x,sqrt(mHY.x),.35)/mix(.64,1.,max(vNy,0.)),1.25); reflectedLight.indirectDiffuse*=a*mix(2.3,1.3,max(vNy,0.))*vec3(1.06,1.,.92); reflectedLight.indirectSpecular*=min(a,1.); }'); };
  m.customProgramCacheKey = () => 'misenaka'; return m; }
/** 1店を組み立てて、見えない状態で画面に置く。描画プログラムと絵の受け渡しは、見せる前に済ませる */
async function kumitate({ scene, camera, renderer, rt, U }, w, fn) { const r = await fetch(D + fn); if (!r.ok) throw new Error(fn + ' ' + r.status); const F = hiraku(await r.arrayBuffer(), fn), { J, B } = F, [e, l] = await Promise.all([eZu(B, J.H.e), eZu(B, J.H.l)]), G = hirogeru(F);
  const map = new THREE.Texture(e), tL = new THREE.Texture(l), uF = { value: 0 }; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; tL.generateMipmaps = false; tL.minFilter = THREE.LinearFilter; map.needsUpdate = tL.needsUpdate = true;
  const g = new THREE.BufferGeometry(), at = (k, a, n, z) => g.setAttribute(k, new THREE.BufferAttribute(a, n, z)); at('position', G.P, 3); at('normal', G.N, 4, true); at('uv', G.UV, 2, true); at('color', G.C, 4, true); at('aL', G.Lu, 2, true); at('aV', G.A, 4, true); g.setIndex(new THREE.BufferAttribute(G.I, 1)); g.computeBoundingSphere();
  for (let i = 3; i < G.C.length; i += 4) G.C[i] = 255;
  const o = new THREE.Group(), m = new THREE.Mesh(g, zairyo(J, map, tL, U, uF)); m.castShadow = m.receiveShadow = true; m.name = 'misenaka_' + J.mise; o.add(m); o.userData.noSora = m.userData.noSora = true; let ga = null;
  if (G.g.length) { const q = new THREE.BufferGeometry(), I = []; for (let i = 0; i < G.g.length / 12; i++) I.push(...[0, 1, 2, 0, 2, 3].map(v => v + i * 4)); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(G.g), 3)); q.setIndex(I); q.computeVertexNormals(); ga = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#0c1114', transparent: true, opacity: .10, roughness: .05, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide })); ga.name = 'misenaka_gara'; ga.renderOrder = 1; o.add(ga); }
  o.matrixAutoUpdate = false; o.matrix.set(J.e[0], 0, -J.e[1], J.o[0], 0, 1, 0, J.o[1], J.e[1], 0, J.e[0], J.o[2], 0, 0, 0, 1); o.visible = false; scene.add(o); o.updateMatrixWorld(true);
  const suteru = () => { scene.remove(o); g.dispose(); m.material.dispose(); ga?.geometry.dispose(); ga?.material.dispose(); map.dispose(); tL.dispose(); };
  try { const mae = await sagasu(scene, w.F, w.kesu, w.nokosu, { nozoku: q => q === m || q === ga }); renderer.initTexture(map); renderer.initTexture(tL); const pl = []; scene.traverse(q => q.isPointLight && pl.push(q)); const mode = pl.map(q => q.visible), junbi = f => { const ima = pl.map(q => q.visible); /* 待つ間に昼夜が変わっていても、今の点き方へ戻す */ pl.forEach((q, i) => q.visible = f ? !mode[i] : mode[i]); const t0 = renderer.getRenderTarget(); renderer.setRenderTarget(rt); o.visible = true; const p = renderer.compileAsync(o, camera, scene); o.visible = false; renderer.setRenderTarget(t0); pl.forEach((q, i) => q.visible = ima[i]); return p; };
    await junbi(false); await junbi(true);   // 今の時間と、昼夜を切り替えたあとの分
    if (ga) ga.visible = false; return { mae: b => { mae.miseru(b); if (U.asa.value) renderer.shadowMap.needsUpdate = true; }, dasu: k => { uF.value = k; o.visible = k > 0; if (ga) ga.visible = k === 1; }, suteru: () => { mae.miseru(true); suteru(); }, kazu: mae.n }; } catch (e) { suteru(); throw e; } }
/** 画面が出たあとに呼ぶ */
export async function misenaka(o) { const r = await fetch(D + 'list.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('list.json ' + r.status); const L = await r.json(), c = chikaku({ camera: o.camera });
  for (const [id, m] of Object.entries(L)) { const fn = m[o.karui ? 's' : 'p'] ?? m.s ?? m.p; if (!fn) continue; const w = { F: { o: m.o, e: m.e }, kesu: m.kesu, nokosu: m.nokosu }; c.toroku({ id, kyori: shomen(w.F, m.box[0], m.box[1]), yomu: () => kumitate(o, w, fn) }); }
  return c.ugokasu(); }
