// v192：源泉池の岸の岩を、角ばった溶岩の塊にする（写真 1129-19・1129-20・1128-08）。?v192=old で前の姿。使うのは kishi172.js
// 形は3種類（0＝とがった大きい岩、1＝小さい破片、2＝中くらいの塊）。平らな面で囲んだ立体を作り、面の中だけ細かく荒らす。1つずつの違いは、転がし方と縦横の割合で出す
import * as THREE from 'three';
export const V192 = !(typeof location !== 'undefined' && /[?&]v192=old/.test(location.search));
const h = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1, mix = (a, b, t) => a + (b - a) * t;

/** 写真2枚以上で見える大きい岩。[x, z, 幅, 見える高さ, 向き]。場所と大きさは写真の画素から計算（tools/v192/toku.py。地面の高さを仮に置いたので±30cmの見込み） */
export const OKII = [[5.02, -28.42, .60, .60, .4], [4.72, -26.9, .50, .52, 2.1], [5.10, -25.3, .62, .48, 3.7], [4.92, -23.8, .50, .46, 5.2], [4.60, -29.15, .38, .36, 1.2], [5.42, -24.6, .50, .42, .9], [5.24, -21.5, .66, .50, 2.8], [6.10, -22.1, .56, .42, 4.4], [5.74, -22.75, .46, .38, 5.9], [4.50, -30.35, .74, .56, 3.1]];

/** 茶色の太い管の場所 [x, z, 向きx, 向きz, 太さ]。写真 1128-08 の右下（柵のすぐ内側の岩の間）。撮影位置が目で合わせた推定なので±1m */
export const KUDA = [[7.15, -22.50, -.05, -.99, .078], [6.95, -21.75, -.05, -.99, .066]];
/** 投光器の場所。1本の所、2本並ぶ所 */
export const TOKO = [[7.0, -24.6], [5.55, -30.45], [5.68, -30.1]];

// 面の向きと中心からの距離 → 面で囲まれた立体の、面ごとの角の並び
function kakomu(F) { const R = []; for (const [i, [n, d]] of F.entries()) { const N = new THREE.Vector3(...n), a = Math.abs(N.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), u = a.cross(N).normalize(), v = N.clone().cross(u); let P = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([p, q]) => N.clone().multiplyScalar(d).addScaledVector(u, p).addScaledVector(v, q));
    for (const [j, [m, e]] of F.entries()) { if (j === i || P.length < 3) continue; const M = new THREE.Vector3(...m), O = []; for (let k = 0; k < P.length; k++) { const A = P[k], B = P[(k + 1) % P.length], s = A.dot(M) - e, t = B.dot(M) - e; if (s <= 0) O.push(A); if (s * t < 0) O.push(A.clone().lerp(B, s / (s - t))); } P = O; }
    P = P.filter((p, k) => p.distanceTo(P[(k + 1) % P.length]) > 1e-4); if (P.length > 2) R.push({ N, P }); } return R; }
const tani = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function men(k) { const F = []; if (k === 0) { // とがった岩：急な面を6枚立て、上は斜めの面で落として頂点を片側へ寄せる。角を2か所欠く
      for (let i = 0; i < 6; i++) { const a = (i + .75 * (h(i, 71) - .5)) * 1.0472; F.push([tani(Math.cos(a), .05 + .24 * h(i, 72), Math.sin(a)), .60 + .18 * h(i, 73)]); } F.push([tani(.55, .85, .25), .66], [tani(-.45, .95, -.35), .80], [tani(-.6, .35, .75), .72], [tani(-.2, .5, -.9), .74], [[0, -1, 0], .75]); return F; }
  const n = k === 1 ? 9 : 15, sd = k === 1 ? 5 : 19; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n + .30 * (h(sd + i, 64) - .5), a = i * 2.39996 + 1.3 * (h(sd + i, 65) - .5), r = Math.sqrt(Math.max(0, 1 - y * y)); F.push([tani(r * Math.cos(a), y, r * Math.sin(a)), .60 + .30 * h(sd + i, 66)]); } return F; }

