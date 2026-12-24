// 地面・壁・窓の「均一さ」を崩す。?yogore=old で前の見え方に戻る。使う絵は、今ある water.webp のむらと、地図1枚（assets/yogore.webp。R＝壁・柵・杭までの距離、G＝街灯の明るさ。tools/make_yogore.js で作る。建物や柵を動かしたら作り直す）。描く回数は増えない
// 1) 地面：石1枚ごとの明るさ・色の差、壁や柵ぎわの土ぼこり、人が歩く広い所の明るさ、水じみ
// 2) 壁と木：足元の泥はね（白壁は暗く、黒い板は白っぽくなる）、木の色あせ。白壁はほぼ無地のまま
// 3) 夜：2階から上の窓を部屋ごとに明るさと色を変え、暗い部屋もつくる。壁の明るさは街灯に近い所ほど強くする
// 形と強さは推定（参考にした写真：1130-01 のコンクリート壁、1130-02 の熱乃湯、1128-16 の夜の窓）
import * as THREE from 'three'; import { V91 } from './kyotsu.js';
export const YOGORE = typeof location === 'undefined' || new URLSearchParams(location.search).get('yogore') !== 'old';
export const O = [-60, -96], N = [448, 640], M = .25, FAR = 4;   // 地図の範囲：端、升の数、升の大きさ(m)、いちばん遠い距離(m)

