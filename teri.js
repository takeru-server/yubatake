// 御座之湯の日陰に、日なたから回りこむ光を足す（昼・朝だけ）。?teri=old で足さない見え方に戻る
// assets/goza/teri_h.webp（昼）・teri_a.webp（朝）＝太陽の光が、向かいの白壁や日なたの地面に当たって回りこむ分だけ。作り方は tools/make_teri.py
// 空の光（hi.webp）にも、夜の灯り（yo.webp。壁や地面からの跳ね返りも焼き込み済み）にも入っていない分なので、足しても二重にならない。夜は何も足さない
// 絵は、画面が出たあと、御座之湯が初めて視界に入ってから、今の時間の1枚だけを読む。読めるまでは今までの見え方のまま、1秒かけて足す
import * as THREE from 'three';
export const TERI = typeof location === 'undefined' || new URLSearchParams(location.search).get('teri') !== 'old';
const HI = new THREE.Color('#ffe9c8').multiplyScalar(4.6);   // 太陽の色と強さ。main.js の setMode の昼・朝の値と同じにする
// 調整する値（[昼, 朝]）。k＝回りこむ光の倍率（1＝計算どおり）、kj＝前庭の地面だけの倍率、s＝今の空の光に掛ける色（1,1,1＝変えない）、j＝前庭の地面に重ねている黒の濃さ（今までは .72）
export const KEISAN = { k: [1, 1], kj: [1, 1], s: [[1, 1, 1], [1, 1, 1]], j: [.5, .5] }, MITAME = { k: [2.5, 1], kj: [3, 1], s: [[1.06, 1, .86], [1, 1, 1]], j: [.5, .5] };   // 計算どおり（既定）／見た目合わせ（?teri=mitame）。写真 1130-02 の日陰の白壁は青みが残るので、青みを消す見た目合わせは既定にしない
const Q = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('teri');
export const CHOSEI = structuredClone(Q === 'mitame' ? MITAME : KEISAN);
/** buildGoza のすぐ後、最初に描く前に呼ぶ。goza.js が作った材質に書き足す */
export function teri({ scene, U, na = 'goza' }) {
  if (!TERI) return;
  const nashi = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nashi.needsUpdate = true;
  const u = { tTe: { value: nashi }, teK: { value: new THREE.Color(0, 0, 0) }, teG: { value: 1 }, teS: { value: new THREE.Color(1, 1, 1) }, teJ: { value: .72 } }, D = `./assets/${na}/`, E = [null, null], L = [0, 0]; let f = 0, ima = -1, mae = 0, koma = -1, hajime = 0, J = null;
  const yomu = i => { if (E[i]) return; E[i] = 1; J ??= fetch(D + 'teri.json').then(r => { if (!r.ok) throw 0; return r.json(); }); J.then(j => new THREE.TextureLoader().load(D + (i ? 'teri_a' : 'teri_h') + '.webp', t => { t.anisotropy = 4; L[i] = i ? j.a : j.h; E[i] = t; })).catch(() => { }); };
  const susumu = r => { if (koma === r.info.render.frame) return; koma = r.info.render.frame; const t = performance.now(); hajime ||= t; const dt = Math.min(.1, (t - mae) / 1000); mae = t;
    const yoru = U.night.value > .5, i = U.asa.value > .5 ? 1 : 0; if (yoru) { f = 0; ima = -1; u.teK.value.setRGB(0, 0, 0); u.teS.value.setRGB(1, 1, 1); u.teJ.value = .72; return; }
    if (t - hajime > 1500) yomu(i); if (ima !== i) { ima = i; f = 0; } const ok = E[i]?.isTexture; if (ok) { u.tTe.value = E[i]; f = Math.min(1, f + dt); }
    u.teK.value.copy(HI).multiplyScalar(L[i] * CHOSEI.k[i] * f); u.teG.value = CHOSEI.kj[i] / Math.max(CHOSEI.k[i], 1e-6); u.teS.value.setRGB(...CHOSEI.s[i].map(v => 1 + (v - 1) * f)); u.teJ.value = .72 + (CHOSEI.j[i] - .72) * f; };
  const kae = (s, a, b) => { if (!s.includes(a)) console.warn('teri.js：書き足す場所が見つからない', a); return s.replace(a, () => b); };
  for (const k of ['ki', 'yane', 'mono', 'ji']) { const o = scene.getObjectByName(na + '_' + k); if (!o) continue; const m = o.material; o.onBeforeRender = susumu;
    if (k === 'ji') { Object.assign(m.uniforms, u); m.fragmentShader = kae(kae(kae(m.fragmentShader, 'uniform float gN;', 'uniform float gN,teJ,teG; uniform sampler2D tTe; uniform vec3 teK;'), 'gl_FragColor=vec4(y*', 'vec3 te=texture2D(tTe,vL).rgb; gl_FragColor=vec4(te*te*teK*teG*vec3(.27,.25,.23)*vB+y*'), 'a*.72*vB', 'a*teJ*vB'); m.needsUpdate = true; continue; }
    const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey;
    m.onBeforeCompile = (h, r) => { f0.call(m, h, r); Object.assign(h.uniforms, u); h.fragmentShader = kae(kae(h.fragmentShader, '#include <common>', '#include <common>\nuniform sampler2D tTe; uniform vec3 teK,teS;'), '#include <aomap_fragment>', '{ vec3 te=texture2D(tTe,vL).rgb; reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*teS+te*te*teK*material.diffuseColor; }\n#include <aomap_fragment>'); };
    m.customProgramCacheKey = () => k0.call(m) + '|teri'; m.needsUpdate = true; }
  if (typeof window !== 'undefined') window.__teri = { u, CHOSEI, KEISAN, MITAME };   // 確認用：CHOSEI の値を画面から変えて比べる
}
