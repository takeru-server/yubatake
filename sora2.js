// 空中の視点の新しい操作（試作。?sora2=1 のときだけ sanpo.js が読み込む）。空中＝街を見渡して行き先を選ぶ、歩く＝その場を味わう、と役目を分ける。
// 指とマウスの動きは three.js の MapControls と同じ設定（OrbitControls のまま）：1本指でなぞる＝景色を動かす ／ 2本指＝つまむと近づく・離れる、そろえて動かすと回る・見下ろす角度 ／ マウスは左＝動かす、右＝回す、ホイール＝近づく
// ここで作るのは、2回たたいて降りる所、建物・地面にめり込まない所、遠くをなぞっても飛ばない所だけ
// 向き yaw・上下 pitch は sanpo.js と同じ（0 が -z 向き、増えると左へ回る。pitch は下向きが負）。位置は [x,y,z]

// ---------- 計算だけの部分（試験は tools/sanpo_sora2.mjs） ----------
const DO = Math.PI / 180, seigen = (a, lo, hi) => Math.min(hi, Math.max(lo, a)), nagasa = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), kakudo = a => Math.atan2(Math.sin(a), Math.cos(a));
export const TODOKU = 8;   // たたいた所からこの距離(m)までに立てる所が無ければ降りない

/** 指を当てた所までの距離を、カメラの高さ h の3倍（最低12m）までにする。画面の奥（地平線の近く）をなぞったときに、一気に遠くへ飛ばないように。空（null）も同じ */
export const kagiru = (d, h) => Math.min(d ?? Infinity, Math.max(12, 3 * h));

/** 2回たたいたかを見分ける。1回は、短く（0.3秒以内）押して、ほとんど動かさずに離すこと。2回目は、前に離してから matsu 秒以内・20画素以内 */
export function makeTataku(matsu = .3) { let mae = null; return {
  /** 離したとき。t0=押した時刻、t=離した時刻（秒）、d=押している間に動いた画素。2回目なら true */
  hanasu(x, y, t0, t, d) { if (t - t0 > .3 || d > 10) { mae = null; return false; } if (mae && t0 - mae.t <= matsu && Math.hypot(x - mae.x, y - mae.y) <= 20) { mae = null; return true; } mae = { x, y, t }; return false; },
  kesu() { mae = null; } }; }

/** a から q へ 0.4m きざみで進む。naka(x,y,z)=建物の中か。ぶつかったら、横の動きなら壁に沿って滑り、上へ行く動きなら上だけ進み、どれもだめなら止まる */
export function susumeru(a, q, naka) { let p = [...a]; const n = Math.max(1, Math.ceil(nagasa(a, q) / .4)), d = q.map((v, i) => (v - a[i]) / n), K = Math.abs(d[1]) < 1e-6 ? [[1, 1, 1], [1, 0, 0], [0, 0, 1]] : d[1] > 0 ? [[1, 1, 1], [0, 1, 0]] : [[1, 1, 1]];
  for (let i = 0; i < n; i++) { const k = K.find(k => !naka(...p.map((v, j) => v + d[j] * k[j]))); if (!k) break; p = p.map((v, j) => v + d[j] * k[j]); } return p; }

/** 立ったときの向き。w のままで目の前が空いていればそのまま、ふさがっていれば、いちばん少なく回って空く向き。akiru(w)=目の前が空いているか、saki(w)=正面の壁までの距離 */
export function hiraku(w, akiru, saki) { const L = [0]; for (let i = 1; i <= 6; i++) L.push(i * 30, -i * 30); for (const a of L) if (akiru(w + a * DO)) return kakudo(w + a * DO); return kakudo(w + L.map(a => [saki(w + a * DO), a]).reduce((a, b) => b[0] > a[0] + .3 ? b : a)[1] * DO); }

