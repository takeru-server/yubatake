// 日帰り温泉「御座之湯」。Blender で作った形（tools/make_goza.py → assets/goza/）を読み、焼き込んだ光で描く。?goza=old で前のコードだけの建物（minami.js）に戻る
// hi.webp＝空の光がどれだけ届くか（軒下・奥まった所の陰と、木からの照り返し）。時間ごとの空の明るさに掛けて使う。太陽の直射と影は、ほかの建物と同じ仕組みのまま
// yo.webp＝夜、玄関の電球・小さい灯・窓から届く光。夜だけ足す
import * as THREE from 'three';
import { saki, hodoku } from './yomi.js'; import { V186 } from './sanpo.js';
export const GOZA = typeof location === 'undefined' || new URLSearchParams(location.search).get('goza') !== 'old';
export const buildGoza = o => yomu({ ...o, na: 'goza' });
// 近づくとめくれるのれん：[絵の中の上下（uv の 1792 分のいくつか）, 横の分け数, 縦の分け数]。頂点の並びは make_goza.py の noren()（左の表・裏、右の表・裏の順、上の段から、柱側から中央へ）
const NOREN = [[0, 256, 18, 5], [1536, 1792, 20, 4]];
/** のれんの頂点ごとに、めくれきったときの動き（xyz）と、どののれんか（w=1,2。0=のれんでない）を決める */
function noren(P, N, uv, n) { const A = new Float32Array(n * 4), no = [new THREE.Vector4(), new THREE.Vector4()];
  NOREN.forEach(([a, b, nu, nv], k) => { let i0 = -1, c = 0; for (let i = 0; i < n; i++) { const y = (1 - uv[i * 2 + 1]) * 1792; if (y >= a && y <= b) { if (i0 < 0) i0 = i; c++; } } const w = nu + 1, m = w * (nv + 1); if (c !== m * 4) return; const X = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const L = X(i0), R = X(i0 + m * 2), l = Math.hypot(R[0] - L[0], R[2] - L[2]); no[k].set((L[0] + R[0]) / 2, (L[2] + R[2]) / 2, (R[0] - L[0]) / 2, (R[2] - L[2]) / 2);   // まん中と、端までの向き
    let fx = -(R[2] - L[2]) / l, fz = (R[0] - L[0]) / l, s = 0; for (let i = i0; i < i0 + m; i++) s += N[i * 3] * fx + N[i * 3 + 2] * fz; if (s < 0) { fx = -fx; fz = -fz; }   // 手前の向き
    for (let q = 0; q < 4; q++) for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const o = i0 + q * m + j * w + i, u = i / nu, v = j / nv, t = X(i0 + q * m + i), h = X(i0 + q * m), g = Math.min(1, v / .55), e = g * g * (3 - 2 * g), y = P[o * 3 + 1];
      const x = P[o * 3] - h[0], z = P[o * 3 + 2] - h[2], ax = q < 2 ? (R[0] - L[0]) / l : (L[0] - R[0]) / l, az = q < 2 ? (R[2] - L[2]) / l : (L[2] - R[2]) / l, d = (x * ax + z * az) * -.80 * e, f = .035 * e * (1 + Math.sin(i * 1.3 + q)) * Math.min(1, u * 4);   // 柱のほうへ寄せ、ひだを手前へ出す（奥には柱と筋かいがあるので、奥へは動かさない）
      A.set([ax * d + fx * f, (t[1] - y) * (.12 + .30 * u), az * d + fz * f, k + 1], o * 4); } });
  return { A, no }; }
