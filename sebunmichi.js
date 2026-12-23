// セブンの坂の路面：たまごファームから静の前の波模様の歩道、吾妻の前の石の舗装、溝ぶた、ふた、白線。吾妻の右の道の「進入禁止」の標識。?sebun=old で無くなる
// 形・色・並びはストリートビュー（Google 撮影、2026年10月）の4地点で見た。場所は、写真の画素を地面に当てた計算。道幅が3Dと違う所（ひもかわ亭とカフェの前）は、3Dの建物の外へ0.7mほど寄せた
// 推定：波の1本の幅（約5.5cm）、舗装の石の大きさ、ふたの細かい模様、標識の直径0.8mと柱の太さ、白線の幅15cm、写真に写っていない線の両端
// 描く回数は1回（標識は michi2.js の標識と同じ材質に合流するので増えない）
import * as THREE from 'three';
import { SEBUN2 } from './sebun.js';
import { HYOSHIKI } from './michi2.js';
const F32 = THREE.Float32BufferAttribute;
// 吾妻の右の角の柱から腕を出し、道の上に赤い丸い標識と白い札「自転車を除く」
if (SEBUN2) HYOSHIKI.push({ c: [17.6, 41.0], y: 4.35, ita: [['shin', [-.97, -.23], .80, .80, 0, [-.35, 2.15]], ['jiten', [-.97, -.23], .80, .27, .60, [-.35, 2.15]]] });

const SENX = 12.97;                                                           // 歩道と車道の境の白線（ほぼ真っすぐ）
const NAMI = [[14.7, 22.0], [14.35, 23.4], [14.25, 27.9], [14.15, 30.9], [14.6, 31.2], [14.65, 35.0], [14.7, 35.3]];   // 波模様の店側の端（店の床や段の下へ少し入れる）
const MIZO = [                                                                // [まん中の線, 幅, 種類]。種類 3=さび色 4=黒 5=灰色
  [[[13.17, 36.29], [10.95, 37.95], [10.0, 37.72]], .40, 3],                   // 坂の下を横切り、柵の方へ曲がる
  [[[13.05, 42.95], [12.3, 42.72], [11.6, 42.66], [10.55, 43.12], [9.5, 43.7], [8.7, 44.3]], .33, 4],   // シゲハラの角の前
  [[[-3.42, 51.07], [-2.39, 52.5], [-1.68, 53.55], [-.94, 54.7], [-.58, 55.6], [-.44, 56.7], [.05, 58.05], [.6, 59.18]], .33, 5]];   // 養神堂の横から、道を斜めに横切る
const MARU = [[10.87, 33.01, .15], [10.99, 40.69, .38], [9.29, 38.0, .16], [8.36, 38.44, .20], [7.52, 38.77, .25], [16.89, 43.98, .28], [16.26, 40.98, .24], [15.91, 41.67, .28], [15.36, 42.25, .26], [15.52, 40.62, .22]];
const AO = [[14.84, 43.54, .24], [.75, 50.9, .32]];                            // 青い丸いふた
const KAKU = [[11.6, 32.1, 1.24, .98, [-.13, .99]], [15.5, 44.21, .9, .711, [.3, .95]], [1.3, 48.9, 1.1, .869, [.6, .8]]];   // 四角い格子のふた [x, z, 幅, 奥行き, 奥行きの向き]。まわりのコンクリートの枠を含む
const HISHI = { c: [12.1, 38.95], h: .47, u: [.97, .24] };                      // 白いひし形の枠に入った丸いふた
const SEN = [
  [[SENX + .05, 21.0], [SENX, 23], [SENX, 36.08]],
  [[10.16, 36.58], [11.0, 36.8]], [[9.92, 36.8], [10.82, 37.02]], [[9.66, 37.02], [10.6, 37.24]], [[9.43, 37.28], [10.2, 37.45]], [[8.95, 37.72], [9.7, 37.97]], [[8.61, 37.92], [9.2, 38.1]],   // 柵ぎわの斜めの線
  [[9.36, 37.35], [8.6, 37.78], [7.89, 38.16], [7.35, 38.44], [6.9, 38.62]],
  [[12.70, 37.23], [12.84, 37.68]], [[12.52, 40.05], [12.44, 40.52]], [[12.07, 41.0], [11.88, 41.5]], [[11.57, 41.9], [11.26, 42.26]],   // 吾妻の前の切れ切れの線
  [[11.35, 42.36], [10.1, 42.72], [9.0, 42.82], [7.9, 42.95], [7.2, 43.4], [6.55, 43.95], [5.6, 44.8], [4.7, 45.9], [3.9, 47.2], [3.1, 48.3], [2.4, 49.2]],
  [[22.6, 43.72], [17.72, 42.84]], [[22.6, 43.8], [22.75, 42.3]], [[17.72, 42.92], [17.94, 41.54]], [[22.6, 42.3], [21.4, 42.1]], [[20.9, 42.02], [19.7, 41.82]], [[19.2, 41.75], [18.0, 41.56]]];   // 吾妻の右の道の四角の枠。店側の線は切れ切れ

