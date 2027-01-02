// 落ちる湯（急な樋の先）と、源泉の湧き出し。クラウドの流体計算（tools/make_taki_ochi.py）の絵 assets/ochi/ を流す。?ochi=old・?waku=old で、それぞれ前の描き方に戻る
// 画面が出た後に読み込み、1秒かけて入れ替える。描く回数：落ちる湯は＋1回で、入れ替え後は前の面6枚を消すので差し引き−5回。湧き出しは＋1回
import * as THREE from 'three';
const mae = k => typeof location !== 'undefined' && new URLSearchParams(location.search).get(k) === 'old';
export const OCHI = !mae('ochi'), WAKU = !mae('waku'), V59 = !mae('v59'), V62 = !mae('v62'), V85 = !mae('v85'), V95 = !mae('v95');   // V95：落ちる湯を、暗い岩が透ける薄い膜と細かい粒に。?v95=old で前の姿。 V85：昼の泡の白さと、波に映る空の青を抑える（写真 1130-10・12）。V62：湧き出しをゆっくり大きく膨らむ動きにする（?v62=old で前の小刻みな動き）
const V102 = !mae('v102');   // V102：源泉池の湧き口の泡を、写真 1129-20・1130-10 の湯のクリーム色に寄せて小さくする。?v102=old で前の姿

export const V202 = !mae('v202');   // v202：源泉の湧き方を強くする（弱めすぎて、止まった絵に見えていた）。実物は静かな面なので、強さは見た目に合わせた推定
export const V97 = !mae('v97') && V95 && !mae('v96');   // V97：樋の先の滝を、写真 1129-13 のこの滝そのものから作った泡の模様（assets/v97/awa.webp。tools/v97/make_awa.py）で描く。?v97=old で前の姿
export const V99 = !mae('v99') && V97;   // V99：着水の泡・池の波・左の細い滝を写真 1129-15・1129-13 に寄せる（taki.js・waki.js・main.js の池の水面・shibuki.js）。?v99=old で前の姿
const BURE = 1 / 230;  // 流れの向きのぶれ（秒）。模様は実際の速さ（毎秒5〜6m）で流す。1コマに約9cm動くので、ぶれが無いとちらついて見える
export const D = './assets/ochi/'; const f1 = v => v.toFixed(5); const futatabi = f => f().catch(() => new Promise(r => setTimeout(r, 1500)).then(f));   // 読み込みに失敗したら、1.5秒後にもう一度だけ試す
export const json = async (n, d = D) => { const r = await futatabi(() => fetch(d + n)); if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); };
export const pic = (n, mip, d = D) => futatabi(() => new THREE.TextureLoader().loadAsync(d + n)).then(t => { t.flipY = false; t.wrapT = mip ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mip ? 4 : 1; return t; });
// 湯の色（昼, 朝, 夜）。昼は写真 1129-13（日陰の青灰）、朝は 1129-15（明るい青白）の画面の色を、最後の色合わせの式で逆にたどった値。夜は推定。滝・しぶき・水煙・泡で同じ色を使い、境目を出さない
export const IRO = `vec3 iro3(vec3 d,vec3 m,vec3 n){ return mix(mix(d,m,asa),n,night); }
#define SUKIMA iro3(vec3(.052,.067,.090),vec3(.095,.112,.140),vec3(.070,.080,.060))
#define KAGE iro3(vec3(.080,.108,.146),vec3(.20,.235,.300),vec3(.20,.225,.165))
#define AKARI iro3(vec3(.132,.170,.230),vec3(.36,.44,.62),vec3(.44,.49,.33))
#define TOKE iro3(vec3(.030,.058,.040),vec3(.08,.13,.10),vec3(.10,.13,.05))
#define HINA iro3(vec3(1.1,1.0,.80),vec3(1.0,.92,.80),vec3(.10,.09,.06))
#define TOI iro3(vec3(.108,.138,.142),vec3(.24,.30,.28),vec3(.25,.29,.19))
#define AWA iro3(vec3(.175,.212,.290),vec3(.33,.41,.60),vec3(.38,.42,.29))
`;
const LIT = 'vec3 lit(vec3 d,vec3 n){return mix(d,n,night);}';
async function dasu({ scene, camera, renderer, rt }, m, uK, owari) {   // 描画プログラムを先に作り、1秒かけて出す
  renderer.setRenderTarget(rt); const p = renderer.compileAsync(m, camera, scene, true); renderer.setRenderTarget(null); await p; scene.add(m); const t0 = performance.now(), id = setInterval(() => { uK.value = Math.min(1, (performance.now() - t0) / 1000); if (uK.value === 1) { clearInterval(id); owari?.(); } }, 33); return m; }

