// 急な樋から落ちる湯のしぶき。1回目の描画＝縁の毛羽（fuchi.webp）。2回目＝縁と着水の細かい粒、着水の跳ね（hane.webp）、水煙。?shibuki=old で出さない
// 毛羽と跳ねの形はクラウドの流体計算の絵。粒の数・大きさ・速さと水煙は、写真 1129-13・1129-15 の見た目に合わせた推定
import * as THREE from 'three'; import { IRO, V97, pic, json, D } from './ochiru.js';
export const SHIBUKI = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('shibuki') === 'old');
export const V101 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v101') === 'old');   // V101：着水の跳ねの立て板3枚をやめる（下の辺が暗い弧の線に見えていた）。滝つぼの湯気と池の色は main.js。?v101=old で前の姿
const f1 = v => v.toFixed(5), v3 = v => `vec3(${[v.x, v.y, v.z].map(f1).join()})`;
/** o: scene, camera, renderer, rt, U, B, jv, dir, sideV, tJet, HIT, POOL, px(画面の点の数に直す値 {value}), karui, D2(絵の置き場) */
export async function buildShibuki({ scene, camera, renderer, rt, U, B, jv, dir, sideV, tJet, HIT, POOL, px, karui, D2 = D }) {
  const [JJ, tF, tH] = await Promise.all([json('ochi.json', D2), pic('fuchi.webp', 1, D2), pic('hane.webp', 0, D2)]), Fu = JJ.fuchi, Ha = JJ.hane; tF.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); renderer.initTexture(tF); renderer.initTexture(tH);
  const U0 = { time: U.time, night: U.night, asa: U.asa, uSd: U.uSd, tW: U.tW, uOchi: U.uOchi };
  // ---- 縁の毛羽：本体の左右の縁に沿う帯。外へ出る長さは、落ちるほど伸びる
  const P = [], I = [], N = [], ix = [], NT = 26, up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [e, k, ne] of karui ? [[1, 0, .25], [-1, 1, .25]] : [[1, 2, -.45], [-1, 3, -.45], [1, 0, .30], [-1, 1, .30]]) { const b0 = P.length / 3; for (let j = 0; j <= NT; j++) { const t = tJet * 1.02 * j / NT; v.copy(jv).addScaledVector(up, -9.8 * t); n.crossVectors(v, sideV).normalize(); if (n.y < 0) n.negate();
    for (let i = 0; i < 4; i++) { const u = [.05, .3, .6, .97][i], x = u * Fu.w - Fu.uchi, so = x < 0 ? x : x * (.35 + 1.25 * t / .256); p.copy(B).addScaledVector(jv, t).addScaledVector(up, .03 - 4.9 * t * t).addScaledVector(sideV, e * (.415 + so)).addScaledVector(n, (ne > 0 ? .055 : .015) + Math.max(0, x) * ne); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); I.push(u, t, k); if (i && j) { const a = b0 + (j - 1) * 4 + i - 1, c = a + 4; ix.push(a, c, a + 1, c, c + 1, a + 1); } } } }
  const gf = new THREE.BufferGeometry(), A3 = a => new THREE.Float32BufferAttribute(a, 3); gf.setAttribute('position', A3(P)); gf.setAttribute('normal', A3(N)); gf.setAttribute('info', A3(I)); gf.setIndex(ix);
  const mf = new THREE.Mesh(gf, new THREE.ShaderMaterial({ uniforms: { ...U0, tF: { value: tF } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 info; varying vec3 vI,vP,vN; void main(){ vI=info; vN=normal; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float night,asa,time,uOchi; ${IRO} uniform sampler2D tF; uniform vec3 uSd; varying vec3 vI,vP,vN;
    void main(){ const float NG=${f1(JJ.v0 / Fu.len)}; vec2 q=vec2(vI.x/${f1(Fu.n)},vI.y*NG), gx=dFdx(q), gy=dFdy(q); float l=length(vec2(gx.y,gy.y)), b=max(l,NG/300.)/max(l,1e-6); gx.y*=b; gy.y*=b; float m=min(1.,.014/max(length(vec2(gx.x,gy.x)),1e-6)); gx.x*=m; gy.x*=m;
      vec4 s=textureGrad(tF,vec2((vI.z+clamp(vI.x,.03,.97))/${f1(Fu.n)},(vI.y-time)*NG+vI.z*.31),gx,gy); float a=smoothstep(.04,.45,s.r)*smoothstep(.005,.07,vI.y)*smoothstep(-.02,.10,vP.y-${f1(POOL)})*smoothstep(.02,.24,vI.x)*uOchi*.92; if(a<.01) discard;
      vec3 V=normalize(vP-cameraPosition); float gya=pow(max(dot(V,normalize(uSd)),0.),2.); vec3 c=mix(KAGE,AKARI,smoothstep(.35,.95,s.g)*.75+.15)+TOKE*s.b*.7+HINA*gya*s.b*.28; gl_FragColor=vec4(c,a); }` }));
  mf.renderOrder = 9.5; mf.frustumCulled = false; mf.name = 'fuchi';
  // ---- 粒・跳ね・水煙
  let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, S = [], K = [], add = (kind, ...a) => { S.push(...a); K.push(kind, r(), r(), r()); };
  const M = karui ? { fuchi: 60, hane: 30, kemu: 14, oki: 8 } : { fuchi: 230, hane: 130, kemu: 30, oki: 16 };
  for (let i = 0; i < M.oki; i++) add(3, r(), r(), r(), r());                     // 奥へ流れる大きい水煙
  for (let i = 0; i < 3; i++) add(4, i / 3, i - 1, r(), r());                      // 着水の跳ね（計算の絵）
  if (V101) { S.length -= 12; K.length -= 12; }   // v101：上の3枚は描かない。乱数は使った後なので、ほかの粒の並びは変わらない
  for (let i = 0; i < M.kemu; i++) add(2, r(), r() * 2 - 1, r() * 2 - 1, r());    // 着水の水煙
  for (let i = 0; i < M.fuchi; i++) { const s = r() < .5 ? -1 : 1, a = r(), b = r(), c = r(); for (let k = 0; k < 7; k++) add(0, a + .018 * r(), s, b + .30 * (r() - .5), c); }   // 7粒ずつの房にする（ばらばらに散らすと雪に見える）
  for (let i = 0; i < M.hane; i++) { const a = r(), b = r() * 2 - 1, c = r() * 2 - 1, d = r(); for (let k = 0; k < 6; k++) add(1, a + .03 * r(), b + .12 * (r() - .5), c + .12 * (r() - .5), d + .25 * (r() - .5)); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sa', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.setAttribute('ka', new THREE.InstancedBufferAttribute(new Float32Array(K), 4)); g.instanceCount = K.length / 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U0, px, tH: { value: tH } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float time,px,uOchi; uniform vec3 uSd; attribute vec4 sa,ka; varying vec2 vC; varying vec4 vD; varying vec3 vW; const float TJ=${f1(tJet)}, G=9.8; const vec3 B=${v3(B)}, J=${v3(jv)}, SI=${v3(sideV)}, DI=${v3(dir)}, HI=${v3(HIT)}, UP=vec3(0.,1.,0.);
    float rn(float a){ return fract(sin(a*12.9898)*43758.5453); }
    void main(){ float k=ka.x, w, al, bu=0.; vec3 p, v; vC=position.xy;
      if(k>3.5){ // 着水の跳ねの絵：湯の進む向きを横にした立て板。見る向きに合わせて、上の向きを軸に回す
        vec3 d=normalize(vec3(cameraPosition.x-HI.x,0.,cameraPosition.z-HI.z)), R=vec3(d.z,0.,-d.x); float f=dot(R,DI)<0.?-1.:1., q=mix(.62,1.,abs(dot(R,DI))); vec3 c=HI+SI*sa.y*.27+d*.05; c+=R*f*(position.x*.8+.2)*q; c.y=${f1(POOL)}-.03+(position.y*.5+.5)*${f1(Ha.box[3])}*.92; vW=c; vD=vec4(.80*uOchi,4.,sa.x,1.); vC=vec2(position.x*.5+.5,.5-position.y*.5); gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); return; }
      if(k<.5){ // 縁の粒：落ちる湯といっしょに動きながら、少しずつ外へ離れる
        float t0=.015+.26*sa.x*sa.x, T=TJ-t0+.05, ph=(time+sa.w*7.)/T, n=floor(ph), u=fract(ph)*T, c=rn(n*.137+sa.w*3.1); t0+=(c-.5)*.05; float t=t0+u, e=-.10+.80*pow(fract(sa.z+c),2.5)+.42*ka.z*ka.z, y=(rn(ka.y+c)-.42)*.55;
        v=J-UP*G*t; vec3 nn=normalize(cross(v,SI)); nn*=nn.y<0.?-1.:1.; p=B+J*t-UP*(4.9*t*t-.03)+SI*sa.y*(.425+.06*t/TJ+e*u)+nn*(y*u+(ka.w-.5)*.05); v+=SI*sa.y*e+nn*y;
        w=.0006+.0026*pow(ka.y,6.); al=(.18+.42*ka.w*ka.w)*smoothstep(0.,.03,u); bu=mix(1./75.,1./240.,ka.y); al*=smoothstep(${f1(POOL)}-.02,${f1(POOL)}+.06,p.y);
      } else if(k<1.5){ // 着水の跳ね返り(1)：放物線
        float vy=.6+2.0*fract(sa.w)*fract(sa.w)+.5*ka.y, T=vy*2./G, ph=(time+sa.x*5.)/(T+.12), n=floor(ph), t=fract(ph)*(T+.12), c=rn(n*.211+sa.x*7.3); vec2 q=vec2(sa.y,sa.z*(c<.5?-1.:1.)); v=DI*(.5+q.x*.9+.7*ka.z)+SI*(q.y*1.15)+UP*vy; p=HI+DI*(q.x*.30)+SI*q.y*.42+v*t-UP*4.9*t*t; v-=UP*G*t; w=.0006+.0032*pow(ka.w,6.); al=(.15+.35*ka.y*ka.y)*step(t,T)*smoothstep(0.,.04,t)*smoothstep(1.,.5,t/T); bu=mix(1./40.,1./120.,ka.w);
      } else if(k<2.5){ // 水煙(2)：湧き上がり、流れの向きへ流れながら大きくなって消える
        float T=1.1+1.1*ka.y, ph=time/T+sa.x*9., n=floor(ph), a=fract(ph), c=rn(n*.173+sa.w*5.7); vec2 q=vec2(sa.y,sa.z)*vec2(1.,c<.5?-1.:1.); p=HI+DI*(-.12+q.x*.42+.8*max(0.,ka.y-.6)+(.25+1.0*ka.z)*a)+SI*(q.y*(.50+.55*a)-.10*a)+UP*(.02+(.16+.50*ka.w)*sqrt(a)); v=vec3(0.); w=.20+.40*sqrt(a)+.14*ka.w; al=.50*smoothstep(0.,.14,a)*(1.-a)*(1.-a*.4);
      } else { // 大きい水煙(3)：着水点から、流れの先と西へゆっくり広がる（写真 1129-15 で奥の柵がかすむ所）
        float T=4.5+3.*ka.y, ph=time/T+sa.x*9., n=floor(ph), a=fract(ph), c=rn(n*.173+sa.w*5.7); p=HI+DI*(.1+.6*sa.y+(1.3+1.9*c)*a)-SI*((.1+1.7*fract(sa.z+c))*a+.2*sa.y)+UP*(.15+(.60+1.15*ka.w)*a); v=vec3(0.); w=.50+.95*a+.25*ka.w; al=.52*smoothstep(0.,.18,a)*(1.-a); }
      vec4 e=viewMatrix*vec4(p,1.); float z=max(-e.z,.05), po=px*w/z, mn=${karui ? '.60' : '.50'}; if(k<1.5&&po<mn){ al*=max(po/mn,.30); w*=mn/po; }   // 細すぎる粒は、太さを保って薄くする（ちらつき防止）
      vec3 ve=(viewMatrix*vec4(v,0.)).xyz; vec2 sv=ve.xy-e.xy/e.z*ve.z; float l=length(sv); vec2 D=l>1e-3?sv/l:vec2(0.,1.), E=vec2(-D.y,D.x); e.xy+=D*vC.y*(w+l*bu*.5)+E*vC.x*w; al*=uOchi*smoothstep(.25,1.1,z)*(k>1.5?smoothstep(w*.6,w*2.2,z):1.);
      vW=(inverse(viewMatrix)*e).xyz; vD=vec4(al,k,ka.z*17.+sa.w*3.,.25+.75*ka.w*ka.w); gl_Position=al>.003?projectionMatrix*e:vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform float night,asa,time; ${IRO} uniform sampler2D tW,tH; uniform vec3 uSd; varying vec2 vC; varying vec4 vD; varying vec3 vW;
    vec3 ha(float i,vec2 p){ i=mod(i,${f1(Ha.fr)}); return textureLod(tH,(vec2(mod(i,${f1(Ha.n)}),floor(i/${f1(Ha.n)}+.001))+clamp(p,.012,.988))/${f1(Ha.n)},0.).rgb; }
    void main(){ float a=vD.x, gya=pow(max(dot(normalize(vW-cameraPosition),normalize(uSd)),0.),2.); vec3 c;
      if(vD.y>3.5){ float f=time*${f1(Ha.fps)}+vD.z*${f1(Ha.fr)}, i=floor(f); vec4 n=texture2D(tW,vW.xy*.9+vW.zx*.5+vec2(vD.z,-time*.8)); vec2 q=vC+(n.rg-.5)*.05; vec3 s=mix(ha(i,q),ha(i+1.,q),f-i); a*=smoothstep(.04,.70,s.r*(.65+.7*n.g))*smoothstep(0.,.10,vC.x)*smoothstep(1.,.90,vC.x)*smoothstep(0.,.06,vC.y); if(a<.004) discard;
        c=mix(KAGE,AKARI*1.1,smoothstep(.25,.95,s.g+(n.g-.5)*.4))+HINA*gya*s.b*.18; c=mix(c,AWA,.45); gl_FragColor=vec4(c,a); return; }
      float d=dot(vC,vC); if(d>1.) discard;
      if(vD.y<1.5){ a*=1.-d*d; c=mix(KAGE*1.3,AKARI*1.5,vD.w)+HINA*gya*.45*vD.w; }
      else { vec4 n=texture2D(tW,vC*(vD.y>2.5?.24:.16)+vec2(vD.z,vD.z*.37-time*.03)), n2=texture2D(tW,vC*.42+vec2(vD.z*.7,time*.05)); a*=smoothstep(1.,.05,d+(n.r-.5)*1.3)*(1.-d)*(.55+.9*n2.r); a*=smoothstep(${f1(POOL)}-.10,${f1(POOL)}+.16,vW.y); c=AWA*(.90+.34*(n.r-.3))*(1.+.10*vC.y)+HINA*gya*.05; c*=mix(vec3(1.),vec3(1.12,1.02,.84),1.-night); if(vD.y>2.5) c*=1.+.30*(1.-night)+vec3(1.55,1.42,1.18)*(1.-night)*(1.-asa)*smoothstep(-.7,.8,vW.y-(5.4-(vW.z-21.5)*.42)); }
      if(a<.004) discard; gl_FragColor=vec4(c,a); }` }));
  m.renderOrder = 10; m.frustumCulled = false; m.name = 'shibuki';
  const gr = new THREE.Group(); gr.name = 'shibuki_gumi'; gr.add(...(V97 ? [m] : [mf, m])); /* v97：縁は滝の本体の模様でほつれるので、縁の毛羽の帯は描かない（クリーム色のまっすぐな線に見えていた） */ renderer.setRenderTarget(rt); const q = renderer.compileAsync(gr, camera, scene); renderer.setRenderTarget(null); await q; scene.add(gr); return gr;
}
