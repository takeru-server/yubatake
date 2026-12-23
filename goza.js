// 日帰り温泉「御座之湯」。Blender で作った形（tools/make_goza.py → assets/goza/）を読み、焼き込んだ光で描く。?goza=old で前のコードだけの建物（minami.js）に戻る
// hi.webp＝空の光がどれだけ届くか（軒下・奥まった所の陰と、木からの照り返し）。時間ごとの空の明るさに掛けて使う。太陽の直射と影は、ほかの建物と同じ仕組みのまま
// yo.webp＝夜、玄関の電球・小さい灯・窓から届く光。夜だけ足す
import * as THREE from 'three';
export const GOZA = typeof location === 'undefined' || new URLSearchParams(location.search).get('goza') !== 'old';
export const buildGoza = o => yomu({ ...o, na: 'goza' });
const TEX = {};   // 木目と板葺きの絵は、建物どうしで1枚を使い回す
/** 焼き込んだ建物 assets/<na>/ を読んで置く。木目・板葺きの絵は assets/goza/ の物を使う */
export async function yomu({ scene, U, na }) {
  const D = `./assets/${na}/`, G0 = './assets/goza/', J = await (await fetch(D + na + '.json')).json(), bin = await (await fetch(D + na + '.bin')).arrayBuffer(), L = new THREE.TextureLoader();
  const T = (n, srgb, rep) => { const url = (rep ? G0 : D) + n + '.webp'; if (TEX[url]) return TEX[url]; const t = TEX[url] = L.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const u = { tHi: { value: T('hi') }, tYo: { value: T('yo') }, gN: U.night, gA: U.asa };
  const mk = (map, nor, k) => { const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: .86, vertexColors: true }); if (nor) m.normalScale.set(k, k);
    m.onBeforeCompile = h => { Object.assign(h.uniforms, u); h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL, aG; varying vec2 vL, vG; varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vG=aG; vNy=normal.y;');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tHi,tYo; uniform float gN,gA; varying vec2 vL,vG; varying float vNy;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,vG.y);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 yo=texture2D(tYo,vL).rgb; yo*=yo*${J.yo.toFixed(3)}; totalEmissiveRadiance+=gN*yo*diffuseColor.rgb*2.6; ${nor ? '' : 'if(vG.x>0.) totalEmissiveRadiance+=gN*vG.x*1.35*vec3(1.,.80,.56)*texture2D(map,vMapUv-vec2(0.,.2142857)).rgb;'}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 h=texture2D(tHi,vL).rgb; h*=h*${J.hi.toFixed(3)}; h=mix(h,sqrt(h),.35); h=min(h/mix(.64,1.,max(vNy,0.)),vec3(1.25))*mix(2.3,1.3,max(vNy,0.))*vec3(1.08,1.,.90); float l=dot(h,vec3(.2)); vec3 rf=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix); reflectedLight.indirectDiffuse*=h; reflectedLight.indirectSpecular*=mix(min(l,1.),1.5*smoothstep(-.02,.45,rf.y)+.07,vG.y); }`); };
    m.customProgramCacheKey = () => na + (nor ? 1 : 0); return m; };
  const M = { ki: mk(T('ki', 1, 1), T('ki_n', 0, 1), .9), mono: mk(T('mono', 1), null, 0) }; if (J.m.some(m => m.k === 'yane')) M.yane = mk(T('yane', 1, 1), T('yane_n', 0, 1), 1.1);
  // 前庭の地面：建物が落とす空の陰（黒を重ねる）と、夜の明かり（足す）を1回で描く
  M.ji = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec2 aL; varying vec2 vL; varying float vB; void main(){ vL=aL; vB=uv.x; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D tHi,tYo; uniform float gN; varying vec2 vL; varying float vB;
    void main(){ vec3 h=texture2D(tHi,vL).rgb, y=texture2D(tYo,vL).rgb; h*=h*${J.hi.toFixed(3)}; y*=y*${J.yo.toFixed(3)}; float a=1.-smoothstep(0.,.95,h.g); gl_FragColor=vec4(y*vec3(.27,.25,.23)*2.6*gN*vB,a*.72*vB); }` });
  for (const m of J.m) { const g = new THREE.BufferGeometry(), n = m.n, p = new Uint16Array(bin, m.pos, n * 3), P = new Float32Array(n * 3), q = new Uint8Array(bin, m.col, n * 4), C = new Float32Array(n * 3), G = new Uint8Array(n * 2), gl = new Uint8Array(bin, m.gl, n); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = J.mn[j] + p[i * 3 + j] * J.sc[j]; C[i * 3 + j] = q[i * 4 + j] / 255 * J.col; } G[i * 2] = q[i * 4 + 3]; G[i * 2 + 1] = gl[i]; }
    if (na === 'goza' && m.k === 'ji') for (let i = 0; i < n; i++) { const x = P[i * 3] - 5.53, z = P[i * 3 + 2] + 83.88, a = x * .8343 + z * .5514, b = x * .5514 - z * .8343; if (a > .3 && a < 6.63 && b > .05 && b < 4.2) P[i * 3 + 1] -= .5; }   // 白旗源泉の湯の上に、地面の陰の面が出ないように下げる
    const at = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); at('position', P, 3); at('normal', new Int8Array(bin, m.nor, n * 3), 3, true); at('uv', new Float32Array(bin, m.uv, n * 2), 2); at('aL', new Uint16Array(bin, m.uv2, n * 2), 2, true); at('color', C, 3); at('aG', G, 2, true); g.setIndex(new THREE.BufferAttribute(new (m.big ? Uint32Array : Uint16Array)(bin, m.idx, m.t), 1));
    const o = new THREE.Mesh(g, M[m.k]); o.userData.noSora = true; o.name = na + '_' + m.k; if (m.k === 'ji') { o.renderOrder = 1; } else o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
}