/** 落ちる湯の本体。絵の形：横に J.nk 段（落ち始めからの時刻）、縦は流れの向きのくり返し。ochi_a＝濃さ・空の光の届き方・裏からの光の抜け方、ochi_b＝横の傾き・流れの傾き・高さ。色は焼き込まず、ここで昼・夜・朝の光を当てる
 * o: scene, camera, renderer, rt, U(共通の値。U.uOchi と U.tO を使う), B(樋の端), jv(飛び出す速さ), dir, sideV, tJet(落ちる秒数), POOL, furui(前の面), karui, D2(絵の置き場) */
export async function buildOchiru(o) {
  const { U, B, jv, sideV, tJet, tCh, POOL, furui, karui } = o, D2 = o.D2 ?? D, an = Math.min(8, o.renderer.capabilities.getMaxAnisotropy()), P2 = (n, m) => pic(n, m, D2), [J, at, bt, mv] = await Promise.all([json('ochi.json', D2), P2('ochi_a.webp', 1), P2('ochi_b.webp', 1), P2('ochi_mv.webp')]); J.hy = Array.isArray(J.hy) ? J.hy[1] : J.hy; mv.wrapT = THREE.RepeatWrapping; at.anisotropy = bt.anisotropy = an;
  const wt = V97 ? await pic('awa.webp', 1, './assets/v97/').catch(() => null) : null; if (wt) { wt.wrapS = THREE.RepeatWrapping; wt.anisotropy = an; o.renderer.initTexture(wt); }   // 読めなければ前の描き方
  for (const t of [at, bt, mv]) o.renderer.initTexture(t); const pos = [], inf = [], nn = [], idx = [], NI = karui ? 22 : 40, NJ = karui ? 26 : 48, T = tJet * 1.02, up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (const L of [1, 0]) for (let j = 0, b = pos.length / 3; j <= NJ; j++) { const t = -.012 + (T + .012) * j / NJ; v.copy(jv).addScaledVector(up, -9.8 * Math.max(0, t)); n.crossVectors(v, sideV).normalize(); if (n.y < 0) n.negate();   // n：湯の上（外）の面の向き。L=1 は裏の面（左右を裏返し、時刻をずらした同じ絵）。先に描く
    for (let i = 0; i <= NI; i++) { const s = i / NI; p.copy(B).addScaledVector(jv, t).addScaledVector(up, .03 - 4.9 * t * t).addScaledVector(sideV, (s - .5) * J.w).addScaledVector(n, L ? -.06 * Math.min(1, Math.max(0, t) / .05) : .003 + .009 * Math.min(1, Math.max(0, t) / .03)); pos.push(p.x, p.y, p.z); nn.push(n.x, n.y, n.z); inf.push(s, t, L); if (i && j) { const a = b + (j - 1) * (NI + 1) + i - 1, c = a + NI + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); } } }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nn, 3)); g.setAttribute('info', F(inf, 3)); g.setIndex(idx);
  const YOMI = `uniform sampler2D tA,tB,tM; uniform float time,night,asa,uOchi; const float K=${f1(J.nk)}, NG=${f1(J.v0 / J.len)};
    vec2 mvg(float k,vec2 p){ return (textureLod(tM,vec2((k+clamp(p.x,.02,.98))/K,p.y),0.).rg-.50196)*vec2(${f1(2 * J.kmv / J.w)},${f1(2 * J.kmv / J.len)}); }
    vec2 zahyo(vec3 I){ return vec2(I.z>.5?1.-I.x:I.x, fract((I.y-time)*NG+I.z*.37)); }
    vec2 dan(float t){ float f=clamp(t/${f1(J.dt)},0.,K-1.001), k=floor(f); return vec2(k,f-k); }`;   // dan：何段目と何段目の間か。次の段までに動く分だけ前後の絵をずらして混ぜるので、塊が形を変えながら動いて見える
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: U.time, night: U.night, asa: U.asa, uSd: U.uSd, tW: U.tW, uOchi: U.uOchi, tA: { value: at }, tB: { value: bt }, tM: { value: mv }, ...(wt && { tN: { value: wt } }) }, side: THREE.DoubleSide, transparent: true, depthWrite: true,  // 奥行きも書く（書かないと、隅の陰が後ろの岩を滝の上に描く）
    vertexShader: `${YOMI} attribute vec3 info; varying vec3 vI,vP,vN,vG; float ta(float k,vec2 p){ return textureLod(tB,vec2((k+clamp(p.x,.02,.98))/K,p.y),2.5).b-.5; }
    void main(){ vI=info; vec2 p=zahyo(info), d=dan(info.y); float h=mix(ta(d.x,p-mvg(d.x,p)*d.y),ta(d.x+1.,p+mvg(d.x+1.,p)*(1.-d.y)),d.y)*${f1(2 * J.hy)}; vN=normal; vG=normalize(cross(normal,vec3(${f1(sideV.x)},0.,${f1(sideV.z)}))); vG*=vG.y>0.?-1.:1.;
      vec4 w=vec4(position+normal*h*(info.z>.5?-.6:.8)*smoothstep(.0,.03,info.y),1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: wt ? `uniform sampler2D tW,tN; uniform float time,night,asa,uOchi; uniform vec3 uSd; varying vec3 vI,vP,vN,vG; ${IRO}
    void main(){ float t=vI.y, s=t-time, ura=vI.z, soko=vP.y-${f1(POOL)}; vec2 q=vI.xy, gx=dFdx(q), gy=dFdy(q); float l=length(vec2(gx.y,gy.y)), b=max(l,${f1(BURE)})/max(l,1e-6); gx.y*=b; gy.y*=b;   // 流れの向きにだけ読む幅を広げて、動きのぶれを付ける
      vec4 w0=(textureLod(tW,vec2(vI.x*.55,s*1.3)+ura*.37,5.5)-.5)*2.+.5, w1=texture2D(tW,vec2(vI.x*1.9,s*4.6)+ura*.61); vec2 k1=vec2(2.3,7.1), k2=vec2(-5.3,15.7);   // w0：ぼけた段を読み、模様をゆるくずらしてくり返しを隠す（細かい段でずらすと、紙やすりのような点々に崩れる）
      s+=(w0.b-.5)*.012; float x=(vI.x-.5)/(1.+.5*t)+(w0.g-.5)*.07, A=textureGrad(tN,vec2(x,s)*k1+ura*.43,gx*k1,gy*k1).r, B=textureGrad(tN,vec2(x,s)*k2+vec2(.31,.17)+ura*.29,gx*k2,gy*k2).r, d=A*.60+B*.52-.55;   // d：塊＝正、後ろが透ける薄い穴＝負
      float y=smoothstep(.01,.20,t+(w0.b-.5)*.08), e=abs(vI.x-.5), fuchi=.352+.17*t-e+(d*.26+(w1.r-.5)*.08)*(.20+y), kaku=smoothstep(.0,.045,fuchi), ana=smoothstep(-.02,-.20,d+(w0.r-.5)*.34)*y;  // fuchi：縁までの近さ。塊の形のとおりに、ぎざぎざにほつれる
      float al=kaku*(1.-.60*ana)*smoothstep(-.02,.16,soko+d*.25)*uOchi; if(al<.10) discard;
      vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; float sk=.5+.5*dot(N,vec3(0.,.80,.60)), gya=pow(max(dot(-V,normalize(uSd)),0.),2.), so=.66+(d>0.?d*1.25:d*3.4)*mix(.4,1.,y)+(w0.r-.5)*.55+(w1.g-.5)*.22-.18*ura;
      vec3 col=mix(mix(SUKIMA*1.15,KAGE*.80,night),KAGE*1.12,smoothstep(.05,.55,so)); col=mix(col,AKARI*1.12,smoothstep(.40,1.25,so)*mix(.6,.95,y)); col+=AKARI*.45*smoothstep(.16,.50,d)*y; col*=.62+.50*sk;   // 夜は穴の暗さに下限を付け、黒い斑点にしない
      col+=TOKE*ana*.35+HINA*gya*.05*smoothstep(.1,.3,d);
      float w=smoothstep(.0,.055,t-.006+(w0.r-.5)*.014+d*.05), fu=smoothstep(.55,.0,soko); vec2 tz=vec2((vI.x-.5)*${f1(J.w / .84)}+.5,t+${f1(tCh)}-time); vec3 toi=TOI*(.93+.10*(textureLod(tW,vec2(tz.x*.09+.2,tz.y*.30),2.).r-.5)+.10*(textureLod(tW,vec2(tz.x*.34+.1,tz.y*.40),1.).b-.5)); col=mix(toi,col,w); col=mix(col,AWA,fu*fu*.55);
      gl_FragColor=vec4(col,al); }` : `${YOMI} ${IRO} uniform sampler2D tW; uniform vec3 uSd; varying vec3 vI,vP,vN,vG; vec4 yo(sampler2D t,float k,vec2 p,vec2 gx,vec2 gy){ return textureGrad(t,vec2((k+clamp(p.x,.012,.988))/K,p.y),gx,gy); }
    void main(){ vec2 p=zahyo(vI), d=dan(vI.y), q=vec2(vI.x/K,vI.y*NG), gx=dFdx(q), gy=dFdy(q); float l=length(vec2(gx.y,gy.y)), b=max(l,${f1(BURE)}*NG)/max(l,1e-6); gx.y*=b; gy.y*=b;   // 流れの向きにだけ読む幅を広げて、動きのぶれを付ける
      float so=smoothstep(.0,.10,vI.y), so2=smoothstep(.10,.32,vI.y), soko=vP.y-${f1(POOL)}; vec4 w0=texture2D(tW,vec2(vI.x*.55,(vI.y-time)*1.3)+vI.z*.37), w1=texture2D(tW,vec2(vI.x*1.9,(vI.y-time)*4.6)+vI.z*.61), w2=texture2D(tW,vec2(vI.x*3.1,(vI.y-time)*8.6)+vI.z*.23+w1.rg*.04);   // w0：大きいむら（約50cm） w1：数cm
      vec2 a=p-mvg(d.x,p)*d.y, c=p+mvg(d.x+1.,p)*(1.-d.y); vec4 s=mix(yo(tA,d.x,a,gx,gy),yo(tA,d.x+1.,c,gx,gy),d.y); float haji=smoothstep(.24,.40,abs(vI.x-.5));
      ${V59 ? `vec2 kz=vec2(1.9,1.7), qz=vec2(.17+.66*abs(fract(vI.x*1.44+vI.z*.31)*2.-1.),p.y*1.7+.3); vec4 z9=yo(tA,K-1.,qz,gx*kz,gy*kz); float n9=(z9.g-.56)*2.3, y9=smoothstep(.02,.14,vI.y), f9=smoothstep(.22,.40,abs(vI.x-.5)+(w1.r-.5)*.10)*y9; s.r+=n9*.16*y9-f9*(1.05-1.7*(z9.r-.35)-1.5*(w2.b-.5));   // z9：こぶし大の塊と粒（同じ絵を細かく使う） f9：縁は、とがった筋と粒に割れて透ける` : ''}
      float al=smoothstep(.16,.86,s.r+(w0.r-.5)*.35*so-.05*so2)*smoothstep(-.02,.20,soko)*uOchi; if(al<.22) discard;
      vec2 n2=(d.y<.5?yo(tB,d.x,a,gx,gy):yo(tB,d.x+1.,c,gx,gy)).rg*2.-1.; vec3 X=vec3(${f1(sideV.x)},0.,${f1(sideV.z)})*(vI.z>.5?-1.:1.), N=normalize(vN+(X*n2.x+vG*n2.y)*.95*so), V=normalize(cameraPosition-vP), L=normalize(uSd); float ura=dot(vN,V)<0.?-1.:1.; N*=ura;
      float hi=max(dot(N,L),0.), sk=.5+.5*dot(N,vec3(0.,.80,.60)), gya=pow(max(dot(-V,L),0.),2.), sora=pow(clamp(s.g/.66,0.,1.5),mix(1.0,2.4,so2)*(.55+.9*w0.r))+((w1.g-.5)*.42+(w2.g-.5)*1.05+(w1.r-.5)*.30)*so+(w0.g-.5)*.26; sora=clamp(sora,0.,1.5)*mix(1.,.6,vI.z)${V59 ? '; sora=clamp(sora*.86+.10+n9*(.25+.75*w0.g)*.50*y9+((w1.b-.5)*1.1+(w2.r-.5)*.5)*y9-.16*smoothstep(-.25,-.6,n9)*y9,0.,1.6)' : ''};   // sk：開けた空の側（池の側）を向く面ほど明るい  sora：塊の間のすき間ほど暗い
      ${V95 ? 'sora=mix(clamp(sora-((w2.g-.5)*.70+(w1.g-.5)*.25+((w1.b-.5)*.7+(w2.r-.5)*.3)*y9)+(n9*.50+(w0.g-.5)*.65+(w0.b-.5)*.40)*y9,0.,1.6),sora,' + (mae('v96') ? '0.' : 'night') + ');' : ''}   // v96：夜は黒い斑点が増えたので、前の濃淡に戻す　v95：等間隔の縦の傷に見えた模様を弱め、こぶし大の塊と、落ちていく大きい濃淡を強める
      vec3 col=mix(SUKIMA,KAGE,smoothstep(.12,.85,sora)); col=mix(col,AKARI,smoothstep(.75,1.4,sora+(sk-.80)*1.6+s.b*.35)*mix(.45,.85,so2)); col*=.50+.62*sk;   // 日陰の湯：すき間の暗い青灰 → 青灰 → 空を受けた明るい所
      float usu=s.b*(1.-.5*so2); col+=TOKE*usu*(.25+.75*sk)*.55; col+=HINA*(hi*sora*.55+gya*usu*(.25+.45*haji${V59 ? '*(1.-y9)' : ''})*smoothstep(.2,.8,w0.b+.25*(w1.g-.5)));   // 薄い所は後ろの光が緑がかって抜け、縁は日の逆光で光る
      col=mix(col,AKARI*vec3(1.02,1.02,.93),${V59 ? '(1.-y9)*' : ''}haji*step(.5,vI.x*(1.-2.*vI.z)+vI.z)*${V95 ? '.12' : '.34'}*(1.-so2*.5));
      float w=smoothstep(.0,${V59 ? '.055' : '.11'},vI.y-${V59 ? '.008' : '.022'}+(w0.r-.5)*.075+(w1.g-.5)*.045+(s.g-.5)*.05), fu=smoothstep(.55,.0,soko); vec2 tz=vec2((vI.x-.5)*${f1(J.w / .84)}+.5,vI.y+${f1(tCh)}-time); vec3 toi=TOI*(.93+.10*(textureLod(tW,vec2(tz.x*.09+.2,tz.y*.30),2.).r-.5)+.10*(textureLod(tW,vec2(tz.x*.34+.1,tz.y*.40),1.).b-.5)); col=mix(toi,col,w); col=mix(col,AWA,fu*fu*.55);   // 樋の端では樋の湯と同じ色から始め、まだらに青灰へ移る。下の端は水煙の色へ寄せる
      gl_FragColor=vec4(col,mix(max(al,.9*step(.05,al)),al,smoothstep(0.,.04,vI.y))); }` }));
  m.renderOrder = 9; m.frustumCulled = false; m.name = 'ochiru'; U.tO.value = at; for (const q of furui) q.material.depthWrite = false;
  return dasu(o, m, U.uOchi, () => { for (const q of furui) q.visible = false; });
}

/** 源泉の湧き出し。o: scene, camera, renderer, rt, U, SPR(x, z, 強さ), PW(湯面の高さ), tC(映り込みの絵), karui。場所と強さは今の SPR のまま（写真からは分からないので推定） */
export async function buildWaku(o) {
  const { U, SPR, PW, tC, karui } = o, [J, at] = await Promise.all([json('waku.json'), pic('waku.webp')]), uK = { value: 0 }, S = J.size; o.renderer.initTexture(at);
  // 1か所に大きさ・向き・時刻の違う山を3つ（スマホは2つ）寄せ、ゆがませて重ねる。面のマスは真ん中ほど細かい
  const e = karui ? (V62 ? 30 : 26) : 40, NK = karui ? 2 : 3, base = new THREE.PlaneGeometry(2, 2, e, e).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = SPR.length;
  g.setAttribute('spr', new THREE.InstancedBufferAttribute(new Float32Array(SPR.flatMap(([x, z, k], i) => [x, z, k, i])), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: U.time, night: U.night, uSd: U.uSd, tW: U.tW, tA: { value: at }, tC: { value: tC }, uK }, transparent: true, depthWrite: false,
    vertexShader: `uniform sampler2D tA,tW; uniform float time,uK; attribute vec4 spr; varying vec3 vP,vN; varying vec4 vS; varying vec2 vL,vK; const float N=${f1(J.n)}, R=${f1(J.fr)};
    float rn(float a){ return fract(sin(a*12.9898)*43758.5453); }
    vec3 cel(float i,vec2 p){ i=mod(i,R); return textureLod(tA,(vec2(mod(i,N),floor(i/N+.001))+clamp(p,.012,.988))/N,0.).rgb; }
    vec3 yo(vec2 p,float f){ ${V62 ? 'float t=f+64.5, i=floor(t), u=t-i; vec3 c=cel(i-1.,p)*(.5*(1.-u)*(1.-u))+cel(i,p)*(.75-(u-.5)*(u-.5))+cel(i+1.,p)*(.5*u*u);' : 'float i=floor(f); vec3 c=mix(cel(i,p),cel(i+1.,p),f-i);'} return vec3(c.r*${f1(J.hy[1] - J.hy[0])}+${f1(J.hy[0])},c.gb); }
    vec3 yama(vec2 q){ vec3 S=vec3(0.); q+=(textureLod(tW,q*.55+vec2(spr.w*.37,time*${V62 ? '.02),6.' : '.05),2.'}).rg-.5)*.34+(textureLod(tW,q*1.3+vec2(time*${V62 ? '.03,spr.w*.71),6.' : '.09,spr.w*.71),1.'}).gr-.5)*.16;   // 丸い縁を、ゆっくり動く模様でゆがませる
      for(int j=0;j<${NK};j++){ float u=float(j), i=spr.w*3.+u, a=6.283*rn(i+.3), b=6.283*(rn(spr.w+.7)+u*.37)+.25*sin(time*.21+i), o=(u<.5?.10:.30+.26*rn(i+.9)), z=(u<.5?1.05:.50+.45*rn(i+1.7)), t=.5+.5*sin(time*(.5+.5*rn(i+2.1))+i*2.3); vec2 d=(q-vec2(cos(b),sin(b))*o)/z; d=mat2(cos(a),sin(a)*1.25,-sin(a)*.8,cos(a))*d;
        float w=smoothstep(.95,.55,max(abs(d.x),abs(d.y)))*(u<.5?1.:t); if(w>0.) S+=yo(d/${f1(S)}+.5,time*${f1(J.fps * (V62 ? .42 : 1))}*(.62+.30*rn(i+3.3))+rn(i+4.1)*64.)*vec3(z,1.,1.)*w; } return S; }
    // 湧く所そのものを丸く盛り上げる。盛り上がりは少しずつ位置を変え、下から突き上げる拍子で高くなったり崩れたりする
    vec3 taka(vec2 q){ vec3 S=yama(q); float s=spr.w; vec2 a=q-.16*vec2(sin(time*${V62 ? '.47' : '1.3'}+s*2.),cos(time*${V62 ? '.39' : '1.1'}+s*3.)), b=q-.30*vec2(cos(time*${V62 ? '.31' : '.9'}+s*5.),sin(time*${V62 ? '.43' : '1.5'}+s)); float t1=.5+.5*sin(time*${V62 ? '1.55' : '4.3'}+s*1.7+1.2*sin(time*${V62 ? '.53' : '1.9'}+s)), t2=.5+.5*sin(time*${V62 ? '1.9' : '5.6'}+s*4.1+1.4*sin(time*${V62 ? '.61' : '2.3'}+s*2.));
      S.x=S.x*1.7+(.07+.10*t1*t1)*exp(-dot(a,a)*11.)+.10*t2*t2*exp(-dot(b,b)*19.)+.05*exp(-dot(q,q)*2.6); return S; }
    void main(){ float s=spr.w, k=smoothstep(.25,.85,.5+.30*sin(time*(.23+.09*fract(s*.37))+s*2.1)+.24*sin(time*(.61+.13*fract(s*.71))+s*4.7)+.16*sin(time*(2.1+s*.17)+s)); k=(${V202 ? '.95+.75*k' : '.5+.5*k'})*smoothstep(${V202 ? '-.35' : '.1'},.9,spr.z)*uK;   // 強まったり休んだりする拍子は、前の池の描き方と同じ式。休む間も半分は残す
      vec2 q=position.xz; q*=(.30+.70*dot(q,q)*.5)*1.62; float sz=.75+.5*spr.z; vec2 l=q/sz; vec3 c=taka(l); float d=${V62 ? '.10' : '.05'}; vec2 gr=vec2(taka(l+vec2(d,0.)).x-c.x,taka(l+vec2(0.,d)).x-c.x)*k/d; gr/=1.+length(gr)*1.3;   // 傾きの上限：急な所だけが暗い岩を映して黒い線になるのを防ぐ
      vL=q; vK=vec2(k,s); vN=vec3(-gr.x,1.,-gr.y); vS=vec4(c.x*k*sz,c.y*k,c.z*k,1.); vP=vec3(spr.x+q.x,${f1(PW)}+.006+max(c.x*k*sz*.95,-.004),spr.y+q.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `uniform sampler2D tW; uniform samplerCube tC; uniform float time,night,uK; uniform vec3 uSd; varying vec3 vP,vN; varying vec4 vS; varying vec2 vL,vK; ${LIT}
    vec4 kasa(vec4 b,vec3 c,float a){ a=clamp(a,0.,1.); float A=a+b.a*(1.-a); return vec4((c*a+b.rgb*b.a*(1.-a))/max(A,1e-4),A); }
    float awaT(vec2 q,float l){ ${V62 ? 'vec2 qb=mat2(.80,.60,-.60,.80)*q; vec4 a1_=textureLod(tW,q*1.9,l+.93), b1_=textureLod(tW,qb*4.1+a1_.rg*.10,l+2.6), c1_=textureLod(tW,qb.yx*7.3+b1_.gr*.08,l+3.6); return a1_.g*.46+b1_.b*.38+c1_.r*.16;' : ''} vec4 a=textureLod(tW,q*1.9,l+.93), b=textureLod(tW,q*5.3+a.rg*.06,l+2.4), c=textureLod(tW,q*11.,l+3.46); return a.g*.33+b.b*.35+c.g*.32; }   // 泡の模様（約15・5・2cm）。枝分かれの中で読むので、細かさは自分で決める
    void main(){ vec2 p=vP.xz, q=vL; float r=length(q), s=vK.y; if(r>1.6||vK.x<.02) discard; vec4 n1=texture2D(tW,p*.42+vec2(time*.02,s*.3)), n2=texture2D(tW,p*1.7+vec2(time*.10,-time*.07)${V62 ? '*.4' : ''}), n3=texture2D(tW,p*4.3-vec2(time*.16,time*.12)${V62 ? '*.35' : ''}); vec2 o=q/max(r,.05); float px=max(length(dFdx(p)),length(dFdy(p))), fd=1.-smoothstep(.02,.09,px), kx=max(vK.x,0.);
      float ru=r+(n1.r-.5)*.55+(n1.g-.5)*.30, en=kx*smoothstep(.10,.38,r)*(1.-smoothstep(.6,1.55,r+(n1.b-.5)*.4))*(.45+2.0*smoothstep(.35,.65,texture2D(tW,o*.23+vec2(s*.19,time*.05)).r))/(1.+r*.7);   // en：波紋の強さ。向きによって強い弱いを付け、きれいな輪にしない
      float f1=ru*15.-time*(6.4+fract(s*.7)*1.3)+s*3., f2=ru*27.-time*${V62 ? '7.2' : '9.4'}+s*5.; vec2 rp=o*(cos(f1)*.46*(1.-smoothstep(.09,.2,px))+cos(f2)*${V62 ? '.13' : '.26'}*(1.-smoothstep(.05,.12,px)))*en;
      float mz=clamp(kx*1.2,0.,1.)*exp(-r*r*3.2); vec2 ar=((n2.rg-.5)*.42+(n3.rg-.5)*${V62 ? '.14' : '.40'}*fd)*mz;   // 湧く所の細かい乱れ
      vec3 V=normalize(cameraPosition-vP), N=normalize(vec3(vN.x+rp.x+ar.x,1.,vN.z+rp.y+ar.y)), S=normalize(uSd); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=max(R.y,.05);
      vec4 C=vec4(0.); float mo=clamp(max(smoothstep(.004,.05,vS.x),mz*.75),0.,1.); C=kasa(C,lit(${V85 ? 'vec3(.40,.53,.40)' : 'vec3(.36,.56,.47)'},vec3(.14,.125,.27))*(.80+.34*max(dot(N,S),0.)+1.5*max(vS.x,0.)),mo*(.50+.35*smoothstep(.05,.16,vS.x)));   // 湧き上がる濁り
      float kt=dot(vec2(N.x,N.z),normalize(V.xz+1e-4)), sl=length(rp)+length(vN.xz)+length(ar); if(sl>.02) C=kasa(C,textureCube(tC,R,.8).rgb*lit(${V85 ? 'vec3(1.05,1.,.66)' : 'vec3(.92,1.02,.98)'},vec3(1.05)),smoothstep(.015,.22,sl)*clamp(F*2.0+.05,0.,.62));
      C=kasa(C,lit(${V85 ? 'vec3(.66,.76,.66)' : 'vec3(.76,.88,.84)'},vec3(.46,.42,.62)),smoothstep(.02,.30,-kt)*${V202 ? '.60' : V102 ? '.36' : '.62'}*clamp(en+mo,0.,1.)); C=kasa(C,lit(vec3(.03,.13,.13),vec3(.03,.025,.08)),smoothstep(.02,.28,kt)*.50*clamp(en+mo,0.,1.));   // 波の向こう向きの面は空を、手前の面は湯の暗さを映す
      float ph=time*(.42+.1*fract(s*.37)), a1=fract(ph), a2=fract(ph+.5), ha=abs(a1*2.-1.); vec2 w1=q/(.75+a1*.6)+vec2(floor(ph)*.37,s*.3), w2=q/(.75+a2*.6)+vec2(floor(ph+.5)*.53+.2,s*.6); float ko=clamp(vS.y*.62+.40*mz+.22*kx*exp(-r*1.9)*smoothstep(.45,.62,n1.g+.2*(n2.r-.5)),0.,.80); if(ko>.05){ float l=log2(max(px*1024.,1.)); float t=mix(awaT(w1,l),awaT(w2,l),ha);   // 泡は外へ流れながら消え、別の泡に入れ替わる
      float d0=t-mix(.66,.42,ko), kei=smoothstep(.05,.15,ko); C=kasa(C,lit(${V85 ? 'vec3(.54,.66,.53)' : 'vec3(.52,.70,.62)'},vec3(.27,.24,.42)),smoothstep(-.10,.10,d0)*kei*.50); float awa=smoothstep(-.02,.28,d0)*kei, tubu=n3.b*.5+textureLod(tW,q*8.3+n2.rg*.1,l+3.05).r*.5; C=kasa(C,lit(${V102 ? 'vec3(.60,.68,.54),vec3(.24,.21,.37)' : 'vec3(.80,.87,.83),vec3(.31,.28,.45)'})*(.62+.75*clamp(tubu-.12,0.,.6))*(.80+.25*max(dot(N,S),0.)),awa*(.38+.58*tubu)${V202 ? '*mix(.85,.75,night)' : V102 ? '*mix(.42,.62,night)' : V85 ? '*mix(.55,1.,night)' : ''}); }   // まず水中の泡の濁り、その上に水面の泡
      C.rgb+=pow(max(dot(R,S),0.),90.)*lit(${V102 ? 'vec3(.22,.21,.18)' : 'vec3(1.5,1.4,1.2)'},vec3(.4,.32,.25))*(.3+fd)*step(.02,C.a); C.a*=uK*smoothstep(1.58,1.2,r); if(C.a<.01) discard; gl_FragColor=C; }` }));
  m.renderOrder = 2; m.frustumCulled = false; m.name = 'waku';
  // 湧く勢いで跳ねる小さなしぶき。1か所にスマホ14粒・PC24粒
  const NT = V202 ? (karui ? 16 : 24) : V62 ? (karui ? 6 : 10) : karui ? 14 : 24, t4 = new Float32Array(SPR.flatMap(([x, z, k], i) => Array.from({ length: NT }, (_, j) => [x, z, k, i * 100 + j]).flat())), gt = new THREE.BufferGeometry(); gt.setAttribute('spr', new THREE.BufferAttribute(t4, 4)); gt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t4.length / 4 * 3), 3));
  const mt = new THREE.ShaderMaterial({ uniforms: { time: U.time, night: U.night, uSd: U.uSd, uK }, transparent: true, depthWrite: false,
    vertexShader: `uniform float time,uK; attribute vec4 spr; varying float vA; float rn(float a){ return fract(sin(a*12.9898)*43758.5453); }
    void main(){ float i=spr.w, s=floor(i/100.), T=.42+.30*rn(i+.1), u=time/T+rn(i+.7), n=floor(u), t=fract(u)*T, a=6.283*rn(i*1.7+n*.31), v=.25+.45*rn(i*2.3+n*.17), k=smoothstep(.25,.85,.5+.30*sin(time*(.23+.09*fract(s*.37))+s*2.1)+.24*sin(time*(.61+.13*fract(s*.71))+s*4.7)+.16*sin(time*(2.1+s*.17)+s))*smoothstep(.1,.9,spr.z);
      vec2 o=vec2(cos(a),sin(a)); float r0=.26*sqrt(rn(i*3.1+n*.53)); vec3 P=vec3(spr.x+o.x*(r0+v*t),${f1(PW)}+.05+.10*k*exp(-r0*r0*11.)+(.9+1.1*rn(i+n*.77))*(.55+.45*k)*t-4.9*t*t,spr.y+o.y*(r0+v*t)); vec4 M=modelViewMatrix*vec4(P,1.); gl_Position=projectionMatrix*M; float px=(.010+.016*rn(i+n))*projectionMatrix[1][1]*420./-M.z; gl_PointSize=clamp(px*2.,1.5,9.); vA=uK*step(.10,k)*smoothstep(.0,.06,t)*step(${f1(PW)},P.y)*clamp(px*.9,.15,.8); }`,
    fragmentShader: `uniform float night,uK; uniform vec3 uSd; varying float vA; ${LIT}
    void main(){ float r=length(gl_PointCoord-.5)*2.; float a=vA*smoothstep(1.,.45,r); if(a<.02) discard; gl_FragColor=vec4(lit(vec3(.86,.94,.90),vec3(.36,.33,.50)),a); }` });
  // v113：湧き口が白いとがった山に見えたのを、低くなだらかな盛り上がりと波の輪にする（写真 1129-19・1129-20・1130-12 の湯は静かで、白い塊は無い。盛り上がりの高さは推定）。?v113=old で前の姿
  if (typeof location === 'undefined' || new URLSearchParams(location.search).get('v113') !== 'old') { const w = (k, a, b, q = m.material) => { if (!q[k].includes(a)) console.warn('v113: 置き換える所が無い', a); q[k] = q[k].replace(a, b); };
    w('vertexShader', 'S.x=S.x*1.7+(.07+.10*t1*t1)*exp(-dot(a,a)*11.)+.10*t2*t2*exp(-dot(b,b)*19.)+.05*exp(-dot(q,q)*2.6);', V202 ? 'S.x=S.x*.62+(.040+.050*t1*t1)*exp(-dot(a,a)*3.6)+.038*t2*t2*exp(-dot(b,b)*6.)+.03*exp(-dot(q,q)*2.);' : 'S.x=S.x*.45+(.030+.035*t1*t1)*exp(-dot(a,a)*5.)+.030*t2*t2*exp(-dot(b,b)*8.)+.03*exp(-dot(q,q)*2.6);');
    if (!V202) w('fragmentShader', '*.36*clamp(en+mo,0.,1.)', '*.26*clamp(en+mo*.4,0.,1.)'); w('fragmentShader', 'smoothstep(-.10,.10,d0)*kei*.50', 'smoothstep(-.10,.10,d0)*kei*' + (V202 ? '.42' : '.24')); if (V202) w('fragmentShader', '*mix(.85,.75,night)', '*mix(.40,.40,night)'); else w('fragmentShader', '*mix(.42,.62,night)', '*mix(.13,.20,night)'); w('fragmentShader', '+1.5*max(vS.x,0.)', '');
    w('fragmentShader', 'gl_FragColor=vec4(lit(vec3(.86,.94,.90),vec3(.36,.33,.50)),a);', 'gl_FragColor=vec4(lit(vec3(.66,.76,.68),vec3(.30,.27,.42)),a*' + (V202 ? '.85' : '.45') + ');', mt); }
  const shi = new THREE.Points(gt, mt); shi.renderOrder = 3; shi.frustumCulled = false; m.add(shi); return dasu(o, m, uK);
}
