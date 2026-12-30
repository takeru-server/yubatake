// 建物・地面・木など、ふつうの材質（MeshStandardMaterial）全部に共通でかける仕上げ
// 1) 空の見え方：軒の下・窓の奥・建物のすき間・壁ぎわほど、空からの光を弱める。前もって計算した立体の表（assets/sora.webp、tools/make_sora.js）を1回読むだけなので軽い
// 2) 建物だけ：足元の汚れと雨のはね、大小2段の色むら、近くで見たときの細かい粒（形と強さは推定）
import * as THREE from 'three';
import { V187 } from './chikei187.js'; import { V189 } from './sanpo.js';
// 夜の弱い照り返しの中心 [x, y, z, 強さ, 遠さの効き]：玉屋の裏の路地4つ、湯けむり亭の屋根の下1つ（どれも推定）
const HI187 = [[28.4, 3.6, 36.8, .20, .06], [35, 3.4, 36, .45, .06], [42, 3.2, 36.5, .45, .06], [40.5, 3.4, 47.8, .50, .05], [-12.25, 7.35, .3, .75, .10]];
export const V91 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v91') !== 'old';   // v91：絵を貼っていない一色の床・壁・ひさしの裏に、今ある water.webp で粒・木目・しみを付ける。?v91=old で前の姿
export const V94 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v94') !== 'old';   // v94：昼の日陰の黒い板・軒の裏が黒くつぶれるのを直す。?v94=old で前の姿
export const V110 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v110') !== 'old';   // v110：川底の濃淡の帯を湯と一緒に流す、あずまやの階段の下のくぼみ、光泉寺の石段の石積み。?v110=old で前の姿
export const V98 =typeof location === 'undefined' || new URLSearchParams(location.search).get('v98') !== 'old';   // v98：川底の細かい波、樋の下の暗さと脚の根元、岸の岩の小さな穴、黒い板の足元の泥の斑、光泉寺の踊り場の色。?v98=old で前の姿
export const V100 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v100') !== 'old';   // v100：日陰の明るい壁の青みを弱める、頼朝の売り場と壁、足湯カフェの奥、地図から作った店の棚とのれん、大東舘の戸。?v100=old で前の姿
export const V106 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v106') !== 'old';   // v106：昼と朝の日陰の壁・軒の裏へ道からの照り返しを足す、夜の地面と岩へ店の明かりと紫の光を薄く広げる、山本館の道の側の1階を白壁と格子に。?v106=old で前の姿
export const V168 = typeof location === 'undefined' || !/[?&](v168|v167)=old/.test(location.search);   // v168：昼の日陰の店が明るすぎるのを下げる（写真 1130-10・1130-12・1129-20）。前に足した照り返し（v94・v100・v106）のうち、昼だけ、日の当たらない面だけを弱める。大東舘と銀の鈴のある z>18 から先はだんだん0にする。強さは推定。?v168=old で前の姿
export const SORA = { o: [-50, 0, -92], n: [200, 64, 316], s: .5, cols: 8 };   // 端の位置、升目の数、升目の大きさ(m)、絵に並べる列の数
export async function loadSora() { const { n: [nx, ny, nz], cols } = SORA; const im = new Image(); await new Promise((ok, ng) => { im.onload = ok; im.onerror = ng; im.src = './assets/sora.webp'; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = new Uint8Array(nx * ny * nz); for (let j = 0; j < ny; j++) { const q = g.getImageData(j % cols * nx, (j / cols | 0) * nz, nx, nz).data; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) D[i + nx * (j + ny * k)] = q[(k * nx + i) * 4]; }
  c.width = c.height = 1; const t = new THREE.Data3DTexture(D, nx, ny, nz); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
export function kyotsu({ scene, U, H, sora, tatemono, nozoku = new Set() }) {
  const { o, n, s } = SORA, gx = 100, gz = 158, G = new Uint16Array(gx * gz); for (let k = 0; k < gz; k++) for (let i = 0; i < gx; i++) G[k * gx + i] = THREE.DataUtils.toHalfFloat(H(o[0] + i + .5, o[2] + k + .5)); const tG = new THREE.DataTexture(G, gx, gz, THREE.RedFormat, THREE.HalfFloatType); tG.minFilter = tG.magFilter = THREE.LinearFilter; tG.needsUpdate = true;
  const KY = new URLSearchParams(location.search).get('ky') || '';   // 確認用：ky=s 陰を切る、ky=y 汚れを切る
  const u = { tSV: { value: sora }, tGH: { value: tG }, svK: { value: 1 }, ky94: { value: +V94 }, ky106: { value: new THREE.Vector4(.5, 2.4, .18, .18) }, kyNt: U.night, kyAs: U.asa, kyYu: U.yuu } /* ky106＝昼の壁、昼の軒の裏、夜の暖色、夜の紫（強さは推定） */, done = new Set(), P0 = THREE.Material.prototype.customProgramCacheKey;
  scene.traverse(q => { for (const m of [q.material].flat()) { if (!m || done.has(m) || !m.isMeshStandardMaterial || nozoku.has(m) || q.userData.noSora) continue; done.add(m); const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey, bl = tatemono.has(m), gr = bl && m.roughness < .3 && (m.envMapIntensity *= 2.6), ph = !!m.userData.ph, em = m.userData.hiru > 0;
    m.onBeforeCompile = (h, r) => { f0.call(m, h, r); Object.assign(h.uniforms, u); h.uniforms.tKy = U.tW; h.uniforms.kyF = { value: new THREE.Vector3(+bl, ph ? .35 : em ? .2 : 1, ph ? .34 : em ? .05 : .22) }; h.uniforms.kyH = { value: +(V91 && bl && !gr && !ph && !em && !m.map) }; if (h.uniforms.kyH.value) (scene.userData.v91 ??= []).push(h.uniforms.kyH); h.uniforms.kyG = { value: ph ? .55 : em ? .2 : .8 }; h.uniforms.kyC = { value: !V106 || q === scene.userData.cliff ? 0 : !bl && /^shateki_/.test(q.name) ? 2 : 1 } /* 崖は別の担当の色なので足さない。2＝射的とそばきちの建物（建物の材質の一覧に入っていない） */; h.uniforms.kyL = { value: !bl || gr || em ? 0 : m.map ? .5 : 1 }; let F = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler3D tSV; uniform sampler2D tGH,tKy; uniform float kyAs,kyYu; uniform float svK,kyG,kyH,kyL,ky94,kyNt,kyC; uniform vec4 ky106; float kyD=99.,kyA=1.,kyS=1.,kyW=0.,kyZ=1.; uniform vec3 kyF;\n#define KY_P ((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition)');
      if (!KY.includes('s')) F = F.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 kp=KY_P, kn=normalize((vec4(${/FLAT|flatShading/.test('') ? '' : ''}normal,0.)*viewMatrix).xyz), kc=(kp+kn*.42-vec3(${o.map(v => v.toFixed(1)).join(',')}))/vec3(${n.map(v => (v * s).toFixed(1)).join(',')}); if(all(greaterThan(kc,vec3(0.)))&&all(lessThan(kc,vec3(1.)))){ float v=textureLod(tSV,kc,0.).r, a=clamp(v/mix(.43,.92,max(kn.y,0.)),0.,1.); a=mix(1.,mix(.32,1.,pow(a,.85)),svK); reflectedLight.indirectDiffuse*=mix(vec3(a),vec3(sqrt(a),a,a*a*.4+a*.6),.25); reflectedLight.indirectSpecular*=a*a; kyS=a; }
#if NUM_DIR_LIGHTS > 0
        if(ky94*kyL>0.&&ambientLightColor.r>.5){ float nk=smoothstep(.3,.8,-kn.y)*kyL, hi=dot(reflectedLight.directDiffuse,vec3(PI))/max(dot(material.diffuseColor,vec3(1.)),.003);   /* v94：昼（ambientLightColor が 0 でないとき）の日の当たらない所だけ。黒い板の濃すぎる色を持ち上げ（kyA）、下を向いた面には地面からの茶色い照り返しを足す。強さは推定 */
          float z94=dot(material.diffuseColor,vec3(.3,.59,.11)), y94=1.-smoothstep(1.6,3.2,z94/kyZ); kyA=mix(${V98 ? 'clamp(kyZ*clamp(kyA,1.,8.)/z94,1.,8.)' : '1.'},mix(clamp(kyA,1.,8.),1.,smoothstep(.05,.15,z94)),y94); kyW*=${V98 ? 'mix(.7,1.,y94)' : 'y94'}; /* 後から付く足元の泥・苔（yogore.js）は明るくしない */
          reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11))),.55*clamp((kyA-1.)*.5,0.,1.)*(1.-smoothstep(0.,1.2,hi))); /* 黒に近い茶は、明るくすると赤く出るので彩度を下げる */
          reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(vec3(1.),vec3(1.07,1.03,.83),clamp(kyA-1.,0.,1.))*kyA*(1.+vec3(1.,.78,.52)*ky94*max(nk*1.2,(1.-kyS)*mix(.4,2.6,kyW)*kyL)),1.-smoothstep(0.,1.2,hi));${V100 ? `
          float w10=.62*smoothstep(.22,.45,z94)*(1.-smoothstep(0.,1.2,hi)); reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11))*material.diffuseColor/max(z94,.01)*vec3(.98,1.,1.05),w10); /* v100：日陰の明るい壁だけ、空の青を弱めて壁の色を残す（明るさは同じ。強さは推定） */` : ''} }
#endif
${V106 ? `
        if(kyNt<.5){ float l6=kyL, d6=kyD, z6=kyZ; if(kyC>1.5){ l6=.7; d6=3.; z6=dot(material.diffuseColor,vec3(.3,.59,.11)); } if(l6>0.&&d6<20.){ float hi=dot(reflectedLight.directDiffuse,vec3(PI))/max(dot(material.diffuseColor,vec3(1.)),.003), dn=smoothstep(.2,.8,-kn.y), k=l6*(1.-smoothstep(0.,1.2,hi))*exp(-max(d6,0.)/7.)*(1.-smoothstep(.3,.7,kn.y));   /* v106：昼と朝。道から近いほど強い照り返し。日なたと上を向いた面には足さない */
          vec3 al=material.diffuseColor*max(1.,pow(mix(.09,.15,dn)/max(z6,.004),.85)); al=mix(vec3(dot(al,vec3(.3,.59,.11)))*vec3(1.08,.99,.90),al,smoothstep(.02,.12,z6)*.85+.15); /* 黒に近い茶は赤く出るので彩度を下げる */ reflectedLight.indirectDiffuse+=al*vec3(1.,.93,.84)*k*mix(ky106.x,ky106.y,dn)*mix(.45,1.,kyS); } }
        else if(kyC>.5){ vec2 q=(kp.xz-vec2(-1.,12.))/vec2(13.,30.); float r=length(q)-1., up=smoothstep(-.3,.7,kn.y), w=mix(mix(.35,1.,up),smoothstep(.3,.8,kn.y),kyF.x), L=dot(material.diffuseColor,vec3(.3,.59,.11));   /* v106：夜。湯畑の柵の輪に沿って店と柵の暖色、滝のまわりに紫。点の灯りは足さず式だけ */
          vec2 e=kp.xz-vec2(-1.,26.); vec3 E=vec3(1.,.70,.42)*ky106.z*(.4+.6*exp(-r*r*5.))+vec3(.55,.40,1.)*ky106.w*exp(-dot(e,e)/260.);
          reflectedLight.indirectDiffuse+=material.diffuseColor*clamp(pow(.09/max(L,.004),.5),1.,2.5)*E*w*mix(.35,1.,kyS); }` : ''}${V168 ? `
        if(kyNt+kyAs+kyYu<.5&&(kyF.x>.5||kyC>1.5)){ float L8=dot(material.diffuseColor,vec3(.3,.59,.11)), s8=(1.-smoothstep(0.,1.2,dot(reflectedLight.directDiffuse,vec3(PI))/max(dot(material.diffuseColor,vec3(1.)),.003)))*(1.-smoothstep(18.,27.,kp.z)), w8=smoothstep(.10,.40,L8);
          vec3 f8=mix(vec3(1.),mix(vec3(.30,.31,.34),vec3(.43,.49,.66),w8),s8*mix(.55,1.,smoothstep(.3,.6,kyF.y))); reflectedLight.indirectDiffuse*=f8; reflectedLight.indirectSpecular*=f8; }   /* 黒い板ほど強く下げ、白い壁は空の青を残す。写真を貼った面・灯りのある店は下げる量を半分にする */` : ''}${V187 ? `
        if(kyNt>0.&&kyC>.5&&(kp.x>22.&&kp.z>28.&&kp.z<56.&&kp.x<54.||kp.x<-5.&&kp.x>-20.&&kp.z>-7.&&kp.z<9.)){ float s7=0.; ${HI187.map(([x, y, z, k, a]) => `{ vec3 d=vec3(${[x, y, z].map(v => v.toFixed(2)).join(',')})-kp; float r=dot(d,d); s7+=${k.toFixed(2)}*(.30+.70*max(dot(kn,d)*inversesqrt(r+.01),0.))/(1.+${a.toFixed(3)}*r); }`).join(' ')}
          reflectedLight.indirectDiffuse+=material.diffuseColor*clamp(pow(.09/max(dot(material.diffuseColor,vec3(.3,.59,.11)),.004),.6),1.,4.)*vec3(1.,.68,.40)*s7*mix(.45,1.,kyS)*kyNt; }   /* v187：夜に真っ黒だった路地と足湯の屋根の下に、窓と電球の弱い照り返し（場所と強さは推定） */` : ''}
      }`);
      if (!KY.includes('y')) F = F.replace('#include <alphamap_fragment>', `
#ifndef FLAT_SHADED
if(kyF.x>.5){ vec3 kp=KY_P, kd=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz); vec2 kq=kd.y>.7?kp.xz:kd.x>kd.z?kp.zy:kp.xy; float kl=length(vViewPosition), lo=log2(max(kl,.1)*.77), gh=textureLod(tGH,(kp.xz-vec2(${o[0].toFixed(1)},${o[2].toFixed(1)}))/vec2(${gx.toFixed(1)},${gz.toFixed(1)}),0.).r, d=kp.y-gh, kv=1.-step(.7,kd.y); kyD=d;
      float a=textureLod(tKy,kq*.047+.13,lo-4.4).r, b=textureLod(tKy,kq*vec2(.41,.23),lo-1.3).g, c=.5; if(kl<14.) c=mix(textureLod(tKy,kq*3.7+b*.1,lo+1.9).r*.55+textureLod(tKy,kq*11.3,lo+3.5).g*.45,.5,smoothstep(5.,14.,kl));
      diffuseColor.rgb*=mix(1.,mix(.89,1.09,smoothstep(.32,.68,a))*mix(.94,1.05,smoothstep(.3,.7,b)),kyF.y)*(1.+(c-.5)*kyF.z);
      float L94=max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.002); kyA=1.+(clamp(pow(.16/L94,.75),1.,9.)-1.)*kyL*ky94; kyW=1.-smoothstep(.15,.45,L94); kyZ=L94;   /* v94：木目を付ける前の色で決めるので、木目と継ぎ目の濃淡は残る */
      if(kyH>.5&&kl<16.){ float hk=1.-smoothstep(9.,16.,kl), L=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 q=diffuseColor.rgb;   /* v91：床＝粒・土ぼこり・しみ、暗い壁とひさしの裏＝木目、明るい壁＝ごく弱いむらと雨だれ（形と強さは推定） */
        if(kd.y>.7&&kp.y<cameraPosition.y){ float t=textureLod(tKy,kq*1.13+.21,lo+.2).g, z=textureLod(tKy,kq*7.3,lo+2.9).r; q*=mix(.72,1.30,t)*mix(.66,1.38,z); if(L<.5) q=mix(q,vec3(.13,.122,.108)*mix(.7,1.3,z),(.08+.26*(1.-L*2.))*smoothstep(.30,.75,b*.6+t*.4)); q*=1.-.28*smoothstep(.50,.72,a*.55+t*.45); }
        else { bool yo=kd.y>.7; vec2 e=yo?kq.yx:kq; float ku=1.-smoothstep(.10,.32,L), m1=ku>.01?textureLod(tKy,e*vec2(8.7,.31),lo+3.1).r:.5, m2=textureLod(tKy,e*vec2(2.3,.09),lo+1.2).g;
          ${V189 ? 'if(yo){ m1=mix(.5,m1,.35); m2=mix(.5,m2,.45); } /* v189：軒の裏のすぐ下に立つと、強い木目が1点から広がる筋に見えたので弱める（強さは推定） */' : ''}
          q*=mix(mix(.93,1.05,b),mix(.58,1.50,m1)*mix(.78,1.24,m2),ku); q=mix(q,vec3(.105,.098,.088),ku*.16*smoothstep(.45,.8,b*.5+m2*.5)); if(!yo) q*=1.-(1.-ku)*.13*smoothstep(.52,.80,m2); }
        diffuseColor.rgb=mix(diffuseColor.rgb,q,hk); if(kyA>1.01) kyA*=pow(L94/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.002),.4*ky94); }
      float g=(1.-smoothstep(.02,.35+1.1*b*a+.25*b,d))*kv*step(-1.5,d); diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.57,.52),g*kyG); }
      
#endif
#include <alphamap_fragment>`); h.fragmentShader = F; };
    m.customProgramCacheKey = () => (k0 === P0 ? f0.toString() : k0.call(m)) + '|ky'; m.needsUpdate = true; } });
  return u; }
