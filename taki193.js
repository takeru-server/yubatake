// v193：滝の崖を、角ばった岩の塊と深い割れ目に見せる（写真 1130-05・1130-01・1129-15）。湯気・草・滝つぼの水面の直しの式もここに置く。?v193=old で前の姿
import * as THREE from 'three';
export const V193 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v193') === 'old');
const fr = x => x - Math.floor(x), ha = (a, b, c) => fr(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const N = 256; let KATA = null;
/** 岩の塊の絵（くり返せる256×256。開く時に計算する）。傾いた平らな面を並べ、一番高い面を残すので、角と段ができる。r,g＝面の傾き b＝塊ごとの明るさ a＝割れ目と段の陰（1＝陰なし）。H＝大きい塊の高さ */
function katamari() { if (KATA) return KATA; const G = new Float32Array(N * N * 2), T = new Float32Array(N * N), K = new Float32Array(N * N), H = new Float32Array(N * N), HB = new Float32Array(N * N);
  const U = new Float32Array(N * N), V = new Float32Array(N * N), P = 6.28318; for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const u = P * x / N, v = P * y / N; U[o] = x / N + .016 * Math.sin(3 * v + u) + .008 * Math.sin(7 * v - 4 * u) + .004 * Math.sin(17 * v + 11 * u); V[o] = y / N + .014 * Math.sin(3 * u - 2 * v + 1) + .007 * Math.sin(8 * u + 5 * v) + .004 * Math.sin(19 * u - 9 * v); }   // 境目をゆがませて、まっすぐな線にしない
  for (const [nx, ny, s, am, kw] of [[5, 7, 1, 1, .030], [13, 17, 2, .42, .012]]) { const W = nx + 6, C = new Float64Array(W * (ny + 6) * 6), I0 = new Int32Array(W * (ny + 6)), L = kw * nx * 2.1;   // まわりに3つずつ余分に並べ、くり返しの計算を省く
    for (let j = -3; j < ny + 3; j++) for (let i = -3; i < nx + 3; i++) { const a = (i + nx) % nx, b = (j + ny) % ny, k = (j + 3) * W + i + 3, c = k * 6; I0[k] = b * nx + a; C[c] = i + .12 + .76 * ha(a, b, s); C[c + 1] = j + .12 + .76 * ha(a, b, s + 3); C[c + 2] = (ha(a, b, s + 5) - .5) * 1.9; C[c + 3] = (ha(a, b, s + 7) - .5) * 1.9; C[c + 4] = ha(a, b, s + 9) * .55; C[c + 5] = ha(a, b, s + 11); }
    for (let o = 0; o < N * N; o++) { const u = U[o] * nx, v = V[o] * ny, k0 = (Math.floor(v) + 2) * W + Math.floor(u) + 2; let b1 = -9, b2 = -9, h1 = 0, c1 = 0, c2 = 0;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const k = k0 + j * W + i, c = k * 6, dx = u - C[c], dy = v - C[c + 1], h = C[c + 4] + (C[c + 2] * dx + C[c + 3] * dy) * .30, b = h * .5 - (dx * dx + dy * dy); if (b > b1) { b2 = b1; c2 = c1; b1 = b; h1 = h; c1 = k; } else if (b > b2) { b2 = b; c2 = k; } }
      const bd = (b1 - b2) * .5, p = I0[c1], q = I0[c2], e = bd < L ? ha(Math.min(p, q), Math.max(p, q), s + 13) : 0, w = e ? ss(kw * nx * (.5 + 1.6 * e), 0, bd) : 0, c = c1 * 6; G[o * 2] += C[c + 2] * am; G[o * 2 + 1] += C[c + 3] * am; T[o] += (C[c + 5] - .5) * am; if (w) K[o] = Math.max(K[o], w * ss(.22, .62, e) * (s === 1 ? 1 : .7)); H[o] += h1 * am * (s === 1 ? 1 : .5); if (s === 1) HB[o] = h1 - .35 * w; } }
  let A = H.slice(), B = new Float32Array(N * N); const R = 9; for (const d of [1, N]) { const g = d === 1 ? N : 1; for (let y = 0; y < N; y++) { const o = y * g; let a = 0; for (let k = -R; k <= R; k++) a += A[o + ((k + N) % N) * d]; for (let x = 0; x < N; x++) { B[o + x * d] = a / (2 * R + 1); a += A[o + ((x + R + 1) % N) * d] - A[o + ((x - R + N) % N) * d]; } } [A, B] = [B, A]; }   // まわりの平均より低い所＝段の下の陰
  const D = new Uint8Array(N * N * 4); let lo = 9, hi = -9; for (const h of HB) { lo = Math.min(lo, h); hi = Math.max(hi, h); } for (let o = 0; o < N * N; o++) { D[o * 4] = cl(.5 - G[o * 2] * .34) * 255; D[o * 4 + 1] = cl(.5 - G[o * 2 + 1] * .34) * 255; D[o * 4 + 2] = cl(.5 + T[o] * .7) * 255; D[o * 4 + 3] = cl(1 - Math.max(K[o], ss(.02, .26, A[o] - H[o]) * .8)) * 255; HB[o] = (HB[o] - lo) / (hi - lo); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return KATA = { t, H: HB }; }
