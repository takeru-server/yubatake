// 中村屋旅館（4階建て・玄関・手前の平屋）、モミの木、わたの湯源泉の足湯。形は tools/make_naka.py → assets/naka/（スマホ用は assets/naka_s/）、読み方は御座之湯（goza.js）と同じ
// ?naka=old で前の形（main.js が地図の輪郭から自動で作る建物。モミと足湯は無し）に戻る。描く回数は2回（木、塗り壁ほか）
import * as THREE from 'three';
import { yomu } from './goza.js';
export const NAKA = typeof location === 'undefined' || new URLSearchParams(location.search).get('naka') !== 'old';
export const NAKA_KESU = new Set(NAKA ? [912422973, 1311918881] : []);   // main.js が自動で作らない建物：旅館の本体と、手前の平屋
export async function buildNaka({ scene, U }) {
  const na = window.KARUI ? 'naka_s' : 'naka'; await yomu({ scene, U, na });
  // 夜の足湯：すぐ横の源泉閣の障子窓（minami.js。x −8.1〜−4.2 で光っている）から届く分だけ、弱く足す。焼いた光には、この窓が入っていない
  const mado = (s, kae) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNp, vNn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNp=position; vNn=normal;');
    kae('#include <common>', '#include <common>\nvarying vec3 vNp, vNn;');
    kae('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(gN>0.&&vNp.x>-14.&&vNp.y<11.){ vec3 l=vec3(-6.2,10.35,-86.7)-vNp; float d=length(l); totalEmissiveRadiance+=gN*diffuseColor.rgb*vec3(1.,.72,.42)*.55*(.35+.65*max(dot(normalize(vNn),l/d),0.))/(1.+d*d*.16); }`); };
  for (const k of ['ki', 'mono']) { const m = scene.getObjectByName(`${na}_${k}`).material, f = m.onBeforeCompile, mono = k === 'mono';
    if (mono) { m.alphaTest = .5; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.roughness = .9; }   // 葉と筆文字は絵の透明な所を抜く。葉は裏からも見える
    m.onBeforeCompile = (s, r) => { f.call(m, s, r); const kae = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('naka.js：書き足す場所が見つからない', a); s.fragmentShader = s.fragmentShader.replace(a, () => b); };
      mado(s, kae); if (!mono) return;
      kae('vMapUv-vec2(0.,.2142857)', 'vMapUv');   // 夜に光る窓：goza.js は絵の別の場所から色を取る。ここでは同じ場所の色を使う
      kae('#include <map_fragment>', 'diffuseColor*=texture2D(map,vMapUv,.8);');   // 遠くの石・壁・葉の細かいちらつきを減らす（0.8段だけ小さい絵を使う。近くで絵が引き伸ばされる所は変わらない）
      kae('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal); nonPerturbedNormal=normal;'); };   // 葉を裏から見ても、表と同じ明るさにする
    m.customProgramCacheKey = () => na + (mono ? '_mono' : '1_ki'); m.needsUpdate = true; }
}
