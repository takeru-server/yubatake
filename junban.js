// v61（開くのを速くする）。?v61=old で前の順番
// 開いた時の向きから実際に見えている物だけを先に準備して表示し、残り（後ろ側・建物の陰・ごく小さい物・夜の分）は、表示のあとに1つずつ準備して出す
// 何が見えているかは、開くたびに小さい絵へ番号を描いて数える（一覧を手で持たないので、物を足しても直さなくてよい）
import * as THREE from 'three';
import { matteiru } from './yomi.js';
const TIISAI = 12;   // 画面の半分の細かさで、この点数より小さく見える物は後回し（スマホの画面で約7mm角の1/10）
const ima = () => performance.now(), mats = o => [o.material].flat().filter(Boolean), nuru = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
export function junban({ scene, camera, renderer, rt, nl }) {
  const X = renderer.properties, KAKUSU = new Map();   // まだ出さない物 → 元の layers.mask（visible は変えない。歩く時の当たり sanpo.js が見るため）
  let isogu = false, ugoki = false;
  const koma = () => isogu ? new Promise(r => setTimeout(r)) : new Promise(r => { let z = false; const f = () => { if (!z) { z = true; r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); });   // 次のコマを描いた後まで待つ。画面が裏のときは時間で進む
  const kakusu = o => { if (!KAKUSU.has(o)) { KAKUSU.set(o, o.layers.mask); o.layers.mask = 0; } }, dasu = o => { if (KAKUSU.has(o)) { o.layers.mask = KAKUSU.get(o); KAKUSU.delete(o); } };
  // 影だけは、まだ出さない物の分も最初から描く
  const SM = renderer.shadowMap, kage = SM.render; SM.render = function (...a) { if (!SM.needsUpdate || !KAKUSU.size) return kage.apply(SM, a); for (const [o, m] of KAKUSU) o.layers.mask = m; try { kage.apply(SM, a); } finally { for (const o of KAKUSU.keys()) o.layers.mask = 0; } };
  const e_ = t => t?.isTexture && matteiru(t), eMada = m => { for (const k in m) if (e_(m[k])) return true; const u = X.get(m).uniforms ?? m.uniforms; for (const k in u) { const v = u[k]?.value; if (Array.isArray(v) ? v.some(e_) : e_(v)) return true; } return false; };
  const dekita = m => { const p = X.get(m).currentProgram; return !p || p.isReady(); };
  const katari = L => ({ traverse: f => L.forEach(f), traverseVisible() {} });   // compile に、渡した物だけを見せる
  const tsukuru = (L, sc = scene, cam = camera, to = rt) => { const k = renderer.getRenderTarget(); renderer.setRenderTarget(to); renderer.compile(katari(L), cam, sc); renderer.setRenderTarget(k); };
  const matsu = async (M, ms) => { const t = ima(); M = [...M]; for (;;) { M = M.filter(m => !dekita(m) || eMada(m)); if (!M.length || ima() - t > ms) return M.length; await new Promise(r => setTimeout(r, 10)); } };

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
    api.kazu = { mae: MAE.length, ato: ATO.length }; api.nokori = await matsu(M, ms); }

  // できた物を、画面に出さない小さい絵へ1回だけ描いておく（振り向いた時に、絵の送り込みや描き方の仕上げで止まらないように）
  const chibi = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: rt.samples }), CL = 22;
  function tameshi(L) { const cam = camera.clone(false); cam.layers.set(CL); cam.matrixWorld.copy(camera.matrixWorld); const K = [], hi = []; scene.traverseVisible(o => { if (o.isLight) { hi.push(o); o.layers.enable(CL); } }); for (const o of L) { K.push([o, o.layers.mask, o.frustumCulled]); o.layers.set(CL); o.frustumCulled = false; }
    const n0 = SM.needsUpdate, t0 = renderer.getRenderTarget(); SM.needsUpdate = false; renderer.setRenderTarget(chibi); try { renderer.render(scene, cam); } finally { renderer.setRenderTarget(t0); SM.needsUpdate = n0; for (const [o, m, f] of K) { o.layers.mask = m; o.frustumCulled = f; } for (const o of hi) o.layers.disable(CL); } }
  /** 表示のあと：残りを、少しでも見えている物→近い物の順に、1コマに少しずつ準備して出す */
  async function ura() { ugoki = true; const G = new Map(), p = camera.position, d = o => { const s = o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Math.max(0, s.center.clone().applyMatrix4(o.matrixWorld).distanceTo(p) - s.radius); };
    for (const [o, n] of ATO) { const k = mats(o).map(m => m.uuid).join() + (o.isInstancedMesh ? 'I' : ''); let q = G.get(k); if (!q) G.set(k, q = { L: [], M: new Set(mats(o)), k: 1e9 }); q.L.push(o); q.k = Math.min(q.k, n ? -n : d(o)); } ATO = [];
    const Q = [...G.values()].sort((a, b) => a.k - b.k), hashiri = [];
    while ((Q.length || hashiri.length) && !isogu) { await koma(); const t = ima();
      while (Q.length && hashiri.length < 8 && ima() - t < 4) { const q = Q.shift(); try { tsukuru(q.L); } catch (e) { console.warn('junban.js', e); } q.t = ima(); hashiri.push(q); }
      while (ima() - t < 6) { const i = hashiri.findIndex(q => [...q.M].every(m => dekita(m) && !eMada(m)) || ima() - q.t > 20000); if (i < 0) break; const q = hashiri.splice(i, 1)[0], L = q.L.filter(o => o.visible); if (L.length) tameshi(L); q.L.forEach(dasu); } }
    NOKORI = [...hashiri, ...Q].flatMap(q => q.L); ugoki = false; }   // 途中で夜のボタンが押されたら、残りは夜の描き方だけを先に作り、betsu の最後に出す
  /** もう片方の明かりの数（昼に開いたら夜、夜に開いたら昼）の描き方を、1コマに少しずつ作る。明かりの数えかたを今の画面と分けるため、別の scene を渡す */
  async function betsu(yoru) { ugoki = true; const S2 = new THREE.Scene(), hi = []; scene.traverse(o => { if (o.isLight && !nl.includes(o)) hi.push(o); }); if (yoru) hi.push(...nl); S2.traverseVisible = f => hi.forEach(f); const M = new Map(); scene.traverse(o => { if (nuru(o)) for (const m of mats(o)) { const k = +yoru + m.uuid + (o.isInstancedMesh ? 'I' : ''); if (!M.has(k)) M.set(k, [o, m]); } });
    for (const k of M.keys()) if (zumi.has(k)) M.delete(k); else zumi.add(k); const Q = [...M.values()], done = new Set(); while (Q.length) { await koma(); const t = ima(); while (Q.length && ima() - t < (isogu ? 40 : 4)) { const [o, m] = Q.shift(); S2.fog = scene.fog; S2.environment = scene.environment; try { tsukuru([o], S2); done.add(X.get(m).currentProgram); } catch (e) { console.warn('junban.js', e); } } }
    const t = ima(); while ([...done].some(p => p && !p.isReady()) && ima() - t < 60000) await new Promise(r => setTimeout(r, 30)); if (NOKORI.length) { const E = new Set(NOKORI.flatMap(mats)); while ([...E].some(eMada) && ima() - t < 20000) await new Promise(r => setTimeout(r, 30)); NOKORI.splice(0).forEach(dasu); } ugoki = false; }
  const api = { saki, ura, betsu, koma, mieru, KAKUSU, isogu() { isogu = true; }, get isoideru() { return isogu; }, get ugoki() { return ugoki; } }; return api;
}