/** 岩の形。k：種類 wa：面を4つに割る回数（0なら面そのまま） */
export function kado192(k, wa, fbm) { const G = kakomu(men(k)); let T = []; for (const { N, P } of G) { if (!wa) { for (let i = 1; i + 1 < P.length; i++) T.push([P[0], P[i], P[i + 1], N]); continue; } const c = P.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(P.length); P.forEach((p, i) => T.push([c, p, P[(i + 1) % P.length], N])); }
  for (let q = 1; q < wa; q++) T = T.flatMap(([a, b, c, N]) => { const d = a.clone().lerp(b, .5), e = b.clone().lerp(c, .5), f = c.clone().lerp(a, .5); return [[a, d, f, N], [d, b, e, N], [f, e, c, N], [d, e, f, N]]; });
  const B = new THREE.Box3(); for (const t of T) for (let i = 0; i < 3; i++) B.expandByPoint(t[i]); const S = B.getSize(new THREE.Vector3()), C = B.getCenter(new THREE.Vector3());
  // 面の中の荒れ：割れ目のような段をつける。同じ場所の角は同じだけ動くので、すき間はできない
  const MARU = p => k ? Math.hypot((p.x - C.x) / S.x * 2, (p.y - C.y) / S.y * 2, (p.z - C.z) / S.z * 2) ** (k === 2 ? -.30 : -.25) : 1;   // 中の塊と破片は、出た角ほど内へ寄せて少し丸める
  const ugo = p => { const x = p.x * 1.9 + k * 7, y = p.y * 1.9, z = p.z * 1.9, f1 = fbm(x + y * .6, z, y) - .47, f2 = fbm(x * 2.9, y * 2.9 + 5, z * 2.9) - .47; return new THREE.Vector3((p.x - C.x) / S.x * 2, (p.y - C.y) / S.y * 2, (p.z - C.z) / S.z * 2).multiplyScalar(MARU(p) * (1 + (wa ? (k ? .75 : .42) * f1 + (k ? .55 : .36) * f2 : 0))); };
  // 面の向き：面ごとの向きと、隣とならした向きを混ぜる。とがった岩は稜線を鋭く、中の塊は少し角を落とす
  const p = [], n = [], H = new Map(), ka = v => [v.x, v.y, v.z].map(t => Math.round(t * 500)).join(), U = T.map(t => { const V = t.slice(0, 3).map(ugo), m = V[1].clone().sub(V[0]).cross(V[2].clone().sub(V[0])); for (const v of V) { const q = ka(v); H.set(q, (H.get(q) ?? new THREE.Vector3()).add(m)); } return [V, m.clone().normalize()]; }), w = [.22, .45, .58][k];
  for (const [V, m] of U) for (const v of V) { const q = H.get(ka(v)).clone().normalize().lerp(m, 1 - w).normalize(); p.push(v.x, v.y, v.z); n.push(q.x, q.y, q.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g; }

/** 積んだ岩の表面の高さを上から見た絵にする。岩の面がこれより低い所ほど、すき間の奥なので暗くする。2つ目の値は水ぎわか（ぬれた色と湯の花は水ぎわだけに付ける） */
export const TAKA = { x0: -11.2, z0: -36.4, st: .1, nx: 204, nz: 158 };
export function takasa(L, PW) { const W = new Float32Array(TAKA.nx * TAKA.nz).fill(1); const { x0, z0, st, nx, nz } = TAKA, A = new Float32Array(nx * nz).fill(-9), D = new Uint16Array(nx * nz * 2); for (const { Y, B, x0: a, z0: b, st: s, nx: m, nz: n } of L) for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { if (B[j * m + i] < -90) continue; const I = Math.floor((a + (i + .5) * s - x0) / st), J = Math.floor((b + (j + .5) * s - z0) / st); if (I >= 0 && J >= 0 && I < nx && J < nz) { A[J * nx + I] = Math.max(A[J * nx + I], Y[j * m + i]); W[J * nx + I] = B[j * m + i] < PW + .03 ? 1 : 0; } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let s = 0, w = 0; for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) { const I = i + p, J = j + q; if (I < 0 || J < 0 || I >= nx || J >= nz) continue; const v = A[J * nx + I]; if (v < 0) continue; const k = Math.exp(-(p * p + q * q) / 5); s += v * k; w += k; } D[(j * nx + i) * 2] = THREE.DataUtils.toHalfFloat(w > .5 ? s / w : 0); D[(j * nx + i) * 2 + 1] = THREE.DataUtils.toHalfFloat(W[j * nx + i]); }
  const t = new THREE.DataTexture(D, nx, nz, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

/** 置き方の行列。中の塊と破片は好きな向きに転がしてから、縦横の割合を掛ける（1つの形が何通りにも見える） */
const Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), M1 = new THREE.Matrix4();
export function oku192(M, [k, x, y, z, a, b, e, r, t1, t2], i) { if (k === 0) E0.set(t1 * .35, h(i, 81) * .5, t2 * .35); else E0.set(6.283 * h(i, 82), 6.283 * h(i, 83), 6.283 * h(i, 84)); return M.makeRotationY(r).setPosition(x, y, z).multiply(M1.makeScale(a, b, e)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(Q0.setFromEuler(E0))); }

/** 描き方。teri：日ざしの共通の式 tDt：前からある凹凸の絵 tY：takasa の絵 */
export function mat192({ teri, tDt, tY, U, PW, POOL }) { const mt = new THREE.MeshStandardMaterial({ roughness: .95 }); mt.customProgramCacheKey = () => 'iwa172b'; mt.onBeforeCompile = s => { teri(s); Object.assign(s.uniforms, { tDt, tY192: { value: tY }, uS172: U.uSd, nt172: U.night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIw,vIn; varying vec2 vSL;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n{ mat3 m=mat3(instanceMatrix); vec3 l=m*position, t=instanceMatrix[3].xyz; vIw=l+t; vIn=normalize(mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1]))*normal); transformedNormal=normalMatrix*vIn; vSL=vec2(fract(sin(dot(floor(t*64.),vec3(.129898,.78233,.37719)))*437.585),l.y/pow(abs(determinant(m)),.3333)); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vIw,vIn; varying vec2 vSL; uniform sampler2D tDt,tY192; uniform vec3 uS172; uniform float nt172; vec3 kt_=vec3(0.); float nr_=0.,ok_=1.,mz_=1.,uk_=0.;
      vec4 dom172(sampler2D t,vec3 p,vec3 w,vec3 x,vec3 y){ return w.x>max(w.y,w.z)?textureGrad(t,p.zy,x.zy,y.zy):w.y>w.z?textureGrad(t,p.xz,x.xz,y.xz):textureGrad(t,p.xy,x.xy,y.xy); }`).replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 n=normalize(vIn), w=abs(n), p=vIw+vSL.x*3.7, X=dFdx(vIw), Y=dFdy(vIw), L=(uS172-n*dot(uS172,n))*.010; float ze=step(vIw.z,0.);
        float d=dom172(tDt,p*1.3,w,X*1.3,Y*1.3).r, d2=dom172(tDt,(p+L)*1.3,w,X*1.3,Y*1.3).r; float e1=dom172(tDt,p*3.7,w,X*3.7,Y*3.7).r, e2=dom172(tDt,(p+L*.4)*3.7,w,X*3.7,Y*3.7).r, g=d*.55+e1*.45;
        vec3 c=vec3(.060,.058,.060)*mix(.45,1.55,smoothstep(.25,.75,g))*mix(.8,1.2,vSL.x);   // 黒灰。粒の濃淡は弱く、大きなまだらは付けない
        vec3 u=p*88.+2.6*sin(p.yzx*29.)+1.5*sin(p.zxy*67.), su=sin(u), cu=cos(u); float ft=(1.-smoothstep(6.,15.,vViewPosition.z))*mix(.15,1.,smoothstep(.35,.65,d)), ko=su.x*su.y*su.z; vec3 gk=vec3(cu.x*su.y*su.z,su.x*cu.y*su.z,su.x*su.y*cu.z);
        vec3 u2=p.zxy*171.+2.8*sin(p.yzx*53.), s2=sin(u2), q2=cos(u2); gk+=.6*vec3(s2.x*q2.y*s2.z,s2.x*s2.y*q2.z,q2.x*s2.y*s2.z); c*=1.-.28*ft*smoothstep(.05,.55,-ko);   // 1〜3cmのごつごつ：くぼみは暗く、向きも傾ける
        c+=vec3(.060,.056,.052)*smoothstep(.55,.95,n.y*.55+g*.75+.25*fract(vSL.x*7.3))*step(.25,fract(vSL.x*13.7));   // 乾いた上の面の灰色の粉
        if(ze>.5){ vec2 o2=textureLod(tY192,(vIw.xz-vec2(${TAKA.x0.toFixed(1)},${TAKA.z0.toFixed(1)}))/vec2(${(TAKA.nx * TAKA.st).toFixed(1)},${(TAKA.nz * TAKA.st).toFixed(1)}),0.).rg; float o=o2.x; uk_=1.-step(1.,o); mz_=smoothstep(.3,.8,o2.y); ok_=o>1.?smoothstep(-.20,.03,vIw.y-o+max(n.y,0.)*.05):1.; ok_=min(1.,max(ok_,smoothstep(.12,.0,vIw.y-${PW.toFixed(2)})*.35)); } else ok_=smoothstep(-.75,.25,vSL.y);
        ok_=mix(.10,1.,ok_)*mix(.55,1.,smoothstep(-.8,.1,vSL.y));
        float hy=vIw.y-(ze<.5?${POOL.toFixed(2)}:${PW.toFixed(2)})+(d-.5)*.07; nr_=mz_*(1.-smoothstep(.0,.15,hy)); c*=mix(1.,.72,nr_);
        c=mix(c,vec3(.30,.30,.24),(1.-smoothstep(.0,.03,abs(hy-.012)))*mix(.16,.0,uk_)*mz_); if(uk_>.5) c=mix(vec3(.026,.026,.028)*mix(.6,1.4,g),vec3(.50,.50,.42),(1.-smoothstep(.012,.034,hy+(e1-.5)*.05))*.85);   // 池の中の石：黒くぬれ、水ぎわだけ細く白い   // 水ぎわの湯の花
        kt_=L/.010*((d2-d)*4.2+(e2-e1)*2.2)+(gk-n*dot(gk,n))*.55*ft; diffuseColor.rgb*=c*ok_*(ze<.5?mix(1.05,.6,nt172):mix(1.,.72,nt172)); }   // 滝つぼの岸は灰色の岩（写真 1129-15）。夜は投光器が近く、白く飛ぶので下げる`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.42,nr_);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { kt_*=min(1.,.80/max(length(kt_),1e-6)); normal=normalize(normal-(viewMatrix*vec4(kt_,0.)).xyz); }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz); float a=dot(n,normalize(uS172+vec3(0.,.5,0.)))*.5+.5, k=mix(mix(.10,6.6,pow(a,2.6)),1.,nt172*.8);   // 日陰でも、空の明るい側を向いた面と反対の面で明暗を分ける
        vec3 e=reflectedLight.indirectDiffuse*k; reflectedLight.indirectDiffuse=mix(e,dot(e,vec3(.3,.59,.11))*vec3(1.03,1.,1.04),.85*(1.-nt172)); reflectedLight.indirectSpecular*=ok_*.5; reflectedLight.directSpecular*=ok_; }`); }; return mt; }
