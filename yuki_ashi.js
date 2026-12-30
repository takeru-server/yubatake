// 雪の足跡と、雪の細かいむらの絵（yuki.js だけが読む）
// 足跡は「どの足跡か」の番号だけを真上からの小さな絵に描き、形（靴底・ふち・影）は雪を描く時に1点ずつ計算する。絵が粗くても、足跡の形はぼやけない
// 番号は4つの色に振り分けるので、足跡が重なっても4つまでは残る。1歩ごと・4m動くごと・3秒ごとにだけ描き直す
import * as THREE from 'three';
export const NOKORU = 80, HANI = 24, SAIDAI = 255;   // 足跡が埋まるまでの秒、絵の届く範囲（中心から何mか）、1色あたりの足跡の数
const HO = v => .68 + .13 * Math.max(0, v - 1.4);    // 1歩の長さ(m)。sanpo.js の HOHABA と同じ

/** 雪の表面のむら。赤と緑＝傾き、青＝高さ、透け＝粒。端がつながる 128×128 の絵を、その場で作る */
export function muraE() { const N = 128, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4); let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const [n, a] of [[4, 1], [8, .62], [16, .34], [32, .15], [64, .06]]) { const g = Float32Array.from({ length: n * n }, R), k = n / N; for (let y = 0; y < N; y++) { const v = y * k, j = v | 0, f = v - j, b = f * f * f * (f * (f * 6 - 15) + 10), J = j * n, L = (j + 1) % n * n; for (let x = 0; x < N; x++) { const u = x * k, i = u | 0, e = u - i, c = e * e * e * (e * (e * 6 - 15) + 10), I = (i + 1) % n, p = g[J + i], q = g[L + i]; H[y * N + x] += a * ((p + (g[J + I] - p) * c) * (1 - b) + (q + (g[L + I] - q) * c) * b); } } }
  const M = N - 1, b = v => Math.max(0, Math.min(255, Math.round(v))); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = i * 4; D[o] = b(127.5 + (H[y * N + (x + 1 & M)] - H[y * N + (x - 1 & M)]) * 450); D[o + 1] = b(127.5 + (H[(y + 1 & M) * N + x] - H[(y - 1 & M) * N + x]) * 450); D[o + 2] = b(H[i] / 2.17 * 255); D[o + 3] = R() * 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

/** 雪の描き方に足す式。ashi(場所) は、x=深さ（−1〜。ふちは＋）、yz=傾き、w=へこみの中に落ちる日の影 */
export const ASHI = `uniform sampler2D aI; uniform highp sampler2D aD; uniform vec4 aC; uniform float aT;
    float kap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a, e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
    float smi(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
    float kutsu(vec2 p){ return smi(smi(kap(p,vec2(.006,.03),vec2(-.003,.092),.047),kap(p,vec2(0.,-.104),vec2(0.,-.088),.037),.03),kap(p,vec2(.008,-.09),vec2(.007,.03),.030),.03); }
    float fuka(float d,float w){ float r=(d-.020)/(d<.020?.010:.022+w); return -smoothstep(w,-w,d+.004)+.13*exp(-r*r); }
    vec4 ashi(vec3 w,float fw,vec3 sd){ vec2 q=(w.xz-aC.xy)/(2.*aC.z)+.5; if(aC.w<.5||any(lessThan(q,vec2(.002)))||any(greaterThan(q,vec2(.998)))) return vec4(0.); vec4 id=floor(textureLod(aI,q,0.)*255.+.5), O=vec4(0.); if(id.x+id.y+id.z+id.w<.5) return O;
      for(int g=0;g<4;g++){ if(id[g]<.5) continue; int i=int(id[g])*2; vec4 A=texelFetch(aD,ivec2(i,g),0), B=texelFetch(aD,ivec2(i+1,g),0); if(abs(w.y-B.x)>.35) continue; float t=clamp((aT-B.z)/${NOKORU.toFixed(1)},0.,1.), f=1.-t*t*(3.-2.*t); if(f<.01) continue;
        vec2 F=vec2(cos(A.z),sin(A.z)), R=vec2(-F.y,F.x)*B.y, o=w.xz-A.xy, p=vec2(dot(o,R),dot(o,F))/A.w; if(abs(p.x)>.14||abs(p.y)>.23) continue; p+=(vec2(textureLod(tY,w.xz*5.,0.).b,textureLod(tY,w.zx*5.+.4,0.).b)-.5)*.02+(vec2(textureLod(tY,w.xz*1.3+.2,0.).b,textureLod(tY,w.zx*1.3+.6,0.).b)-.5)*.022;
        float W=max(.009+.022*t,min(fw,.05)), d=kutsu(p), h=fuka(d,W); vec2 G=vec2(kutsu(p+vec2(.004,0.)),kutsu(p+vec2(0.,.004)))-d; G=G/.004*(fuka(d+.004,W)-h)/.004*(d>.018?.35:1.);
        float mi=smoothstep(-.004,-.016,d)*(1.-smoothstep(.002,.006,fw))*(1.-t); G.y+=mi*cos(p.y*330.)*.7*smoothstep(.35,.6,textureLod(tY,w.xz*2.1,0.).b+.12);   // 靴底のみぞ
        vec2 L=vec2(dot(sd.xz,R),dot(sd.xz,F))/max(sd.y,.2)*.045; float ka=smoothstep(-.012,.012,kutsu(p+L))*smoothstep(W,-W,d+.004);
        h*=f; if(abs(h)>abs(O.x)) O=vec4(h,(R*G.x+F*G.y)*f,ka*f); } return O; }`;