export function buildSebunmichi({ scene, H, U, hikari, karui }) {
  if (!SEBUN2) return;
  const yL = scene.userData.yLow, P = [], N = [], T = [], A = [], I = [], st = karui ? .4 : .25;
  const y = (x, z, up) => Math.max(yL(x, z), yL(x - .07, z), yL(x + .07, z), yL(x, z - .07), yL(x, z + .07), H(x, z) - .004) + up;
  // 地面に沿う四角い面。f(u,v)=[x, z, 模様の横, 模様の縦, 向きx, 向きz]
  const men = (nu, nv, kind, up, f) => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, z, s, t, ex, ez] = f(i / nu, j / nv); P.push(x, y(x, z, up), z); N.push(0, 1, 0); T.push(s, t); A.push(ex, ez, kind); if (i && j) { const q = b + j * (nu + 1) + i, k = [q - nu - 2, q - nu - 1, q, q - 1], X = k.map(e => [P[e * 3], P[e * 3 + 2]]), ue = (X[1][1] - X[0][1]) * (X[2][0] - X[0][0]) - (X[1][0] - X[0][0]) * (X[2][1] - X[0][1]) > 0; I.push(...(ue ? [k[0], k[1], k[2], k[0], k[2], k[3]] : [k[0], k[2], k[1], k[0], k[3], k[2]])); } } };
  const nagasa = L => { const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return S; };
  const obi = (L, w, kind, up, nv = 2) => { const S = nagasa(L), l = S[S.length - 1], e = L.slice(1).map((p, i) => { const d = S[i + 1] - S[i]; return [(p[0] - L[i][0]) / d, (p[1] - L[i][1]) / d]; }), nn = L.map((_, i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(e.length - 1, i)], x = -a[1] - b[1], z = a[0] + b[0], q = Math.max(.6, x * -b[1] + z * b[0]); return [x / q, z / q]; });
    for (let i = 0; i < e.length; i++) men(Math.max(1, Math.ceil((S[i + 1] - S[i]) / st)), nv, kind, up, (u, v) => { const o = (v - .5) * w, x = nn[i][0] + (nn[i + 1][0] - nn[i][0]) * u, z = nn[i][1] + (nn[i + 1][1] - nn[i][1]) * u; return [L[i][0] + (L[i + 1][0] - L[i][0]) * u + x * o, L[i][1] + (L[i + 1][1] - L[i][1]) * u + z * o, S[i] + (S[i + 1] - S[i]) * u, v * w, ...e[i]]; }); return l; };
  const ten = (c, h, kind, up, u = [1, 0], n = 4) => men(n, n, kind, up, (s, t) => { const a = (s * 2 - 1) * h, b = (t * 2 - 1) * h; return [c[0] + u[0] * a - u[1] * b, c[1] + u[1] * a + u[0] * b, a, b, ...u]; });

  { const xi = z => { for (let i = 1; i < NAMI.length; i++) if (z <= NAMI[i][1]) { const a = NAMI[i - 1], b = NAMI[i]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return NAMI[NAMI.length - 1][0]; };   // 下の端は、溝ぶたの向きに合わせて斜めに切る
    men(Math.ceil(14.1 / st), karui ? 4 : 6, 1, .008, (u, v) => { const zi = 22 + 13.2 * u, zo = 22 + 14.05 * u, x0 = xi(zi), z = zi + (zo - zi) * v; return [x0 + (SENX - x0) * v, z, z - 22, (x0 - SENX) * (1 - v), 0, 1]; }); }
  { const a = [14.72, 35.2], b = [17.3, 40.75], c = [13.45, 36.45], d = [16.75, 40.95]; men(karui ? 14 : 22, 6, 2, .008, (u, v) => { const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], q = [c[0] + (d[0] - c[0]) * u, c[1] + (d[1] - c[1]) * u], x = p[0] + (q[0] - p[0]) * v, z = p[1] + (q[1] - p[1]) * v; return [x, z, (x - a[0]) * .422 + (z - a[1]) * .907, -(x - a[0]) * .907 + (z - a[1]) * .422, .422, .907]; }); }
  for (const [L, w, k] of MIZO) obi(L, w + .2, k + (w + .2) * .1, .013);
  for (const [x, z, w, d, v] of KAKU) men(4, 4, 6 + w * .01, .012, (s, t) => [x + v[1] * (s - .5) * w + v[0] * (t - .5) * d, z - v[0] * (s - .5) * w + v[1] * (t - .5) * d, s * w, t * d, v[1], -v[0]]);
  for (const [x, z, r] of MARU) ten([x, z], r * 1.25, 7 + r * .1, .012); for (const [x, z, r] of AO) ten([x, z], r * 1.25, 9 + r * .1, .012);
  ten(HISHI.c, HISHI.h, 8, .013, HISHI.u);
  for (const L of SEN) obi(L, .15, 10, .014, 1);
  { const e = [-.984, -.18], c = [18.4, 42.3], p = (a, b) => [c[0] + e[0] * a - e[1] * b, c[1] + e[1] * a + e[0] * b]; obi([p(-3.3, 0), p(-.9, 0)], .15, 10, .014, 1); men(4, 4, 10, .014, (s, t) => { const h = .36 * (1 - s) + .002; return [...p(-.95 + 1.1 * s, (t * 2 - 1) * h), s, .02 + .11 * t, ...e]; }); }   // 手前向きの矢印

  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['aU', A, 3]]) g.setAttribute(k, new F32(v, n)); g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ roughness: .88, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { m2W: U.tW, m2N: U.night }); s.vertexShader = 'attribute vec3 aU; varying vec2 gU; varying vec4 gD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gU=uv; { vec3 v=position-cameraPosition; gD=vec4(dot(v.xz,aU.xy),dot(v.xz,vec2(-aU.y,aU.x)),v.y,aU.z); }');
    s.fragmentShader = 'varying vec2 gU; varying vec4 gD; uniform sampler2D m2W; uniform float m2N;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + SAKA_GLSL); };
  m.customProgramCacheKey = () => 'sebunmichi'; const o = new THREE.Mesh(g, hikari ? hikari(m, 'sbm') : m); o.name = 'sebunmichi'; o.receiveShadow = true; o.renderOrder = 1; scene.add(o);
}
/** 路面の絵。gU=模様の場所（m）、gD.w=種類＋大きさ。細かい模様は、遠くで平均の色になり、ちらつかない */
export const SAKA_GLSL = `{ float kd=floor(gD.w+.0005), sz=max(0.,gD.w-kd)*10.; vec2 q=gU; vec3 n=textureLod(m2W,q*vec2(.31,.27)+kd*.13,1.).rgb, n2=textureLod(m2W,q*vec2(2.1,2.7)+.3,1.).rgb; float px=max(fwidth(q.x),fwidth(q.y))+1e-5, al=1., hi=0.; vec3 c=vec3(.1);
  vec3 kon=vec3(.235,.225,.205)*(.72+.55*n.r)*(.86+.28*n2.g);
  if(kd<1.5){ float la=step(.62,q.y), y2=textureLod(m2W,q*.09,5.).g-.5, ph=(q.x+.075*sin(q.y*6.2+la*2.4+q.x*.9)+.035*sin(q.y*13.+q.x*2.1+la)+.30*y2)/.055;           /* くしで引いたような波の線 */
    if(q.x>10.1&&q.x<12.7+.3*q.y){ vec2 s=vec2(q.y,q.x)/.21; float j0=floor((s.y-1.)*2.)+1.; for(int i=0;i<4;i++){ float j=j0+float(i), of=mod(j,2.), d=length(s-vec2(2.*floor((s.x-of)*.5+.5)+of,j*.5)); if(d<1.){ ph=d*4.2; break; } } }   /* 静の前は、うろこ形に重なる輪 */
    float f=smoothstep(.22,.6,px/.055), h=abs(fract(ph)-.5)*2., g=smoothstep(.02,.55,h); c=vec3(.196,.174,.143)*(.70+.55*n.g)*(.82+.36*n2.r); c*=mix(mix(.36,1.14,g)+.13*sin(ph*6.28319),.86,f);
    float me=min(abs(q.y-.62),abs(fract(q.x/2.4+la*.4)-.5)*2.4); c*=1.-.45*(1.-smoothstep(.006,.012+px,me)); }
  else if(kd<2.5){ vec2 s=vec2(.40,.20); float ro=floor(q.y/s.y); vec2 t=vec2(q.x/s.x+.5*mod(ro,2.),q.y/s.y), i=floor(t), e=min(fract(t),1.-fract(t))*s; float r=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5); c=mix(vec3(.128,.120,.110),vec3(.205,.194,.178),r)*(.70+.6*n.r)*(.85+.3*n2.g); c=mix(c,vec3(.060,.057,.050),(1.-smoothstep(.003,.006+px,min(e.x,e.y)))*(1.-.6*smoothstep(.02,.08,px))); }
  else if(kd<5.5){ float w=sz-.2, v=q.y-.1, e=min(v,w-v); vec3 te=kd<3.5?vec3(.088,.056,.040):kd<4.5?vec3(.072,.064,.058):vec3(.140,.140,.136); te*=(.65+.7*n.r)*(.8+.4*n2.g);                             /* 細かい斜めの網と、三角に渡した骨、両側のコンクリート */
    float a=abs(fract((q.x+v*.6)/.034)-.5), b=abs(fract((q.x-v*.6)/.034)-.5), wf=px/.034, on=max(smoothstep(.34-wf*.6,.34+wf*.6,a),smoothstep(.34-wf*.6,.34+wf*.6,b)); on=mix(on,.54,smoothstep(.3,.8,wf));
    float zi=abs(v-w*abs(fract(q.x/.62)*2.-1.))*.66, su=min(fract(q.x/1.24),1.-fract(q.x/1.24))*1.24, ho=max(max(1.-smoothstep(.013,.015+px,zi),1.-smoothstep(.024,.026+px,e)),1.-smoothstep(.016,.018+px,su));
    c=mix(vec3(.011,.010,.009),te,on); c=mix(c,te*1.35,ho); c=mix(c,vec3(.02),(1.-smoothstep(.002,.004+px,su))*(1.-smoothstep(.02,.06,px))); c=mix(kon,c,smoothstep(-px*.5,px*.5,e)); al=smoothstep(0.,.02+px,min(q.y,sz-q.y)+.012*(n2.b-.4)); }
  else if(kd<6.5){ float W=(gD.w-6.)*100.; vec2 k=vec2(W,W*.79); vec2 e2=min(q,k-q); float e=min(e2.x,e2.y)-.11; vec3 te=vec3(.088,.056,.040)*(.65+.7*n.r)*(.8+.4*n2.g); float s=abs(fract(q.x/.052)-.5), wf=px/.052, on=mix(smoothstep(.30-wf*.5,.30+wf*.5,s),.40,smoothstep(.35,.9,wf)), yo=abs(fract((q.y-.11)/((k.y-.22)*.5)+.5)-.5)*(k.y-.22)*.5;
    c=mix(vec3(.010,.009,.008),te,max(on,1.-smoothstep(.012,.014+px,yo))); c=mix(c,te*1.25,1.-smoothstep(.022,.024+px,e)); c=mix(kon,c,smoothstep(-px*.5,px*.5,e)); al=smoothstep(0.,.01+px,min(e2.x,e2.y)); }
  else if(kd<9.5){ float R=kd>7.5&&kd<8.5?.31:sz, r=length(q)/R, f=px/R, fi=1.-smoothstep(.012,.035,px); vec3 te=(kd>8.5?vec3(.060,.125,.175):vec3(.135,.122,.105))*(.65+.7*n.r); vec2 g=abs(fract(q/.045)-.5); float mo=max(smoothstep(.36,.42,g.x),smoothstep(.36,.42,g.y))*step(r,.80); mo=max(mo,(1.-smoothstep(.02,.02+f,abs(r-.84)))); c=te*mix(1.-.10,1.12-.62*mo,fi); c=mix(c,vec3(.018),1.-smoothstep(.02,.02+f,abs(r-.97)));
    if(kd>7.5&&kd<8.5){ float s=smoothstep(.34,.52,n2.r*.6+n.g*.4), so=smoothstep(1.,1.+f,r); c=mix(c,vec3(.50,.49,.46)*(.85+.3*n2.g),so); al=mix(1.,.55+.42*s,so)*smoothstep(0.,.01+px,.47-max(abs(q.x),abs(q.y))); hi=so; }
    else { c=mix(c,kon,smoothstep(1.,1.+f,r)); al=1.-smoothstep(1.17-f,1.2,r+.05*(n2.b-.5)); } }
  else { float a=n2.r*.6+n.g*.4; c=vec3(.50,.49,.46)*mix(.72,1.,smoothstep(.3,.62,n.b))*(.9+.2*n2.g); al=(smoothstep(.33,.52,a)*.62+.22)*smoothstep(0.,.008+px,min(q.y,.15-q.y)+.006*(n2.b-.4)); hi=1.; }
  diffuseColor.rgb=c; diffuseColor.a*=al; if(m2N>.5) totalEmissiveRadiance+=c*vec3(1.05,.60,.27)*mix(.15,.24,hi); }`;
