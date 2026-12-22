// 建物・地面・木など、ふつうの材質（MeshStandardMaterial）全部に共通でかける仕上げ
// 1) 空の見え方：軒の下・窓の奥・建物のすき間・壁ぎわほど、空からの光を弱める。前もって計算した立体の表（assets/sora.webp、tools/make_sora.js）を1回読むだけなので軽い
// 2) 建物だけ：足元の汚れと雨のはね、大小2段の色むら、近くで見たときの細かい粒（形と強さは推定）
import * as THREE from 'three';
export const SORA = { o: [-50, 0, -92], n: [200, 64, 316], s: .5, cols: 8 };   // 端の位置、升目の数、升目の大きさ(m)、絵に並べる列の数
export async function loadSora() { const { n: [nx, ny, nz], cols } = SORA; const im = new Image(); await new Promise((ok, ng) => { im.onload = ok; im.onerror = ng; im.src = './assets/sora.webp'; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = new Uint8Array(nx * ny * nz); for (let j = 0; j < ny; j++) { const q = g.getImageData(j % cols * nx, (j / cols | 0) * nz, nx, nz).data; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) D[i + nx * (j + ny * k)] = q[(k * nx + i) * 4]; }
  c.width = c.height = 1; const t = new THREE.Data3DTexture(D, nx, ny, nz); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
export function kyotsu({ scene, U, H, sora, tatemono, nozoku = new Set() }) {
  const { o, n, s } = SORA, gx = 100, gz = 158, G = new Uint16Array(gx * gz); for (let k = 0; k < gz; k++) for (let i = 0; i < gx; i++) G[k * gx + i] = THREE.DataUtils.toHalfFloat(H(o[0] + i + .5, o[2] + k + .5)); const tG = new THREE.DataTexture(G, gx, gz, THREE.RedFormat, THREE.HalfFloatType); tG.minFilter = tG.magFilter = THREE.LinearFilter; tG.needsUpdate = true;
  const KY = new URLSearchParams(location.search).get('ky') || '';   // 確認用：ky=s 陰を切る、ky=y 汚れを切る
  const u = { tSV: { value: sora }, tGH: { value: tG }, svK: { value: 1 } }, done = new Set(), P0 = THREE.Material.prototype.customProgramCacheKey;
  scene.traverse(q => { for (const m of [q.material].flat()) { if (!m || done.has(m) || !m.isMeshStandardMaterial || nozoku.has(m) || q.userData.noSora) continue; done.add(m); const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey, bl = tatemono.has(m), gr = bl && m.roughness < .3 && (m.envMapIntensity *= 2.6), ph = !!m.userData.ph, em = m.userData.hiru > 0;
    m.onBeforeCompile = (h, r) => { f0.call(m, h, r); Object.assign(h.uniforms, u); h.uniforms.tKy = U.tW; h.uniforms.kyF = { value: new THREE.Vector3(+bl, ph ? .35 : em ? .2 : 1, ph ? .34 : em ? .05 : .22) }; h.uniforms.kyG = { value: ph ? .55 : em ? .2 : .8 }; let F = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler3D tSV; uniform sampler2D tGH,tKy; uniform float svK,kyG; uniform vec3 kyF;\n#define KY_P ((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition)');
      if (!KY.includes('s')) F = F.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 kp=KY_P, kn=normalize((vec4(${/FLAT|flatShading/.test('') ? '' : ''}normal,0.)*viewMatrix).xyz), kc=(kp+kn*.42-vec3(${o.map(v => v.toFixed(1)).join(',')}))/vec3(${n.map(v => (v * s).toFixed(1)).join(',')}); if(all(greaterThan(kc,vec3(0.)))&&all(lessThan(kc,vec3(1.)))){ float v=textureLod(tSV,kc,0.).r, a=clamp(v/mix(.43,.92,max(kn.y,0.)),0.,1.); a=mix(1.,mix(.32,1.,pow(a,.85)),svK); reflectedLight.indirectDiffuse*=mix(vec3(a),vec3(sqrt(a),a,a*a*.4+a*.6),.25); reflectedLight.indirectSpecular*=a*a; } }`);
      if (!KY.includes('y')) F = F.replace('#include <alphamap_fragment>', `
#ifndef FLAT_SHADED
if(kyF.x>.5){ vec3 kp=KY_P, kd=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz); vec2 kq=kd.y>.7?kp.xz:kd.x>kd.z?kp.zy:kp.xy; float kl=length(vViewPosition), lo=log2(max(kl,.1)*.77), gh=textureLod(tGH,(kp.xz-vec2(${o[0].toFixed(1)},${o[2].toFixed(1)}))/vec2(${gx.toFixed(1)},${gz.toFixed(1)}),0.).r, d=kp.y-gh, kv=1.-step(.7,kd.y);
      float a=textureLod(tKy,kq*.047+.13,lo-4.4).r, b=textureLod(tKy,kq*vec2(.41,.23),lo-1.3).g, c=.5; if(kl<14.) c=mix(textureLod(tKy,kq*3.7+b*.1,lo+1.9).r*.55+textureLod(tKy,kq*11.3,lo+3.5).g*.45,.5,smoothstep(5.,14.,kl));
      diffuseColor.rgb*=mix(1.,mix(.89,1.09,smoothstep(.32,.68,a))*mix(.94,1.05,smoothstep(.3,.7,b)),kyF.y)*(1.+(c-.5)*kyF.z);
      float g=(1.-smoothstep(.02,.35+1.1*b*a+.25*b,d))*kv*step(-1.5,d); diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.57,.52),g*kyG); }
      
#endif
#include <alphamap_fragment>`); h.fragmentShader = F; };
    m.customProgramCacheKey = () => (k0 === P0 ? f0.toString() : k0.call(m)) + '|ky'; m.needsUpdate = true; } });
  return u; }
