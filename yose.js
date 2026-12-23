// v60（軽くする、見た目は同じ）。?v60=old で前の描き方
// 1) yoseru：仕上げの計算が同じで、色・ざらつき・金属らしさだけが違う材質を、値を頂点に持たせて1つにまとめる（描く回数を減らす）。90m四方ごとに分け、画面の外の分は描かない
// 2) sakuin：同じ点を何度も持っている形を、点の番号で使い回す形に直す（点の計算と記憶を減らす。形・向き・絵の位置・色は1ビットも変えない）
import * as THREE from 'three';
const P = THREE.Material.prototype, M0 = THREE.Mesh.prototype, W = 90, YURU = new Set(['town', 'townP', 'ichiiY', 'ki']);   // YURU＝材質ごとに違う値を中に持たない事を、プログラムを読んで確かめた物
const E = ['map', 'normalMap'], NG = ['emissiveMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'lightMap', 'bumpMap', 'displacementMap', 'envMap'];
function kagi(o, tatemono, nozoku) {
  const m = o.material, g = o.geometry, a = g.attributes; if (m.type !== 'MeshStandardMaterial' || m.transparent || m.alphaTest || m.alphaHash || m.flatShading || m.wireframe || m.opacity !== 1 || m.emissive.getHex() || m.userData.noMatome || NG.some(k => m[k])) return null;
  if (g.index || g.groups.length || Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity || !a.position || a.normal?.itemSize !== 3 || a.uv?.itemSize !== 2 || Object.keys(a).length !== (m.vertexColors ? 4 : 3) || m.vertexColors && a.color?.itemSize !== 3) return null;
  for (const k in a) if (!(a[k].array instanceof Float32Array) || a[k].isInterleavedBufferAttribute) return null;
  const f0 = m.onBeforeCompile === P.onBeforeCompile, k0 = m.customProgramCacheKey === P.customProgramCacheKey, k = k0 ? '' : m.customProgramCacheKey(); if (!(f0 && k0) && !YURU.has(k)) return null;
  return [k, ...E.map(e => m[e]?.uuid), m.normalMap ? m.normalScale.toArray() : '', m.side, m.shadowSide, m.roughness >= .3, tatemono.has(m), nozoku.has(m), m.depthTest, m.depthWrite, m.colorWrite, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.fog, m.toneMapped, m.dithering, JSON.stringify(m.userData), o.castShadow, o.receiveShadow, o.renderOrder].join('~');
}
export function yoseru(scene, tatemono, nozoku) {
  const G = new Map(), soto = new Set(Object.values(scene.userData)); let mae = 0, ato = 0; scene.updateMatrixWorld();
  for (const o of scene.children) { if (Object.getPrototypeOf(o) !== M0 || o.name || o.children.length || !o.visible || Object.keys(o.userData).length || Array.isArray(o.material) || !o.geometry.attributes || soto.has(o) || o.customDepthMaterial || o.onBeforeRender !== M0.onBeforeRender || o.layers.mask !== 1) continue;
    const e = o.matrix.elements; if (e.some((v, i) => v !== (i % 5 ? 0 : 1))) continue; const k = kagi(o, tatemono, nozoku); if (!k) continue; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, c = Math.floor(((b.min.x + b.max.x) / 2 + 10) / W) * 100 + Math.floor(((b.min.z + b.max.z) / 2 + 10) / W);
    let q = G.get(k); if (!q) G.set(k, q = new Map()); if (!q.has(c)) q.set(c, []); q.get(c).push(o); }
  for (const q of G.values()) { const all = [...q.values()].flat(), ms = new Set(all.map(o => o.material)); if (all.length === q.size) continue;
    const m0 = all[0].material, m = m0.clone(), f = m0.onBeforeCompile, ck = m0.customProgramCacheKey === P.customProgramCacheKey ? 'std' : m0.customProgramCacheKey(), rm = new Set([...ms].map(x => x.roughness + '/' + x.metalness)).size > 1; m.color.set('#fff'); m.vertexColors = true; m.roughness = Math.max(...[...ms].map(x => x.roughness));
    if (rm) { m.onBeforeCompile = (h, r) => { f.call(m, h, r); h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=aRM;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;'); }; m.customProgramCacheKey = () => ck + '|yose'; }
    else { m.roughness = m0.roughness; m.metalness = m0.metalness; m.onBeforeCompile = f; m.customProgramCacheKey = m0.customProgramCacheKey; }
    if (tatemono.has(m0)) tatemono.add(m); if (nozoku.has(m0)) nozoku.add(m);
    for (const L of q.values()) { const N = L.reduce((s, o) => s + o.geometry.attributes.position.count, 0), g = new THREE.BufferGeometry(), A = { position: new Float32Array(N * 3), normal: new Float32Array(N * 3), uv: new Float32Array(N * 2), color: new Float32Array(N * 3) }, R = rm && new Float32Array(N * 2); let i = 0;
      for (const o of L) { const a = o.geometry.attributes, n = a.position.count, t = o.material, c = [t.color.r, t.color.g, t.color.b]; A.position.set(a.position.array.subarray(0, n * 3), i * 3); A.normal.set(a.normal.array.subarray(0, n * 3), i * 3); A.uv.set(a.uv.array.subarray(0, n * 2), i * 2); for (let j = 0; j < n * 3; j++) A.color[i * 3 + j] = c[j % 3] * (t.vertexColors ? a.color.array[j] : 1); if (rm) for (let j = 0; j < n; j++) { R[(i + j) * 2] = t.roughness; R[(i + j) * 2 + 1] = t.metalness; } i += n; }
      for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.BufferAttribute(A[k], s)); if (rm) g.setAttribute('aRM', new THREE.BufferAttribute(R, 2));
      const o = new THREE.Mesh(g, m); o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; o.renderOrder = L[0].renderOrder; for (const p of L) { scene.remove(p); p.geometry.dispose(); } scene.add(o); mae += L.length; ato++; } }
  return [mae, ato];
}
export function sakuin(scene) {
  const done = new Set(); let mae = 0, ato = 0;
  scene.traverse(o => { const g = o.geometry; if (!o.isMesh || !g || done.has(g)) return; done.add(g); if (![o.material].flat().every(m => m.isMeshStandardMaterial) || g.index || g.isInstancedBufferGeometry || g.groups.length || Object.keys(g.morphAttributes).length || g.drawRange.count !== Infinity) return;
    const ks = Object.keys(g.attributes), at = ks.map(k => g.attributes[k]), N = at[0].count; if (N < 600 || at.some(a => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.count !== N || a.usage !== THREE.StaticDrawUsage || a.itemSize * a.array.BYTES_PER_ELEMENT % 4 || a.array.byteOffset % 4)) return;
    const st = at.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength >> 2)), bs = at.map(a => a.itemSize * a.array.BYTES_PER_ELEMENT >> 2), A = at.length; let H = 1; while (H < N * 2) H <<= 1; const tab = new Int32Array(H).fill(-1), ix = new Uint32Array(N), kp = new Uint32Array(N); let n = 0;
    for (let i = 0; i < N; i++) { let h = 0x811c9dc5; for (let a = 0; a < A; a++) { const s = st[a], b = bs[a], p = i * b; for (let j = 0; j < b; j++) { h = Math.imul(h ^ s[p + j], 0x9e3779b1); h ^= h >>> 15; } } let q = h & (H - 1);
      for (;;) { const e = tab[q]; if (e < 0) { tab[q] = n; kp[n] = i; ix[i] = n++; break; } const m = kp[e]; let eq = true; for (let a = 0; a < A && eq; a++) { const s = st[a], b = bs[a], p = i * b, r = m * b; for (let j = 0; j < b; j++) if (s[p + j] !== s[r + j]) { eq = false; break; } } if (eq) { ix[i] = e; break; } q = (q + 1) & (H - 1); } }
    if (n > N * .9) return; mae += N; ato += n; at.forEach((a, k) => { const s = a.itemSize, B = new a.array.constructor(n * s); for (let i = 0; i < n; i++) for (let j = 0, p = kp[i] * s; j < s; j++) B[i * s + j] = a.array[p + j]; const na = new THREE.BufferAttribute(B, s, a.normalized); na.gpuType = a.gpuType; g.setAttribute(ks[k], na); }); g.setIndex(new THREE.BufferAttribute(n < 65535 ? new Uint16Array(ix) : ix, 1)); g.userData.sakuin = true; });   // 印は chikaku.js（近づいた店の前の絵をつぶす所）が見る
  return [mae, ato];
}