/** kyotsu.js のすぐ後、最初に描く前に呼ぶ */
export function yogore({ scene, U, ky, tatemono }) {
  if (!YOGORE || !ky) return;
  const kari = new THREE.DataTexture(new Uint8Array([255, 90, 0, 255]), 1, 1); kari.needsUpdate = true;   // 地図が届くまでは「まわりに何も無い」
  const u = { tYm: { value: kari }, tYw: U.tW, tYh: ky.tGH, yoN: U.night, yoK: { value: new THREE.Vector4(1, 1, 1, 1) } };   // yoK＝強さ（地面、壁、窓、街灯の壁）
  new THREE.TextureLoader().load('./assets/yogore.webp', t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; u.tYm.value = t; }, undefined, () => console.warn('yogore.js：地図 assets/yogore.webp が読めない'));
  const GEN = `uniform sampler2D tYm,tYw,tYh; uniform float yoN; uniform vec4 yoK;
#define YO_P ((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition)
vec2 yoMap(vec2 w){ return textureLod(tYm,(w-vec2(${O.map(v => v.toFixed(1))}))/vec2(${N.map(v => (v * M).toFixed(1))}),0.).rg; }
float yoTaka(vec3 p){ return p.y-textureLod(tYh,(p.xz-vec2(-50.,-92.))/vec2(100.,158.),0.).r; }
float yoH(vec2 i){ return fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453); }
`;
  const JI = `{ vec2 w=vHk; float kl=length(vViewPosition)*(1.+.75*yoN), a=texture2D(tYw,w*.019+.4).r; vec3 k=vec3(.92)*mix(.84,1.08,smoothstep(.28,.72,a));
  if(kl<42.){ float d=yoMap(w).r*${FAR.toFixed(1)}; vec2 bc=textureLod(tYw,w*.17,log2(.104*kl*sqrt(kl)+.01)).gr; float b=bc.x, c=bc.y;   /* 遠く（昼は42m、夜は24mから先）は大きなむらだけにして、計算を省く */
  float fuchi=1.-smoothstep(.05,.45+1.1*b,d+(c-.5)*.5), michi=smoothstep(.9,2.6,d+(b-.5)*1.6), simi=smoothstep(.54,.63,a*.5+b*.35+c*.15), ten=smoothstep(.66,.74,c)*smoothstep(.45,.6,a);
  vec3 q=mix(vec3(.86,.85,.83),vec3(1.05,1.04,1.02),michi)*mix(vec3(1.),vec3(.70,.70,.71),simi)*mix(1.,.80,ten)*mix(.84,1.08,smoothstep(.28,.72,a))*mix(vec3(1.),vec3(.52,.48,.41),fuchi*.85);
  k=mix(q,k,smoothstep(26.,42.,kl)); }
  diffuseColor.rgb*=mix(vec3(1.),k,yoK.x); }
`;
  // 白壁は写真 1130-02 のとおりほぼ無地なので、足元の泥はねだけにする。雨だれ・まだらは入れない
  const KABE = mono => `
#ifndef FLAT_SHADED
{ float kl=length(vViewPosition)*(1.+.75*yoN); vec3 n=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz); float v=(1.-smoothstep(.45,.75,n.y))*(1.-smoothstep(28.,42.,kl));
  if(kl<42.){ vec3 p=YO_P; vec2 ab=textureLod(tYw,vec2(dot(p.xz,n.x>n.z?vec2(.37,1.):vec2(1.,.37)),p.y)*vec2(.17,.11)+.2,log2(.131*kl+.01)).rg; vec3 c=diffuseColor.rgb;
  ${mono ? '' : 'float l=dot(c,vec3(.3,.59,.11)), aka=smoothstep(1.25,1.9,c.r/max(c.b,.004))*(1.-smoothstep(.25,.45,l)); c=mix(c,vec3(l)*vec3(1.38,1.28,1.16),aka*yoK.y*(1.-smoothstep(28.,42.,kl))*(.04+.34*smoothstep(.45,.70,ab.x)));   /* 木：日と雨で色が抜けた所 */'}
  if(v>.01){ float h=yoTaka(p), f=(1.-smoothstep(.0,.20+.75*ab.y*ab.y+.30*ab.x,h))*v*step(-1.2,h); c=mix(c,vec3(.115,.100,.080),f*.50*yoK.y); }   /* 泥はね */
  ${mono && V91 ? `if(v>.01&&kl<26.){ vec2 e=vec2(dot(p.xz,n.x>n.z?vec2(.37,1.):vec2(1.,.37)),p.y); float L=dot(c,vec3(.3,.59,.11)), z=textureLod(tYw,vec2(e.x*.8-e.y*.6,e.x*.6+e.y*.8)*1.37+ab*.5,log2(1.05*kl+.01)).g, r=textureLod(tYw,e*vec2(.71,.06)+.4,log2(.55*kl+.01)).g, s=smoothstep(.15,.45,L); c*=mix(1.,mix(.92,1.05,smoothstep(.3,.7,ab.x))*mix(.88,1.09,smoothstep(.25,.75,z))*(1.-.15*smoothstep(.50,.75,r)*smoothstep(.35,.65,ab.y)),s*v*(1.-smoothstep(14.,26.,kl))); }   /* v91：形を焼いた建物（一井・大東舘・射的など）の一色の明るい壁に、ごく弱い塗りむらと雨だれ（強さは推定）。細かい粒は、同じ模様が20cmごとに並んで見えたので入れない */` : ''}
  diffuseColor.rgb=c; } }
#endif
`;
  const MADO = `vec3 yoMado(vec3 p,vec3 vn){ if(yoN<.5) return vec3(1.); vec3 n=abs((vec4(vn,0.)*viewMatrix).xyz); float h=yoTaka(p), s=n.x>n.z?p.z:p.x; vec2 q=vec2(s/1.85,h/2.7), i=floor(q), f=fract(q); float j=i.x+smoothstep(.93,1.,f.x);
  float a=mix(yoH(i),yoH(i+vec2(1.,0.)),j-i.x), b=mix(yoH(i+7.3),yoH(i+vec2(8.3,7.3)),j-i.x), ue=smoothstep(2.6,3.0,h);
  float k=mix(mix(.80,1.12,a),a<.24?.10:mix(.34,1.30,a),ue); return mix(vec3(1.),k*mix(vec3(1.06,.95,.78),vec3(.95,1.02,1.16),smoothstep(.62,.80,b))*mix(1.12,.80,smoothstep(.25,.95,1.-f.y)),yoK.z*yoN); }
`;
  const kae = (F, a, b, na) => { if (!F.includes(a)) { console.warn('yogore.js：書き足す場所が見つからない', na); return F; } return F.replace(a, () => b); };
  const kiri = [], done = new Set(), kazu = { ji: 0, kabe: 0, mado: 0 };
  scene.traverse(o => { for (const m of [o.material].flat()) { if (!m || done.has(m) || !m.isMeshStandardMaterial) continue; done.add(m);
    const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey, k = k0.call(m), yaki = /^(goza|shateki|yuji|naka|daitokan|ichiikan|ichiimise)/.test(k), mono = yaki && !/^[a-z_]+1/.test(k), ji = /^hikari/.test(k), mado = !!m.emissiveMap && !(m.userData.hiru > 0) || mono;
    const kabe = !ji && !m.userData.ph && !m.transparent && !/^kanban/.test(k) && !(m.userData.hiru > 0) && m.roughness >= .3 && (tatemono.has(m) || yaki); if (!ji && !kabe && !mado) continue; if (m.userData.ph) continue;
    kazu.ji += ji; kazu.kabe += kabe; kazu.mado += mado;
    const f1 = (h, r) => { f0.call(m, h, r); Object.assign(h.uniforms, u); let F = kae(h.fragmentShader, '#include <common>', '#include <common>\n' + GEN + (mado ? MADO : ''), 'common');
      if (ji) { F = kae(F, '#include <alphamap_fragment>', JI + '#include <alphamap_fragment>', 'ji');
        // 小さな石の1枚ごとの差を広げる：ふつうの石に、黒っぽい石と白っぽい石を混ぜる
        if (F.includes('ksM')) F = kae(F, 'float j=smoothstep(.40-px*.5', 'float yk=h2<.13?.62:h2>.90?1.30:mix(.84,1.12,fract(h2*37.)); vec3 yi=mix(vec3(1.05,1.,.92),vec3(.95,1.,1.06),fract(h*53.)); float j=smoothstep(.40-px*.5', 'ishi').replace('vec3 me=vec3(.105', () => 'st*=mix(vec3(1.),yk*yi,yoK.x); vec3 me=vec3(.105'); }
      if (kabe) F = kae(F, '#include <alphamap_fragment>', KABE(mono) + '#include <alphamap_fragment>', 'kabe');
      if (mado && m.emissiveMap) F = kae(F, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=yoMado(YO_P,normalize(vNormal));', 'mado');
      if (yaki && F.includes('gN*vG.x*1.35*')) F = F.replace('gN*vG.x*1.35*', 'gN*vG.x*1.35*yoMado(YO_P,normalize(vNormal))*');
      const na = 'vec3(.10,.068,.042)*smoothstep(3.,10.,q.x)'; if (F.includes(na)) F = F.replace(na, na + '*(yoN>.5&&q.x>3.&&q.y<24.?mix(1.,mix(.38,2.3,yoMap(q.xz).g)*mix(1.25,.55,smoothstep(7.,15.,q.y)),yoK.w):1.)');
      h.fragmentShader = F; };
    const f2 = (h, r) => { f0.call(m, h, r); Object.assign(h.uniforms, u); }, k1 = () => k + '|yo' + +kabe + +mado; kiri.push(on => { m.onBeforeCompile = on ? f1 : f2; m.customProgramCacheKey = on ? k1 : k0; m.needsUpdate = true; }); } });
  // ホテルの客室のガラス（hotel.js）：夜の部屋ごとの色と明るさの差を広げる。白っぽい灯りの部屋を2割ほど混ぜる
  scene.traverse(o => { const m = o.material; if (!m?.isShaderMaterial || done.has(m) || !m.fragmentShader.includes('warm*.85*shade')) return; done.add(m); m.uniforms.yoK = u.yoK; kazu.garasu = (kazu.garasu | 0) + 1;
    const s0 = m.fragmentShader, s1 = kae(kae(s0, 'uniform float night;', 'uniform float night; uniform vec4 yoK;', 'garasu'), 'warm*.85*shade', 'warm*mix(vec3(1.),mix(.40,1.30,h(floor(p.yz*vec2(.32,.21))+5.))*mix(vec3(1.05,.92,.74),vec3(1.25,1.75,2.7),step(.76,h(floor(p.yz*vec2(.32,.21))+9.))),yoK.z)*.85*shade', 'garasu'); kiri.push(on => { m.fragmentShader = on ? s1 : s0; m.needsUpdate = true; }); });
  const kaeru = on => kiri.forEach(f => f(on)); kaeru(true);
  if (typeof window !== 'undefined') window.__yogore = { u, kazu, kaeru };   // 確認用：kaeru(false) で前の見え方、kaeru(true) で新しい見え方。three.js は作り置きのプログラムに戻るとき、もう一方の値の入れ物を使い回すので、前の見え方（f2）にも同じ値を入れておく（無いと、戻したとき絵が壊れる）
}