// 昼の明るさの下限（v76）：深い庇の下は、焼き込んだ空の光がほぼ0で真っ黒になる。実際は、日なたの地面と向かいの壁の照り返し・点けたままの電球で中が見える
// K=照り返しの下限、Y=電球の光を昼に足す割合、G=ガラスの中の明かりを昼に足す割合、最後の数=この高さ(m)より下だけに効かせる。夜は足さない。?v76=old で前の姿
const V76 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v76') !== 'old', HIRU = { daitokan: [.3, .2, .2, 7.75], goza: [.16, .12, .14, 13.5] };
// v186：射的の店の左の、2階へ上る石の階段（s＝上る向き、d＝横）。w＝この階段の中だけ1。夜の電球の場所と強さは推定（夜の写真が無い）
const KAIDAN = `varying vec3 vK6; const vec3 L6=vec3(-20.5,12.4,-48.4); float kai6(vec3 p){ vec2 q=p.xz-vec2(-14.47,-53.12); float s=-dot(q,vec2(.93564,.35296)), d=dot(q,vec2(.35296,-.93564)); return smoothstep(-.1,1.1,s)*smoothstep(-4.8,-5.0,d)*smoothstep(-7.95,-7.7,d)*smoothstep(13.6,13.,p.y); }\n`;
const TEX = {};   // 木目と板葺きの絵は、建物どうしで1枚を使い回す
/** 焼き込んだ建物 assets/<na>/ を読んで置く。木目・板葺きの絵は assets/goza/ の物を使う */
export async function yomu({ scene, U, na }) {
  const D = `./assets/${na}/`, G0 = './assets/goza/', J = await (await saki(D + na + '.json')).json(), b0 = await (await saki(D + na + (J.tz ? '.t.bin' : '.bin'))).arrayBuffer(), bin = J.tz ? hodoku(b0, J.tz) : b0, L = new THREE.TextureLoader();
  const T = (n, srgb, rep) => { const url = (rep ? G0 : D) + n + '.webp'; if (TEX[url]) return TEX[url]; const t = TEX[url] = L.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const uNo = { value: [new THREE.Vector4(), new THREE.Vector4()] }, NO = na === 'goza', KAI = V186 && na === 'shateki', u = { tHi: { value: T('hi') }, tYo: { value: T('yo') }, gN: U.night, gA: U.asa, gK: { value: new THREE.Vector4(...(V76 && HIRU[na.replace('_s', '')] || [0, 0, 0, -99])) } }; (window.__hiru ??= {})[na] = u.gK;
  const mk = (map, nor, k) => { const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: .86, vertexColors: true }); if (nor) m.normalScale.set(k, k);
    m.onBeforeCompile = h => { Object.assign(h.uniforms, u); if (NO && !nor) { h.uniforms.uNo = uNo; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aNo; uniform vec4 uNo[2];').replace('#include <begin_vertex>', `#include <begin_vertex>
        if(aNo.w>.5){ vec4 n=aNo.w<1.5?uNo[0]:uNo[1]; float l=length(n.zw); vec2 d=cameraPosition.xz-n.xy, e=n.zw/max(l,.01); float a=max(abs(dot(d,e))-l,0.), b=dot(d,vec2(-e.y,e.x)); transformed+=aNo.xyz*(1.-smoothstep(1.,2.8,length(vec2(a,b)))); }`); }   /* のれん：カメラが2.8mより近づくと開き始め、1mで開ききる */
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL, aG; varying vec2 vL, vG; varying float vNy, vHy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vG=aG; vNy=normal.y; vHy=position.y;');
      if (KAI) h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK6;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK6=position;');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + (KAI ? KAIDAN : '') + 'uniform sampler2D tHi,tYo; uniform float gN,gA; uniform vec4 gK; varying float vHy; varying vec2 vL,vG; varying float vNy;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,vG.y);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 yo=texture2D(tYo,vL).rgb; yo*=yo*${J.yo.toFixed(3)}; totalEmissiveRadiance+=gN*yo*diffuseColor.rgb*2.6; float hk=(1.-gN)*step(vHy,gK.w); totalEmissiveRadiance+=hk*gK.y*yo*diffuseColor.rgb*2.6; ${nor ? '' : 'if(vG.x>0.){ vec3 gm=texture2D(map,vMapUv-vec2(0.,.2142857)).rgb; totalEmissiveRadiance+=gN*vG.x*1.35*vec3(1.,.80,.56)*gm; totalEmissiveRadiance+=hk*gK.z*vG.x*1.35*vec3(1.,.85,.66)*gm; }'}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 h=texture2D(tHi,vL).rgb; h*=h*${J.hi.toFixed(3)}; h=mix(h,sqrt(h),.35); h=min(h/mix(.64,1.,max(vNy,0.)),vec3(1.25))*mix(2.3,1.3,max(vNy,0.))*vec3(1.08,1.,.90); h=max(h,gK.x*hk*vec3(1.12,1.,.82)); ${KAI ? 'float w6=kai6(vK6); h=max(h,w6*(1.-gN)*vec3(1.2,1.12,1.)); totalEmissiveRadiance+=w6*(1.-gN)*(diffuseColor.rgb+.012)*vec3(.40,.37,.33); totalEmissiveRadiance+=w6*gN*diffuseColor.rgb*vec3(1.,.66,.36)*1.5/(1.+.5*dot(vK6-L6,vK6-L6));' : ''} float l=dot(h,vec3(.2)); vec3 rf=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix); reflectedLight.indirectDiffuse*=h; reflectedLight.indirectSpecular*=mix(min(l,1.),1.5*smoothstep(-.02,.45,rf.y)+.07,vG.y); }`); };
    m.customProgramCacheKey = () => na + (nor ? 1 : 0); return m; };
  const M = { ki: mk(T('ki', 1, 1), T('ki_n', 0, 1), .9), mono: mk(T('mono', 1), null, 0) }; if (J.m.some(m => m.k === 'yane')) M.yane = mk(T('yane', 1, 1), T('yane_n', 0, 1), 1.1);
  // 前庭の地面：建物が落とす空の陰（黒を重ねる）と、夜の明かり（足す）を1回で描く
  M.ji = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec2 aL; varying vec2 vL; varying float vB; void main(){ vL=aL; vB=uv.x; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D tHi,tYo; uniform float gN; uniform vec4 gK; varying vec2 vL; varying float vB;
    void main(){ vec3 h=texture2D(tHi,vL).rgb, y=texture2D(tYo,vL).rgb; h*=h*${J.hi.toFixed(3)}; y*=y*${J.yo.toFixed(3)}; float a=1.-smoothstep(0.,.95,h.g); a*=1.-min(gK.x*1.8,.6)*(1.-gN); gl_FragColor=vec4(y*vec3(.27,.25,.23)*2.6*gN*vB,a*.72*vB); }` });
  for (const m of J.m) { const g = new THREE.BufferGeometry(), n = m.n, p = new Uint16Array(bin, m.pos, n * 3), P = new Float32Array(n * 3), q = new Uint8Array(bin, m.col, n * 4), C = new Float32Array(n * 3), G = new Uint8Array(n * 2), gl = new Uint8Array(bin, m.gl, n); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = J.mn[j] + p[i * 3 + j] * J.sc[j]; C[i * 3 + j] = q[i * 4 + j] / 255 * J.col; } G[i * 2] = q[i * 4 + 3]; G[i * 2 + 1] = gl[i]; }
    if (na === 'goza' && m.k === 'ji') for (let i = 0; i < n; i++) { const x = P[i * 3] - 5.53, z = P[i * 3 + 2] + 83.88, a = x * .8343 + z * .5514, b = x * .5514 - z * .8343; if (a > .3 && a < 6.63 && b > .05 && b < 4.2) P[i * 3 + 1] -= .5; }   // 白旗源泉の湯の上に、地面の陰の面が出ないように下げる
    if (NO && m.k === 'mono') { const q = noren(P, new Int8Array(bin, m.nor, n * 3), new Float32Array(bin, m.uv, n * 2), n); uNo.value = q.no; g.setAttribute('aNo', new THREE.BufferAttribute(q.A, 4)); }
    const at = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); at('position', P, 3); at('normal', new Int8Array(bin, m.nor, n * 3), 3, true); at('uv', new Float32Array(bin, m.uv, n * 2), 2); at('aL', new Uint16Array(bin, m.uv2, n * 2), 2, true); at('color', C, 3); at('aG', G, 2, true); g.setIndex(new THREE.BufferAttribute(new (m.big ? Uint32Array : Uint16Array)(bin, m.idx, m.t), 1));
    const o = new THREE.Mesh(g, M[m.k]); o.userData.noSora = true; o.name = na + '_' + m.k; if (m.k === 'ji') { o.renderOrder = 1; } else o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
}
