// v182：昼夜を少しずつ変える。?v182=old で前の動き（一瞬で入れ替え、鬼ごっこでは画面の写しを重ねる）
// 今の時間帯は、朝・昼・夕方・夜の4つの割合 w（足して1）で持つ。画面に出る値は全部 w だけから決まるので、途中で行き先が変わっても跳ばず、同じ w なら誰の画面でも同じになる
// 変わりきったら main.js の setMode・yuuKae をそのまま呼ぶ。だから、変わりきった後の見た目は前と同じ
import * as THREE from 'three';
export const V182 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v182') !== 'old';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, C = c => new THREE.Color(c), JUN = [2, 0, 3, 1];   // 2朝・0昼・3夕方・1夜（main.js の番号に夕方を足した）
/** 4つの時間帯の値。main.js の setMode・yuuKae と同じ数。変えるときは両方を変える */
const KAKU = {
  2: { kg: [.73, .74, .84], hi: [1.1, 1.08, 1.1], fog: C('#86add6'), fn: 90, ff: 900, ei: .32, hs: C('#b2c9ea'), hg: C('#6a6a74'), hI: 1.35, ka: 0, sc: C('#ffe9c8'), sI: 4.6, oka: C('#6f8390'), la: [.8, .76, .66], az: 153, al: 27, k7: [-24.6, 0] },
  0: { kg: [1, 1, 1], hi: [1, 1, 1], fog: C('#86add6'), fn: 90, ff: 900, ei: .32, hs: C('#b2c9ea'), hg: C('#6a6a74'), hI: 1.35, ka: 4, sc: C('#ffe9c8'), sI: 4.6, oka: C('#6f8390'), la: [.8, .76, .66], az: 212, al: 22, k7: [-32.6, 0] },
  3: { kg: [.66, .68, .82], hi: [1.02, .82, .60], fog: C('#a99fb4'), fn: 90, ff: 900, ei: .30, hs: C('#a3b0d8'), hg: C('#66606a'), hI: 1.05, ka: 2.6, sc: C('#ffb46a'), sI: 3.4, oka: C('#6b6a78'), la: [2.2, 1.4, .7], az: 235, al: 9, k7: [-21, 1] },
  1: { kg: [1, 1, 1], hi: [1, 1, 1], fog: C('#12121f'), fn: 60, ff: 260, ei: .45, hs: C('#5a6296'), hg: C('#241d1a'), hI: .62, ka: 0, sc: C('#8fa2ff'), sI: .16, oka: C('#07080f'), la: [3.4, 2, .9], az: 200, al: 27, k7: [0, 0] } };
const HIBI = { asa: { 2: 1, 0: 0, 3: 0, 1: 0 }, hiru: { 2: 0, 0: 1, 3: 0, 1: 0 }, yuu: { 2: 0, 0: 0, 3: 1, 1: 0 }, yoru: { 2: 0, 0: 0, 3: 0, 1: 1 } };
export const hitotsu = k => ({ ...[HIBI.hiru, HIBI.yoru, HIBI.asa, HIBI.yuu][k] });
const maze = (a, b, t) => { const o = {}; for (const k of JUN) o[k] = a[k] + (b[k] - a[k]) * t; return o; }, onaji = (a, b) => JUN.every(k => Math.abs(a[k] - b[k]) < 1e-6);
/** 日のある3つだけの割合（足して1）。夜だけの時は null */
const hiNomi = w => { const d = 1 - w[1]; return d > 1e-6 ? { 2: w[2] / d, 0: w[0] / d, 3: w[3] / d, 1: 0 } : null; };
export const omo = w => { if (w[1] >= .5) return 1; return w[2] >= w[0] && w[2] >= w[3] ? 2 : w[3] > w[0] ? 3 : 0; };   // 一番多い時間帯

