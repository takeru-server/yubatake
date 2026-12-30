// 実物の画像を、撮影した位置から立体へ映す（映写機と同じ向き）。撮影地点から見えない面・車などで隠れた所は映さず、作った質感のまま残す
// 画像：assets/daito/P1.webp, P2.webp（tools/make_daito_pano.py、(c) 2026 Google）
import * as THREE from 'three';
import { TOKI } from './hotel.js'; import { V186 } from './sanpo.js';
// 高さは測った値から0.7m下げてある（town.js の DY と同じ）
// 地点：f=画像、at=撮影位置、r=[方位の左,右,見上げ角の下,上]
export const DAITO = { id: 'daito', shots: [{ f: 'daito/P2', at: [-18.21, 6.8, 19.30], r: [-2, 102, -12, 36] }, { f: 'daito/P1', at: [-14.12, 5.75, 31.11], r: [-14, 150, -24, 64], far: 18.5 }],
  // 1つの面には1つの地点の画像だけを使う（2枚を混ぜると文字が二重になる）。湯畑側を向いた面と黒い平屋は近いP1、ほかはP2を先に使う
  mix: 'if((w.x>-16.2&&w.z>37.2&&w.y<7.15)||(w.x>-15.4&&w.z>33.4&&w.y<4.95)) return vec4(0.); /* 手前の棟の1階と、その前の台：近すぎて写真が斜めに流れるので、塗り壁と窓の形だけにする */ if(w.x<-38.4&&w.z<51.2||w.x<-43.2&&w.x>-46.4&&w.y>8.56&&w.z<60.38) return vec4(0.); /* 奥の棟の湯畑側の面と、その下の長い庇・戸：写真が一部にしかなく、境目がちぎれ、歩くと写真と作った色が入れ替わってちらつくので、作った質感だけにする */ bool one=(w.z<53.&&abs(dot(N,vec3(.844,0.,-.535)))>.8)||(w.y<8.45&&w.z<40.); return one?over(p1,p0):over(p0,p1);' };
export const HIRA = { id: 'hira', shots: [{ f: 'hira/P2', at: [-18.21, 6.8, 19.30], r: [62, 164, -31, 53] }, { f: 'hira/P1', at: [-14.12, 5.75, 31.11], r: [120, 182, -5, 45] }, { f: 'hira/P3', at: [-20.973, 7.149, 6.138], r: [38, 62, -6, 31] }],
  // v186：左の横の壁と、その脇の低い小屋には写真を映さない（撮影地点からほとんど真横に見える面で、のれんや軒の色が横へ伸びて、橙と茶の筋になっていた）
  mix: (V186 ? 'vec2 ho=vec2(dot(w.xz-vec2(-27.93,25.65),vec2(.212,-.977)),dot(w.xz-vec2(-27.93,25.65),vec2(.977,.212))); if(ho.x<.02||ho.x<.5&&(abs(dot(N,vec3(.212,0.,-.977)))>.6||ho.y<-.15&&ho.y>-7.)) return vec4(0.); ' : '') + 'if(abs(dot(N,vec3(.212,0.,-.977)))>.8&&w.y>8.&&w.y<14.5) { if(dot(w.xz-vec2(-27.93,25.65),vec2(.212,-.977))<7.5) p2.a=0.; return over(over(p2,p0),p1); } return over(over(p0,p1),p2);' };
// P1の位置は、この建物の点がP2・P3と合うように合わせ直した値。P2は逆光なので後に回し、近くで写っている1階だけ先に使う
export const KURO = { id: 'kuro', shots: [{ f: 'kuro/P1', at: [-13.568, 5.40, 31.226], r: [164, 190, -6, 28] }, { f: 'kuro/P2', at: [-18.21, 6.8, 19.30], r: [126, 190, -14, 54] }, { f: 'kuro/P3', at: [-20.973, 7.149, 6.138], r: [50, 100, -26, 62] }],
  mix: 'if(dot(w.xz-vec2(-26.26,15.42),vec2(.184,-.983))>6.17&&w.y<12.) return p2; if(abs(dot(N,vec3(.184,0.,-.983)))>.8) return over(over(p2,p0),p1); if(w.y<8.) return over(over(p1,p2),p0); return over(over(p0,p2),p1);' };
