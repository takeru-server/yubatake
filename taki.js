// 急な樋の湯が滝つぼに落ちる所：白く泡立つ盛り上がりと、跳ねるしぶき。PCの流体計算（tools/make_taki_sim.py）の結果 assets/taki/ をくり返し流す。?taki=old で前の描き方に戻る
// 画面が出た後に読み込み、1秒かけて前の描き方と入れ替える。描く回数は＋2回（水面1、しぶき1）。前のしぶきの点はそのまま残す
import * as THREE from 'three';
export const TAKI = typeof location === 'undefined' || new URLSearchParams(location.search).get('taki') !== 'old';
/** o: scene, camera, renderer, U(共通の値), HIT, dir(湯の飛ぶ向き), POOL, sibuki(前のしぶきの点), uK(0→1 で入れ替える値), karui, rt(3Dを描く先。描画プログラムを同じ条件で先に作るため) */
export async function buildTaki({ scene, camera, renderer, U, HIT, dir, POOL, sibuki, uK, karui, rt, D = './assets/taki/' }) {
  const L = new THREE.TextureLoader(), T = n => L.loadAsync(D + n).then(t => { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false; return t; });
  const [J, bin, nami, mv] = await Promise.all([fetch(D + 'taki.json').then(r => { if (!r.ok) throw new Error('taki.json ' + r.status); return r.json(); }), fetch(D + 'shibuki.bin').then(r => r.arrayBuffer()), T('nami.webp'), T('nami_mv.webp')]);
  const [a0, a1, b0, b1] = J.box, side = new THREE.Vector3(dir.z, 0, -dir.x), LOOP = J.fr / J.fps, u = { ...U, tN: { value: nami }, tV: { value: mv }, uK }, f1 = v => v.toFixed(5);
  const M = new THREE.Matrix4().makeBasis(dir, new THREE.Vector3(0, 1, 0), side.clone().negate()).setPosition(HIT.x, POOL, HIT.z);   // 局所の x=飛ぶ向き y=上 z=横（右手系にするため side の逆）。計算は左右対称なので、裏返しても同じ
  const X = dir, Z = side.clone().negate();
  // コマの読み出し。間のコマは、動きの向きにずらした前後の2枚を混ぜて作る。同じ計算の左右を裏返して時刻を半周ずらした2つめを、ゆっくり動くまだら模様で入れ替え、2.7秒ごとのくり返しを気づきにくくする
  const YOMI = `uniform sampler2D tN,tV,tW; uniform float time,night,uK; const vec4 BX=vec4(${[a0, b0, 1 / (a1 - a0), 1 / (b1 - b0)].map(f1).join()});
    vec2 cel(float i,vec2 p){ i=mod(i,${f1(J.fr)}); return (vec2(mod(i,${f1(J.n)}),floor(i/${f1(J.n)}+.001))+clamp(p,.012,.988))/${f1(J.n)}; }
    vec2 ug(float i,vec2 p){ return (textureLod(tV,cel(i,p),0.).rg-.50196)*${f1(2 * J.kmv)}; }
    vec4 koma(vec2 p,float t){ float f=t*${f1(J.fps)}, i=floor(f), k=f-i; return mix(textureLod(tN,cel(i,p-ug(i,p)*k),0.),textureLod(tN,cel(i+1.,p+ug(i+1.,p)*(1.-k)),0.),k); }
    float maz(vec2 p){ return smoothstep(.44,.56,textureLod(tW,p*.11+vec2(time*.021,-time*.017),2.).r); }
    vec4 yomi(vec2 l){ vec2 p=(l-BX.xy)*BX.zw; float m=maz(l); vec4 r=vec4(0.); if(m<.99) r+=koma(p,time)*(1.-m); if(m>.01) r+=koma(vec2(p.x,1.-p.y),time*.93+${f1(LOOP * .47)})*m; return (r/(step(m,.99-1e-6)*(1.-m)+step(.01+1e-6,m)*m)).grba; }   // 画像は R=高さ G=泡 B=陰。ここから先は r=泡 g=高さ b=陰 で使う
    float taka(vec4 s){ return (${f1(J.hy[0])}+s.g*${f1(J.hy[1] - J.hy[0])})*.47; }`;   // 高さは計算の結果の約半分にする（そのままだと雪の山に見える）
  // 泡・高さ・陰は頂点で読んで画素へ渡す（マスの間隔は約4cm）。それより細かい泡のむらは、画素の側の模様で足す。画素ごとにコマを読まないので、滝つぼに寄った時に軽い
  const MOYO = `vec2 na(vec2 l){ return l*.95-vec2(time*.62,0.); }`;   // 流れに乗せた模様の座標（1枚が約1m）。向きによる伸び縮みを付けない（付けると放射状の筋に見える）
  const HIROI = `float shikiri(vec2 l){ return smoothstep(-.05,.16,l.y+1.10-.175*l.x)*(1.-smoothstep(3.1,3.6,l.x)); }`, a2 = 3.7, b2 = 2.5;   // 岩の仕切りの内側（東は岩の列、西は岸、手前は岸の岩まで）を泡で満たし、外の緑の湯には出さない。写真 1129-15 からの推定
  const g = new THREE.PlaneGeometry(a2 - a0, b2 - b0, karui ? 56 : 100, karui ? 44 : 78); g.rotateX(-Math.PI / 2); g.translate((a0 + a2) / 2, 0, (b0 + b2) / 2);
  const men = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, vertexShader: `${YOMI} ${MOYO} ${HIROI} varying vec3 vP,vA; varying vec2 vL,vS;
    const float HZ=${f1(-J.hy[0] / (J.hy[1] - J.hy[0]))}; float tk(vec2 l,out vec4 s){ s=yomi(l); vec2 q=na(l); float sk=shikiri(l), nk=smoothstep(${f1(a1)},${f1(a1 - .5)},l.x)*smoothstep(${f1(b1)},${f1(b1 - .35)},l.y); s.rg=mix(vec2(0.,HZ),s.rg,nk); s.r=max(s.r,.30+.50*exp(-max(l.x,0.)*.50-l.y*l.y*.16)+(textureLod(tW,q*.45+.2,2.).r-.5)*.5)*sk;  return max(taka(s),0.)+(textureLod(tW,q*1.9,2.).r+textureLod(tW,q*3.7+.37,2.).r-.9)*.045*smoothstep(.1,.6,s.r); }   // 大きなこぶは低くし、10〜20cmおきの低い波を足す
    void main(){ vL=position.xz; vec4 s,z; float h=tk(vL,s); vS=(vec2(tk(vL+vec2(.045,0.),z),tk(vL+vec2(0.,.045),z))-h)/.045; vA=vec3(s.r,h,s.b); vec4 w=modelMatrix*vec4(position.x,max(h,0.)*uK+.03,position.z,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,   // 水面より低い所は、前からある水面に隠れて縁の立った穴に見えるので、高さは0で止める
    fragmentShader: `uniform sampler2D tW; uniform float time,night,uK; ${MOYO} uniform vec3 uSd; varying vec3 vP,vA; varying vec2 vL,vS; vec3 lit(vec3 d,vec3 n){return mix(d,n,night);}
    void main(){ if(vA.x<.01&&vL.x>.7) discard; vec2 p=vP.xz, q=na(vL); vec3 ax=vec3(${f1(X.x)},0.,${f1(X.z)}), az=vec3(${f1(Z.x)},0.,${f1(Z.z)});
      float px=max(length(dFdx(p)),length(dFdy(p))), fd=1.-smoothstep(.006,.035,px); vec2 k=(vL-vec2(.10,0.))/vec2(.75,.95); float ka=exp(-dot(k,k));   // ka：湯が当たる所のかすみ。白くかすませ、でこぼこを見せない
      vec4 c1=texture2D(tW,q), c2=texture2D(tW,q*2.6+c1.rg*.10-vec2(time*.35,0.));   // r は大きいむら（約20cm・8cm）、g は細かい泡（約4cm・1.5cm）
      float f=max(vA.x,.95*ka), m=(c1.r-.5)*.75+(c2.r-.5)*.55+((c1.g-.5)*.34+(c2.g-.5)*.30)*fd;   // m：泡のむら。泡が少ない端ほど効いて、ちぎれて見える
      float t=f+m*(1.-.75*ka)*mix(1.,.55,smoothstep(.4,.9,f)), al=max(smoothstep(.10,.34,t),.85*smoothstep(.10,.30,f))*smoothstep(0.,.14,f)*uK; if(al<.015) discard;
      vec2 j=vS*.55+((c1.rg-.5)*vec2(.35,.8)+(c2.gg-.5)*vec2(.9,-.7)*fd); j*=1.-.8*ka; vec3 N=normalize(vec3(0.,1.,0.)-ax*j.x-az*j.y), V=normalize(cameraPosition-vP), Ls=normalize(uSd);
      float awa=smoothstep(.16,.66,t), hi=max(dot(N,Ls),0.), ur=.5+.5*N.y, su=pow(max(dot(-V,Ls),0.),3.)*smoothstep(.03,.18,vA.y);   // su：逆光で薄い山が透けて光る
      vec3 siro=lit(vec3(.60,.70,.76)*(.62+.38*ur)+vec3(.40,.35,.27)*hi+vec3(.22,.21,.18)*su, vec3(.74,.80,.62)*(.50+.45*ur)); siro*=lit(vec3(.41,.51,.62),vec3(.66))*(1.+.75*(texture2D(tW,q*.42+c1.gr*.06).g-.5)+.35*(c1.r-.5)); siro*=mix(.90,1.05,vA.z)*(1.+(.16*(c2.r-.5)+(.42*(c1.g-.5)+.46*(c2.g-.5))*fd)*(1.-.8*ka)); siro=mix(siro,lit(vec3(.43,.52,.62),vec3(.45,.51,.39))*(1.+.45*(c1.r-.5)),.60*ka);      // 白は青み
      vec3 mizu=mix(lit(vec3(.10,.27,.24),vec3(.30,.42,.30)),lit(vec3(.30,.49,.52),vec3(.42,.52,.40)),smoothstep(0.,.55,f));                                        // 泡が切れた所：空気を含んだ明るい青緑
      gl_FragColor=vec4(mix(mizu,siro,awa),al*mix(.72,.96,awa)); }` }));
  men.renderOrder = 2; men.name = 'taki_men';
  // しぶき：1粒ずつの飛び出す位置・速さ・時刻は計算の結果。あとは放物線なので画面側で動かせ、くり返しの継ぎ目が出ない。
  // 粒は丸い点にせず、画面の上で動く向きに伸ばす（1/60秒に動く長さ）。4つに1つは、縁の崩れた大きい塊にして水煙へつなぐ
  const q = new Int16Array(bin), n = Math.min(J.drops, karui ? 900 : 1600), P = new Float32Array(n * 3), W = new Float32Array(n * 3), K = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = J.sc.map((k, j) => q[i * 8 + j] / 32767 * k); P.set([v[0], v[2], v[1]], i * 3); W.set([v[3], v[5], v[4]], i * 3); K.set([v[6], Math.max(v[7], .05), i % 4 ? (i * .61803) % 1 : 2 + (i * .61803) % 1], i * 3); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(P, 3)); gp.setAttribute('vel', new THREE.BufferAttribute(W, 3)); gp.setAttribute('k', new THREE.BufferAttribute(K, 3));
  const tubu = new THREE.Points(gp, new THREE.ShaderMaterial({ uniforms: { ...U, uK, px: sibuki.material.uniforms.px }, transparent: true, depthWrite: false, vertexShader: `attribute vec3 vel,k; uniform float time,px,uK; varying float A,B,R,H; varying vec2 Du; void main(){ float n=floor((time-k.x)/${f1(LOOP)}), t=time-k.x-n*${f1(LOOP)}, f=t/k.y, r=fract(sin(mod(n,97.)*12.99+k.z*78.23)*43758.5); B=step(1.5,k.z); R=k.z*37.;
      vec3 v=vel*(.86+.28*r), q=position; float mi=r<.5?1.:-1.; q.z*=mi; v.z*=mi; q+=v*t; q.y+=.05; q.y-=4.9*t*t; v.y-=9.8*t; vec4 e=modelViewMatrix*vec4(q,1.); vec3 ve=(modelViewMatrix*vec4(v,0.)).xyz; vec2 sv=ve.xy-e.xy/e.z*ve.z;   // 周ごとに左右と勢いを変える
      float d=mix(.007+.014*pow(fract(k.z*7.3),3.),.34+.60*f,B), l=length(sv), L=mix(d+l*.0167,d,B), s=px*L/-e.z; Du=l>1e-3?sv/l:vec2(0.,1.); H=d/L;
      A=(f<1.?1.:0.)*uK*mix(.85*(1.-f*.4),.20*smoothstep(0.,.2,f)*(1.-f)*smoothstep(1.2,3.,-e.z),B)*min(1.,px*d/-e.z/1.2); H=max(H,min(1.,1.2/max(s,1.2))); gl_PointSize=clamp(s,2.,${karui ? '90.' : '190.'}); gl_Position=A>.002?projectionMatrix*e:vec4(2.,2.,2.,1.); }`,   // 小さすぎる粒は、太さを保って薄くする（ちらつき防止）
    fragmentShader: `uniform float night; uniform sampler2D tW; varying float A,B,R,H; varying vec2 Du; void main(){ vec2 c=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y)*2., g=vec2(dot(c,Du),dot(c,vec2(-Du.y,Du.x))/H); float d=length(g), a=smoothstep(1.,.25,d); if(B>.5) a=smoothstep(1.,.0,length(c)+(texture2D(tW,c*.09+R).r-.5)*.7)*smoothstep(1.,.5,length(c)); a*=A; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.90,.94,.97),vec3(.75,.82,.64),night),a); }` }));
  tubu.renderOrder = 10; tubu.frustumCulled = false; tubu.name = 'taki_tubu';
  const gr = new THREE.Group(); gr.name = 'taki'; gr.add(men, tubu); gr.matrixAutoUpdate = false; gr.matrix.copy(M); renderer.initTexture(nami); renderer.initTexture(mv); renderer.setRenderTarget(rt); const p = renderer.compileAsync(gr, camera, scene); renderer.setRenderTarget(null); await p; scene.add(gr); gr.updateMatrixWorld(true);
  const t0 = performance.now(), id = setInterval(() => { uK.value = Math.min(1, (performance.now() - t0) / 1000); if (uK.value === 1) { clearInterval(id); sibuki.geometry.setDrawRange(0, 1300); } }, 33);   // 前のしぶき（樋の湯の分1000粒と、ほかの滝の300粒）は、量を減らさずに残す
  return gr;
}