// ほかのファイルの描き方のうち、夜の値 .5 で急に切り替わる所を、途中だけ少しずつ混ぜる形へ直す。値が 0 と 1 の時の計算は前と同じ
// 元のファイルは変えず、描き方の文字を GPU へ渡す直前に替える（後から読み込まれる物にも効く）。[探す文字, 替えた後, ファイル]
export const MOJI = [
  ['if(kyNt<.5){ float l6=', 'if(kyNt<1.){ float l6=', 'kyotsu'], ['*mix(ky106.x,ky106.y,dn)*mix(.45,1.,kyS);', '*mix(ky106.x,ky106.y,dn)*mix(.45,1.,kyS)*(1.-kyNt);', 'kyotsu'],
  ['else if(kyC>.5){ vec2 q=(kp.xz-vec2(-1.,12.))', 'if(kyNt>0.&&kyC>.5){ vec2 q=(kp.xz-vec2(-1.,12.))', 'kyotsu'], ['*E*w*mix(.35,1.,kyS);', '*E*w*mix(.35,1.,kyS)*kyNt;', 'kyotsu'],
  ['if(kyNt+kyAs+kyYu<.5&&(', 'if(kyNt+kyAs+kyYu<1.&&(', 'kyotsu'], ['reflectedLight.indirectDiffuse*=f8;', 'f8=mix(vec3(1.),f8,clamp(1.-kyNt-kyAs-kyYu,0.,1.)); reflectedLight.indirectDiffuse*=f8;', 'kyotsu'],
  ['if(uNt>.5&&(q.x>31.', 'if(uNt>0.&&(q.x>31.', 'hotel'], ['vec3(1.05,.60,.27)*1.5*k;', 'vec3(1.05,.60,.27)*1.5*k*uNt;', 'hotel'],
  ['if(yoN<.5) return vec3(1.);', 'if(yoN<=0.) return vec3(1.);', 'yogore'], ['(yoN>.5&&q.x>3.', '(yoN>0.&&q.x>3.', 'yogore'], ['smoothstep(7.,15.,q.y)),yoK.w)', 'smoothstep(7.,15.,q.y)),yoK.w*yoN)', 'yogore'],
  ['if(uYo>.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,.60,.27)*.24;', 'if(uYo>0.) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,.60,.27)*.24*uYo;', 'ichiba'],
  ['if(yoru>.5&&k>.01)', 'if(yoru>0.&&k>.01)', 'yuki'], ['if(yoru<.5&&D<9.)', 'if(yoru<1.&&D<9.)', 'yuki'], ['if(yoru>.5) lh=', 'if(yoru>0.) lh=', 'yuki'],
  ['if(yuu>0.) sora=vec3(.42,.40,.43);', 'if(yuu>0.) sora=mix(sora,vec3(.42,.40,.43),yuu);', 'yuki'], ['ryo*smoothstep(.0,.30,(c.r-c.b)/max(c.r,.02)))', 'yuu*ryo*smoothstep(.0,.30,(c.r-c.b)/max(c.r,.02)))', 'yuki']];
export const mojiKae = t => { for (const [a, b] of MOJI) if (t.includes(a)) t = t.replaceAll(a, b); return t; };
export function moji182(renderer) { const g = renderer.getContext(), f = g.shaderSource; g.shaderSource = (s, t) => f.call(g, s, mojiKae(t)); }

