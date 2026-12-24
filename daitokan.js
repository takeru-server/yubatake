// 大東舘（手前の棟・つなぎの棟・奥の高い棟・黒い平屋・玄関まわり）。形は tools/make_daitokan.py → assets/daitokan/（スマホ用は assets/daitokan_s/）、読み方は御座之湯（goza.js）と同じ
// ?daito=old で前の形（daito.js。Google の外観画像を撮影位置から映す）に戻る。描く回数は2回（木、塗り壁ほか）。前の形の画像2枚と、映すための距離の計算は読まない・しない
// 閉業した「銀の鈴」が開いていたころの店先（kanban.js の buildGin）と、平屋の前から道へ下りる坂は、前と同じ物をここから置く（?mukashi=0 で閉じた店）
import * as THREE from 'three';
import { yomu } from './goza.js'; import { V100 } from './kyotsu.js';
import { buildGin } from './kanban.js';
import { okujo } from './shutten.js';
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const DAITOKAN = Q.get('daito') !== 'old';
export async function buildDaitokan({ frame, block, put, plain, U, C, road, scene }) {      // put・block は town.js の物（高さに -0.7m が足される）
  const Y = 5.62, k0 = frame([-14.48, 36.79], [-17.25, 32.89]), k1 = frame([-17.22, 32.72], [-20.3, 32.28]), k2 = frame([-20.3, 32.28], [-26.6, 39.1]);
  { const E = [[-15.05, 33.8, Y], [-15.35, 32.4, Y], [-16.3, 31.2, Y], [-21, 30.5, Y], [-21.4, 33.5, Y]], O = [[-14.6, 33.6, 4.0], [-14.2, 31, 4.3], [-15.6, 27.4, 4.93], [-21.5, 26.4, 5.38], [-25.5, 31.5, 5.33]], G = new THREE.BufferGeometry(), v = [], t = [];
    for (let i = 0; i < 4; i++) for (const q of [E[i], O[i], O[i + 1], E[i], O[i + 1], E[i + 1]]) { v.push(q[0], q[2], q[1]); t.push(q[0] * .2, q[1] * .2); }
    G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); G.computeVertexNormals(); put(G, road); }   // 坂（daito.js から写した物）
  if (V100) { // v100：奥まった所の戸。紫の1色の板に見えたので、黒い板・金属の枠・桟・取っ手を重ねる（黒い戸はストリートビュー 2026年10月で確認。桟の割りと取っ手は推定）
    const f = frame([-10.9, 44.6], [-17.47, 34.24]), d = -1.12; block(f, .95, 1.95, 4.9, 6.75, d - .02, d + .012, C.black); for (const [a, b, y0, y1, t] of [[.90, .96, 4.88, 6.81, .05], [1.94, 2.0, 4.88, 6.81, .05], [.90, 2.0, 6.75, 6.81, .05], [1.0, 1.9, 5.62, 5.66, .025], [1.0, 1.9, 5.0, 5.03, .025], [1.0, 1.9, 6.62, 6.65, .025], [1.0, 1.03, 5.0, 6.65, .025], [1.87, 1.9, 5.0, 6.65, .025], [1.78, 1.81, 5.70, 5.98, .075]]) block(f, a, b, y0, y1, d, d + t, C.rail); }
  if (Q.get('mukashi') !== '0') buildGin({ k0, k1, k2, Y, put, block, plain, C, U, scene, dy: -.7 });
  const na = window.KARUI ? 'daitokan_s' : 'daitokan'; await yomu({ scene, U, na }); okujo(scene);
  const m = scene.getObjectByName(na + '_mono').material, f = m.onBeforeCompile;
  m.alphaTest = .5; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.roughness = .9;   // 筆文字は絵の透明な所を抜く
  m.onBeforeCompile = (s, r) => { f.call(m, s, r); const a = 'vMapUv-vec2(0.,.2142857)'; if (!s.fragmentShader.includes(a)) console.warn('daitokan.js：書き足す場所が見つからない', a); s.fragmentShader = s.fragmentShader.replace(a, 'vMapUv');   // 夜に光る窓：goza.js は絵の別の場所から色を取る。ここでは同じ場所の色を使う
    // 夜：壁と札は、ほかの建物の壁と同じ弱い街明かり（town.js の dim と同じ値）。正面の柱の「大・東・舘」に専用の灯りがあるかは写真で分からないので、これだけ（推定）
    // 屋上の看板は、下から青緑の灯りで照らされている（投稿者の夜の全天球画像、2016年10月で確認。今も点くかは未確認。強さは推定）
    s.vertexShader = 'varying float vYd;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYd=position.y;');
    // 白い壁だけ、うすいクリーム色に寄せる（CC0写真 1130-11 の日なたの壁 231,219,194 に、画面で測って合わせた。字・窓・黒い板は変えない）
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '{ float l=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.735,.48),smoothstep(.22,.42,l)); }\n#include <alphatest_fragment>');
    s.fragmentShader = 'varying float vYd;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN*diffuseColor.rgb*(vec3(.050,.040,.034)+step(32.45,vYd)*mix(vec3(.75,1.15,1.),vec3(.16,.62,.46),smoothstep(32.5,35.6,vYd)));'); };
  m.customProgramCacheKey = () => na + '_mono'; m.needsUpdate = true;
}