export const kataE = () => katamari().t;   // v197：岩の塊の絵
export const kataT = (u, v) => { const { H } = katamari(); u = fr(u) * N; v = fr(v) * N; const i = u | 0, j = v | 0, a = u - i, b = v - j, I = (i + 1) % N, J = (j + 1) % N; return (H[j * N + i] * (1 - a) + H[j * N + I] * a) * (1 - b) + (H[J * N + i] * (1 - a) + H[J * N + I] * a) * b; };   // v197：同じ絵の塊の高さ（0〜1）
const S1 = .27, S2 = .101;   // 絵の1枚が、約3.7mと約9.9m
/** 崖の点を、塊の高さに合わせて内側へへこませる（外へは出さないので、ほかの物を隠さない）。湯の通る3か所と上の面は動かさない */
export function hekomu(p, n, w, h, naka) { const { H } = katamari(), L = (u, v) => { u = fr(u) * N; v = fr(v) * N; const i = u | 0, j = v | 0, a = u - i, b = v - j, I = (i + 1) % N, J = (j + 1) % N; return (H[j * N + i] * (1 - a) + H[j * N + I] * a) * (1 - b) + (H[J * N + i] * (1 - a) + H[J * N + I] * a) * b; };
  for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (y > 4 || y < -.3) continue; let a = Math.abs(n[i]) ** 5, b = Math.abs(n[i + 1]) ** 5, c = Math.abs(n[i + 2]) ** 5; const s = a + b + c || 1; const m = naka(x, y, z); if (m <= 0) continue;
    const f = S => (L(z * S, y * S) * a + L(x * S, z * S) * b + L(x * S, y * S) * c) / s, d = m * (.24 * (1 - f(S1)) + .20 * (1 - f(S2))); p[i] -= n[i] * d; p[i + 1] -= n[i + 1] * d; p[i + 2] -= n[i + 2] * d; } }
