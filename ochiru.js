// 落ちる湯（急な樋の先）と、源泉の湧き出し。クラウドの流体計算（tools/make_taki_ochi.py）の絵 assets/ochi/ を流す。?ochi=old・?waku=old で、それぞれ前の描き方に戻る
// 画面が出た後に読み込み、1秒かけて入れ替える。描く回数：落ちる湯は＋1回で、入れ替え後は前の面6枚を消すので差し引き−5回。湧き出しは＋1回
import * as THREE from 'three';
const mae = k => typeof location !== 'undefined' && new URLSearchParams(location.search).get(k) === 'old';
export const OCHI = !mae('ochi'), WAKU = !mae('waku');
const HAYA = .7, BURE = 1 / 240;   // 模様の流れる速さ（1=実際の速さ。1だと1コマに約10cm動いて、塊がちらついて見えるおそれがある）と、流れの向きのぶれ（秒）。どちらも動きを見て決める所
const D = './assets/ochi/', f1 = v => v.toFixed(5), json = async n => { const r = await fetch(D + n); if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); };
const pic = (n, mip) => new THREE.TextureLoader().loadAsync(D + n).then(t => { t.flipY = false; t.wrapT = mip ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mip ? 4 : 1; return t; });
const LIT = 'vec3 lit(vec3 d,vec3 n){return mix(d,n,night);}';
async function dasu({ scene, camera, renderer, rt }, m, uK, owari) {   // 描画プログラムを先に作り、1秒かけて出す
  renderer.setRenderTarget(rt); const p = renderer.compileAsync(m, camera, scene); renderer.setRenderTarget(null); await p; scene.add(m); const t0 = performance.now(), id = setInterval(() => { uK.value = Math.min(1, (performance.now() - t0) / 1000); if (uK.value === 1) { clearInterval(id); owari?.(); } }, 33); return m; }