export function ashiato({ scene, renderer, U }) {
  const G = window.KARUI ? 512 : 1024, rI = new THREE.WebGLRenderTarget(G, G, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), K = SAIDAI + 1;
  const dD = new Float32Array(K * 2 * 4 * 4), tD = new THREE.DataTexture(dD, K * 2, 4, THREE.RGBAFormat, THREE.FloatType); tD.needsUpdate = true;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.InstancedBufferGeometry(), iA = new THREE.InstancedBufferAttribute(new Float32Array(K * 4 * 4), 4); iA.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', iA); g.instanceCount = 0;
  // a＝足跡の場所（中心から）・向き・番号。1点ぶん大きめに塗り、ふちが欠けないようにする
  const mI = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `attribute vec4 a; varying vec4 c; void main(){ float k=mod(a.w,4.), n=floor(a.w/4.+.01); c=vec4(k<.5,k>.5&&k<1.5,k>1.5&&k<2.5,k>2.5)*n/255.; vec2 F=vec2(cos(a.z),sin(a.z)), R=vec2(-F.y,F.x), p=a.xy+R*position.x*${(.15 + HANI / G * 2).toFixed(4)}+F*position.y*${(.24 + HANI / G * 2).toFixed(4)}; gl_Position=vec4(p/${HANI.toFixed(1)},0.,1.); }`, fragmentShader: 'varying vec4 c; void main(){ gl_FragColor=c; }' });
  const me = new THREE.Mesh(g, mI); me.frustumCulled = false; sc.add(me);
  let L = [], ban = 0, kaeta = false, cx = 1e9, cz = 1e9, tK = -9; const aC = new THREE.Vector4(0, 0, HANI, 0), aT = { value: 0 }, cc = new THREE.Color(), hito = new Map(), ji = { x: 0, z: 0, s: 0, ari: false, migi: 1, X: 0, Z: 0 };
  const fumu = (x, y, z, a, migi) => { L.push([x, y, z, a, migi, aT.value, ban++ & 3]); kaeta = true; };
  /** 姿のある人の足の骨。左右それぞれ、立った姿で一番低い2本（くるぶしとつま先） */
  function hone(o) { let m = null; o.traverse(q => { if (q.isSkinnedMesh) m = q; }); if (!m) return null; const P = m.skeleton.boneInverses.map((v, i) => [-v.elements[12], -v.elements[13], i]), f = k => P.filter(p => p[0] * k > .02).sort((a, b) => a[1] - b[1]).slice(0, 2).map(p => m.skeleton.bones[p[2]]), l = [f(1), f(-1)]; return l.every(q => q.length === 2) ? l : null; }
  /** 歩幅から足跡を付ける（自分と、骨の無い人形） */
  function hohaba(o, x, y, z, dt, tukeru, muki) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); o.x = x; o.z = z; if (!o.ari || d > 1.5) { o.ari = true; o.s = .4; o.X = o.Z = 0; return; } if (d < 1e-4) return; const k = Math.min(1, d / .25); o.X += (dx / d - o.X) * k; o.Z += (dz / d - o.Z) * k; o.s += d; const v = dt > 0 ? d / dt : 0; if (o.s < HO(Math.min(v, 5))) return; o.s = 0; o.migi = -o.migi; if (!tukeru) return; const n = Math.hypot(o.X, o.Z) || 1, ura = muki && (o.X * muki[0] + o.Z * muki[1]) < -.3 ? -1 : 1, /* 後ろ歩きでは、つま先は進む向きの逆 */ a = Math.atan2(o.Z * ura, o.X * ura), h = .085 * o.migi; fumu(x - o.Z / n * h, y, z + o.X / n * h, a + .1 * o.migi * ura, o.migi * ura); }
  /** 毎コマ：歩いた分の足跡を足す。tukeru＝雪が十分に積もっているか */
  function susumu(dt, tukeru) { aT.value = U.time.value; const p = window.Sanpo?.getPose?.(); if (p && p.walking) hohaba(ji, p.x, p.y, p.z, dt, tukeru, [-Math.sin(p.yaw), -Math.cos(p.yaw)]); else ji.ari = false;
    for (const o of scene.children) { if (!o.userData.hito || !o.visible) continue; let h = hito.get(o); const q = o.position; if (!h) hito.set(o, h = { x: q.x, z: q.z, s: 0, ari: false, migi: 1, X: 0, Z: 0, b: hone(o), k: [[0, 0], [0, 0]] }); h.t = aT.value;
      if (!h.b) { hohaba(h, q.x, q.y, q.z, dt, tukeru); continue; } const d = Math.hypot(q.x - h.x, q.z - h.z); h.x = q.x; h.z = q.z; const w = o.rotation.y, c = Math.cos(w), s = Math.sin(w), ugoku = d < 1.5 && d > dt * .25;
      h.b.forEach((b, i) => { const X = (b[0].position.x + b[1].position.x) / 2, Z = (b[0].position.z + b[1].position.z) / 2, v = Z - h.k[i][0]; /* 前（−z）へ振った足が戻り始めた時＝着いた時 */ if (tukeru && ugoku && v > 0 && h.k[i][1] < 0 && Z < -.05) fumu(q.x + X * c + Z * s, q.y, q.z - X * s + Z * c, Math.atan2(-c, -s) + (i ? -.08 : .08), i ? -1 : 1); h.k[i][0] = Z; if (v) h.k[i][1] = v; }); }
    for (const [o, h] of hito) if (h.t !== aT.value) hito.delete(o);
    if (L.length > 1500) { L.splice(0, L.length - 1500); kaeta = true; } }
  /** 絵の描き直し。要る時だけ */
  function kaku(x, z) { if (!L.length && !aC.w) return; const u = Math.hypot(x - cx, z - cz) > 4; if (!kaeta && !u && aT.value - tK < 3) return; if (u) { cx = x; cz = z; } kaeta = false; tK = aT.value; L = L.filter(p => aT.value - p[5] < NOKORU && aT.value >= p[5]); const n = [0, 0, 0, 0]; let k = 0;
    for (let i = L.length - 1; i >= 0; i--) { const [X, Y, Z, a, m, t, c] = L[i]; if (Math.abs(X - cx) > HANI || Math.abs(Z - cz) > HANI || n[c] >= SAIDAI) continue; const j = SAIDAI - n[c]++, o = (c * K * 2 + j * 2) * 4; dD.set([X, Z, a, 1.04, Y, m, t, 0], o); iA.array.set([X - cx, Z - cz, a, c + 4 * j], k++ * 4); }
    aC.set(cx, cz, HANI, k ? 1 : 0); g.instanceCount = k; if (!k) return; tD.needsUpdate = iA.needsUpdate = true; const r = renderer.getRenderTarget(), ac = renderer.autoClear, ca = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.setRenderTarget(rI); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false; renderer.render(sc, cam); renderer.autoClear = ac; renderer.setClearColor(cc, ca); renderer.setRenderTarget(r); }
  return { u: { aI: { value: rI.texture }, aD: { value: tD }, aC: { value: aC }, aT }, sc, cam, rI, susumu, kaku, fumu, get kazu() { return L.length; }, kesu() { L = []; kaeta = false; aC.w = 0; ji.ari = false; hito.clear(); }, get hito() { return hito; } }; }