/** 崖の色の式への差し込み */
export const GK = { a: `{ vec3 w=pow(abs(normalize(vWN)),vec3(5.)); w/=w.x+w.y+w.z; vec3 q=vW*${S1}, r=vW*${S2}; vec4 a=texture2D(tK193,q.zy), b=texture2D(tK193,q.xz), c=texture2D(tK193,q.xy), k=a*w.x+b*w.y+c*w.z; vec3 rx=dFdx(r), ry=dFdy(r); int j=w.x>max(w.y,w.z)?0:w.y>w.z?1:2; vec4 g=j==0?textureGrad(tK193,r.zy,rx.zy,ry.zy):j==1?textureGrad(tK193,r.xz,rx.xz,ry.xz):textureGrad(tK193,r.xy,rx.xy,ry.xy);
      a.rg-=.5; b.rg-=.5; c.rg-=.5; g.rg-=.5; d193=vec3(0.,a.g,a.r)*w.x+vec3(b.r,0.,b.g)*w.y+vec3(c.rg,0.)*w.z+.7*(j==0?vec3(0.,g.g,g.r):j==1?vec3(g.r,0.,g.g):vec3(g.rg,0.));
      vec3 n=normalize(vWN); float hi=1.-uNt, me=1.-ty5, ni=smoothstep(.05,.75,-n.x)*hi, up=smoothstep(.25,.8,n.y)*hi, ma=ma193=max(ni,up), wr=k.a*mix(1.,g.a,mix(.45,.8,ma)); s193=mix(1.,wr,mix(.85,.6,ty5));
      float c1=smoothstep(.42,.60,k.b*.35+g.b*.65); vec3 o=diffuseColor.rgb; float l=dot(o,vec3(.3,.59,.11)); o=mix(o,l*mix(vec3(1.14,1.,.84),vec3(1.04,1.04,.76),c1),(.16+.56*ma)*hi);   // 全面の苔色を抑え、塊ごとに灰茶か灰緑にする
      o*=mix(mix(1.02,.74,ma),mix(1.20,1.42,ma),smoothstep(.25,.75,k.b*.55+g.b*.45))*mix(vec3(2.45,2.40,2.16),vec3(.50,.495,.48),ma); o*=mix(1.,.74,max(ni,.8*up*me)); o*=mix(mix(.52,.12,ma),1.,smoothstep(.05,.62,s193)); diffuseColor.rgb=mix(o,diffuseColor.rgb*mix(.45,1.,smoothstep(.05,.62,s193)),uNt); }`,
  b: 'normal=normalize(normal+(viewMatrix*vec4(d193*mix(mix(.33,.85,ma193),.6,ty5)*mix(1.,.5,uNt),0.)).xyz);' };
export const gake193 = s => { s.uniforms.tK193 = { value: katamari().t }; let t = s.fragmentShader; const R = (a, b) => { if (!t.includes(a)) console.warn('v193: 見つからない', a); t = t.replace(a, b); };
  R('void main() {', 'uniform sampler2D tK193; vec3 d193; float s193,ma193;\nvoid main() {'); R('#include <roughnessmap_fragment>', GK.a + '\n#include <roughnessmap_fragment>'); R('#include <emissivemap_fragment>', GK.b + '\n#include <emissivemap_fragment>'); s.fragmentShader = t; };

// ---------- 湯気 ----------
/** 滝の上の縁を低く流れる湯気の板 [x, y, z, 幅, 高さ, 濃さ, 位相]（写真 1129-10・13）。位置は写真を見て決めた推定 */
export const FUCHI = [[1.0, 3.55, 22.7, 9, 2.7, .95, .17], [5.7, 3.70, 21.9, 7, 2.5, .95, .53], [-1.6, 3.6, 20.6, 8.5, 2.4, .80, .81]];
/** 湯気の板ごとの濃さの倍率。遠く（北）から見た樋の口と、昼の湯樋・源泉池の湯気を薄くする（写真 1130-09〜12 ではほぼ見えない）。朝は湯気が多い（1129-03）ので池は残す。夜は変えない */
export const usu193 = (q, cam, night, asa) => { const x = q.p.x, z = q.p.z, hi = 1 - night; if (q.warm !== 3 && hi <= 0 || Math.abs(x) > 10 || z < -34 || z > 30) return 1; if (q.warm > 3) return 1 - .75 * ss(3.4, 5.0, cam.y); /* v197：垂れる湯気は、見下ろす時は薄くする */ if (q.warm === 3) return 1 - .55 * ss(3.6, 5.2, cam.y);   /* 上から見下ろすと、板の下の端が崖の前に白い帯で残るので薄くする */ if (z > 12) return 1 - .92 * hi * ss(14, 26, Math.hypot(cam.x, cam.z - 15)) * ss(14, 3, cam.z); return 1 - hi * (1 - asa) * .62 * ss(12, 8, z); };
/** 縁を流れる湯気：下ほど濃く、上は風下へ斜めにほどける。板の上の座標(m)で決めるので、板の向きで模様がつぶれない */
export const YG = { nagare: `if(vB.w>2.5){ vec2 w=vec2(vM.x*.105+vB.x*5.3-time*.017+vM.y*.03,vM.y*.125+vB.x*3.1-time*.020), wp=textureLod(tW,w*.8+vec2(.3,time*.005),6.).rg-.5; float n1=textureLod(tW,w+wp*.10,5.).r, n2=textureLod(tW,w*2.1+wp*.18-vec2(time*.020,time*.026),5.).g, n3=textureLod(tW,w*4.6+wp*.3-vec2(time*.05,time*.07),5.+lv*.5).r;
      float n=.5+((n1-.5)*.70+(n2-.5)*.50+(n3-.5)*.24)*1.9, e=smoothstep(0.,.36,u.x)*smoothstep(1.,.64,u.x), dn=smoothstep(.12,1.12,n+.42-u.y*1.15)*smoothstep(.0,.30,u.y+(n2-.5)*.3)*smoothstep(1.,.60,u.y); s=vec3(clamp(.55+(n2-n1)*1.6,0.,1.),.5+.5*(n3-.5),dn*e); } else `,
  iro: 'if(vB.w>2.5){ day=vec3(.97,.945,.915)*(.80+.34*s.r); a*=1.-.55*night; } ', gap: 'if(vB.w>2.5) gap=mix(gap,1.,.75);' };