export function photoKit({ id, shots: SHOT, mix }) {
  const u = { uPh: { value: 0 } }; SHOT.forEach((s, i) => { const t = new THREE.TextureLoader().load('./assets/' + s.f + '.webp'); t.anisotropy = 8; t.premultiplyAlpha = false; u['uP' + i] = { value: t }; s.rt = new THREE.WebGLCubeRenderTarget(window.KARUI ? 512 : 1024, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); u['uD' + i] = { value: s.rt.texture }; });
  const DT = new THREE.TextureLoader().load('./assets/detail.webp'); DT.wrapS = DT.wrapT = THREE.RepeatWrapping; DT.anisotropy = 8; u.uDt = { value: DT };
  const v3 = a => `vec3(${a.map(v => v.toFixed(3)).join(',')})`;
  const decl = `${(q => q ? `const float zz${q}=${q}.;\n` : '')(new URLSearchParams(location.search).get('cold'))}uniform sampler2D ${SHOT.map((_, i) => 'uP' + i)}; uniform samplerCube ${SHOT.map((_, i) => 'uD' + i)}; uniform float uPh; uniform sampler2D uDt;
  // 近づいたときのぼけを補う細かい質感：暗い木には縦の木目、明るい壁には漆喰のざらつき、屋根には粒
  vec3 phDetail(vec3 c, vec3 w, vec3 N){ vec3 T=abs(N.y)>.8?vec3(1.,0.,0.):normalize(cross(N,vec3(0.,1.,0.))); vec2 q=abs(N.y)>.8?w.xz:vec2(dot(w,T),w.y); vec3 a=texture2D(uDt,q*.5).rgb-.5, b=texture2D(uDt,q*1.73+.37).rgb-.5; float l=dot(c,vec3(.3,.59,.11)), k=smoothstep(.42,.22,l); float d=mix((a.g+b.g*.8)*.11,(a.r+b.r*.7)*.5,k)+b.b*.06; return c*(1.+d)+k*max(d,0.)*.015; }
  vec4 over(vec4 a, vec4 b){ float k=a.a+(1.-a.a)*b.a; return k<.004?vec4(0.):vec4((a.rgb*a.a+b.rgb*(1.-a.a)*b.a)/k,k); }
  float phVis(samplerCube c, vec3 d, float l, float tol, vec3 a, vec3 b){ float v=0.; for(int i=0;i<5;i++){ vec3 q=d+(i==1?a:i==2?-a:i==3?b:i==4?-b:vec3(0.)); v+=step(l-tol,textureLod(c,q,0.).r); } return smoothstep(.55,1.,v/5.); }
  vec4 phOne(sampler2D t, samplerCube c, vec3 o, vec4 r, float far, vec3 w, vec3 N){ vec3 d=w-o; float l=length(d); d/=l; float cs=abs(dot(N,d));
  #ifdef PH_TOP // 屋根の上の面：下から見えない所には映さない
    if(abs(N.y)>.3&&dot(N*sign(N.y),d)>-.04) return vec4(0.);
  #endif
    float e=-.8660254*d.x+.5*d.z, n=.5*d.x+.8660254*d.z; vec2 q=vec2((mod(degrees(atan(e,n))-r.x+90.,360.)-90.)/(r.y-r.x),(degrees(asin(d.y))-r.z)/(r.w-r.z)); if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return vec4(0.);
    vec3 a=normalize(cross(d,vec3(0.,1.,0.)))*.0022, b=normalize(cross(a,d))*.0022; vec4 s=texture2D(t,q); float al=smoothstep(.5,.95,s.a)*smoothstep(.05,.16,cs)*phVis(c,d,l,.2+l*.006/max(cs,.12),a,b); return vec4(s.rgb,al*(1.-smoothstep(far-1.5,far+1.5,l))); }
  // 戻り値：rgb=画面に出したい色(sRGB)、a=写真を使う割合
  vec4 phMix(vec3 w, vec3 N){ ${SHOT.map((q, i) => `vec4 p${i}=phOne(uP${i},uD${i},${v3(q.at)},vec4(${q.r.map(v => v.toFixed(1))}),${(q.far || 90).toFixed(1)},w,N);`).join(' ')} ${mix} }
  vec4 photo(vec3 w, vec3 N){ vec4 c=phMix(w,N); return vec4(c.rgb,c.a*uPh); }
  // 仕上げの明るさ調整(ACES)で元の色に戻るよう、逆向きに計算しておく
  vec3 phLight(vec3 s){ vec3 y=min(pow(max(s,0.),vec3(2.2)),vec3(.945)), a=2.51-2.43*y, b=.03-.59*y; return (-b+sqrt(b*b+.56*a*y))/(2.*a)/1.22; }\n`;
  // 大東舘の白壁は、日なたの色（CC0写真 1130-11）に寄せる
  const warm = id === 'daito' ? 'vec3 phWarm(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return mix(c,min(c*vec3(1.15,1.09,.965),1.),smoothstep(.45,.68,l)*(1.-uAsa)); }\n' : id === 'kuro' ? 'vec3 phWarm(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return c*mix(mix(.14,.36,uAsa),1.,smoothstep(.30,.56,l)); }\n' : 'vec3 phWarm(vec3 c){ return c; }\n';   // 黒い板壁は、CC0写真 1130-11 では日陰でほぼ黒い
  const patch = h => { Object.assign(h.uniforms, u); h.vertexShader = 'varying vec3 vPw;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPw = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    h.fragmentShader = 'varying vec3 vPw;\n' + decl + TOKI + warm + h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec3 phN = normalize( cross( dFdx( vPw ), dFdy( vPw ) ) ); vec4 ph = photo( vPw, phN ); ph.rgb = phDetail( ph.rgb, vPw, phN ); diffuseColor.rgb = mix( diffuseColor.rgb, pow( ph.rgb, vec3( 2.2 ) ) * .85, ph.a );').replace('#include <opaque_fragment>', 'outgoingLight = mix( mix( outgoingLight, phLight( pow( diffuseColor.rgb, vec3( .4545 ) ) ), .6 * uPh * ( 1. - uNt ) ), phLight( toki( phWarm( ph.rgb ), normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ) ) ), ph.a * ( 1. - uNt ) );\n#include <opaque_fragment>'); };
  // 撮影地点から見て、いちばん手前にある面までの距離を1度だけ測る
  const shoot = (renderer, scene) => { const hid = [], m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 p; void main(){gl_FragColor=vec4(distance(p,cameraPosition),0.,0.,1.);}' }); scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && !o.material?.userData?.ph && o.visible) { hid.push(o); o.visible = false; } });
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear, bg = scene.background; scene.background = null; scene.overrideMaterial = m; renderer.setClearColor('#fff', 1); renderer.autoClear = true; for (const s of SHOT) { const c = new THREE.CubeCamera(.2, 200, s.rt); c.position.set(...s.at); const keep = u.uPh.value; c.update(renderer, scene); u.uPh.value = keep; }
    renderer.setClearColor(cc, ca); renderer.autoClear = ac; scene.overrideMaterial = null; scene.background = bg; hid.forEach(o => o.visible = true); u.uPh.value = 1; };
  return { id, u, decl, patch, shoot };
}
