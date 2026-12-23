// 光泉寺の五重塔。形は tools/make_goju.py → assets/goju/（スマホ用は assets/goju_s/）、読み方は御座之湯（goza.js）と同じ。寸法と、確認できた事・推定の区別は 五重塔_実物メモ.md
// ?goju=old で、塔の無い前の画面に戻る。?gojuyoru=1 で、夜に下から照らす（灯りがあるかは未確認なので、ふだんは照らさない）
// 描く回数は1回。南の丘の木立の絵（main.js の oka）は塔より手前にあるので、塔と重なる所だけ、細い枝を残して透かす（写真 1130-02 では、塔の前に葉の落ちた木がある）
import * as THREE from 'three';
import { yomu } from './goza.js';
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const GOJU = Q.get('goju') !== 'old';
const C = [71.48, -145.8], MUKI = 2.956, KADO = [33.2, 35.3, 37.4, 39.2, 41.05], HABA = [3.16, 3.04, 2.91, 2.785, 2.66], f = (v, n = 3) => v.toFixed(n);   // make_goju.py と同じ値。変えるときは両方直す
const kae = (s, a, b) => { if (!s.includes(a)) console.warn('goju.js：書き足す場所が見つからない', a); return s.replace(a, () => b); };
export async function buildGoju({ scene, U }) {
  const na = window.KARUI ? 'goju_s' : 'goju'; await yomu({ scene, U, na });
  const o = scene.getObjectByName(na + '_mono'), m = o.material, g = m.onBeforeCompile, A = MUKI - Math.PI / 4; o.castShadow = o.receiveShadow = false;   // 影の絵（sun.shadow）は湯畑のまわりだけなので、軒の影は下の式で出す
  m.alphaTest = .5; m.side = THREE.DoubleSide; m.roughness = .8;
  m.onBeforeCompile = (s, r) => { g.call(m, s, r); s.uniforms.uSd = U.uSd;
    s.vertexShader = kae('varying vec3 vPg;\n' + s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvPg=position;');
    let k = 'varying vec3 vPg; uniform vec3 uSd;\n' + s.fragmentShader;
    // 軒の影：太陽へ向かう線が、上の5枚の屋根のどれかに当たれば日なたにしない
    k = kae(k, '#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { vec3 sd=normalize(uSd); float hi=1.; if(sd.y>.01){ ${KADO.map((y, i) => `{ float t=(${f(y - .2)}-vPg.y)/sd.y; vec2 q=vPg.xz+sd.xz*t-vec2(${f(C[0])},${f(C[1])}); float d=max(abs(dot(q,vec2(${f(Math.cos(A), 4)},${f(Math.sin(A), 4)}))),abs(dot(q,vec2(${f(-Math.sin(A), 4)},${f(Math.cos(A), 4)})))); if(t>.05) hi=min(hi,smoothstep(${f(HABA[i] - .05)},${f(HABA[i] + .05)},d)); }`).join(' ')} } reflectedLight.directDiffuse*=hi; reflectedLight.directSpecular*=hi; }`);
    k = kae(k, 'totalEmissiveRadiance+=gN*yo*', `totalEmissiveRadiance+=${Q.get('gojuyoru') === '1' ? '1.' : '0.'}*gN*yo*`);
    s.fragmentShader = kae(k, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN*diffuseColor.rgb*vec3(.050,.040,.034);'); };   // 夜：ほかの建物と同じ弱い街明かりだけ（推定）
  m.customProgramCacheKey = () => na + '_mono'; m.needsUpdate = true;
}
/** 丘の木立の絵の材質（ShaderMaterial）を、塔と重なる所だけ透かす。カメラから塔へ向かう線で決めるので、どこから見ても塔の所が透ける */
export function sukasu(m) {
  m.vertexShader = kae('varying vec3 vWg;\n' + m.vertexShader, 'vU=uv;', 'vU=uv; vWg=(modelMatrix*vec4(position,1.)).xyz;');
  m.fragmentShader = kae(kae('varying vec3 vWg;\n' + m.fragmentShader, 'void main(){ vec4 c=texture2D(t,vU);', `
    float suki(){ vec3 d=vWg-cameraPosition; vec2 q=vec2(${f(C[0])},${f(C[1])})-cameraPosition.xz; float l=length(q); vec2 e=q/max(l,.01); float a=dot(d.xz,e); if(a<1.||a>l) return 0.; float k=l/a, x=dot(d.xz,vec2(-e.y,e.x))*k, y=cameraPosition.y+d.y*k;
      float n=texture2D(tW,vec2(x*.09,y*.05)).r-.5, w=mix(mix(2.85,2.4,smoothstep(33.,41.,y)),.22,clamp((y-41.1)/1.6,0.,1.))+.5*n*step(y,42.); return smoothstep(w+.12,w-.12,abs(x))*smoothstep(31.+3.*n,33.5+3.*n,y)*(1.-smoothstep(47.6,48.,y)); }
    float eda(){ vec2 u=vU*vec2(ar*.05,1.6); float a=abs(texture2D(tW,u*vec2(1.6,.35)).r-.5), b=abs(texture2D(tW,mat2(.8,.6,-.6,.8)*u*vec2(2.6,1.1)).g-.5); return max(smoothstep(.022,.008,a),smoothstep(.016,.006,b)); }
    void main(){ vec4 c=texture2D(t,vU);`), 'if(al<.02) discard;', `{ float s=suki(); if(s>0.) al*=mix(1.,.85*eda()*smoothstep(39.,34.,cameraPosition.y+(vWg.y-cameraPosition.y)*length(vec2(${f(C[0])},${f(C[1])})-cameraPosition.xz)/max(1.,length(vWg.xz-cameraPosition.xz))),s); } if(al<.02) discard;`);
  m.needsUpdate = true; return m;
}
