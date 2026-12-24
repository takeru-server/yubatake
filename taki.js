// 急な樋の湯が落ちる滝つぼの湯面。クラウドの流体計算の絵 assets/ochi/awa.webp（高さ・泡・陰、64コマ）を流す。?taki=old で前の描き方に戻る
// 画面が出た後に読み込み、1秒かけて前の描き方と入れ替える。描く回数は＋1回。しぶきと水煙は shibuki.js
import * as THREE from 'three'; import { IRO, V99, pic, json, D } from './ochiru.js';
export const TAKI = typeof location === 'undefined' || new URLSearchParams(location.search).get('taki') !== 'old';
/** o: scene, camera, renderer, U(共通の値), HIT, dir(湯の飛ぶ向き), POOL, sibuki(前のしぶきの点), uK(0→1 で入れ替える値), karui, rt(3Dを描く先。描画プログラムを同じ条件で先に作るため), D2(絵の置き場) */
export async function buildTaki({ scene, camera, renderer, U, HIT, dir, POOL, sibuki, uK, karui, rt, D2 = D }) {
  const f1 = v => v.toFixed(5), [JJ, awa, mv] = await Promise.all([json('ochi.json', D2), pic('awa.webp', 0, D2), pic('awa_mv.webp', 0, D2)]), J = JJ.awa, [a0, a1, b0, b1] = J.box, X = dir, Z = new THREE.Vector3(-dir.z, 0, dir.x);   // 局所の x=湯の進む向き y=上 z=西
  const M = new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, 1, 0), Z).setPosition(HIT.x, POOL, HIT.z), u = { ...U, tN: { value: awa }, tV: { value: mv }, uK };
  // コマの間は、動きの向きにずらした前後の2枚を混ぜる。同じ絵を半周ずらした2つめと、ゆっくり動くまだら模様で入れ替え、2.7秒ごとのくり返しを気づきにくくする
  const YOMI = `uniform sampler2D tN,tV,tW; uniform float time,night,uK; const vec4 BX=vec4(${[a0, b0, 1 / (a1 - a0), 1 / (b1 - b0)].map(f1).join()});
    vec2 cel(float i,vec2 p){ i=mod(i,${f1(J.fr)}); return (vec2(mod(i,${f1(J.n)}),floor(i/${f1(J.n)}+.001))+clamp(p,.008,.992))/${f1(J.n)}; }
    vec2 ug(float i,vec2 p){ return (textureLod(tV,cel(i,p),0.).rg-.50196)*${f1(2 * J.kmv)}*BX.zw; }
    vec3 koma(vec2 p,float t){ float f=t*${f1(J.fps)}, i=floor(f), k=f-i; return mix(textureLod(tN,cel(i,p-ug(i,p)*k),0.).rgb,textureLod(tN,cel(i+1.,p+ug(i+1.,p)*(1.-k)),0.).rgb,k); }
    vec3 yomi(vec2 l){ vec2 p=(l-BX.xy)*BX.zw; float m=smoothstep(.42,.58,textureLod(tW,l*.11+vec2(time*.021,-time*.017),2.).r); vec3 r=vec3(0.); if(m<.99) r+=koma(p,time)*(1.-m); if(m>.01) r+=koma(p,time+${f1(J.fr / J.fps * .47)})*m; return r/(step(m,.99-1e-6)*(1.-m)+step(.01+1e-6,m)*m); }
    float taka(float r){ return ${f1(J.hy[0])}+r*${f1(J.hy[1] - J.hy[0])}; }
    float uchi(vec2 l){ return smoothstep(-.02,.22,l.y+1.10-.175*l.x)*smoothstep(3.65,2.7,l.x)*smoothstep(-1.05,-.15,l.x)*smoothstep(2.45,1.5,l.y); }`;   // uchi：仕切りの岩の内側。崖の足元・西の岸・流れの先へ向けて、なだらかに0になる（紙を切ったような縁を出さない）
  const g = new THREE.PlaneGeometry(a1 - a0, b1 - b0, karui ? 60 : 110, karui ? 46 : 84); g.rotateX(-Math.PI / 2); g.translate((a0 + a1) / 2, 0, (b0 + b1) / 2);
  const men = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true,
    vertexShader: `${YOMI} varying vec3 vP; varying vec2 vL,vS; varying float vH; float tk(vec2 l){ return taka(yomi(l).r)*1.25+(textureLod(tW,vec2(l.x-time*.55,l.y)*.95,2.).r-.5)*.07*uchi(l); }
    void main(){ vL=position.xz; float h=tk(vL); vS=(vec2(tk(vL+vec2(.05,0.)),tk(vL+vec2(0.,.05)))-h)/.05; vH=h; vec4 w=modelMatrix*vec4(position.x,max(h,-.01)*uK+.035,position.z,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,   // 水面より低い所は、前からある水面に隠れて縁の立った穴に見えるので、ほぼ0で止める
    fragmentShader: `uniform float asa; ${YOMI} ${IRO} uniform vec3 uSd; varying vec3 vP; varying vec2 vL,vS; varying float vH;
    vec4 moyo(vec2 l,float fd){ ${V99 ? 'vec4 b=texture2D(tW,l*1.15), a=texture2D(tW,l.yx*vec2(.55,.34)+(b.rg-.5)*.22,2.5), c=texture2D(tW,l*4.3+b.rg*.12); return vec4((b.r-.5)*.80+(a.b-.5)*.35,(c.r-.5)*.55+(a.b-.5)*.30+(b.g-.5)*.25*fd,(c.r-.5)*fd*.7,abs(b.r*.7+a.b*.3-.5));   /* v99：やわらかい泡の塊に、流れの向きの薄い筋を重ねる（写真 1129-15 の仕切り岩の奥の白い流れ）。筋だけにすると、はけで引いた線に見えた */' : 'vec4 a=texture2D(tW,l*.85), b=texture2D(tW,l*2.3+a.rg*.10), c=texture2D(tW,l*5.6+b.rg*.05);'} return vec4((a.r-.5)*.6+(b.r-.5)*.6,(b.g-.5)*.6+(c.g-.5)*.8*fd,(c.r-.5)*fd,abs(b.r*.6+a.g*.4-.5)); }
    void main(){ float un=uchi(vL); vec2 p=vP.xz; float px=max(length(dFdx(p)),length(dFdy(p))), fd=1.-smoothstep(.006,.04,px); vec3 s=yomi(vL); if(un<.01&&s.g<.03) discard;
      vec2 o=vL-vec2(-.15,0.); float r=length(o), ka=exp(-dot(o/vec2(.72,.70),o/vec2(.72,.70)));   // ka：湯が当たる所。水煙と同じ色にして境目を出さない
      vec2 ve=o/(r+.30)*(1.7*exp(-r*.55)+.22)+vec2(.30,0.); float T=.95, ph=time/T, f1=fract(ph), f2=fract(ph+.5), ha=abs(f1*2.-1.);   // 細かい模様は、当たる所から外へ流す。2つの位相を入れ替え、伸びきる前に戻す
      vec4 m=mix(moyo(vL-ve*(f1-.5)*T+floor(ph)*vec2(.37,.61),fd),moyo(vL-ve*(f2-.5)*T+floor(ph+.5)*vec2(.53,.29)+.4,fd),ha);
      ${V99 ? 'un*=smoothstep(.02,.62,un+m.x*1.1+m.y*.5+.55*exp(-r*r*.5)); s.b=mix(1.,s.b,.35); s.g*=mix(.72,1.,ka);   // v99：泡の外の縁をちぎる。計算の絵の丸い盛り上がりの陰を弱める\n' : ''} float usu=un*(.34+.66*exp(-r*r*.16)), g=max(s.g,.9*ka*un), t=g+(m.x*.55+m.y*.42)*smoothstep(0.,.3,g+usu*.35)*(1.-.8*ka), awa=smoothstep(.24,.80,t+usu*.36), ito=smoothstep(.10,.0,m.w)*usu*(1.-awa);   // usu：空気を含んで白く濁った湯 ito：泡と泡の間の細い筋
      float al=clamp(max(awa*.97,usu*(.80+.5*m.x)+ito*.30),0.,1.)*smoothstep(0.,.10,max(un,s.g*un*3.))*uK; if(al<.01) discard;
      vec2 j=vS*${V99 ? '.32' : '.9'}+vec2(m.y*1.1,m.z*1.2+m.x*.25)*vec2(.85,-.85); j*=1.-.75*ka; vec3 N=normalize(vec3(-j.x*${f1(X.x)}-j.y*${f1(Z.x)},1.,-j.x*${f1(X.z)}-j.y*${f1(Z.z)})), V=normalize(cameraPosition-vP), L=normalize(uSd);
      float sk=.5+.5*dot(N,normalize(vec3(.1,.85,.5))), so=clamp(${V99 ? '.72+vH*.6' : '.60+vH*1.6'}+m.y*1.05+m.x*.38+(ito-.3*awa)*.25-(1.-s.b)*1.1,0.,1.3), F=.02+.98*pow(1.-max(dot(N,V),0.),5.);   // so：盛り上がりは明るく、くぼみは青灰に沈む
      vec3 siro=mix(KAGE*vec3(.80,.92,.84),AKARI*vec3(1.02,1.14,1.0),smoothstep(.10,.62,so)); siro=mix(siro,AKARI*vec3(1.70,1.98,1.62),smoothstep(.50,1.08,so)*smoothstep(.55,.95,sk)); siro*=.58+.50*sk; siro+=HINA*pow(max(dot(-V,L),0.),3.)*.07*smoothstep(.7,1.1,so);
      vec3 mizu=iro3(mix(vec3(.030,.095,.088),vec3(.085,.130,.158),smoothstep(.1,.8,usu)),mix(vec3(.08,.22,.205),vec3(.20,.31,.37),smoothstep(.1,.8,usu)),mix(vec3(.15,.21,.13),vec3(.22,.26,.18),smoothstep(.1,.8,usu)))*(.70+.45*sk)*(.45+.55*s.b)+KAGE*F*.9;   // すき間：空気を含んだ湯の青緑
      vec3 col=mix(mizu,siro,clamp(awa+ito*.35,0.,1.)); col=mix(col,AWA*(.92+.3*m.x),.72*ka); gl_FragColor=vec4(col,al); }` }));
  men.renderOrder = 2; men.name = 'taki'; men.frustumCulled = false; men.matrixAutoUpdate = false; men.matrix.copy(M); renderer.initTexture(awa); renderer.initTexture(mv); renderer.setRenderTarget(rt); const p = renderer.compileAsync(men, camera, scene); renderer.setRenderTarget(null); await p; scene.add(men); men.updateMatrixWorld(true);
  const t0 = performance.now(), id = setInterval(() => { uK.value = Math.min(1, (performance.now() - t0) / 1000); if (uK.value === 1) { clearInterval(id); sibuki.geometry.setDrawRange(1000, 300); } }, 33);   // 前のしぶきのうち、この滝の1000粒（大きさのそろった丸い点）をやめ、ほかの滝の300粒は残す
  return men;
}
