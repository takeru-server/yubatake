// 湯路広場の前半：段々の床・石積み・階段・屋根つき通路・足元の灯。形は tools/make_yuji.py → assets/yuji/（スマホ用は assets/yuji_s/）、読み方は御座之湯（goza.js）と同じ。
// ?yuji=old で前の形（komono.js の段と通路、minami.js の低い石積み・植え込み・東屋）に戻る。描く回数は3回（木・板葺き・石）
import * as THREE from 'three';
import { yomu } from './goza.js';
export { YUJI } from './sanpo.js';
export async function buildYuji({ scene, U }) {
  const na = window.KARUI ? 'yuji_s' : 'yuji'; await yomu({ scene, U, na });
  const o = scene.getObjectByName(na + '_mono'), m = o.material, f = m.onBeforeCompile, t = new THREE.TextureLoader().load(`./assets/${na}/mono_n.webp`); t.anisotropy = 8;
  m.normalMap = t; m.normalScale.set(.8, .8); m.roughness = .9;
  m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.tW = U.tW;
    // 夜に光る所：goza.js は絵の別の場所から明かりの色を取る。ここでは同じ場所の色を使う
    const mae = 'vMapUv-vec2(0.,.2142857)'; if (!s.fragmentShader.includes(mae)) console.warn('yuji.js：goza.js の明かりの行が変わっている'); s.fragmentShader = s.fragmentShader.replace(mae, 'vMapUv');
    // 近くで石の絵がぼけて見えないように、細かい濃淡を掛ける。遠くでは消す
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYw=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tW; varying vec3 vYw;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q=vNy>.6?vYw.xz:vec2(vYw.x*.75+vYw.z*.66,vYw.y); float d=texture2D(tW,q*1.7).r*.55+texture2D(tW,q*5.3+.37).r*.45; diffuseColor.rgb*=1.+(d-.5)*.34*(1.-smoothstep(4.,14.,length(vYw-cameraPosition))); }`); };
  m.customProgramCacheKey = () => 'yuji_mono'; m.needsUpdate = true;
}