/** o: scene, camera, renderer, rt, U(共通の値。U.uOchi と U.tO を使う), B(樋の端), jv(飛び出す速さ), dir, sideV, tJet(落ちる秒数), POOL, furui(前の面), karui */
export async function buildOchiru(o) {
  const { U, B, jv, dir, sideV, tJet, POOL, furui, karui } = o, [J, at, mv] = await Promise.all([json('ochi.json'), pic('ochi.webp', 1), pic('ochi_mv.webp')]); mv.wrapT = THREE.RepeatWrapping;
  o.renderer.initTexture(at); o.renderer.initTexture(mv); const pos = [], inf = [], nn = [], idx = [], NI = karui ? 22 : 40, NJ = karui ? 26 : 48, T = tJet * 1.02, up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (const L of [1, 0]) for (let j = 0, b = pos.length / 3; j <= NJ; j++) { const t = T * j / NJ; v.copy(jv).addScaledVector(up, -9.8 * t); n.crossVectors(v, sideV).normalize(); if (n.y < 0) n.negate();   // n：湯の上（外）の面の向き。L=1 は裏の面（左右を裏返し、時刻をずらした同じ絵）。先に描く
    for (let i = 0; i <= NI; i++) { const s = i / NI; p.copy(B).addScaledVector(jv, t).addScaledVector(up, .03 - 4.9 * t * t).addScaledVector(sideV, (s - .5) * J.w).addScaledVector(n, L ? -.05 * Math.min(1, t / .05) : .012 * Math.min(1, t / .03)); pos.push(p.x, p.y, p.z); nn.push(n.x, n.y, n.z); inf.push(s, t, L); if (i && j) { const a = b + (j - 1) * (NI + 1) + i - 1, c = a + NI + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); } } }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nn, 3)); g.setAttribute('info', F(inf, 3)); g.setIndex(idx);
  const YOMI = `uniform sampler2D tA,tM; uniform float time,night,uOchi; const float K=${f1(J.nk)};
    vec2 mvg(float k,vec2 p){ return (textureLod(tM,vec2((k+clamp(p.x,.02,.98))/K,p.y),0.).rg-.50196)*vec2(${f1(2 * J.kmv / J.w)},${f1(2 * J.kmv / J.len)}); }
    vec2 zahyo(vec3 I){ return vec2(I.z>.5?1.-I.x:I.x, fract((I.y-time*${f1(HAYA)})*${f1(J.v0 / J.len)}+I.z*.37)); }
    vec4 kom(vec2 I,float L,float m,vec2 o,vec2 gx,vec2 gy){ float x=abs(fract(I.x*m*.78+o.x+L*.31)*2.-1.); return textureGrad(tA,vec2((3.+.17+.66*x)/K,(I.y-time*${f1(HAYA)})*${f1(J.v0 / J.len)}*m*.72+o.y+L*.43),gx*m*vec2(1.03,.72),gy*m*vec2(1.03,.72)); }   // 細かい粒：よく崩れた段を m 倍に縮めて重ねる（計算の1マス1cmでは出ない数cmの粒。推定）
    vec2 dan(float t){ float f=clamp(t/${f1(J.dt)},0.,K-1.001), k=floor(f); return vec2(k,f-k); }`;   // dan：何段目と何段目の間か。次の段までに動く分だけ前後の絵をずらして混ぜるので、塊が形を変えながら動いて見える
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: U.time, night: U.night, uSd: U.uSd, tW: U.tW, uOchi: U.uOchi, tA: { value: at }, tM: { value: mv } }, side: THREE.DoubleSide, transparent: true, depthWrite: true,   // 奥行きも書く（書かないと、隅の陰が後ろの岩を滝の上に描く。前の滝で起きた）
    vertexShader: `${YOMI} attribute vec3 info; varying vec3 vI,vP,vN,vG; float ta(float k,vec2 p){ return textureLod(tA,vec2((k+clamp(p.x,.02,.98))/K,p.y),2.5).r-.5; }
    void main(){ vI=info; vec2 p=zahyo(info), d=dan(info.y); float h=mix(ta(d.x,p-mvg(d.x,p)*d.y),ta(d.x+1.,p+mvg(d.x+1.,p)*(1.-d.y)),d.y)*${f1(2 * J.hy)}; vN=normal; vG=normalize(cross(normal,vec3(${f1(sideV.x)},0.,${f1(sideV.z)})));
      vec4 w=vec4(position+normal*h*(info.z>.5?-.45:.55)*smoothstep(.0,.03,info.y),1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${YOMI} ${LIT} uniform sampler2D tW; uniform vec3 uSd; varying vec3 vI,vP,vN,vG; vec4 yo(float k,vec2 p,vec2 gx,vec2 gy){ return textureGrad(tA,vec2((k+clamp(p.x,.012,.988))/K,p.y),gx,gy); }
    void main(){ vec2 p=zahyo(vI), d=dan(vI.y), q=vec2(vI.x/K,vI.y*${f1(J.v0 / J.len)}), gx=dFdx(q), gy=dFdy(q); float l=length(vec2(gx.y,gy.y)), b=max(l,${f1(BURE * J.v0 / J.len)})/max(l,1e-6); gx.y*=b; gy.y*=b;   // 流れの向きにだけ読む幅を広げて、ぶれを付ける
      vec2 a=p-mvg(d.x,p)*d.y, c=p+mvg(d.x+1.,p)*(1.-d.y), e=vec2(${f1(.010 / J.w)},${f1(-.018 / J.len)}); vec4 s0=yo(d.x,a,gx,gy), s=mix(s0,yo(d.x+1.,c,gx,gy),d.y);
      vec2 I=vec2(vI.x,vI.y), hk=vec2(${f1(.012)},${f1(-.0035)}); vec4 k1=kom(I,vI.z,2.3,vec2(.13,.21),gx,gy), k2=kom(I,vI.z,4.9,vec2(.57,.63),gx,gy); float e1=k1.r-kom(I+hk,vI.z,2.3,vec2(.13,.21),gx,gy).r, e2=k2.r-kom(I+hk*.5,vI.z,4.9,vec2(.57,.63),gx,gy).r;   // e1・e2：日の来る側とその反対の明るさの差
      float so=smoothstep(.0,.10,vI.y), haji=smoothstep(.30,.42,abs(vI.x-.5)), soko=vP.y-${f1(POOL)}, gg=s.g+((k1.g-.72)*.50+(k2.g-.72)*.42)*so*mix(.45,1.,haji), al=smoothstep(.16,.50,gg)*smoothstep(.02,.16,soko)*uOchi; if(al<.03) discard; float kg=step(.5,d.y); vec2 bp=mix(a,c,kg), bk=vec2(d.x+kg);
      float r0=kg>.5?yo(d.x+1.,c,gx,gy).r:s0.r, rs=(r0-yo(bk.x,bp+vec2(e.x,0.),gx,gy).r)*${f1(2 * J.hy / .010)}, rt=(r0-yo(bk.x,bp+vec2(0.,e.y),gx,gy).r)*${f1(-2 * J.hy / .018)};   // 横と流れの向きの傾き
      vec3 X=vec3(${f1(sideV.x)},0.,${f1(sideV.z)})*(vI.z>.5?-1.:1.), N=normalize(vN+X*rs*.24+vG*rt*.24*sign(dot(vG,vec3(0.,-1.,0.)))), V=normalize(cameraPosition-vP); float ura=dot(vN,V)<0.?-1.:1.; N*=ura; float h=(s.r-.5)*${f1(2 * J.hy)};
      float w=smoothstep(.0,.085,vI.y-.052+((k1.r-.5)*.13+(k2.r-.5)*.08+(k1.b-.6)*.07)*smoothstep(0.,.03,vI.y)+(s.r-.5)*.16+(textureLod(tW,vec2(vI.x*.8,p.y*3.),1.).r-.5)*.05-.012), ku=smoothstep(-.05,.02,h), hi=max(dot(N,normalize(uSd)),0.), ur=.5+.5*N.y, su=pow(max(dot(-V,normalize(uSd)),0.),3.)*(1.-smoothstep(.4,.9,gg));   // w：透けた湯が白く砕ける境目（まっすぐにしない） ku：くぼみの陰 su：薄い所が逆光で透ける
      vec2 mk=vec2(vI.x*${f1(J.w)},(vI.y-time*${f1(HAYA)})*${f1(J.v0 * .6)})+vI.z*.37; vec4 ko3=texture2D(tW,mk*2.9+(k1.rg-.5)*.08);   // いちばん細かい粒（約1〜3cm。推定）
      float tb=clamp(.5+(e1*1.5+e2*1.8)*so+(k1.r-.5)*.34+(k2.r-.5)*.26+(s.r-.5)*.20+((ko3.g-.5)*.55+(ko3.r-.5)*.30)*so,0.,1.), ana=smoothstep(.62,.22,k1.g*.55+k2.g*.45+(s.g-.8)*.3)*so;   // tb：数cmの粒の明暗 ana：湯の切れた小さな穴（青灰色の陰に見える）
      vec3 kage=lit(vec3(.19,.26,.33),vec3(.22,.27,.20)), siro=lit(vec3(.36,.44,.56)*(.66+.34*ur)+vec3(.23,.21,.17)*hi+vec3(.22,.21,.18)*su, vec3(.60,.65,.51)*(.52+.46*ur)); siro=mix(kage,siro,smoothstep(.12,.90,tb)*mix(.72,1.,ku)); siro=mix(siro,kage,ana*.62); vec3 mid=lit(vec3(.40,.56,.505),vec3(.27,.34,.22))*(.72+.30*hi+.50*textureLod(tW,vec2(vI.x*1.26,(vI.y-time)*.22),1.).b);
      float mo=smoothstep(.95,.05,soko); vec3 col=mix(mid,siro,w); col=mix(col,lit(vec3(.43,.52,.62),vec3(.45,.51,.39)),.55*mo*mo); gl_FragColor=vec4(col,al*mix(.97,.95,w)); }` }));   // 下の端は、滝つぼの泡の根もとの色へつなぐ
  m.renderOrder = 9; m.frustumCulled = false; m.name = 'ochiru'; U.tO.value = at; for (const q of furui) q.material.depthWrite = false;
  return dasu(o, m, U.uOchi, () => { for (const q of furui) q.visible = false; });
}

