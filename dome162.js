// v162：路地の終わりを隠す板塀と車止め、西の河原通りの手前の日陰の青を弱める処理。?v162=old で前の姿
// 板塀と車止めは、奥が作られていない所を隠すために置いた物で、実物にあるかは確かめていない（実在の店や看板の形にはしない）。場所は sanpo.js の DOME162（当たりと同じ線）
import { V162, DOME162, hiraY } from './sanpo.js';
export { V162 };
/** town.js の道具（frame・block・H・C）をそのまま使う。材質を増やさないので、描く回数は増えない */
export function buildDome({ frame, block, H, C }) { if (!V162) return; let sd = 162; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const hei = (A, B, h) => { const f = frame(A, B), n = Math.max(1, Math.round(f.L / 1.8)), w = f.L / n, Y = s => { const p = f.p(s, 0, 0); return H(p[0], p[2]); };
    for (let i = 0; i < n; i++) { const a = i * w, b = a + w, g = [a, a + w / 2, b].map(Y), lo = Math.min(...g), hi = Math.max(...g), t = hi + h;   // 1間ごとに段をつけて、坂に合わせる
      block(f, a, b, lo - .5, hi + .16, -.09, .09, C.gray); const k = Math.max(1, Math.round(w / .19)), u = w / k; for (let j = 0; j < k; j++) { const o = r() * .014; block(f, a + j * u + .004, a + (j + 1) * u - .004, hi + .12, t - .05, -.012 + o, .014 + o, r() < .3 ? C.wood : C.brown); }
      for (const y of [hi + .5, t - .4]) for (const d of [-.055, .035]) block(f, a, b, y, y + .07, d, d + .025, C.wood); block(f, a - .02, b + .02, t - .06, t, -.09, .09, C.wood); for (const s of i ? [b] : [a, b]) block(f, s - .055, s + .055, lo - .3, t + .03, -.06, .06, C.wood); } };
  const kui = (A, B, h) => { const f = frame(A, B), n = Math.max(1, Math.round(f.L / 1.35)); for (let i = 0; i <= n; i++) { const p = f.p(f.L * i / n, 0, 0), y = H(p[0], p[2]); block(f, f.L * i / n - .07, f.L * i / n + .07, y - .3, y + h, -.07, .07, C.gray); block(f, f.L * i / n - .072, f.L * i / n + .072, y + h - .2, y + h - .1, -.072, .072, C.white); } };
  for (const { p, h = 2.1, kui: k } of DOME162) for (let i = 1; i < p.length; i++) (k ? kui : hei)(p[i - 1], p[i], h); }
/** 昼と朝の日陰：空の青を弱めて、先の道（nishi.js の NK）と色をそろえる。x=26〜36 で、湯畑の側の色からなだらかに変える。強さは画面で合わせた推定 */
export function awase(m, U, key) { if (!V162 || m.userData.v162) return m; m.userData.v162 = 1; const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.n162 = U.night;
  s.fragmentShader = 'uniform float n162;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if(n162<.5){ vec3 kv=-vViewPosition, q=vec3(dot(viewMatrix[0].xyz,kv),dot(viewMatrix[1].xyz,kv),dot(viewMatrix[2].xyz,kv))+cameraPosition; float w=smoothstep(26.,36.,q.x)*smoothstep(13.5,11.5,q.z)*smoothstep(-56.,-46.,q.z);
   if(w>0.){ vec3 L=reflectedLight.indirectDiffuse, l3=vec3(.3,.59,.11); float z=max(dot(material.diffuseColor,l3),.004), hi=1.-smoothstep(0.,1.2,dot(reflectedLight.directDiffuse,vec3(PI))/max(dot(material.diffuseColor,vec3(1.)),.003));
    reflectedLight.indirectDiffuse=mix(L,dot(L,l3)*material.diffuseColor/z*vec3(.95,1.,1.09)*mix(1.,1.2,hi),.82*w*hi); float s6=dot(reflectedLight.indirectSpecular,l3); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,vec3(s6)*mix(1.,.45,hi),.85*w*hi); } }`); };
  m.customProgramCacheKey = () => k.call(m) + '|v162' + key; return m; }
/** 大東舘の前の溝のふた：白線とふたの絵を貼った面（michi.js）が、後から敷いた舗装（hira.js、地面より最大10cm高い）の下にもぐり、ふたの端がギザギザに切れていた。絵の面を、舗装より少し上へ持ち上げる */
export function mizo162(q) { const a = V162 && q?.isMesh && q.renderOrder === 1.5 && q.geometry.attributes.position; if (!a) return; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = Math.max(...[[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].map(([u, v]) => hiraY(x + u, z + v))) + .055; if (y > a.getY(i)) a.setY(i, y); } a.needsUpdate = true; q.geometry.computeVertexNormals(); }