export function hiru182(o) {
  const { scene, camera, renderer, U, skyM, hemi, sun, kaeri, nl, wallM, signs, shopM, shopLM, shops, lampM, mTou, kage, HI, R, K7, J, env, moto, tori, cubeE, cubeRT, setMode, kiri, shirusi, pm } = o, SM = renderer.shadowMap;
  let w = hitotsu(o.hajime), saki = w, kara = null, t0 = 0, nagasa = 0, jido = null, zure = null, zT = 0, zN = 2000, ugoku = false, sirusi = null, mado = null;
  // ---------- 影：1枚の影の絵を、何コマかに分けて裏で描き、描き終わったら入れ替える ----------
  // 描く時の明かりの数をいつも同じにする（別の小さい scene で描く）ので、夜になっても影用の描画プログラムを作り直さない（前は初めての夜にここで約0.6秒止まった）
  const kS = new THREE.Scene(), kH = hemi.clone(), kC = new THREE.PerspectiveCamera(), kE = new THREE.WebGLRenderTarget(4, 4), BIT = 30; let kL = null, kJ = null, tanomu = false, kage1 = false;
  kS.matrixWorldAutoUpdate = false; kC.layers.set(BIT); kH.layers.set(BIT);
  const karada = p => { const k = renderer.getRenderTarget(), c = renderer.clear; renderer.setRenderTarget(kE); if (p) renderer.clear = () => { }; SM.needsUpdate = true; try { renderer.render(kS, kC); } finally { renderer.clear = c; SM.needsUpdate = false; renderer.setRenderTarget(k); } };
  const kageHajime = (d, wake) => { if (!kL) { kL = new THREE.DirectionalLight('#fff', 1); kL.castShadow = true; kL.shadow.copy(sun.shadow); kL.shadow.map = null; kL.shadow.camera.layers.mask = -1; kL.layers.set(BIT); kS.children = [kH, kL]; karada(false); /* 1回目は明かりの数がまだ数えられていないので、物なしで描いておく */ }
    kL.target.position.copy(sun.target.position); kL.position.copy(d).multiplyScalar(R).add(kL.target.position); kL.updateMatrixWorld(); kL.target.updateMatrixWorld();
    const L = []; let n = 0; const f = (q, oya) => { if (!q.visible) return; if (q.castShadow && !oya && (q.isMesh || q.isLine || q.isPoints)) { const c = (q.geometry.index?.count ?? q.geometry.attributes.position?.count ?? 0) * (q.isInstancedMesh ? q.count : 1) + 3000; L.push([q, c]); n += c; oya = true; } for (const c of q.children) f(c, oya); }; f(scene, false);
    const Q = [[]]; let s = 0; for (const [q, c] of L) { if (s >= n / wake * Q.length && Q.length < wake) Q.push([]); Q[Q.length - 1].push(q); s += c; } kJ = { Q, i: 0, d: d.clone(), k: kage.visible ? kage.position.x : null }; };
  const kageSusumu = () => { if (!kJ) return; kS.children = [kH, kL, ...kJ.Q[kJ.i]]; karada(kJ.i > 0); kS.children = [kH, kL]; if (++kJ.i < kJ.Q.length) return; const a = sun.shadow.map; sun.shadow.map = kL.shadow.map; kL.shadow.map = a; sun.shadow.matrix.copy(kL.shadow.matrix); kD.copy(kJ.d); kK = kJ.k; kJ = null; };
  const kD = new THREE.Vector3(), kSaki = new THREE.Vector3(); let kK = null;
  { const f = SM.render; SM.render = function (...a) { if (a[1] === scene && SM.needsUpdate && kage1 && (eJun || moto())) { SM.needsUpdate = false; tanomu = true; return; } if (a[1] === scene && SM.needsUpdate) { kage1 = true; kD.copy(sun.position).sub(sun.target.position).normalize(); kK = kage.visible ? kage.position.x : null; } return f.apply(this, a); }; }

  // ---------- 環境の絵（空の映り込み）：4つの時間帯の絵を先に作っておき、途中は混ぜるだけ ----------
  const E = {}, KE = [2, 0, 3, 1]; let eT = null, eI = 0, eYoi = false; const u4 = { t0: { value: null }, t1: { value: null }, t2: { value: null }, t3: { value: null }, w: { value: new THREE.Vector4() }, l: { value: 0 } };
  const eM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: u4, vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }', fragmentShader: 'uniform samplerCube t0,t1,t2,t3; uniform vec4 w; uniform float l; varying vec3 d; void main(){ vec3 c=vec3(0.); if(w.x>0.) c+=w.x*textureLod(t0,d,l).rgb; if(w.y>0.) c+=w.y*textureLod(t1,d,l).rgb; if(w.z>0.) c+=w.z*textureLod(t2,d,l).rgb; if(w.w>0.) c+=w.w*textureLod(t3,d,l).rgb; gl_FragColor=vec4(c,1.); }' });
  const eZumi = () => KE.every(k => E[k]), eMaze = () => { if (!eT) { eT = pm._allocateTarget(); eI = 0; eYoi = false; } KE.forEach((k, i) => { u4['t' + i].value = E[k]; }); u4.l.value = eI; const k = renderer.getRenderTarget(); pm._cubeMapGenerator.render(eT, eI, eM); renderer.setRenderTarget(k); if (++eI >= eT.texture.mipmaps.length) { eI = 0; eYoi = true; } };

  // ---------- 店の中の焼き込みの明かり：昼と夜の絵を1枚に混ぜる ----------
  let lT = null, lN = 0; const lM = shopM.length ? o.post('uniform sampler2D a,b; uniform float x,y; void main(){ gl_FragColor=vec4(texture2D(a,u).rgb*x+texture2D(b,u).rgb*y,1.); }', { a: { value: null }, b: { value: null }, x: { value: 0 }, y: { value: 0 } }) : null;
  const lMaze = n => { const a = shopLM.day, b = shopLM.night, i = a?.image, j = b?.image; if (!lM || !i?.width) return; if (!lT) { lT = new THREE.WebGLRenderTarget(i.width, i.height, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); lT.texture.channel = 1; lN = 0; }
    if (lN++ % 4 === 0) { lM.uniforms.a.value = a; lM.uniforms.b.value = b; lM.uniforms.x.value = (1 - n) * shops.lm.dayScale * 1.35; lM.uniforms.y.value = j?.width ? n * shops.lm.nightScale : 0; const k = renderer.getRenderTarget(); o.pass(lM, lT); renderer.setRenderTarget(k); } for (const m of shopM) { m.lightMap = lT.texture; m.lightMapIntensity = 1; } };

  // ---------- 湯に映る景色：1面ずつ間をあけて撮り、前の絵から少しずつ変える ----------
  const cM = o.post('uniform sampler2D t; uniform float a; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,a); }', { t: { value: cubeE.texture }, a: { value: 1 } }); cM.transparent = true; let cI = 0, cF = 0, cFn = 0, cT = 0, cN = 0;
  const cube = (now, aida, koma) => { if (cF > 0) { cM.uniforms.a.value = cF === 1 ? 1 : 1 / cF; cM.blending = cF === 1 ? THREE.NoBlending : THREE.NormalBlending; const T = cubeRT.texture; T.mipmapsAutoUpdate = cF === 1 || cF % 4 === 0; o.passMen(cM, cI); T.mipmapsAutoUpdate = true; if (--cF === 0) { cI = (cI + 1) % 6; cN--; } return false; } if (now - cT < aida) return false; cT = now; tori(cI); cF = koma; return true; };   // 真＝このコマで景色を1面描いた（重いので、影の分は次のコマへ送る）

  // ---------- w から、画面に出る値を全部決める ----------
  const kurai = n => 1 - (1 - n) ** 2;   // 明るさは早めに落とす（目には、暗い方の変化が大きく見えるため）
  const c1 = C(0), v3 = (V, K, f) => { let a = 0, b = 0, c = 0; for (const k of JUN) if (V[k]) { const q = KAKU[k][f]; a += V[k] * q[0]; b += V[k] * q[1]; c += V[k] * q[2]; } K(a, b, c); }, su = (V, f) => { let s = 0; for (const k of JUN) s += V[k] * KAKU[k][f]; return s; }, iro = (V, to, f, g) => { let a = 0, b = 0, c = 0, s = 0; for (const k of JUN) if (V[k]) { const q = KAKU[k], x = V[k] * (g ? q[g] : 1); a += x * q[f].r; b += x * q[f].g; c += x * q[f].b; s += x; } to.setRGB(a / s, b / s, c / s, THREE.LinearSRGBColorSpace); };
  const bara = (i, a, b) => a + (b - a) * ((i * .61803 + .13) % 1), D = new THREE.Vector3(), lampG = scene.userData.lamps?.geometry.attributes.position, lampA = lampG && lampG.array.slice(); let lampS = 1; const lampK = s => { if (!lampG || s === lampS) return; lampS = s; for (let i = 0; i < lampA.length; i++) lampG.array[i] = lampA[i] * s; lampG.needsUpdate = true; };
  const ugokasu = x => { if (kage.position.x === x) return; kage.position.x = x; kage.updateMatrix(); kage.updateMatrixWorld(true); };
  function nuru() { const n = w[1], x = kurai(n), h = hiNomi(w) ?? { 2: 0, 0: 1, 3: 0, 1: 0 }, W = { 2: h[2] * (1 - x), 0: h[0] * (1 - x), 3: h[3] * (1 - x), 1: x };
    U.night.value = x; U.asa.value = W[2]; U.yuu.value = h[3] * (1 - x); v3(W, (a, b, c) => U.uKg.value.set(a, b, c), 'kg'); v3(W, (a, b, c) => U.uHi.value.set(a, b, c), 'hi');
    K7.set(h[2] * -24.6 + h[0] * -32.6 + h[3] * -21, h[3]);
    // 日：夜へ向かうほど低くなって沈み（朝は東から昇り）、光が0になってから月の向きへ替わる
    const lo = ss(0, .52, n), az = su(h, 'az') + lo * (h[2] * -35 + h[0] * 15 + h[3] * 8), al = su(h, 'al'), alT = al + (-2 - al) * lo; skyM.uniforms.uSd.value.copy(HI(az, alT));
    const tuki = ss(.55, 1, n); U.uSd.value.copy(HI(az + (KAKU[1].az - az) * tuki, Math.max(2, alT) + (KAKU[1].al - Math.max(2, alT)) * tuki));
    if (n < .54) { D.copy(HI(az, Math.max(3, alT))); iro(h, sun.color, 'sc', 'sI'); sun.color.lerp(c1.set('#ff9a55'), .55 * lo); sun.intensity = su(h, 'sI') * (1 - x) * (1 - lo); } else { D.copy(HI(KAKU[1].az, KAKU[1].al)); sun.color.copy(KAKU[1].sc); sun.intensity = .16 * ss(.62, 1, n); }
    sun.position.copy(D).multiplyScalar(R).add(sun.target.position); kSaki.copy(D); kage.visible = n < .54 && h[2] < 1; ugokasu(-22 * h[2]);   // 西の建物の影は、朝から昼へ西から入ってくる
    iro(W, hemi.color, 'hs', 'hI'); iro(W, hemi.groundColor, 'hg', 'hI'); hemi.intensity = su(W, 'hI'); kaeri.intensity = su(W, 'ka'); const F = scene.fog; iro(W, F.color, 'fog'); F.near = su(W, 'fn'); F.far = su(W, 'ff');
    const ei = su(W, 'ei'); u4.w.value.set(...KE.map(k => W[k] * KAKU[k].ei / ei)); if (eZumi()) { eMaze(); if (eYoi) { scene.environment = eT.texture; scene.environmentIntensity = ei; } }
    skyM.uniforms.a.value.set('#1d1a30'); skyM.uniforms.b.value.set('#070a18'); skyM.uniforms.k.value = 1 - x; skyM.uniforms.yu.value = Math.max(h[3], .85 * ss(0, .5, n));
    // 明かり：暗くなるにつれて、少しずつ・別々の時に点く
    const l = ss(.12, .75, n); nl.forEach((q, i) => { const a = .13 + .05 * i; q.intensity = q.userData.i * ss(a, a + .5, n); }); mTou.emissiveIntensity = 1.7 * ss(.14, .5, n);
    wallM.forEach((m, i) => { const d = m.userData, t = ss(0, 1, (n - bara(i, .12, .5)) / .45), a = d.town ? d.hiru ?? 0 : d.shop ? .07 : 0, b = d.town ? d.yoru ?? 1.5 : d.shop ? .85 : .6; m.emissiveIntensity = a + (b - a) * t; }); signs.forEach((m, i) => { m.emissiveIntensity = .55 * ss(0, 1, (n - bara(i + 7, .12, .5)) / .45); });
    if (shopM.length) { lMaze(ss(.1, .8, n)); const t = ss(.15, .7, n); for (const m of shopM) m.emissive.setRGB(...m.userData.em.map(v => v * t)); }
    iro(W, scene.userData.hill.material.color, 'oka'); const L = scene.userData.lamps; lampK(ss(.02, .2, n)); L.material.color.setRGB(.3 + 4.7 * l, .27 + 2.63 * l, .22 + .98 * l); const la = [0, 0, 0]; for (const k of [2, 0, 3]) KAKU[k].la.forEach((v, i) => { la[i] += v * h[k]; }); lampM.color.setRGB(...la.map((v, i) => v + (KAKU[1].la[i] - v) * l)); }

  if (scene.userData.lamps) scene.userData.lamps.userData.deru182 = true;   // 昼は消してあるが夜に出る物。先に描画プログラムを用意する（junban.js）
  // ---------- 進め方 ----------
  const TEN = .04;   // 点光源を足す・外す所。この前後では、点光源の強さは0
  let matsu = false, mT = 0, yT = 0; const on = () => nl[0].visible, zenbu = (y, ima) => moto() && eZumi() && J.yoi182(y, ima);
  // 全部の準備が済んでいなくても、見える物の分がそろえば変えてよい（見えない物は、隠しておいて後から出す）。前は、開いて間もなく夜を押すと、街じゅうの分ができるまで約2分待った
  let hT = -1e9, isogi = false, eJun = false, nokoru = false; const yoiCheck = (y, ima) => zenbu(y, ima) || isogi && eJun && (ugoku || !tanomu && !kJ) && J.haya182(y, ima);
  /** 準備が足りない。今の姿のまま待ち、足りない分を作ってもらう。物は隠さない */
  const machi = now => { matsu = true; zT = -1; isogi = true; J.sekasu182(kara ? 1 : 2); if (now - mT > 150) { mT = now; J.isogu182(!on()); if (moto() && eJun) J.tarasu182(!on()); } };
  const tsugi = now => {   // 次の w。null＝このコマは動かさない
    if (kara) { const iru = saki[1] > TEN; if (on() !== iru && !yoiCheck(iru)) { machi(now); kara = { ...w }; t0 = now; return null; } const p = cl((now - t0) / nagasa); if (p < 1) return maze(kara, saki, p * p * (3 - 2 * p)); kara = null; return { ...saki }; }
    if (!jido) return null;
    let a = jido; const iru = a[1] > (on() || w[1] > 1e-6 ? TEN : 0) /* 足りない間は、暗くなり始めもしない */; if (on() !== iru && !yoiCheck(iru)) { machi(now); a = on() ? hitotsu(1) : hiNomi(a) ?? hiNomi(w) ?? hitotsu(0); }   // 夜の分が足りない間は、夕方（か昼）のまま待つ
    if (matsu) return maze(w, a, JUN.every(k => Math.abs(w[k] - a[k]) < .003) ? 1 : .04);
    const hanare = Math.max(...JUN.map(k => Math.abs(w[k] - a[k])));
    if (zT < 0 || !zure || zMoto !== jidoN || now - zT >= zN && hanare > .05) { zure = { ...w }; zN = hanare > .1 ? 4000 : hanare > 1e-4 ? 2000 : 0; zT = now; zMoto = jidoN; }   // 待った後・残り時間が大きく直された後は、今の姿からなだらかに追いつく
    const k = zN ? 1 - ss(0, 1, (now - zT) / zN) : 0; return k > 0 ? maze(a, zure, k) : { ...a }; };
  const kiyomeru = () => { if (eT) { eT.dispose(); eT = null; eYoi = false; } if (lT) { lT.dispose(); lT = null; } lampK(1); ugokasu(0); sun.updateMatrixWorld(); };
  /** 1コマに1回、描く前に呼ぶ */
  function tick(now) { matsu = false; if (jido && now - yT > 2000) { yT = now; J.sekasu182(zenbu(!on()) ? 0 : 2); } let to = tsugi(now); J.tomeru182(ugoku && !matsu && (!jido || now - hT < 5000));
    if (to && (to[1] > TEN) !== on() && !yoiCheck(to[1] > TEN, true)) { machi(now); to = null; if (kara) { kara = { ...w }; t0 = now; } }   // 明かりの数が変わるコマで、もう一度数える
    if (to && !onaji(to, w)) { w = to; if (!ugoku) { ugoku = true; cT = now; } }
    if (nokoru && !ugoku && !J.KAKUSU.size) { nokoru = false; if (!jido) J.sekasu182(0); ugoku = true; cN = 7; }   // 隠していた物が全部出たら、湯に映る景色を撮り直す
    if (!ugoku) { if (tanomu && !kJ) { tanomu = false; kageHajime(D.copy(sun.position).sub(sun.target.position).normalize(), KOMA.kage); } if (kJ) { kageSusumu(); katazuke = now + 3000; } else if (katazuke && now > katazuke) { katazuke = 0; kL.shadow.map?.dispose(); kL.shadow.map = null; } return; }
    const y = w[1] > TEN; if (on() !== y) { if (isogi) hT = now; /* 急いで変えた。鬼ごっこでも、追いつくまでの約5秒は、隠した物を作る仕事を待たせる */ isogi = false; nokoru = true; nl.forEach(l => { l.visible = y; }); scene.userData.lamps.visible = y; }
    nuru(); const m = omo(w), s = sirusi ?? (m === 3 ? 0 : m); kiri(m === 3 ? 0 : m, m === 3); if (s !== mado) shirusi(mado = s);
    const hayai = !jido && nagasa < 5000, f = JUN.some(k => w[k] > 1 - 1e-6) && !kara && (!jido || onaji(jido, w)); if (!f) cN = 7;   // f＝変わりきった。あとは影と、湯に映る景色6面の仕上げだけ
    const c = (!f || cN > 0 || cF > 0) && cube(now, f ? 80 : hayai ? 160 : KOMA.cube, f ? 6 : hayai ? 8 : 40), k = kage.visible ? kage.position.x : null, onajiK = kD.distanceToSquared(kSaki) < 1e-9 && kK === k;
    if (!kJ && !onajiK && (sun.intensity > .02 || w[1] > .5)) kageHajime(kSaki, hayai ? 6 : KOMA.kage); if (kJ && !c) kageSusumu();
    if (f && !kJ && onajiK && !cF && cN <= 0) { ugoku = false; mado = null; if (!jido) sirusi = null; kiyomeru(); setMode(m); SM.needsUpdate = false; if (!J.KAKUSU.size) nokoru = false; if (!jido) J.sekasu182(nokoru ? 2 : 0); katazuke = now + 3000; } }
  let katazuke = 0, jidoN = 0, zMoto = -1; const KOMA = { kage: 10, cube: 900 };
  // 準備：環境の絵4枚を1枚ずつ作り、後から読み込まれた物の、もう片方の時間の描画プログラムを足していく
  const junbi = (async () => { const koma = () => isogi ? J.komaS() : J.koma(); while (!moto() && !isogi) await new Promise(r => setTimeout(r, 300)); for (const k of KE) { await koma(); E[k] = env(k); } await koma(); eMaze(); await koma(); { const k = renderer.getRenderTarget(); o.pass(cM, kE); if (lM) o.pass(lM, kE); renderer.setRenderTarget(k); } if (!ugoku) kiyomeru(); if (!kJ) tanomu = true; /* 影の描き方も、ここで1回通しておく */ eJun = true; while (!moto()) await new Promise(r => setTimeout(r, 300));
    for (;;) { await new Promise(r => setTimeout(r, 1500)); await J.tarasu182(!nl[0].visible); } })().catch(e => console.warn('hiru182.js', e));
  const api = { tick, KOMA, junbi, get ugoku() { return ugoku; }, get w() { return { ...w }; }, get matsu() { return matsu; }, get saki() { return { ...saki }; }, yoi: () => zenbu(!nl[0].visible),
    /** ボタン：約2秒で変える。準備が足りなければ、できるまで今のまま待つ */
    osu(m, byou = 2) { jido = null; zure = null; saki = hitotsu(m); if (onaji(saki, w) && !ugoku) { kara = null; isogi = false; J.sekasu182(nokoru ? 2 : 0); return; } kara = { ...w }; t0 = performance.now(); nagasa = byou * 1000; sirusi = m === 3 ? 0 : m; shirusi(mado = sirusi); },
    /** 鬼ごっこ：残り時間から決まる割合 v に合わせる。moto が変わったら（途中参加など）、今の姿から数秒で追いつく */
    awaseru(v, n = 0) { kara = null; if (!jido || n !== jidoN) { zure = null; jidoN = n; } sirusi = null; jido = v; },
    /** 時間で変えるのをやめる。途中なら、近い方の時間帯まで変えきる */
    hanasu() { if (!jido) return; jido = null; zure = null; if (ugoku || !JUN.some(k => w[k] > 1 - 1e-6)) api.osu(omo(w), 4); },
    /** すぐに変える（道具と試験用） */
    sugu(m) { jido = kara = zure = null; saki = w = hitotsu(m); ugoku = false; sirusi = mado = null; kJ = null; cF = cN = 0; kiyomeru(); setMode(m); } };
  return api; }
