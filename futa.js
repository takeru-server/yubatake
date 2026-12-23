// 湯畑と大東舘の間の道のふた：道を横切る鉄の格子と、壁の角の四角いふた。?futa=old で無くなる
// 確かめた事：形・色・場所はストリートビュー（Google 撮影、2026年10月、大東舘_実物メモ.md 5節）。大きさは2〜3割ずれることがある
// 推定：格子の下を湯が流れて見える事と、弱い湯気。写真では中が暗くて見えず、利用者の「活発に流れ、冬は湯気が上がっていた」という記憶を元にした
// 描く回数は1回。格子のすき間は、見る向きに合わせて下の面をずらして描く（穴の形は作らない）。湯気は main.js の湯気の仲間に3つ足す
import * as THREE from 'three';
export const FUTA = typeof location === 'undefined' || new URLSearchParams(location.search).get('futa') !== 'old';
const KO = [[-4.05, 45.17], [-4.65, 47.68], [-6.2, 49.66]], W = .5;      // 格子のまん中の線と幅
const KADO = [-10.15, 44.25], KU = [-.83, .558], KV = [.558, .83], KL = 1.0, KW = .95;   // 四角いふたの手前の角と、2つの辺の向き・長さ
/** 湯気 [x, y, z, 幅, 高さ, 濃さ, 並びの番号] */
export const futaYuge = H => FUTA ? [[-4.3, 46.2, 1.5, 1.5, .34, .21], [-4.9, 48.0, 1.7, 1.8, .40, .55], [-5.7, 49.0, 1.4, 1.4, .32, .83]].map(([x, z, ...r]) => [x, H(x, z) - .05, z, ...r]) : [];
export function buildFuta({ scene, H, U, hikari }) {
  if (!FUTA) return;
  const P = [], T = [], A = [], K = [], I = [], up = .03;
  const ita = (n, m, f, k) => { const b = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, z, u, v, ax, az] = f(i / n, j / m); P.push(x, H(x, z) + up, z); T.push(u, v); A.push(ax, az); K.push(k); if (i && j) { const q = b + j * (n + 1) + i; I.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); } } };
  { const [a, b, c] = KO, d = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; }, e = d(a, b), g = d(b, c), hx = e[0] + g[0], hz = e[1] + g[1], s = 1 / (e[0] * hx + e[1] * hz);   // 折れ目は2本の角を半分ずつ受け持つ
    for (const [p, q, t, m0, m1, L0] of [[a, b, e, [-e[1], e[0]], [-hz * s, hx * s], 0], [b, c, g, [-hz * s, hx * s], [-g[1], g[0]], e[2]]]) ita(12, 2, (u, v) => { const w = (v - .5) * W, nx = m0[0] + (m1[0] - m0[0]) * u, nz = m0[1] + (m1[1] - m0[1]) * u, x = p[0] + (q[0] - p[0]) * u + nx * w, z = p[1] + (q[1] - p[1]) * u + nz * w; return [x, z, L0 + (x - p[0]) * t[0] + (z - p[1]) * t[1], v * W, t[0], t[1]]; }, 0); }
  ita(4, 4, (u, v) => [KADO[0] + KU[0] * KL * u + KV[0] * KW * v, KADO[1] + KU[1] * KL * u + KV[1] * KW * v, u * KL, v * KW, ...KU], 1);
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['uv', T, 2], ['aU', A, 2], ['aK', K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal; if (n.getY(0) < 0) console.warn('futa.js：面が裏向き'); }
  const m = new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { ftW: U.tW, ftT: U.time });
    s.vertexShader = 'attribute vec2 aU; attribute float aK; varying vec2 fU; varying vec4 fD;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      fU=uv; { vec3 v=position-cameraPosition; fD=vec4(dot(v.xz,aU),dot(v.xz,vec2(-aU.y,aU.x)),v.y,aK); }`);
    s.fragmentShader = `varying vec2 fU; varying vec4 fD; uniform sampler2D ftW; uniform float ftT;
      float fBo(float x,float p,float w){ float f=fwidth(x)+1e-5, d=abs(fract(x/p)-.5)*p; return mix(1.-smoothstep(w*.5-f*.6,w*.5+f*.6,d),w/p,smoothstep(.35,.8,f/p)); }   /* p おきに太さ w の棒。遠くて細かすぎるときは平均の濃さにして、ちらつかせない */
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(fD.w<.5){ vec2 q=fU; float e=min(q.y,${W.toFixed(2)}-q.y), fe=fwidth(q.y)+1e-5;
        vec2 w=q+vec2(fD.x,fD.y)/max(-fD.z,.05)*.30;                       /* 30cm 下の湯の面で見える場所 */
        float ka=step(.03,w.y)*step(w.y,${(W - .03).toFixed(2)}); vec2 lo=vec2(w.x*.16-ftT*.13,w.y*.55); lo.y+=.05*sin(w.x*3.1-ftT*2.6); float yu=textureLod(ftW,lo,2.).r*.55+textureLod(ftW,lo*vec2(2.3,1.7)-vec2(ftT*.12,.3),2.).g*.45;
        vec3 c=mix(vec3(.018,.016,.014),mix(vec3(.022,.045,.044),vec3(.15,.20,.19),smoothstep(.42,.74,yu)),ka);
        float nana=abs(fract(q.x/.5)*2.-1.)*${(W - .10).toFixed(2)}+.05, wa=1.-smoothstep(.040,.040+fe,e), hu=max(1.-smoothstep(.016,.016+fe*1.5,abs(q.y-nana)*.55),fBo(q.x,1.,.05)), ho=fBo(q.x,.042,.012);
        float te=max(max(wa,hu),ho); vec3 tetu=mix(vec3(.115,.082,.058),vec3(.21,.155,.11),max(wa,hu))*(.72+.56*textureLod(ftW,q*.9,2.).r); diffuseColor.rgb=mix(c,tetu,te);
      } else { vec2 q=fU; float x=q.x<.45?min(q.x,.45-q.x):min(q.x-.45,${KL.toFixed(2)}-q.x), e=min(x,min(q.y,${KW.toFixed(2)}-q.y)), fe=fwidth(q.y)+1e-5, n=textureLod(ftW,q*.8+.3,3.).r;
        float h=sin(q.y*105.+2.4*sin(q.x*8.+n*5.)+n*9.), ne=1.-smoothstep(.02,.05,fe); diffuseColor.rgb=mix(vec3(.030),vec3(.150,.152,.150)*(.70+.6*n)*(1.+.38*h*ne),smoothstep(.022,.022+fe,e)); }`); };
  m.customProgramCacheKey = () => 'futa'; const o = new THREE.Mesh(g, hikari ? hikari(m, 'futa') : m); o.name = 'futa'; o.receiveShadow = true; scene.add(o);
}
