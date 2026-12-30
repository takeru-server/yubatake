// v61（開くのを速くする）。?v61=old で前の順番
// 開いた時の向きから実際に見えている物だけを先に準備して表示し、残り（後ろ側・建物の陰・ごく小さい物・夜の分）は、表示のあとに1つずつ準備して出す
// 何が見えているかは、開くたびに小さい絵へ番号を描いて数える（一覧を手で持たないので、物を足しても直さなくてよい）
import * as THREE from 'three';
import { matteiru, yoruYomi } from './yomi.js'; import { V182 } from './hiru182.js';
const SAKI_MS = 1700;// v115：表示の前に、見える物のほかに準備してよい時間（ミリ秒）
const TIISAI = 12;  // 画面の半分の細かさで、この点数より小さく見える物は後回し（スマホの画面で約7mm角の1/10）
const V115 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v115') !== 'old';   // v115：表示のあとの準備を1つずつにし、指や視点が動いている間は控える。?v115=old で前の動き
const V135 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v135') !== 'old';   // v135：明かりを使わない材質（湯・滝・湯気など）には、もう片方の時間の分を作らない。?v135=old で前の動き
const V165 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v165') !== 'old', KASANE = 2;   // v165：もう片方の時間の描画プログラムは、組み立て中が KASANE 個より多くならないように頼む（前は1コマごとに頼み続け、最大50個ほどが重なってCPUを使い切り、画面が止まっていた）。遅れて届く夜の絵は、1つずつ渡す。?v165=old で前の動き
const ima = () => performance.now(), mats = o => [o.material].flat().filter(Boolean), nuru = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
export function junban({ scene, camera, renderer, rt, nl }) {
  const X = renderer.properties, KAKUSU = new Map();   // まだ出さない物 → 元の layers.mask（visible は変えない。歩く時の当たり sanpo.js が見るため）
  let isogu = false, ugoki = false, tomeru = false, tomeruH = false, sekasu = 0;   // sekasu（v182）：1＝人が夜（昼）のボタンを押して待っている（休まずに作る）、2＝鬼ごっこでもうすぐ変わる（動いている間も、間をあけて作る）
  // v115：コマが遅れている間は、時間切れで先へ進まない（前は120ミリ秒ごとに次の仕事を積み足し、描画プログラムが1コマに百以上たまって画面が止まっていた）。時間で進むのは画面が裏の時だけ
  const koma = () => V115 ? new Promise(r => { let z = false; const f = () => { if (!z) { z = true; r(); } }, g = () => { if (z) return; if (document.hidden) f(); else setTimeout(g, 120); }; requestAnimationFrame(() => setTimeout(f)); setTimeout(g, 120); }) : isogu ? new Promise(r => setTimeout(r)) : new Promise(r => { let z = false; const f = () => { if (!z) { z = true; r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); });   // 次のコマを描いた後まで待つ。画面が裏のときは時間で進む
  const kakusu = o => { if (!KAKUSU.has(o)) { KAKUSU.set(o, o.layers.mask); o.layers.mask = 0; } }, dasu = o => { if (KAKUSU.has(o)) { o.layers.mask = KAKUSU.get(o); KAKUSU.delete(o); } };
  // 影だけは、まだ出さない物の分も最初から描く
  const SM = renderer.shadowMap, kage = SM.render; const V165K = V165 && new URLSearchParams(globalThis.location?.search ?? '').get('v165') !== 'a'; let kagi0, kagiM;
  // v165：影用の描画プログラムは、直前に描いた時の明かりの数で選ばれる。もう片方の時間の明かりで試し描きした直後に影を描くと、その場で作り直して約0.6秒止まるので、影だけ次のコマへ送る（needsUpdate は残る）
  SM.render = function (...a) { if (V165K && a[1] === scene) { const n = nl.reduce((s, l) => s + l.visible, 0), m = kagiM; kagiM = n; if (SM.needsUpdate) { kagi0 ??= n; if (m !== undefined && m !== kagi0 && n === kagi0) return; } } if (!SM.needsUpdate || !KAKUSU.size) return kage.apply(SM, a); for (const [o, m] of KAKUSU) o.layers.mask = m; try { kage.apply(SM, a); } finally { for (const o of KAKUSU.keys()) o.layers.mask = 0; } };
  const e_ = t => t?.isTexture && matteiru(t), eMada = m => { for (const k in m) if (e_(m[k])) return true; const u = X.get(m).uniforms ?? m.uniforms; for (const k in u) { const v = u[k]?.value; if (Array.isArray(v) ? v.some(e_) : e_(v)) return true; } return false; };
  const dekita = m => { const p = X.get(m).currentProgram; return !p || p.isReady(); };
  const katari = L => ({ traverse: f => L.forEach(f), traverseVisible() {} });   // compile に、渡した物だけを見せる
  const tsukuru = (L, sc = scene, cam = camera, to = rt) => { const k = renderer.getRenderTarget(); renderer.setRenderTarget(to); renderer.compile(katari(L), cam, sc); renderer.setRenderTarget(k); if (V165K) { let y = false; if (sc === scene) y = yoruKa(); else sc.traverseVisible(o => { if (nl.includes(o)) y = true; }); for (const o of L) for (const m of mats(o)) KUMITA.set(kagi165(y, o, m), X.get(m).currentProgram); } };
  // v165：どの明かりの数の描画プログラムまで作ったかの控え。急いで切り替えた後は、片方の分しか無い物がある
  const KUMITA = new Map(), AMARI = new Set(), yoruKa = () => nl.some(l => l.visible), kagi165 = (y, o, m) => +y + m.uuid + (o.isInstancedMesh ? 'I' : ''), tarinai = (o, y) => mats(o).some(m => X.get(m).needsLights && KUMITA.has(kagi165(!y, o, m)) && !KUMITA.get(kagi165(y, o, m))?.isReady()), nai182 = (o, y) => mats(o).some(m => X.get(m).currentProgram && !DAME.has(kagi165(y, o, m)) && !KUMITA.get(kagi165(y, o, m))?.isReady()), DAME = new Set();   // nai182：光の計算をしない材質も数える。DAME＝作ろうとして失敗した物（待ち続けない）
  // 昼と夜が切り替わった最初のコマで、まだ用意の無い物があれば隠し、裏で作ってから出す（その場で作ると、このPCで約11秒止まった）
  let jotai, tameshiChu = 0; if (V165K) { const kaku = renderer.render; renderer.render = function (sc, cam) { if (sc === scene && !tameshiChu && !scene.overrideMaterial) { const y = yoruKa(); if (jotai !== undefined && y !== jotai) { scene.traverse(o => { if (nuru(o) && o.material && !KAKUSU.has(o) && (V182 ? nai182(o, y) : tarinai(o, y))) { kakusu(o); AMARI.add(o); } }); if (AMARI.size) nokoriE(async () => { }); } else if (V182 && AMARI.size && !nokoriP) nokoriE(async () => { }); /* 準備の途中で切り替わり、後から隠す物に足された分 */ jotai = y; } return kaku.call(this, sc, cam); }; }
  const matsu = async (M, ms, kaku) => { const t = ima(); M = [...M]; const n0 = M.length; for (;;) { M = M.filter(m => !dekita(m) || eMada(m)); kaku?.(1 - M.length / n0); if (!M.length || ima() - t > ms) return M.length; await new Promise(r => setTimeout(r, 10)); } };

  // v115：表示のあとの仕事は、全部ここを通して1つずつ行う。JS の時間だけでは GPU 側の待ちが見えないので、仕事のあとの2コマが遅れた分を「重さ」として測り、その分だけ休む
  const HITO = []; let mawari = false, omoi = 100, fu = 17, yasumi = 0, saigo = 0, sawari = -1e9, yubi = -1e9, tobu = 0, akiE = null;
  if (V115) for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown']) addEventListener(k, e => { if (k !== 'pointermove' || e.buttons || e.pointerType === 'touch') yubi = ima(); }, { capture: true, passive: true });
  const ugoita = () => { const E = camera.matrixWorld.elements; if (!akiE || E.some((v, i) => Math.abs(v - akiE[i]) > 1e-4)) { akiE = [...E]; sawari = ima(); } return ima() - Math.max(sawari, yubi) < 400; };
  /** f を順番が来たら行う。ato() が真の仕事（夜の分・今見えていない物）は、動かしている間は待つ */
  // karui＝新しい描画プログラムも大きい絵も使わない仕事。休まずに出してよい（測って60ミリ秒を超えたら、ふつうの仕事と同じ扱いに戻す）
  const shigoto = (f, ato = () => false, karui = false) => new Promise((r, x) => { HITO.push({ f, ato, karui, r, x }); if (!mawari) mawasu(); }), TSUKATTA = new WeakSet(), tsukatta = m => { const p = X.get(m).currentProgram; if (p) TSUKATTA.add(p); }; let omoiK = 0;
  async function mawasu() { mawari = true; while (HITO.length) { const a = ima(); await koma(); const n = ima(), u = ugoita(); fu += (Math.min(100, n - a) - fu) * .1; let i = omoiK > 60 && !tomeru && !tomeruH ? -1 : HITO.findIndex(h => h.karui); if ((tomeru || tomeruH) && i < 0) continue;   // tomeru（v182）：見える物の夜の分を先に作っている間、ほかの準備は待たせる。tomeruH＝ボタンで変わっている数秒の間（隠した物を作る仕事で止まらないように）
     
      if (isogu) i = 0; else if (i < 0) { i = 0; if (n < yasumi && sekasu !== 1 || u && sekasu !== 1 && omoi > 25 && n - saigo < Math.max(sekasu ? 300 : 1000, omoi * 6)) continue; if (u) { i = HITO.findIndex(h => !h.ato()); if (i < 0) { if (!sekasu) continue; i = 0; } } }
      const h = HITO.splice(i, 1)[0], t = ima(); tobu = Infinity; try { h.r(h.f()); } catch (e) { h.x(e); } if (isogu) { tobu = ima() + 100; continue; }
      await koma(); await koma(); const z = ima(), w = Math.max(0, z - t - 2 * fu); tobu = z + fu; if (h.karui) { omoiK = Math.max(w, omoiK * .7); if (w < 60) continue; } omoi = Math.max(w, omoi * .7); saigo = z; yasumi = z + Math.min(3000, omoi * (ugoki ? .5 : 1.5)); } mawari = false; }
  // まだ GPU に渡していない絵
  const eNokori = m => { const T = new Set(), a = t => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture && t.image && t.version > 0 && X.get(t).__version !== t.version) T.add(t); }; for (const k in m) a(m[k]); const u = X.get(m).uniforms ?? m.uniforms; for (const k in u) { const v = u[k]?.value; Array.isArray(v) ? v.forEach(a) : a(v); } return T; };
  const suku = async k => { const t = ima(); for (;;) { let n = 0; for (const p of renderer.info.programs) if (!p.isReady()) n++; if (isogu || n < k || ima() - t > 3000) return; await koma(); } };   // v165：組み立て中の描画プログラムが k 個より少なくなるまで、1回3秒まで待つ
  // 今の視点での見かけの大きさ。0＝画面の外
  const FR = new THREE.Frustum(), M4 = new THREE.Matrix4(), TM = new THREE.Sphere();
  const ookisa = L => { FR.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let s = 0; for (const o of L) { if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere(); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); TM.copy(o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (!o.frustumCulled || FR.intersectsSphere(TM)) s = Math.max(s, TM.radius / Math.max(1, TM.center.distanceTo(camera.position))); } return s; };
  // 滝・店の中などの部品が呼ぶ compileAsync も、同じ順番に並べる。呼んだ時の描く先と明かりを覚えておき、できたら1回だけ小さい絵へ描く
  if (V115) renderer.compileAsync = async (s, cam, sc = null) => { const to = renderer.getRenderTarget(), hi = [], L = [], y = nl.some(l => l.visible), S = new THREE.Scene(); (sc ?? s).traverseVisible(o => { if (o.isLight) hi.push(o); }); S.traverseVisible = f => hi.forEach(f); s.traverse(o => { if (nuru(o) && o.material) L.push(o); });
    for (const o of L) { if (V165K) await suku(KASANE); await shigoto(() => { S.fog = (sc ?? scene).fog; S.environment = (sc ?? scene).environment; tsukuru([o], S, cam, to); }); await matsu(new Set(mats(o)), 20000); if ((sc ?? scene) !== scene || to !== rt) continue;
      await shigoto(() => { const v = s.visible, p = s.parent; s.visible = true; if (!p) scene.add(s); try { tameshi([o], y); } finally { if (!p) scene.remove(s); s.visible = v; } }); } return s; };

  // 今の向きで見えている点の数を、物ごとに数える
  function mieru() {
    const w = Math.max(64, (innerWidth || 1280) >> 1), h = Math.max(64, (innerHeight || 720) >> 1), t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), R = new Map(), buf = new Uint8Array(w * h * 4), cam = camera.clone(false); camera.updateMatrixWorld(); cam.matrixWorld.copy(camera.matrixWorld);
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), S = [[], []], L = [];
    scene.updateMatrixWorld(); scene.traverseVisible(o => { if (!nuru(o) || !o.material || !o.layers.test(camera.layers)) return; if (o.frustumCulled && !fr.intersectsObject(o)) return;
      const M = mats(o), m = M[0]; if (!o.isMesh || M.length > 1 || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) || !m.colorWrite || !m.depthTest) { R.set(o, 1e9); return; }   // 形を自分で動かす物・線・点は、見える物として扱う
      S[m.transparent || m.alphaTest > 0 || m.alphaHash || !m.depthWrite ? 1 : 0].push(o); });   // 向こうが透ける物は、後ろの物を隠さない
    const ov = new THREE.ShaderMaterial({ uniforms: { b: { value: new THREE.Vector3() } }, vertexShader: 'void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p; }', fragmentShader: 'uniform vec3 b; void main(){ gl_FragColor=vec4(b/255.,1.); }', blending: THREE.NoBlending });
    const k0 = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), n0 = SM.needsUpdate; SM.needsUpdate = false; renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(t); renderer.clear(); scene.overrideMaterial = ov;
    try { S.forEach((q, i) => { cam.layers.set(20 + i); ov.depthWrite = !i; for (const o of q) { const id = L.push(o), f = o.onBeforeRender, own = Object.hasOwn(o, 'onBeforeRender'); o.layers.enable(20 + i); o.onBeforeRender = () => { ov.side = mats(o)[0].side; ov.uniforms.b.value.set(id & 255, id >> 8 & 255, id >> 16); ov.uniformsNeedUpdate = true; }; o.__modosu = () => { o.layers.disable(20 + i); if (own) o.onBeforeRender = f; else delete o.onBeforeRender; delete o.__modosu; }; }
      renderer.render(scene, cam); renderer.readRenderTargetPixels(t, 0, 0, w, h, buf); for (let p = 0; p < buf.length; p += 4) { const id = buf[p] | buf[p + 1] << 8 | buf[p + 2] << 16; if (id) { const o = L[id - 1]; R.set(o, (R.get(o) ?? 0) + 1); } } }); }
    finally { L.forEach(o => o.__modosu?.()); scene.overrideMaterial = null; renderer.setClearColor(cc, ca); renderer.autoClear = ac; SM.needsUpdate = n0; renderer.setRenderTarget(k0); t.dispose(); ov.dispose(); }
    return R; }

  let ATO = []; let NOKORI = []; const zumi = new Set();
  /** 表示の前：見えている物だけを準備する。post＝仕上げの処理 [材質, 描く先] の一覧、hoka＝別に描く物（湯気など）の [scene, 描く先] */
  async function saki(post, hoka, ms) {
    let R; try { R = mieru(); } catch (e) { console.warn('junban.js：見えている物を数えられないので、全部を先に準備する', e); }
    const MAE = [], mae = new Set(); ATO = []; scene.traverse(o => { if (!nuru(o) || !o.material) return; const n = R ? R.get(o) ?? 0 : 1e9; if (n >= TIISAI) { MAE.push(o); mats(o).forEach(m => mae.add(m)); } else ATO.push([o, n]); });
    // 同じ材質が見えている物で使われていれば、作る物は増えないので一緒に出す
    ATO = ATO.filter(([o]) => { if (mats(o).every(m => mae.has(m)) && !o.isInstancedMesh) { MAE.push(o); return false; } if (o.visible) kakusu(o); return true; });
    const M = new Set(MAE.flatMap(mats)); tsukuru(MAE); const g = new THREE.PlaneGeometry(2, 2), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const [m, to] of post) { tsukuru([new THREE.Mesh(g, m)], new THREE.Scene(), oc, to); M.add(m); } for (const [s, to] of hoka) { const L = []; s.traverse(o => { if (nuru(o)) { L.push(o); mats(o).forEach(m => M.add(m)); } }); tsukuru(L, s, camera, to); }
    api.kazu = { mae: MAE.length, ato: ATO.length }; api.nokori = await matsu(M, ms, v => { if (window.__susumi) window.__susumi[0] = .62 + .33 * v; });   // v177：できた数だけ、読み込みの画面の数字を進める
    if (V115) { M.forEach(tsukatta); const t = ima(), Q = kumi(); let n = 0; Q.forEach(q => { q.s = Math.max(...q.L.map(o => { const b = o.geometry.boundingSphere; return b.radius / Math.max(1, b.center.clone().applyMatrix4(o.matrixWorld).distanceTo(camera.position)); })); }); Q.sort((a, b) => b.s - a.s);   // 見かけの大きい物は、1.2秒ぶんだけ表示の前に済ませる
      while (Q.length && ima() - t < SAKI_MS) { if (window.__susumi) window.__susumi = [.95 + .04 * (ima() - t) / SAKI_MS, '最初の景色を描いています']; const i = Q.findIndex(q => ![...q.M].some(eMada)); if (i < 0) break; const q = Q.splice(i, 1)[0]; tsukuru(q.L); await matsu(q.M, SAKI_MS); const L = q.L.filter(o => o.visible); if (L.length) { tameshi(L); renderer.readRenderTargetPixels(chibi, 0, 0, 1, 1, new Uint16Array(4)); } q.L.forEach(dasu); n += q.L.length; }
      ATO = Q.flatMap(q => q.L.map(o => [o, q.n.get(o)])); api.kazu.saki = n; } }

  // できた物を、画面に出さない小さい絵へ1回だけ描いておく（振り向いた時に、絵の送り込みや描き方の仕上げで止まらないように）
  const chibi = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: rt.samples }), CL = 22;
  function tameshi(L, yoru) { if (yoru !== undefined) { const v = nl.map(l => l.visible); nl.forEach(l => { l.visible = yoru; }); tameshiChu++; try { return tameshi(L); } finally { tameshiChu--; nl.forEach((l, i) => { l.visible = v[i]; }); } }   // yoru＝もう片方の時間の明かりで描く
    const cam = camera.clone(false); cam.layers.set(CL); cam.matrixWorld.copy(camera.matrixWorld); const K = [], hi = []; scene.traverseVisible(o => { if (o.isLight) { hi.push(o); o.layers.enable(CL); } }); for (const o of L) { K.push([o, o.layers.mask, o.frustumCulled]); o.layers.set(CL); o.frustumCulled = false; }
    const n0 = SM.needsUpdate, t0 = renderer.getRenderTarget(); SM.needsUpdate = false; renderer.setRenderTarget(chibi); try { renderer.render(scene, cam); } finally { renderer.setRenderTarget(t0); SM.needsUpdate = n0; for (const [o, m, f] of K) { o.layers.mask = m; o.frustumCulled = f; } for (const o of hi) o.layers.disable(CL); } }
  /** 表示のあと：残りを、少しでも見えている物→近い物の順に、1コマに少しずつ準備して出す */
  // 残りを、材質の組ごとにまとめる
  function kumi() { const G = new Map(); for (const [o, n] of ATO) { const k = mats(o).map(m => m.uuid).join() + (o.isInstancedMesh ? 'I' : ''); let q = G.get(k); if (!q) G.set(k, q = { L: [], M: new Set(mats(o)), n: new Map() }); q.L.push(o); q.n.set(o, n); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } return [...G.values()]; }
  // v115：今の視点で大きく見える物から、作る → 絵を渡す → 1回描く、を別々のコマで1つずつ
  async function ura115(kasane = 1) { ugoki = true; const Q = kumi(), t0 = ima(), yomeru = q => ima() - t0 > 20000 || ![...q.M].some(eMada); ATO = [];
    const dekiru = async q => { await matsu(q.M, 20000); const T = [...new Set([...q.M].flatMap(m => [...eNokori(m)]))], hiroi = t => (t.image.width || 0) * (t.image.height || 0);
      while (T.length) await shigoto(() => { let n = 0; while (T.length && n < 5e5) { const t = T.shift(); n += hiroi(t); renderer.initTexture(t); } }, undefined, hiroi(T[0]) < 1.1e6);
      await shigoto(() => { const mada = new Set(V165K ? q.L.filter(o => tarinai(o, yoruKa())) : []), L = q.L.filter(o => o.visible && !mada.has(o)); try { if (L.length) tameshi(L); } finally { q.L.forEach(o => { if (mada.has(o)) AMARI.add(o); else dasu(o); }); q.M.forEach(tsukatta); } }, undefined, [...q.M].every(m => TSUKATTA.has(X.get(m).currentProgram))); }, S = [];
    while (Q.length && !isogu) { if (!Q.some(yomeru)) { await koma(); continue; } const N = [], ks = sekasu === 1 ? 6 : sekasu ? Math.max(4, kasane) : kasane; if (V165K) await suku(ks);
      await shigoto(() => { if (isogu) return; const n = renderer.info.programs.length, t = ima(); do { let b = -1, q = null; for (const p of Q) if (yomeru(p)) { const s = ookisa(p.L); if (s > b) { b = s; q = p; } } if (!q || N.length && !(b > 0)) break; Q.splice(Q.indexOf(q), 1); N.push(q); try { tsukuru(q.L); } catch (e) { console.warn('junban.js', e); } } while (renderer.info.programs.length === n && ima() - t < 4); },   // 新しい描画プログラムが1つできたら、そのコマは終わり
        () => !Q.some(p => yomeru(p) && ookisa(p.L) > 0)); if (!N.length) break; const D = N.map(dekiru); S.push(...D); if (ks < 2) await D.at(-1); }
    await Promise.all(S); NOKORI = Q.flatMap(q => q.L); ugoki = false; }
  async function betsu115(Q, S2, yoru, M0) { const A = [], P = renderer.info.programs, ato = () => true;
    while (Q.length) { if (V165) await suku(sekasu === 1 ? 6 : sekasu ? Math.max(4, KASANE) : KASANE); if (V165K && isogu) { const q = new Set(Q); return isogi165(new Map([...M0].filter(e => q.has(e[1]))), S2, yoru); } await shigoto(() => { const n = P.length, t = ima(); do { const [o, m] = Q.shift(), c = P.length; S2.fog = scene.fog; S2.environment = scene.environment; try { tsukuru([o], S2); const hikari = X.get(m).needsLights; if (P.length > c && (hikari || !V182)) A.push([o, X.get(m).currentProgram]); if (V182 && !hikari) tsukuru([o]); /* 光の計算をしない材質は、今の画面でも同じ物を使い続けるので、できあがっている方へすぐ戻す */ } catch (e) { console.warn('junban.js', e); } } while (Q.length && (isogu ? P.length < n + 4 && ima() - t < 40 : P.length === n && ima() - t < 4)); }, ato); }   // 夜のボタンで急ぐ時だけ、1コマに4つまで
    for (const [o, p] of A) { const t = ima(); while (p && !p.isReady() && ima() - t < 20000) await new Promise(r => setTimeout(r, 30)); if (!isogu) await shigoto(() => { try { tameshi([o], yoru); } catch (e) { console.warn('junban.js', e); } }, ato); }
    if (NOKORI.length) { await matsu(new Set(NOKORI.flatMap(mats)), 20000); NOKORI.splice(0).forEach(dasu); } isogu = false; }
  // v165：準備の途中で夜（夜に開いたら昼）のボタンが押された時。今見えている物の分だけを先に作って切り替えを許し、残りは隠しておいて、切り替えた後に見える物から順に出す（前は、見えていない物の分まで全部できるのを待っていた）
  let nokoriP = null;
  async function isogi165(M, S2, yoru) { const P = renderer.info.programs, kagi = (o, m) => +yoru + m.uuid + (o.isInstancedMesh ? 'I' : ''), T = [], t0 = ima(); for (const k of M.keys()) zumi.delete(k);
    const iru = () => { let R = null; try { R = mieru(); } catch (e) { console.warn('junban.js', e); } const V = new Set(), U = new Set(); scene.traverseVisible(o => V.add(o)); scene.traverse(o => { if (!nuru(o) || !o.material || KAKUSU.has(o)) return; const K = mats(o).map(m => kagi(o, m)).filter(k => M.has(k)); if (K.length && (R && V.has(o) ? (R.get(o) ?? 0) > 0 : ookisa([o]) > 0)) K.forEach(k => U.add(k)); }); return U; };
    for (let i = 0; i < 3; i++) { const Q = [...iru()]; if (!Q.length) break;   // 作っている間に向きが変わって見えてきた物も、続けて作る
      while (Q.length) { await koma(); tobu = ima() + 200; const n = P.length, t = ima(); do { const k = Q.shift(), [o, m] = M.get(k); M.delete(k); zumi.add(k); S2.fog = scene.fog; S2.environment = scene.environment; try { tsukuru([o], S2); T.push(X.get(m).currentProgram); } catch (e) { console.warn('junban.js', e); } } while (Q.length && P.length < n + 4 && ima() - t < 40); }
      while (T.some(p => p && !p.isReady()) && ima() - t0 < 60000) { tobu = ima() + 200; await new Promise(r => setTimeout(r, 30)); } }
    const mae = [], L = []; NOKORI = []; scene.traverse(o => { if (!nuru(o) || !o.material) return; if (KAKUSU.has(o)) L.push([o, 0]); else if (mats(o).some(m => M.has(kagi(o, m)))) mae.push([o, 0]); });
    mae.forEach(([o]) => kakusu(o)); isogu = false; api.isogiKazu = { saki: T.length, ato: mae.length + L.length, ms: Math.round(ima() - t0) };
    nokoriE(async () => { const t = ima(); while (yoruKa() !== yoru && ima() - t < 30000) await koma(); await koma(); for (const [o] of [...mae, ...L]) AMARI.add(o); }); }
  // 隠した物（AMARI）を、今の明かりで用意して出す。出す前にまた切り替わったら、もう一度用意する
  function nokoriE(mae) { const p = (nokoriP ?? Promise.resolve()).then(mae).then(async () => { for (let i = 0; i < 6 && AMARI.size; i++) { ATO = [...AMARI].filter(o => KAKUSU.has(o)).map(o => [o, 0]); AMARI.clear(); await ura115(4); for (const o of NOKORI.splice(0)) AMARI.add(o); } }).catch(e => console.warn('junban.js', e)).then(() => { for (const o of AMARI) dasu(o); AMARI.clear(); if (nokoriP === p) nokoriP = null; }); nokoriP = p; }
  async function ura() { if (V115) return ura115(); ugoki = true; const G = new Map(), p = camera.position, d = o => { const s = o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Math.max(0, s.center.clone().applyMatrix4(o.matrixWorld).distanceTo(p) - s.radius); };
    for (const [o, n] of ATO) { const k = mats(o).map(m => m.uuid).join() + (o.isInstancedMesh ? 'I' : ''); let q = G.get(k); if (!q) G.set(k, q = { L: [], M: new Set(mats(o)), k: 1e9 }); q.L.push(o); q.k = Math.min(q.k, n ? -n : d(o)); } ATO = [];
    const Q = [...G.values()].sort((a, b) => a.k - b.k), hashiri = [];
    while ((Q.length || hashiri.length) && !isogu) { await koma(); const t = ima();
      while (Q.length && hashiri.length < 8 && ima() - t < 4) { const q = Q.shift(); try { tsukuru(q.L); } catch (e) { console.warn('junban.js', e); } q.t = ima(); hashiri.push(q); }
      while (ima() - t < 6) { const i = hashiri.findIndex(q => [...q.M].every(m => dekita(m) && !eMada(m)) || ima() - q.t > 20000); if (i < 0) break; const q = hashiri.splice(i, 1)[0], L = q.L.filter(o => o.visible); if (L.length) tameshi(L); q.L.forEach(dasu); } }
    NOKORI = [...hashiri, ...Q].flatMap(q => q.L); ugoki = false; }   // 途中で夜のボタンが押されたら、残りは夜の描き方だけを先に作り、betsu の最後に出す
  /** もう片方の明かりの数（昼に開いたら夜、夜に開いたら昼）の描き方を、1コマに少しずつ作る。明かりの数えかたを今の画面と分けるため、別の scene を渡す */
  const betsuS = yoru => { const S2 = new THREE.Scene(), hi = []; scene.traverse(o => { if (o.isLight && !nl.includes(o)) hi.push(o); }); if (yoru) hi.push(...nl); S2.traverseVisible = f => hi.forEach(f); return S2; };
  async function betsu(yoru) { if (!V115) ugoki = true; const S2 = betsuS(yoru), M = new Map(); scene.traverse(o => { if (nuru(o)) for (const m of mats(o)) { if (V135) { const p = X.get(m); if (p.currentProgram && !p.needsLights) continue; }   /* 昼と夜で中身が同じ。作ると、画面がまだできていない方へ切り替わり、できるまで（このPCで最大4.3秒）止まっていた */ const k = +yoru + m.uuid + (o.isInstancedMesh ? 'I' : ''); if (!M.has(k)) M.set(k, [o, m]); } });
    for (const k of M.keys()) if (zumi.has(k)) M.delete(k); else zumi.add(k); if (V165K) await nokoriP; if (V165K && isogu) return isogi165(M, S2, yoru); if (V115) return betsu115([...M.values()], S2, yoru, M); const Q = [...M.values()], done = new Set(); while (Q.length) { await koma(); const t = ima(); while (Q.length && ima() - t < (isogu ? 40 : 4)) { const [o, m] = Q.shift(); S2.fog = scene.fog; S2.environment = scene.environment; try { tsukuru([o], S2); done.add(X.get(m).currentProgram); } catch (e) { console.warn('junban.js', e); } } }
    const t = ima(); while ([...done].some(p => p && !p.isReady()) && ima() - t < 60000) await new Promise(r => setTimeout(r, 30)); if (NOKORI.length) { const E = new Set(NOKORI.flatMap(mats)); while ([...E].some(eMada) && ima() - t < 20000) await new Promise(r => setTimeout(r, 30)); NOKORI.splice(0).forEach(dasu); } ugoki = false; }
  // v182：もう片方の時間（y＝夜か）の描き方が、まだ無い物を数える・作る。前は、準備が済んだ印（junbiZumi）が「今見えている物の分」か「数え始めた時にあった物の分」だけで立ち、残りが切り替えの瞬間に隠れていた
  const tari182 = (y, iru) => { const M = new Map(); let machi = 0; const f = o => { if (!nuru(o) || !o.material || iru && !iru(o)) return; for (const m of mats(o)) { const p = X.get(m); if (!p.currentProgram && !o.visible && !o.userData.deru182) continue; /* 光の計算をしない材質も数える。three.js は点光源の数ごとに別の描画プログラムにするので、数えないと、明かりの数が変わった後に初めて描く時に0.3〜0.4秒止まる */ const k = kagi165(y, o, m), q = KUMITA.get(k); if (q?.isReady() || DAME.has(k)) continue; if (q) machi++; else if (!M.has(k)) M.set(k, [o, m]); } }; scene.traverse(f); return { M, machi }; };
  let yoiT = -1e9, yoiY, yoiK = false, tasuP = null;
  const yoi182 = (y, sugu) => { const t = ima(); if (!sugu && y === yoiY && t - yoiT < 300) return yoiK; yoiT = t; yoiY = y; const { M, machi } = tari182(y); return yoiK = !M.size && !machi && !KAKUSU.size && !ugoki; };
  const tarasu182 = y => tasuP ??= (async () => { const { M } = tari182(y); if (!M.size) return; for (const [k, [o, m]] of M) if (!X.get(m).currentProgram) { await shigoto(() => tsukuru([o])); M.delete(k); } if (M.size) { M.forEach((v, k) => zumi.add(k)); await betsu115([...M.values()], betsuS(y), y, M); } yoiT = -1e9; })().catch(e => console.warn('junban.js', e)).finally(() => { tasuP = null; });
  // v182：開いて間もなく夜を押した時など、全部の準備が済む前に変える時。今いる所から見える物（物の陰は除く。人は後ろにいても入れる）の分だけを先に作り、そろったら変えてよい事にする。見えない物は、切り替わるコマで隠し（上の nai182）、見えてくる順に出す
  let miR = null, miT = -1e9, miE = null, isoP = null, isoN = 0, haT = -1e9, haY, haK = false, yoruE = false;
  const mie = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const kazoeru = ima_ => { const t = ima(), E = camera.matrixWorld.elements, u = !miE || E.some((v, i) => Math.abs(v - miE[i]) > 1e-3); if (miR && !(u && (ima_ || t - miT > 500)) && t - miT < 4000) return; miE = [...E]; try { miR = mieru(); } catch (e) { console.warn('junban.js', e); miR = null; } miT = ima(); };   // 数えるのは重いので、向きが変わった時だけ（動き続けている間は0.5秒ごと）
  const iru182 = o => !KAKUSU.has(o) && (o.userData.deru182 ? ookisa([o]) > 0 : miR?.has(o) ? miR.get(o) > 0 : (o.isSkinnedMesh || !miR && ookisa([o]) > 0) && mie(o));
  /** 見える物の分がそろったか。sugu＝切り替わるコマ。今の向きで数え直す */
  const haya182 = (y, sugu) => { const t = ima(); if (!sugu && y === haY && t - haT < 150) return haK; if (!yoruE || isoN) return haK = false; kazoeru(sugu); haT = ima(); haY = y; const { M, machi } = tari182(y, iru182); return haK = !M.size && !machi; };
  const yoruHaya = () => { if (!isoiE) { isoiE = true; yoruYomi(api.watasu).then(() => { yoruE = true; }); } };
  const isogu182 = y => { yoruHaya(); return isoP ??= (async () => { const S2 = betsuS(y), P = renderer.info.programs, T = [], t0 = ima(); tomeru = true;
    for (let owari = false; !owari && ima() - t0 < 30000;) { await koma(); const hito = sekasu === 1, t = ima(); if (hito) tobu = t + 200; kazoeru(false); const Q = [...tari182(y, iru182).M].sort((a, b) => (miR?.get(b[1][0]) ?? 0) - (miR?.get(a[1][0]) ?? 0)), n0 = P.length; let n = 0; for (const p of P) if (!p.isReady()) n++;
      while (Q.length && n + P.length - n0 < (hito ? 10 : 4) && P.length - n0 < (hito ? 4 : 1) && ima() - t < (hito ? 30 : 4)) { const [k, [o, m]] = Q.shift(), c = P.length; S2.fog = scene.fog; S2.environment = scene.environment; try { if (!X.get(m).currentProgram) tsukuru([o]); tsukuru([o], S2); if (P.length > c) T.push([o, KUMITA.get(k)]); if (!X.get(m).needsLights) tsukuru([o]); } catch (e) { DAME.add(k); console.warn('junban.js', e); } }
      const s = ima(); for (let i = 0; i < T.length && ima() - s < (hito ? 25 : 2);) { const [o, p] = T[i]; if (p && !p.isReady()) { i++; continue; } T.splice(i, 1); try { tameshi([o], y); } catch (e) { console.warn('junban.js', e); } }
      isoN = T.length; owari = !Q.length && !T.length; } })().catch(e => console.warn('junban.js', e)).finally(() => { isoP = null; isoN = 0; tomeru = false; haT = -1e9; }); };
  let kusari = Promise.resolve(), isoiE = false;   // 急ぐ時の夜の絵は、順番の列を待たずに1コマ1枚で渡す
  const api = { watasu: V165 ? (t, f) => isoiE ? kusari = kusari.then(koma).then(() => { f(); renderer.initTexture(t); }) : shigoto(() => { f(); renderer.initTexture(t); }, undefined, true) : null, saki, ura, betsu, koma: () => V115 ? shigoto(() => { }) : koma(), hima: () => V115 ? shigoto(() => { }, () => true) : null, get tobasu() { return V115 && ima() < tobu; }, get machi() { return HITO.length; }, get omoi() { return omoi; }, mieru, KAKUSU, yoi182, tarasu182, tari182, haya182, isogu182, tomeru182: b => { tomeruH = b; }, komaS: koma, get miR() { return miR; }, sekasu182: n => { sekasu = n; }, isogu() { if (V182) { sekasu = 1; yoruHaya(); return; } if (nokoriP) return; /* もう切り替えられる。残りは順番に出ている所 */ isogu = true; if (V165K && !isoiE) { isoiE = true; yoruYomi(api.watasu); } }, get isoideru() { return isogu; }, get ugoki() { return ugoki; } }; return api;
}
