// 中村屋旅館（4階建て・玄関・手前の平屋）、モミの木、わたの湯源泉の足湯。形は tools/make_naka.py → assets/naka/（スマホ用は assets/naka_s/）、読み方は御座之湯（goza.js）と同じ
// ?naka=old で前の形（main.js が地図の輪郭から自動で作る建物。モミと足湯は無し）に戻る。描く回数は2回（木、塗り壁ほか）
import * as THREE from 'three';
import { yomu } from './goza.js';
export const NAKA = typeof location === 'undefined' || new URLSearchParams(location.search).get('naka') !== 'old';
const V107 = typeof location !== 'undefined' && new URLSearchParams(location.search).get('v107') !== 'old';   // ?v107=old で前の木
export const NAKA_KESU = new Set(NAKA ? [912422973, 1311918881] : []);   // main.js が自動で作らない建物：旅館の本体と、手前の平屋
export async function buildNaka({ scene, U }) {
  const na = window.KARUI ? 'naka_s' : 'naka'; await yomu({ scene, U, na });
  // 夜の足湯：すぐ横の源泉閣の障子窓（minami.js。x −8.1〜−4.2 で光っている）から届く分だけ、弱く足す。焼いた光には、この窓が入っていない
  const mado = (s, kae) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNp, vNn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNp=position; vNn=normal;');
    kae('#include <common>', '#include <common>\nvarying vec3 vNp, vNn;');
    kae('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(gN>0.&&vNp.x>-14.&&vNp.y<11.){ vec3 l=vec3(-6.2,10.35,-86.7)-vNp; float d=length(l); totalEmissiveRadiance+=gN*diffuseColor.rgb*vec3(1.,.72,.42)*.55*(.35+.65*max(dot(normalize(vNn),l/d),0.))/(1.+d*d*.16); }`); };
  for (const k of ['ki', 'mono']) { const m = scene.getObjectByName(`${na}_${k}`).material, f = m.onBeforeCompile, mono = k === 'mono';
    if (mono) { m.alphaTest = .5; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.roughness = .9; }   // 葉と筆文字は絵の透明な所を抜く。葉は裏からも見える
    m.onBeforeCompile = (s, r) => { f.call(m, s, r); const kae = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('naka.js：書き足す場所が見つからない', a); s.fragmentShader = s.fragmentShader.replace(a, () => b); };
      mado(s, kae); if (!mono) return;
      kae('vMapUv-vec2(0.,.2142857)', 'vMapUv');   // 夜に光る窓：goza.js は絵の別の場所から色を取る。ここでは同じ場所の色を使う
      kae('#include <map_fragment>', V107 ? `{ vec4 c=texture2D(map,vMapUv,.8); if(vMapUv.x<.4145&&vMapUv.y<.4229){ c=texture2D(map,vMapUv,-.3); vec2 d=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*1024.; c.a*=1.+.42*clamp(log2(max(d.x,d.y)),0.,4.5); } diffuseColor*=c; }   /* 葉：縮めた絵では透ける率が上がり、遠くで枝が消えるので、その分だけ濃くする */` : 'diffuseColor*=texture2D(map,vMapUv,.8);');   // 遠くの石・壁・葉の細かいちらつきを減らす（0.8段だけ小さい絵を使う。近くで絵が引き伸ばされる所は変わらない）
      kae('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal); nonPerturbedNormal=normal;');   // 葉を裏から見ても、表と同じ明るさにする
      if (KOSEN107.length) kae('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vMapUv.x<.4145&&vMapUv.y<.4229) reflectedLight.directSpecular*=.06;'); };   // 逆光の照り返しで葉がクリーム色に光るのを抑える（画面では未確認）
    m.customProgramCacheKey = () => na + (mono ? '_mono' : '1_ki'); m.needsUpdate = true; }
  if (V107) eda107(scene.getObjectByName(`${na}_mono`));
}
// v107：針葉樹の枝を作り直す。平たく張って中央で折れた面と、下へ垂れる面を、幹のまわりに向きと長さを変えて付ける。同じ1枚の形（naka の mono）に入れるので、描く回数は増えない
// 光泉寺の石段の両脇の5本も、この形に足せる（[x, z, 地面, 高さ, 半径]。場所と大きさは推定）。逆光で葉がクリーム色に光り、直した後の画面を確かめていないので、?v107k=1 のときだけ出す
const KOSEN107 = !V107 || new URLSearchParams(location.search).get('v107k') !== '1' ? [] : [[1.2, -101.8, 11.1, 11.6, 2.8], [-1.9, -105, 13.2, 14.4, 3.5], [-5.4, -101.6, 11.5, 12.6, 3.1], [12.9, -105, 14.6, 12, 2.8], [16, -107.6, 15.4, 14, 3.4]];
function eda107(o) {
  const g = o.geometry, A = g.attributes, P = A.position.array, V = A.uv.array, L0 = A.aL.array, ix = g.index.array, n0 = P.length / 3, ha = new Uint8Array(n0), KI = [];
  for (let i = 0; i < n0; i++) { const x = V[i * 2] * 1024, y = (1 - V[i * 2 + 1]) * 1024; if (x > 1.5 && x < 422.5 && y > 591 && y < 1017) { ha[i] = 1; const k = KI[KI.length - 1]; if (k && i - k[1] < 9) k[1] = i; else KI.push([i, i]); } }
  const keep = []; for (let i = 0; i < ix.length; i += 3) if (!(ha[ix[i]] && ha[ix[i + 1]] && ha[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);   // 前の葉を外す（幹は残す）
  const p = [], nr = [], uv = [], aL = [], co = []; let sd = 107; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * r();
  const X = [2 / 1024, 422 / 1024], UE = [592, 822], YO = [826, 1016], v_ = y => 1 - y / 1024;
  const ki = (x, z, y0, y1, R, dan, eda, iro, hikari, ue) => {   // y0＝いちばん下の枝、y1＝てっぺん
    const h = y1 - y0, f0 = rr(0, 6.28), yo = r() * 6.28;
    const ten = (q, n, u, v, s) => { p.push(...q); const l = Math.hypot(...n); nr.push(n[0] / l * 127, n[1] / l * 127, n[2] / l * 127); uv.push(u, v); aL.push(...hikari(q)); co.push(s * iro[0], s * iro[1], s * iro[2]); return n0 + p.length / 3 - 1; };
    for (let j = 0; j < dan; j++) { const t = (j + rr(-.25, .25)) / dan, T = Math.min(1, Math.max(0, t)), Rj = R * (1 - T) ** .86 * Math.min(1, .82 + T * 3) + .10, ne = Math.max(4, Math.round(eda * (1 - .4 * T)));
      for (let i = 0; i < ne; i++) { const a = f0 + j * 2.4 + (i + rr(-.28, .28)) / ne * 6.283, dx = Math.sin(a), dz = Math.cos(a); let q = Rj * rr(.68, 1.14) * (1 + .10 * Math.sin(a + yo)); if (r() < .13) q *= .6;
        const b = y0 + h * T + rr(-.04, .04) * R, el = -.34 + .95 * T ** 1.3 + rr(-.09, .09), c = .24 * (1 - T * .6); if (ue && !ue(x + dx * q, b + q * (el + c), z + dz * q)) q *= .55;
        const w = q * rr(.30, .37), ori = w * rr(.30, .55), k = rr(-.16, .16), l = (.62 + .38 * T) * rr(.86, 1.14), S = u => [x + dx * q * u, b + q * (el * u + c * u * u), z + dz * q * u], F = [], W = r() < .5 ? UE : [UE[1], UE[0]];
        for (let m = 0; m < 3; m++) { const u = m / 2, s = S(u), M = l * [.42, .92, 1.38][m], e = m === 2 ? .7 : 1; for (const g of [-1, 0, 1]) F.push(ten([s[0] + dz * w * g, s[1] - Math.abs(g) * ori * e + g * k * w, s[2] - dx * w * g], [dx * (.3 + .5 * u) + dz * g * .45, .8, dz * (.3 + .5 * u) - dx * g * .45], X[0] + (X[1] - X[0]) * u, v_(W[0] + (W[1] - W[0]) * (g + 1) / 2), M * (g ? 1 : .9))); }
        for (const m of [0, 3]) keep.push(F[m], F[m + 3], F[m + 1], F[m + 1], F[m + 3], F[m + 4], F[m + 1], F[m + 4], F[m + 2], F[m + 2], F[m + 4], F[m + 5]);
        if (ue || i % 2) { const H = q * .40, G = []; for (let m = 0; m < 3; m++) { const u = m / 2, s = S(u), M = l * [.34, .68, 1.12][m]; for (const g of [.26, -.74]) G.push(ten([s[0] + dz * k * H * g, s[1] + H * g, s[2] - dx * k * H * g], [dx, .45, dz], X[0] + (X[1] - X[0]) * u, v_(g > 0 ? YO[0] : YO[1]), M * (g > 0 ? 1 : .8))); } for (const m of [0, 2]) keep.push(G[m], G[m + 1], G[m + 2], G[m + 2], G[m + 1], G[m + 3]); } } }
    for (const a of [f0, f0 + 1.57]) { const q = Math.min(.7, h * .09), s = q * .22, G = []; for (const [g, u] of [[-1, .45], [1, .45], [-1, 1], [1, 1]]) G.push(ten([x + Math.sin(a) * s * g, y1 - q + q * 1.15 * (u - .45) / .55, z + Math.cos(a) * s * g], [0, 1, 0], X[0] + (X[1] - X[0]) * u, v_(UE[g > 0 ? 1 : 0]), 1.05)); keep.push(G[0], G[1], G[2], G[2], G[1], G[3]); }   // てっぺんの芯
  };
  const B = KI.map(([a, b], i) => { let x = 0, z = 0, y0 = 1e9, y1 = -1e9; for (let k = b - 7; k <= b; k++) { x += P[k * 3] / 8; z += P[k * 3 + 2] / 8; } for (let k = a; k <= b; k++) { y0 = Math.min(y0, P[k * 3 + 1]); y1 = Math.max(y1, P[k * 3 + 1]); } return { a, b, x, z, y0, y1, R: [1.85, 2.1][i] ?? 1.1 }; });
  const chika = (k, x, y, z) => { let m = 1e9, j = 0; for (let i = k.a; i <= k.b; i++) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < m) { m = d; j = i; } } return [j, m]; };   // 焼いた光は、前の葉のいちばん近い点から借りる
  B.forEach((k, i) => ki(k.x, k.z, k.y0 + .28 * k.R, k.y1, k.R, i < 2 ? [14, 17][i] : 9, i < 2 ? 8 : 5, [1, 1.02, .96].map(c => c * rr(.9, 1.08)), q => { const j = chika(k, ...q)[0]; return [L0[j * 2], L0[j * 2 + 1]]; }, i ? (x, y, z) => y > 15 || chika(k, x, y, z)[1] < .5 : () => true));
  const k0 = B[0]; for (const [x, z, y, h, R] of KOSEN107) ki(x, z, y + h * .14, y + h, R, 18, 8, [.74, .78, .74].map(c => c * rr(.88, 1.1)), q => { const s = k0.R / R, j = chika(k0, k0.x + (q[0] - x) * s, k0.y0 + (q[1] - y - h * .14) / (h * .86) * (k0.y1 - k0.y0), k0.z + (q[2] - z) * s)[0]; return [L0[j * 2], L0[j * 2 + 1]]; }, null);
  for (const [x, z, y, h] of KOSEN107) { const j = chika(k0, k0.x, k0.y0, k0.z)[0], w = h * .014 + .02, N = 5, F = []; for (let i = 0; i < N; i++) for (const e of [0, 1]) { const a = i / N * 6.283, s = Math.sin(a), c = Math.cos(a), R = e ? w * .15 : w; p.push(x + s * R, y - .4 + e * h * .97, z + c * R); nr.push(s * 127, 0, c * 127); uv.push((2 + 5) / 1024, v_(706.5 + e)); aL.push(L0[j * 2], L0[j * 2 + 1]); co.push(.7, .7, .7); F.push(n0 + p.length / 3 - 1); } for (let i = 0; i < N; i++) { const a = i * 2, b = (i + 1) % N * 2; keep.push(F[a], F[b], F[a + 1], F[a + 1], F[b], F[b + 1]); } }   // 幹（枝の絵の軸の茶色を使う）
  const n = n0 + p.length / 3, tasu = (k, a, T, s, no) => { const q = new T(n * s); q.set(A[k].array); q.set(a, n0 * s); g.setAttribute(k, new THREE.BufferAttribute(q, s, no)); };
  tasu('position', p, Float32Array, 3); tasu('normal', nr, Int8Array, 3, true); tasu('uv', uv, Float32Array, 2); tasu('aL', aL, Uint16Array, 2, true); tasu('color', co, Float32Array, 3); tasu('aG', [], Uint8Array, 2, true);
  g.setIndex(new THREE.BufferAttribute(new (n > 65535 ? Uint32Array : Uint16Array)(keep), 1)); g.computeBoundingSphere(); g.boundingBox = null;
  // 枝の絵を、読み込んだ絵の「枝」の所だけ差し替える（絵の枚数は増えない。スマホ用は 768→1024 にして葉の細かさを保つ）
  const t = o.material.map, matsu = () => new Promise(k => { const f = () => t.image?.width ? k(t.image) : setTimeout(f, 60); f(); });
  Promise.all([matsu(), new THREE.ImageLoader().loadAsync('./assets/v107/ha.webp')]).then(([a, b]) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.drawImage(a, 0, 0, 1024, 1024); x.clearRect(0, 590, 426, 434); x.drawImage(b, 2, 592);
    const D = x.getImageData(0, 0, 1024, 1024), d = D.data; for (let i = 0; i < 1048576; i++) if (d[i * 4 + 3] < 8) { const f = i % 1024 < 426 && i > 590 * 1024; d[i * 4] = f ? 80 : 190; d[i * 4 + 1] = f ? 90 : 150; d[i * 4 + 2] = f ? 56 : 104; }   // 透明な所にも葉の色を入れる（縮めた絵で枝のふちが黒や白に光らないように。canvas のままだと黒になる）
    c.width = c.height = 1; t.dispose(); t.image = D; t.needsUpdate = true; }).catch(e => console.warn('naka.js：枝の絵が読めない', e));
}