/** 源泉の湧き出し。o: scene, camera, renderer, rt, U, SPR(x, z, 強さ), PW(湯面の高さ), tC(映り込みの絵), karui。場所と強さは今の SPR のまま（写真からは分からないので推定） */
export async function buildWaku(o) {
  const { U, SPR, PW, tC, karui } = o, [J, at] = await Promise.all([json('waku.json'), pic('waku.webp')]), uK = { value: 0 }, S = J.size; o.renderer.initTexture(at);
  // 1か所に大きさ・向き・時刻の違う山を3つ（スマホは2つ）寄せ、ゆがませて重ねる。面のマスは真ん中ほど細かい
  const e = karui ? 26 : 40, NK = karui ? 2 : 3, base = new THREE.PlaneGeometry(2, 2, e, e).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = SPR.length;
  g.setAttribute('spr', new THREE.InstancedBufferAttribute(new Float32Array(SPR.flatMap(([x, z, k], i) => [x, z, k, i])), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: U.time, night: U.night, uSd: U.uSd, tW: U.tW, tA: { value: at }, tC: { value: tC }, uK }, transparent: true, depthWrite: false,
    vertexShader: `uniform sampler2D tA,tW; uniform float time,uK; attribute vec4 spr; varying vec3 vP,vN; varying vec4 vS; varying vec2 vL,vK; const float N=${f1(J.n)}, R=${f1(J.fr)};
    float rn(float a){ return fract(sin(a*12.9898)*43758.5453); }
    vec3 cel(float i,vec2 p){ i=mod(i,R); return textureLod(tA,(vec2(mod(i,N),floor(i/N+.001))+clamp(p,.012,.988))/N,0.).rgb; }
    vec3 yo(vec2 p,float f){ float i=floor(f); vec3 c=mix(cel(i,p),cel(i+1.,p),f-i); return vec3(c.r*${f1(J.hy[1] - J.hy[0])}+${f1(J.hy[0])},c.gb); }
    vec3 yama(vec2 q){ vec3 S=vec3(0.); q+=(textureLod(tW,q*.55+vec2(spr.w*.37,time*.05),2.).rg-.5)*.34+(textureLod(tW,q*1.3+vec2(time*.09,spr.w*.71),1.).gr-.5)*.16;   // 丸い縁を、ゆっくり動く模様でゆがませる
      for(int j=0;j<${NK};j++){ float u=float(j), i=spr.w*3.+u, a=6.283*rn(i+.3), b=6.283*(rn(spr.w+.7)+u*.37)+.25*sin(time*.21+i), o=(u<.5?.10:.30+.26*rn(i+.9)), z=(u<.5?1.05:.50+.45*rn(i+1.7)), t=.5+.5*sin(time*(.5+.5*rn(i+2.1))+i*2.3); vec2 d=(q-vec2(cos(b),sin(b))*o)/z; d=mat2(cos(a),sin(a)*1.25,-sin(a)*.8,cos(a))*d;
        float w=smoothstep(.95,.55,max(abs(d.x),abs(d.y)))*(u<.5?1.:t); if(w>0.) S+=yo(d/${f1(S)}+.5,time*${f1(J.fps)}*(.62+.30*rn(i+3.3))+rn(i+4.1)*64.)*vec3(z,1.,1.)*w; } return S; }
    void main(){ float s=spr.w, k=smoothstep(.25,.85,.5+.30*sin(time*(.23+.09*fract(s*.37))+s*2.1)+.24*sin(time*(.61+.13*fract(s*.71))+s*4.7)+.16*sin(time*(2.1+s*.17)+s)); k=(.5+.5*k)*smoothstep(.1,.9,spr.z)*uK;   // 強まったり休んだりする拍子は、前の池の描き方と同じ式。休む間も半分は残す
      vec2 q=position.xz; q*=(.30+.70*dot(q,q)*.5)*1.62; float sz=.75+.5*spr.z; vec2 l=q/sz; vec3 c=yama(l); float d=.05; vec2 gr=vec2(yama(l+vec2(d,0.)).x-c.x,yama(l+vec2(0.,d)).x-c.x)*k/d; gr/=1.+length(gr)*1.3;   // 傾きの上限：急な所だけが暗い岩を映して黒い線になるのを防ぐ
      vL=q; vK=vec2(k,s); vN=vec3(-gr.x,1.,-gr.y); vS=vec4(c.x*k*sz,c.y*k,c.z*k,1.); vP=vec3(spr.x+q.x,${f1(PW)}+.006+max(c.x*k*sz*.95,-.004),spr.y+q.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `uniform sampler2D tW; uniform samplerCube tC; uniform float time,night,uK; uniform vec3 uSd; varying vec3 vP,vN; varying vec4 vS; varying vec2 vL,vK; ${LIT}
    vec4 kasa(vec4 b,vec3 c,float a){ a=clamp(a,0.,1.); float A=a+b.a*(1.-a); return vec4((c*a+b.rgb*b.a*(1.-a))/max(A,1e-4),A); }
    float awaT(vec2 q,float l){ vec4 a=textureLod(tW,q*1.9,l+.93), b=textureLod(tW,q*5.3+a.rg*.06,l+2.4), c=textureLod(tW,q*11.,l+3.46); return a.g*.33+b.b*.35+c.g*.32; }   // 泡の模様（約15・5・2cm）。枝分かれの中で読むので、細かさは自分で決める
    void main(){ vec2 p=vP.xz, q=vL; float r=length(q), s=vK.y; if(r>1.6||vK.x<.02) discard; vec4 n1=texture2D(tW,p*.42+vec2(time*.02,s*.3)), n2=texture2D(tW,p*1.7+vec2(time*.10,-time*.07)), n3=texture2D(tW,p*4.3-vec2(time*.16,time*.12)); vec2 o=q/max(r,.05); float px=max(length(dFdx(p)),length(dFdy(p))), fd=1.-smoothstep(.02,.09,px), kx=max(vK.x,0.);
      float ru=r+(n1.r-.5)*.55+(n1.g-.5)*.30, en=kx*smoothstep(.10,.38,r)*(1.-smoothstep(.6,1.55,r+(n1.b-.5)*.4))*(.45+2.0*smoothstep(.35,.65,texture2D(tW,o*.23+vec2(s*.19,time*.05)).r))/(1.+r*.7);   // en：波紋の強さ。向きによって強い弱いを付け、きれいな輪にしない
      float f1=ru*15.-time*(6.4+fract(s*.7)*1.3)+s*3., f2=ru*27.-time*9.4+s*5.; vec2 rp=o*(cos(f1)*.46*(1.-smoothstep(.09,.2,px))+cos(f2)*.26*(1.-smoothstep(.05,.12,px)))*en;
      float mz=clamp(kx*1.2,0.,1.)*exp(-r*r*3.2); vec2 ar=((n2.rg-.5)*.42+(n3.rg-.5)*.40*fd)*mz;   // 湧く所の細かい乱れ
      vec3 V=normalize(cameraPosition-vP), N=normalize(vec3(vN.x+rp.x+ar.x,1.,vN.z+rp.y+ar.y)), S=normalize(uSd); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=max(R.y,.05);
      vec4 C=vec4(0.); float mo=clamp(max(smoothstep(.004,.05,vS.x),mz*.75),0.,1.); C=kasa(C,lit(vec3(.36,.56,.47),vec3(.14,.125,.27))*(.86+.30*max(dot(N,S),0.)+1.4*max(vS.x,0.)),mo*.50);   // 湧き上がる濁り
      float kt=dot(vec2(N.x,N.z),normalize(V.xz+1e-4)), sl=length(rp)+length(vN.xz)+length(ar); if(sl>.02) C=kasa(C,textureCube(tC,R,.8).rgb*lit(vec3(.92,1.02,.98),vec3(1.05)),smoothstep(.015,.22,sl)*clamp(F*2.0+.05,0.,.62));
      C=kasa(C,lit(vec3(.76,.88,.84),vec3(.46,.42,.62)),smoothstep(.02,.30,-kt)*.62*clamp(en+mo,0.,1.)); C=kasa(C,lit(vec3(.03,.13,.13),vec3(.03,.025,.08)),smoothstep(.02,.28,kt)*.50*clamp(en+mo,0.,1.));   // 波の向こう向きの面は空を、手前の面は湯の暗さを映す
      float ph=time*(.42+.1*fract(s*.37)), a1=fract(ph), a2=fract(ph+.5), ha=abs(a1*2.-1.); vec2 w1=q/(.75+a1*.6)+vec2(floor(ph)*.37,s*.3), w2=q/(.75+a2*.6)+vec2(floor(ph+.5)*.53+.2,s*.6); float ko=clamp(vS.y*.62+.40*mz+.22*kx*exp(-r*1.9)*smoothstep(.45,.62,n1.g+.2*(n2.r-.5)),0.,.80); if(ko>.05){ float l=log2(max(px*1024.,1.)); float t=mix(awaT(w1,l),awaT(w2,l),ha);   // 泡は外へ流れながら消え、別の泡に入れ替わる
      float d0=t-mix(.66,.42,ko), kei=smoothstep(.05,.15,ko); C=kasa(C,lit(vec3(.52,.70,.62),vec3(.27,.24,.42)),smoothstep(-.10,.10,d0)*kei*.50); float awa=smoothstep(-.02,.28,d0)*kei, tubu=n3.b*.5+textureLod(tW,q*8.3+n2.rg*.1,l+3.05).r*.5; C=kasa(C,lit(vec3(.80,.87,.83),vec3(.31,.28,.45))*(.62+.75*clamp(tubu-.12,0.,.6))*(.80+.25*max(dot(N,S),0.)),awa*(.38+.58*tubu)); }   // まず水中の泡の濁り、その上に水面の泡
      C.rgb+=pow(max(dot(R,S),0.),90.)*lit(vec3(1.5,1.4,1.2),vec3(.4,.32,.25))*(.3+fd)*step(.02,C.a); C.a*=uK*smoothstep(1.58,1.2,r); if(C.a<.01) discard; gl_FragColor=C; }` }));
  m.renderOrder = 2; m.frustumCulled = false; m.name = 'waku'; return dasu(o, m, uK);
}