// ---------- 右の滝：写真 1129-10 は、黒くぬれた岩に細い水が透ける。筋の濃さと白さを下げる ----------
export const SUJI = 'float mg=clamp(1.-naka-h99,0.,1.)*(1.-.45*night); al*=1.-.36*mg; br*=1.-.30*mg;';

// ---------- 滝の上の岩：穴のまだらを弱め、写真 1129-17 の黒っぽい青灰へそろえる ----------
export const IWA193 = ' { float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(.112,.112,.118)*(.55+1.3*h),.62); }';

// ---------- 東の柵の下の草：等間隔に並べず、数か所に固めて低くする（写真 1130-09・10） ----------
const mura = (x, z) => { const t = x * .31 + z * .43; return .5 + .5 * Math.sin(t * 1.9 + 1.3 * Math.sin(t * .83 + .6) + .4); };   // 0〜1の固まり具合
export const kusa193 = (X, Z, r1, r2) => X < 0 && Z > -27 && Z < 12 ? mura(X, Z) > .74 + .22 * r1 ? .45 + .40 * r2 : 0 : 1;   // 0＝生やさない。それ以外は高さの倍率

// ---------- 滝つぼの水面 ----------
export const MZ = { k: `vec3 rip193(vec2 p,vec2 c,float k,float a){ vec2 d=p-c; float l=length(d), n=textureLod(tW,p*.12+c*.1,2.).r-.5, m=textureLod(tW,p*.23-vec2(.011,.017)*time,2.).g; float f=l*k-time*2.1+n*7., v=a*sin(f)*exp(-l*.13)*smoothstep(.4,1.4,l)*smoothstep(.30,.62,m); return vec3(d/max(l,.05)*v,v); }
    vec3 nami193(vec2 p){ return rip193(p,hit.xz,8.5,1.)+rip193(p,fl[0].xy,7.,.8)+rip193(p,vec2(1.9,29.6),10.5,.7); }`, g: 'vec3 n93=nami193(p); g2+=n93.xy*.085*(1.-.5*night);', b: 'body*=1.+.30*n93.z; body+=lit(vec3(.055,.080,.068),vec3(.02))*smoothstep(.45,1.05,n93.z+(e1.b-.5)*.7)*fd; F*=mix(.42,1.,night);', n: 'normalize(vec3(N.x*.5,1.,N.z*.5))', e: 'smoothstep(.10,-.22,R.z)*smoothstep(6.4,2.6,hy+(kn-.5)*1.2)', st: '.93,1.07', hk: '*.45', fu: '.86,1.14' };
