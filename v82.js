// v82：最初の画面でCGに見える所の直し。車道と石畳に、小石の粒・ひび・埋めた跡・しみ・溝のすり減り（石畳は滝の柵ぎわのぬれも）を足し、太陽の丸い縁を光のにじみにする。?v82=old で前の姿
// 粒の絵は CC0写真 1128-08 の石の柵の画素（tools/v82/make_ji.py）。ひび・埋めた跡・ぬれの場所と形は推定（地面が写ったCC0写真が無い）。描く回数も描画プログラムの数も増えない
import * as THREE from 'three';
const V84 = new URLSearchParams(location.search).get('v84') !== 'old';
export const V82 = new URLSearchParams(location.search).get('v82') !== 'old';
// 太陽のまわり：s=日の向きとの近さ。前は明るさが上限に当たって、直径約3度の縁のはっきりした丸に見えた
export const HI82 = V82 ? '1.-exp(-(pow(s,24.)*.24+pow(s,200.)*.5+pow(s,900.)*1.2+pow(s,6000.)*3.))' : 'clamp(pow(s,24.)*.22+pow(s,220.)*.35+pow(s,2500.)*1.5,0.,1.)';
const ATAMA = '\nuniform sampler2D tJ82; uniform float uJ82; float nu82=0.;';
// 共通：px=1画素の幅(m)、ko=小石の粒（平均0）、n1〜n3=大・中・小のむら（0〜1）
const KYOTSU = `vec2 w=vHk; float px=max(length(dFdx(w)),length(dFdy(w))); float ko=uJ82*(texture2D(tJ82,mat2(2.32,1.74,-1.74,2.32)*w).r*.6+texture2D(tJ82,mat2(.89,-1.60,1.60,.89)*w+.3).r*.6-.6);
    vec4 z1=texture2D(tKo,w*.027), z2=texture2D(tKo,w*.113+.37), z3=texture2D(tKo,w*.71+.11); float n1=z1.g, n2=z2.r, n3=z3.g;`;
// v116：車道の粒。石の柵の穴の絵を2〜3cmの大きさで強く掛けていて、黒と白のごま模様に見えた。アスファルトの骨材の大きさ（約0.5〜1.3cm。推定）まで細かくし、明暗の差を弱める。?v116=old で前の姿
const V116 = new URLSearchParams(location.search).get('v116') !== 'old', TUBU = V116 ? KYOTSU.replace('(2.32,1.74,-1.74,2.32)', '(8.4,6.3,-6.3,8.4)').replace('(.89,-1.60,1.60,.89)', '(2.9,-5.4,5.4,2.9)') : KYOTSU, KT = V116 ? '.6' : '1.5', SI = V116 ? 'smoothstep(.60,1.,' : 'smoothstep(.70,.80,', HI = V116 ? '.35' : '.62';   // SI・HI：かびのように見えた黒い点の群れ（しみとひびの縁がくっきりしすぎ）を淡くする
const SHADOU = `{ ${TUBU} float m=1.-ksM; vec3 c=diffuseColor.rgb;
    c*=1.+ko*${KT}; c*=mix(.86,1.12,smoothstep(.25,.75,n2))*mix(.93,1.07,n3);
    float q=z1.r*.62+n2*.32+n3*.06, d=abs(q-.5)/max(length(vec2(dFdx(q),dFdy(q))*inverse(mat2(dFdx(w),dFdy(w)))),1e-4), hi=(1.-smoothstep(.004,.010+px*.8,d))*smoothstep(.50,.62,z2.g)*(1.-smoothstep(.012,.05,px));
    c*=1.-${HI}*hi*(.6+.8*n3);
    float ue=0., fu=0.; for(int i=0;i<3;i++){ vec4 b=i==0?vec4(3.3,47.6,.62,4.1):i==1?vec4(-3.6,45.6,1.25,.85):vec4(-1.2,51.6,3.4,.55); vec2 r=w-b.xy; float a=i==0?-.30:i==1?.12:.07; r=vec2(r.x*cos(a)-r.y*sin(a),r.y*cos(a)+r.x*sin(a)); vec2 e=abs(r)-b.zw+(n3-.5)*.035; float k=max(e.x,e.y); ue=max(ue,1.-smoothstep(0.,.012+px,k)); fu=max(fu,1.-smoothstep(.010,.024+px,abs(k))); }
    c=mix(c,c*vec3(.70,.71,.73)*(1.+ko*.7),ue); c*=1.-.42*fu*(.45+.9*n2);
    float si=${SI}texture2D(tKo,w*.39+.6).r)*.30;
    c*=1.-si; diffuseColor.rgb=mix(diffuseColor.rgb,c,m); }`;
const ISHI = `{ ${KYOTSU} float m=1.-ksM; vec3 c=diffuseColor.rgb;
    c*=1.+ko*.85; c*=mix(vec3(.80,.82,.84),vec3(1.12,1.09,1.05),smoothstep(.28,.72,n2))*mix(.92,1.08,n3);
    float si=smoothstep(.66,.80,z2.g)*.34+smoothstep(.80,.84,z3.r)*.30;
    float nr=smoothstep(.36,.66,smoothstep(36.2,32.6,w.y+w.x*.05)*.62+(n2-.5)*.75+(n3-.5)*.2)*smoothstep(29.5,30.5,w.y)*(1.-smoothstep(11.,12.,w.x));
    nu82=nr*m; c*=1.-si; c*=1.-.45*nr; diffuseColor.rgb=mix(diffuseColor.rgb,c,m); }`;
export function jimen82(mPave, mAsph, U) {
  if (!V82) return; const on = { value: 0 }, t = new THREE.TextureLoader().load('./assets/v82/ji.webp', () => { on.value = 1; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  for (const [m, G, n] of [[mAsph, SHADOU, .45], [mPave, ISHI, .8]]) {
    const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.userData.mae82 = [f, () => k]; m.onBeforeCompile = (s, r) => { f.call(m, s, r); Object.assign(s.uniforms, { tJ82: { value: t }, uJ82: on });
      let g = s.fragmentShader; const R = (a, b) => { if (!g.includes(a)) console.warn('v82: 差し込む所が無い', a); g = g.replace(a, b); };
      R('#include <common>', '#include <common>' + ATAMA); R('#include <alphamap_fragment>', G + '\n#include <alphamap_fragment>');
      R('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.70,nu82);');
      R('#include <emissivemap_fragment>', `normal=normalize(mix(nonPerturbedNormal,normal,${n.toFixed(2)}*(1.-.85*nu82)));\n#include <emissivemap_fragment>`);
      if (V84) R('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=mix(vec3(1.12,1.,.86),vec3(1.),hkN);');   // v84：昼と朝の地面の影の青みを、写真 1129-13 の柵の影（47,49,56）へ寄せる
      if (m === mPave && g.includes('st*mix(.42,1.10,g)')) R('st*mix(.42,1.10,g)', 'st*mix(mix(.40,.84,smoothstep(.34,.70,y2+.5+(a-.5)*.8)),1.06,g)');   // 筋の溝：踏まれる所は浅く、土がつまる
      g = g.replace('uniform sampler2D tY52;', '').replace('uniform sampler2D tZ58, tW58;', 'uniform sampler2D tZ58;').replace(/\b(tY52|tW58)\b/g, 'tKo');   // 1回に使える絵は16枚まで。同じ水の絵を別の名前で3回渡していたので1つにまとめる
      s.fragmentShader = g; }; m.customProgramCacheKey = () => k + 'v82'; m.needsUpdate = true; }
}
