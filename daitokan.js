// 大東舘（手前の棟・つなぎの棟・奥の高い棟・黒い平屋・玄関まわり）。形は tools/make_daitokan.py → assets/daitokan/（スマホ用は assets/daitokan_s/）、読み方は御座之湯（goza.js）と同じ
// ?daito=old で前の形（daito.js。Google の外観画像を撮影位置から映す）に戻る。描く回数は2回（木、塗り壁ほか）。前の形の画像2枚と、映すための距離の計算は読まない・しない
// 閉業した「銀の鈴」が開いていたころの店先（kanban.js の buildGin）と、平屋の前から道へ下りる坂は、前と同じ物をここから置く（?mukashi=0 で閉じた店）
import * as THREE from 'three';
import { yomu } from './goza.js'; import { V100 } from './kyotsu.js';
import { buildGin } from './kanban.js';
import { okujo } from './shutten.js';
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const DAITOKAN = Q.get('daito') !== 'old';
// v116：台の石垣。升目ごとに絵を最初から貼っていて、石が四角い継ぎ目で切れていた。端がつながる絵（assets/v116/isi.webp。計算で描いた物）を、壁に沿った距離と高さで続けて貼る。升目が絵の端をまたぐ所は面を分ける（三角形 +約30）。?v116=old で前の姿
// v174：朝、日陰の白い壁を青白く、日なたを白く（写真 1129-03）。奥の高い棟が低い棟へ落とす朝の影は、影の絵の範囲（58m）の外で写らないので、式で計算する。屋上の看板は、字の後ろに白い縦の桟の板を足す（写真 1130-09・1130-10。桟の太さと夜の光り方は推定）。描く回数 +1。?v174=old で前の姿
const V174 = Q.get('v174') !== 'old', K174 = window.__k174 = { value: [[.80, .78, .76], [.65, .60, .61], [.62, .79, .96]].map(v => new THREE.Vector3(...v)) };   // 朝の壁の色、手前の棟の日陰、奥の棟の日陰
const V116 = Q.get('v116') !== 'old', ISI = [1564 / 2048, 4 / 1920, 320 / 2048, 256 / 1920];   // まとめた絵の中の場所（左、上、幅、高さ）
function tsugi116(o) { const g = o.geometry, A = g.attributes, I = g.index.array, uv = A.uv, P = A.position, [x, y, w, h] = ISI, e = .002, inn = i => { const u = uv.getX(i), v = 1 - uv.getY(i); return u > x - e && u < x + w + e && v > y - e && v < y + h + e; };
  const ks = Object.keys(A), N = Object.fromEntries(ks.map(k => [k, []])), J = [], nokori = [], q = new Set(); for (let i = 0; i < I.length; i += 3) if (inn(I[i]) && inn(I[i + 1]) && inn(I[i + 2])) q.add(Math.min(I[i], I[i + 1], I[i + 2])); else nokori.push(I[i], I[i + 1], I[i + 2]);
  const W0 = [-12.7, 41.2], W1 = [-14.05, 36.8], L1 = Math.hypot(W0[0] - W1[0], W0[1] - W1[1]), far = (i, p) => Math.hypot(P.getX(i) - p[0], P.getZ(i) - p[1]);
  const S = (i, k) => k < 0 ? -far(i, W0) : k > 0 ? L1 + far(i, W1) : far(i, W0); let n = P.count;
  for (const a of q) { const b = a + 1, c = a + 2, d = a + 3, k = P.getZ(a) > 41.25 ? -1 : P.getZ(b) < 36.7 ? 1 : 0, s0 = S(a, k) / 2.5, s1 = S(b, k) / 2.5, t0 = P.getY(a) / 2, t1 = P.getY(d) / 2;   // 絵1枚＝横2.5m×高さ2m
    const kiru = (p, r) => { const o = [p]; for (let i = Math.floor(p + .02) + 1; i < r - .02; i++) o.push(i); o.push(r); return o; }, X = kiru(s0, s1), Y = kiru(t0, t1);
    for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const fu = Math.floor((X[i - 1] + X[i]) / 2), fv = Math.floor((Y[j - 1] + Y[j]) / 2); for (const [u, v] of [[X[i - 1], Y[j - 1]], [X[i], Y[j - 1]], [X[i], Y[j]], [X[i - 1], Y[j]]]) { const f = (u - s0) / (s1 - s0), r = (v - t0) / (t1 - t0);
        for (const m of ks) { const t = A[m], z = t.itemSize; if (m === 'uv') { N.uv.push(x + (u - fu) * w, 1 - y - (1 - v + fv) * h); continue; } for (let l = 0; l < z; l++) { const G = i => t.array[i * z + l]; N[m].push((G(a) * (1 - f) + G(b) * f) * (1 - r) + (G(d) * (1 - f) + G(c) * f) * r); } } }
      J.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
  for (const m of ks) { const t = A[m], z = new t.array.constructor(t.array.length + N[m].length); z.set(t.array); z.set(N[m], t.array.length); g.setAttribute(m, new THREE.BufferAttribute(z, t.itemSize, t.normalized)); } g.setIndex([...nokori, ...J]);
  const t = o.material.map, img = new THREE.TextureLoader().load('./assets/v116/isi.webp', () => haru()), haru = () => { const a = t.image, b = img.image; if (!a?.width || !b?.width) return void setTimeout(haru, 60); const c = document.createElement('canvas'), k = a.width / 2048; c.width = a.width; c.height = a.height; const d = c.getContext('2d'); d.drawImage(a, 0, 0); d.drawImage(b, 1560 * k, 0, 328 * k, 264 * k); t.image = c; t.needsUpdate = true; }; }
// 屋上看板の白い縦の桟：太さ約11cm・30cmおき。遠くでは桟の平均の濃さになり、白く透ける板に見える
function itaKanban(scene, U) { const G = [[-44.05, 65.72], [-49.03, 57.73], [-48.8, 53.35], [-57.2, 52.4]], y0 = 33.1, y1 = 36.4, p = [], n = [], u = []; for (let i = 0; i < 3; i++) { const [a, b] = G[i], [c, d] = G[i + 1], l = Math.hypot(c - a, d - b); let nx = (d - b) / l, nz = -(c - a) / l; if (nx * ((a + c) / 2 + 53) + nz * ((b + d) / 2 - 61) < 0) { nx = -nx; nz = -nz; } for (const [k, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(a + (c - a) * k - nx * .04, y0 + (y1 - y0) * v, b + (d - b) * k - nz * .04); n.push(nx, 0, nz); u.push(l * k, v); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  const m = new THREE.MeshStandardMaterial({ color: '#dcdfe0', roughness: .7, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.defines = { USE_UV: '' }; m.onBeforeCompile = s => { s.uniforms.gN = U.night; s.fragmentShader = 'uniform float gN;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float x=vUv.x/.3, w=fwidth(x), f=abs(fract(x)-.5); diffuseColor.a=mix(smoothstep(.18+w*.5,.18-w*.5,f),.36,smoothstep(.35,.9,w))*mix(.92,.45,gN); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN*diffuseColor.rgb*mix(vec3(.75,1.15,1.),vec3(.16,.62,.46),smoothstep(0.,.9,vUv.y))*.8;'); }; m.customProgramCacheKey = () => 'ita174';
  const o = new THREE.Mesh(g, m); o.name = 'kanban174'; o.userData.noSora = true; o.receiveShadow = false; o.matrixAutoUpdate = false; scene.add(o); }
export async function buildDaitokan({ frame, block, put, plain, U, C, road, scene }) {      // put・block は town.js の物（高さに -0.7m が足される）
  const Y = 5.62, k0 = frame([-14.48, 36.79], [-17.25, 32.89]), k1 = frame([-17.22, 32.72], [-20.3, 32.28]), k2 = frame([-20.3, 32.28], [-26.6, 39.1]);
  { const E = [[-15.05, 33.8, Y], [-15.35, 32.4, Y], [-16.3, 31.2, Y], [-21, 30.5, Y], [-21.4, 33.5, Y]], O = [[-14.6, 33.6, 4.0], [-14.2, 31, 4.3], [-15.6, 27.4, 4.93], [-21.5, 26.4, 5.38], [-25.5, 31.5, 5.33]], G = new THREE.BufferGeometry(), v = [], t = [];
    for (let i = 0; i < 4; i++) for (const q of [E[i], O[i], O[i + 1], E[i], O[i + 1], E[i + 1]]) { v.push(q[0], q[2], q[1]); t.push(q[0] * .2, q[1] * .2); }
    G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); G.computeVertexNormals(); put(G, road); }   // 坂（daito.js から写した物）
  if (V100) { // v100：奥まった所の戸。紫の1色の板に見えたので、黒い板・金属の枠・桟・取っ手を重ねる（黒い戸はストリートビュー 2026年10月で確認。桟の割りと取っ手は推定）
    const f = frame([-10.9, 44.6], [-17.47, 34.24]), d = -1.12; block(f, .95, 1.95, 4.9, 6.75, d - .02, d + .012, C.black); for (const [a, b, y0, y1, t] of [[.90, .96, 4.88, 6.81, .05], [1.94, 2.0, 4.88, 6.81, .05], [.90, 2.0, 6.75, 6.81, .05], [1.0, 1.9, 5.62, 5.66, .025], [1.0, 1.9, 5.0, 5.03, .025], [1.0, 1.9, 6.62, 6.65, .025], [1.0, 1.03, 5.0, 6.65, .025], [1.87, 1.9, 5.0, 6.65, .025], [1.78, 1.81, 5.70, 5.98, .075]]) block(f, a, b, y0, y1, d, d + t, C.rail); }
  if (Q.get('mukashi') !== '0') buildGin({ k0, k1, k2, Y, put, block, plain, C, U, scene, dy: -.7 });
  const na = window.KARUI ? 'daitokan_s' : 'daitokan'; await yomu({ scene, U, na }); okujo(scene); if (V174) itaKanban(scene, U); if (V116) tsugi116(scene.getObjectByName(na + '_mono'));
  const m = scene.getObjectByName(na + '_mono').material, f = m.onBeforeCompile;
  m.alphaTest = .5; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.roughness = .9;   // 筆文字は絵の透明な所を抜く
  m.onBeforeCompile = (s, r) => { f.call(m, s, r); const a = 'vMapUv-vec2(0.,.2142857)'; if (!s.fragmentShader.includes(a)) console.warn('daitokan.js：書き足す場所が見つからない', a); s.fragmentShader = s.fragmentShader.replace(a, 'vMapUv');   // 夜に光る窓：goza.js は絵の別の場所から色を取る。ここでは同じ場所の色を使う
    // 夜：壁と札は、ほかの建物の壁と同じ弱い街明かり（town.js の dim と同じ値）。正面の柱の「大・東・舘」に専用の灯りがあるかは写真で分からないので、これだけ（推定）
    // 屋上の看板は、下から青緑の灯りで照らされている（投稿者の夜の全天球画像、2016年10月で確認。今も点くかは未確認。強さは推定）
    s.vertexShader = 'varying float vYd;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYd=position.y;');
    // 白い壁だけ、うすいクリーム色に寄せる（CC0写真 1130-11 の日なたの壁 231,219,194 に、画面で測って合わせた。字・窓・黒い板は変えない）
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `{ float l=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)); ${V174 ? 'k8=smoothstep(.22,.42,l)*gA; ' : ''}diffuseColor.rgb*=mix(vec3(1.),${V174 ? 'mix(vec3(.88,.735,.48),k174[0],gA)' : 'vec3(.88,.735,.48)'},smoothstep(.22,.42,l)); }\n#include <alphatest_fragment>`);
    s.fragmentShader = 'varying float vYd;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gN*diffuseColor.rgb*(vec3(.050,.040,.034)+step(32.45,vYd)*mix(vec3(.75,1.15,1.),vec3(.16,.62,.46),smoothstep(32.5,35.6,vYd)));');
    if (V174) { s.uniforms.k174 = K174; s.uniforms.uSd = U.uSd; s.vertexShader = 'varying vec3 vP8;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP8=position;');
      s.fragmentShader = 'varying vec3 vP8; uniform vec3 k174[3]; uniform vec3 uSd; float k8=0.;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(gA>.5){ if(vP8.x>-44.5){ float t=(-44.9-vP8.x)/uSd.x, z=vP8.z+uSd.z*t, y=vP8.y+uSd.y*t, b8=smoothstep(28.2,28.8,z)*smoothstep(61.,60.4,z)*smoothstep(31.8,31.3,y); reflectedLight.directDiffuse*=1.-b8; reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.52,.58,.78),b8*k8); }
        reflectedLight.indirectDiffuse*=mix(vec3(1.),mix(k174[1],k174[2],smoothstep(-34.,-42.,vP8.x)),k8); }`); } };
  m.customProgramCacheKey = () => na + '_mono'; m.needsUpdate = true;
}
