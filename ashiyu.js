// 足湯2か所の湯船：湯けむり亭（屋根の下いっぱいの細長い湯船）と、滝の湯（そら豆形に曲がった屋根なしの湯船）
// 特徴（石の縁、木の腰かけ、平たい石の底、黒っぽいタイル張りの湯口、弧に沿った板、黒い石碑）は実物の写真から。寸法・湯の深さ・湯口のある端・石碑の位置は推定
import * as THREE from 'three';
import { yubune, TAKI, YUKE } from './sanpo.js';
export function buildAshiyu({ put, box, scene, U, COM, stone, wood, H }) {
  const F32 = THREE.Float32BufferAttribute; let s0 = 7; const rnd = () => (s0 = s0 * 16807 % 2147483647) / 2147483647;
  const canvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  // 底：不ぞろいの平たい石を張った模様
  const soko = canvas(384, (g, n) => { const P = [], I = g.createImageData(n, n); for (let i = 0; i < 46; i++) P.push([rnd() * n, rnd() * n, 95 + rnd() * 75, rnd() * 26 - 8]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9, k = 0; for (let i = 0; i < P.length; i++) { let u = Math.abs(P[i][0] - x), v = Math.abs(P[i][1] - y); u = Math.min(u, n - u); v = Math.min(v, n - v); const d = Math.sqrt(u * u + v * v); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }
      const e = Math.min(1, Math.max(0, (b - a - 2) / 4)), c = (P[k][2] + rnd() * 14) * e + 58 * (1 - e), j = (y * n + x) * 4; I.data[j] = c + P[k][3] * e; I.data[j + 1] = c + 2; I.data[j + 2] = c - P[k][3] * .6 * e; I.data[j + 3] = 255; } g.putImageData(I, 0, 0); });
  // 湯口：黒っぽい灰色の四角い石タイル
  const tile = canvas(256, (g, n) => { g.fillStyle = '#23252a'; g.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const c = 52 + rnd() * 34 | 0; g.fillStyle = `rgb(${c},${c + 2},${c + 6})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '190,195,205'},.10)`; g.fillRect(i * 64 + 2 + rnd() * 54, j * 64 + 2 + rnd() * 54, 2 + rnd() * 5, 2 + rnd() * 3); } } });
  const ds = m => { m.side = THREE.DoubleSide; return m; }, mS = ds(stone('#a3a19b', .85)), mStep = ds(stone('#8d8c88', .9)), mB = ds(new THREE.MeshStandardMaterial({ map: soko, roughness: .7 })), mT = ds(new THREE.MeshStandardMaterial({ map: tile, roughness: .42 })), mSeam = new THREE.MeshStandardMaterial({ color: '#4a4844', roughness: 1 }), mW = wood('#a98768', .8), mW2 = wood('#6d4d3a', .85), mHi = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .22 });
  const geo = (P, uv, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uv', new F32(uv, 2)); g.computeVertexNormals(); put(g, m); };
  // 2本の輪のあいだに面を張る（A の高さ ya、B の高さ yb）
  const strip = (A, ya, B, yb, m, k = 1) => { const P = [], uv = []; let l = 0; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, a = A[i], b = A[j], c = B[j], d = B[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(a[0] - d[0], a[1] - d[1], ya - yb); for (const [q, y, s, t] of [[a, ya, l, 0], [b, ya, l + L, 0], [c, yb, l + L, w], [a, ya, l, 0], [c, yb, l + L, w], [d, yb, l, w]]) { P.push(q[0], y, q[1]); uv.push(s * k, t * k); } l += L; } geo(P, uv, m); };
  const fill = P => { const q = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []); return q.flat().map(i => P[i]); };
  const flat = (P, y, m, k = 1) => { const T = fill(P); geo(T.flatMap(p => [p[0], y, p[1]]), T.flatMap(p => [p[0] * k, p[1] * k]), m); };
  // 湯：底が透ける薄い青緑。kage=屋根の陰の濃さ、sp=湯が落ちる所
  const water = (P, y, kage, sp) => { const T = fill(P), g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(T.flatMap(p => [p[0], y, p[1]]), 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, kage: { value: kage }, sp: { value: new THREE.Vector3(...sp) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${COM} varying vec3 vP; uniform float kage; uniform vec3 sp; void main(){ vec2 p=vP.xz; vec3 V=normalize(cameraPosition-vP); vec4 a=texture2D(tW,p*.33+vec2(.012,.021)*time), b=texture2D(tW,p*.81-vec2(.026,-.017)*time); vec2 g=(vec2(a.r,b.r)-.5)*.16+(vec2(b.g,a.g)-.5)*.05; float r=length(p-sp.xy), w=sin(r*24.-time*8.)*exp(-r*1.7)*sp.z; g+=normalize(p-sp.xy+1e-4)*w*.10;
        vec3 N=normalize(vec3(g.x,1.,g.y)); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.), ca=smoothstep(.09,.0,abs(a.r-b.r+g.x*.6))*.35, aw=smoothstep(.34,.0,r)*sp.z*smoothstep(.35,.6,b.g+w*.3);
        vec3 d=mix(vec3(.34,.60,.55),vec3(.80,.92,.84),ca+aw)*mix(1.,.42,kage), sky=mix(vec3(.50,.66,.86),vec3(.20,.19,.18),kage*.8); vec3 col=mix(lit(d,d*vec3(.22,.17,.14)),lit(sky,vec3(.07,.06,.10)),min(F*1.3,.75)); gl_FragColor=vec4(col,clamp(.44+ca*.25+aw*.5+F*.5,0.,.94)); }` })); scene.add(m); };

  { // ---- 湯けむり亭 ----
    const { A, B, s0: a, s1: b, d0, d1, rim, y } = YUKE, L = Math.hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-e[1], e[0]], ry = Math.atan2(n[0], n[1]), q = (s, d) => [A[0] + e[0] * s + n[0] * d, A[1] + e[1] * s + n[1] * d];
    const R = o => [q(a - o, d0 + o), q(b + o, d0 + o), q(b + o, d1 - o), q(a - o, d1 - o)], blk = (s0, s1, y0, y1, k0, k1, m) => { const [x, z] = q((s0 + s1) / 2, (k0 + k1) / 2); box(s1 - s0, y1 - y0, Math.abs(k1 - k0), m, x, (y0 + y1) / 2, z, ry); };
    strip(R(0), y, R(-rim), y, mS); strip(R(0), y, R(.015), 5.4, mS); strip(R(-rim), y, R(-rim), 5.81, mS); flat(R(-rim), 5.81, mB, 1 / 1.7);
    for (let d = d1 + .7; d < d0 - .2; d += .74) for (const s of [a, b - rim]) blk(s, s + rim, y - .3, y + .002, d - .006, d + .006, mSeam); for (const s of [a + .95, a + 1.85]) for (const d of [d1, d0 - rim]) blk(s - .006, s + .006, y - .3, y + .002, d, d + rim, mSeam);   // 縁石の継ぎ目
    blk(b, b + .35, 5.3, 5.89, d1 - .35, d0, mStep); blk(a, b, 5.3, 5.89, d1 - .35, d1, mStep);   // 外側の石の段（道の側と手前の端）
    for (const [s, g] of [[a + rim, 1], [b - rim, -1]]) { for (let k = 0; k < 3; k++) { const c = s + g * (.07 + k * .125); for (let i = 0; i < 2; i++) { const z0 = d0 - .85 - i * 2.33; blk(c - .056, c + .056, y - .035, y + .012, z0 - 2.31, z0, mW); } } for (let i = 0; i < 5; i++) { const d = d0 - 1.0 - i * 1.1; blk(Math.min(s, s + g * .37), Math.max(s, s + g * .37), y - .1, y - .035, d - .04, d + .04, mW2); blk(s + g * .31 - .035, s + g * .31 + .035, 5.81, y - .1, d - .035, d + .035, mW2); } }   // 縁の内側の腰かけ
    const c = (a + b) / 2, k = d0 - .52, ty = 7.05; { const Q = [q(c - .42, d0 - .02), q(c + .42, d0 - .02), q(c + .42, k), q(c - .42, k)]; strip(Q, ty, Q, 5.6, mT, 1 / .44); flat(Q, ty, mT, 1 / .44); } blk(c - .2, c + .2, 6.60, 6.64, k - .13, k, mT); for (const s of [-1, 1]) blk(c + s * .2 - .02, c + s * .2 + .02, 6.60, 6.72, k - .13, k, mT);
    // 湯口から落ちる湯
    const P = [], V = [], N = 10, pt = i => { const t = i / N; return [k - .13 - .16 * t, 6.665 - .6 * t * t]; }; for (let i = 0; i < N; i++) { const [d, h] = pt(i), [D, G] = pt(i + 1), w = .17 - .03 * i / N; for (const [s, u, v, l] of [[-w, d, h, i], [w, d, h, i], [w, D, G, i + 1], [-w, d, h, i], [w, D, G, i + 1], [-w, D, G, i + 1]]) { const o = q(c + s, u); P.push(o[0], v, o[1]); V.push(s / .17, l / N); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uv', new F32(V, 2)); scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `${COM} varying vec2 u; void main(){ float a=texture2D(tW,vec2(u.x*.22+.3,u.y*.16-time*.62)).b, b=texture2D(tW,vec2(u.x*.5,u.y*.35-time*.9)).g, s=smoothstep(.35,.75,a*.6+b*.5); vec3 c=mix(vec3(.30,.42,.40),vec3(.78,.84,.82),s); gl_FragColor=vec4(lit(c,c*vec3(.26,.20,.17)),(.35+.5*s)*smoothstep(1.,.78,abs(u.x))); }` })));
    const f = q(c, k - .29); water(R(-rim), 6.07, 1, [f[0], f[1], 1]); }

  { // ---- 滝の湯 ----
    const { y, rim, r, a0, a1, c } = TAKI, I = yubune(0), O = yubune(rim), wy = y - .13, by = y - .33; strip(I, y, O, y, mS); strip(O, y, yubune(rim + .02), .1, mS); strip(I, y, I, by, mS); flat(I, by, mB, 1 / 1.7); water(I, wy, .12, [-99, -99, 0]);
    // 弧に沿って並べた腰かけの板（両側。端の丸い所は石のまま）と、その下の受け木
    const n = I.length / 2; for (const [i0, g] of [[0, 1], [n, -1]]) { let l = 0, st = .145; const Q = I.slice(i0, i0 + n), T = O.slice(i0, i0 + n); for (let i = 1; i < n; i++) { const p = Q[i - 1], s = Q[i], o = T[i - 1], t = T[i], L = Math.hypot(s[0] - p[0], s[1] - p[1]); for (; l < L; l += st) { const k = l / L, x = p[0] + (s[0] - p[0]) * k, z = p[1] + (s[1] - p[1]) * k, X = o[0] + (t[0] - o[0]) * k, Z = o[1] + (t[1] - o[1]) * k, an = Math.atan2(z - c[1], x - c[0]); if (an < a0 + .17 || an > a1 - .17) continue; const W = Math.hypot(X - x, Z - z) + .05; box(.128, .04, W, mW, (x + X) / 2 - (X - x) / W * .03, y + .045, (z + Z) / 2 - (Z - z) / W * .03, Math.atan2(X - x, Z - z)); } l -= L; } }
    const { x, z, w } = TAKI.hi, an = Math.atan2(c[0] - x, c[1] - z), h = .55; box(w * 2, .62, .5, mStep, x, h + .02, z, an); box(w * 1.7, 1.15, .2, mHi, x, h + .9, z, an); }   // 黒い石碑（文字は読めないので入れていない）
  // 薄い湯気を出す所 [x, y, z, 幅, 高さ, 濃さ]
  return [[-12.1, 6.0, -1.3, 2.6, 1.7, .22], [-12.3, 6.0, 1.6, 2.8, 1.4, .17], [4.9, .85, 37.4, 3.2, 1.5, .17]];
}