// ---------- 画面とつなぐ部分 ----------
const MAWARI = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.8, .8], [.8, -.8], [-.8, .8], [-.8, -.8]];
/** o は sanpo.js から渡される道具：app, sora=soraSousa の返り値, ground, world, ikeru, miru, kyori(cx,cy)=画面のそこに見えている所までの距離, akiru, ME, muki()=[pitch,yaw], ka()=空中で操作してよいか, hint(字), oriru(x,z,yaw)=そこへ降りて歩く, yubiKa()=指の機械か */
export function tsunagu(o) { const { app, sora, ground, miru } = o, c = app.camera, C = app.controls, el = C.domElement, yubi = new Map(), tap = makeTataku(), tapM = makeTataku(.45); let oshieta = false, fusei = false, rin = null;   // yubi=いま触れている指、fusei=この触り方では「たたく」にしない（2本指になった等）、rin=たたいた印
  // MapControls と同じ設定。screenSpacePanning だけは初めの true のまま：地面に沿って動かす所は soraSousa の _panUp が受け持っているので要らず、false だと水平に近い向きでつまんだときに視線が勝手に回る
  Object.assign(C, { enableDamping: true, dampingFactor: .2, zoomToCursor: true, maxDistance: 400, touches: { ONE: 1, TWO: 3 }, mouseButtons: { LEFT: 2, MIDDLE: 1, RIGHT: 0 } });   // three.js の番号：TOUCH.PAN=1, TOUCH.DOLLY_ROTATE=3, MOUSE.PAN=2, DOLLY=1, ROTATE=0。dampingFactor は、指に付いてくる速さと、離した後に滑る長さ。離れられる限界は modosu が決めるので、maxDistance は大きくしておく
  const ndc = (x, y) => { const r = el.getBoundingClientRect(); return [(x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2]; };
  // 指を当てたとき、動く量のもとになる距離を、指の下に見えている所に合わせる（マウスは soraSousa が前からしている）
  for (const n of ['_handleTouchStartPan', '_handleTouchStartDollyRotate']) { const f = C[n]; C[n] = function (e) { f.call(this, e); let x = e.pageX, y = e.pageY; if (this._pointers.length > 1) { const q = this._getSecondPointerPosition(e); x = (x + q.x) / 2; y = (y + q.y) / 2; } sora.chushin(...ndc(x, y)); }; }

  /** カメラが p から q へ動くとき、建物と地面で止めた位置 */
  const naka = (x, y, z) => MAWARI.some(([a, b]) => miru.kabe(x + a, y - .3, z + b));   // よける地図は1mごとで建物の角が欠けているので、ななめも見る
  function tomaru(p, q) { let r = q; const L = nagasa(p, q), naka0 = naka(...p), min = seigen(p[1] - ground(p[0], p[2]), .7, 1.5); if (miru.dekita() && !naka0) r = susumeru(p, q, naka);
    else if (!(naka0 && q[1] > p[1] + 1e-6)) { const d = q.map((a, i) => (a - p[i]) / L), t = miru.hikari(p, d, L + .8)?.t; if (t !== undefined) { const k = Math.max(0, t - .8); r = p.map((a, i) => a + d[i] * k); } }   // よける地図ができる前と、軒の下にいるときは、線を飛ばして確かめる。軒の下から離れる（上がる）ときは通す
    return [r[0], Math.max(r[1], ground(r[0], r[2]) + min), r[2]]; }
  // 止めた分だけ、カメラと注視点を同じだけ戻す（向きは変わらない）
  const mae = C.update; C.update = function (...a) { if (!C.enabled) return mae.apply(this, a); const p = c.position, g = C.target, p0 = p.toArray(), r = mae.apply(this, a), q = p.toArray(); if (nagasa(p0, q) < 1e-6) return r; const s = tomaru(p0, q); p.set(...s); g.set(g.x + s[0] - q[0], g.y + s[1] - q[1], g.z + s[2] - q[2]);
    for (let R = p.distanceTo(g); R > 1.6 && g.y < ground(g.x, g.z) - .9; R *= .95) g.sub(p).multiplyScalar(.95).add(p); return r; };   // 坂の上へ動いて注視点が地面にもぐったら、同じ向きのまま近くへ置き直す（もぐったままだと main.js の chijou が視線を上げてしまう）

  // ---- 2回たたいて降りる ----
  const jikoku = e => (e.timeStamp || performance.now()) / 1000;
  function osu(e) { if (!o.ka()) { yubi.clear(); return; } if (e.pointerType === 'mouse' && e.button !== 0) return; if (e.isPrimary && yubi.size) yubi.clear(); if (yubi.size) fusei = true; else { fusei = false; sora.tomeru(); } yubi.set(e.pointerId, { x: e.clientX, y: e.clientY, d: 0, t: jikoku(e) }); }
  function ugoita(e) { const y = yubi.get(e.pointerId); if (y) y.d = Math.max(y.d, Math.hypot(e.clientX - y.x, e.clientY - y.y)); }
  function hanasu(e, yameta) { const y = yubi.get(e.pointerId); if (!y) return; yubi.delete(e.pointerId); if (yameta || yubi.size || fusei || !o.ka()) { tap.kesu(); tapM.kesu(); return; } if ((e.pointerType === 'mouse' ? tapM : tap).hanasu(e.clientX, e.clientY, y.t, jikoku(e), y.d)) tataita(e.clientX, e.clientY); }
  /** 印を出し、いちばん近い立てる所へ降りる */
  function tataita(X, Y) { sora.tomeru(); const cc = ndc(X, Y), k = o.kyori(...cc), S = c.position.clone().set(...cc, .5).unproject(c).sub(c.position).normalize().multiplyScalar(k ?? 60).add(c.position); shirushi(S); if (k === null) return dame();
    const [x, z] = o.ikeru.chikai(S.x, S.z); if (Math.hypot(x - S.x, z - S.z) > TODOKU) return dame(); const y = o.world.floor(ground, x, z), L = miru.atsumeru(), hi = (a, b, m) => miru.hikari(a, b, m, L);
    o.oriru(x, z, hiraku(o.muki()[1], a => o.akiru(x, y, z, a, hi), a => hi([x, y + o.ME, z], [-Math.sin(a), 0, -Math.cos(a)], 12)?.t ?? 12)); }
  const dame = () => o.hint('ここには降りられません');
  function shirushi(S) { if (!rin) { const e = document.createElement('div'); e.id = 'sRin'; e.style.cssText = 'position:fixed;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #0008,inset 0 0 0 2px #0006;box-sizing:border-box;pointer-events:none;z-index:4;opacity:0'; document.body.append(e); rin = { e }; } rin.S = S; rin.t = 0; rinKaku(); }
  function rinKaku() { c.updateMatrixWorld(); const q = rin.S.clone().project(c), r = el.getBoundingClientRect(), k = rin.t / .7, s = rin.e.style; if (k >= 1 || q.z > 1) { s.opacity = 0; rin.S = null; return; } s.opacity = 1 - k * k; s.transform = `translate(${r.left + (q.x + 1) / 2 * r.width}px,${r.top + (1 - q.y) / 2 * r.height}px) scale(${1.4 - .6 * Math.min(1, k * 3)})`; }

  /** 毎コマ（t 秒）。説明を1回だけ出し、印を動かす（降り始めた後も出し切る） */
  function tick(t) { if (!oshieta && o.ka() && !document.getElementById('load')) { oshieta = true; o.hint(o.yubiKa() ? 'なぞると動く ／ 2本の指で近づく・回す ／ 行きたい所を2回たたくと降ります' : 'ドラッグで動く ／ 右ドラッグで回す ／ ホイールで近づく ／ 行きたい所をダブルクリックすると降ります'); } if (rin?.S) { rin.t += t; rinKaku(); } }

  addEventListener('pointerdown', e => { if (e.target === el) osu(e); }, true); addEventListener('pointermove', ugoita, true); addEventListener('pointerup', e => hanasu(e, false), true); addEventListener('pointercancel', e => hanasu(e, true), true);   // OrbitControls より前に動く
  let tE = -1e9; el.addEventListener('touchend', () => { tE = performance.now(); }, { passive: true }); el.addEventListener('touchstart', e => { if (performance.now() - tE < 400 || e.touches.length > 1) e.preventDefault(); }, { passive: false });   // iPhone の、2回たたく・つまむときのページの拡大を止める
  return { tick, kagiru: d => kagiru(d, c.position.y - ground(c.position.x, c.position.z)) }; }
