// 空中の視点の新しい操作（試作。?sora2=1 のときだけ sanpo.js が読み込む）。空中＝街を見渡して行き先を選ぶ、歩く＝その場を味わう、と役目を分ける。
// 指（v121。地図アプリと同じ）：1本でなぞる＝高さはそのままで動く ／ 2本をそろえてなぞる＝その場で見回す（歩く時と同じ soraMiru） ／ 2本をひねる＝向きが変わる ／ 2本でつまむ・広げる＝高さ ／ 2回たたく＝降りる。マウス：左＝動く、右＝見回す、ホイール＝高さ、ダブルクリック＝降りる
// ?v121=old で前の割り当て（1本＝見回す、2本＝動く。マウスも左右が逆）。計算は同じ物を使う
// 滑って止まる動き・画面の上の長さを街の長さに直す計算は、three.js の OrbitControls の物を使う（指の受け取りだけ止めてある）
// 向き yaw・上下 pitch は sanpo.js と同じ（0 が -z 向き、増えると左へ回る。pitch は下向きが負）。位置は [x,y,z]

// ---------- 計算だけの部分（試験は tools/sanpo_sora2.mjs） ----------
const DO = Math.PI / 180, seigen = (a, lo, hi) => Math.min(hi, Math.max(lo, a)), nagasa = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), kakudo = a => Math.atan2(Math.sin(a), Math.cos(a));
export const TAKASA = { min: 3, max: 13 };   // 足元の地面からの高さ(m)の範囲。max がズームアウトの上限（15m だと店の裏の箱形の屋根と、奥の何も無い地面が広く見えたので下げた。「視点に戻る」で上がる高さ 12.6m より低くはしない）
export const MIAGE = 1.2;   // 見上げる・見下ろす角度の限り（ラジアン。約69度）。歩く時と同じ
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

/** 2本の指が、そろって動いた（'yoko'）か、つまむ・広げる（'taka'）か。aida=指の間の長さの変わり、naka=2本の真ん中の動き（画素）。8画素までは決めない（null） */
export const dochira = (aida, naka, hineri = 0) => { const a = Math.abs(aida); return Math.max(a, naka, hineri) < 8 ? null : hineri > a && hineri > naka * 2.4 ? 'hineru' : a > naka ? 'taka' : 'yoko'; };   // hineri=ひねり（指の間の長さ×回った角度。画素）。1本を置いたまま片方だけ動かしたときは、ひねりにしない
/** v122：2本指の見分け。m=今の答え（まだなら null）。片方の指が先に動き出すと「間が変わった」と見えるので、はっきりしない間は32画素まで待つ。決めた後も、48画素ごとに見直して違っていれば替える */
export function wakeru(m, aida, naka, hineri) { const a = Math.abs(aida), A = Math.max(a, naka, hineri); if (A < (m ? 48 : 8)) return m; const k = m && m !== 'taka' ? 1.6 : 1;
  if (hineri > a * k && hineri > naka * 2.4 * k) return 'hineru'; if (a > naka * (m === 'taka' ? 1.2 : 3)) return 'taka'; if (naka >= a * (m === 'taka' ? .8 : 1)) return 'yoko'; return m ?? (A < 32 ? null : a > naka * 1.5 ? 'taka' : 'yoko'); }
/** 高さ h を bai 倍にする。上限・下限の手前2mからは少しずつ効かなくし、範囲から出さない */
export function takasaKae(h, bai) { const d = h * (bai - 1), n = Math.max(0, d > 0 ? TAKASA.max - h : h - TAKASA.min); return seigen(h + d * Math.min(1, Math.max(.08, n / 2)), TAKASA.min, TAKASA.max); }
/** ばねのように、なめらかに動き出してなめらかに止まる。a=今、b=行き先、v=今の速さ、s=かかる時間の目安(秒)、t=進める秒数。[次の位置, 次の速さ] */
export function bane(a, b, v, s, t) { const w = 2 / s, x = w * t, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = a - b, u = (v + w * d) * t, y = b + (d + u) * e; return (b > a) === (y > b) ? [b, 0] : [y, (v - w * u) * e]; }

// ---------- 画面とつなぐ部分 ----------
const MAWARI = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.8, .8], [.8, -.8], [-.8, .8], [-.8, -.8]];
/** o は sanpo.js から渡される道具：app, sora=soraSousa の返り値, ground, world, ikeru, miru, kyori(cx,cy)=画面のそこに見えている所までの距離, akiru, ME, muki()=[pitch,yaw], mawaru(dx,dy,下の限り,上の限り,速さ)=その場で首を振る, ka()=空中で操作してよいか, hint(字), oriru(x,z,yaw)=そこへ降りて歩く, yubiKa()=指の機械か */
export function tsunagu(o) { const V121 = new URLSearchParams(location.search).get('v121') !== 'old'; const { app, sora, ground, miru } = o, c = app.camera, C = app.controls, el = C.domElement, yubi = new Map(), tap = makeTataku(), tapM = makeTataku(.45); let oshieta = false, fusei = false, rin = null;   // yubi=いま触れている指（マウスはボタン b つき）、fusei=この触り方では「たたく」にしない（2本指になった等）、rin=たたいた印
  let futari = null, saki = null, v = 0, osoi = false;   // futari=2本指の動きの始め { d0,x0,y0, m=dochira の答え }、saki=めざす高さ（足元の地面から。null なら高さに触らない）、v=上下の速さ、osoi=範囲の外から、ゆっくり入っている途中
  Object.assign(C, { enableDamping: true, enableZoom: false, maxDistance: 400, maxPolarAngle: Math.PI, touches: { ONE: null, TWO: null }, mouseButtons: { LEFT: null, MIDDLE: null, RIGHT: null } });
  const ndc = (x, y) => { const r = el.getBoundingClientRect(); return [(x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2]; };
  const tomeru = sora.tomeru; sora.tomeru = () => { tomeru(); saki = null; v = 0; futari = null; };   // sanpo.js が視点を変えるときに呼ぶ。高さの行き先も忘れる

  /** カメラが p から q へ動くとき、建物と地面で止めた位置 */
  const naka = (x, y, z) => MAWARI.some(([a, b]) => miru.kabe(x + a, y - .3, z + b));   // よける地図は1mごとで建物の角が欠けているので、ななめも見る
  function tomaru(p, q) { let r = q; const L = nagasa(p, q), naka0 = naka(...p), min = seigen(p[1] - ground(p[0], p[2]), .7, 1.5); if (miru.dekita() && !naka0) r = susumeru(p, q, naka);
    else if (!(naka0 && q[1] > p[1] + 1e-6)) { const d = q.map((a, i) => (a - p[i]) / L), t = miru.hikari(p, d, L + .8)?.t; if (t !== undefined) { const k = Math.max(0, t - .8); r = p.map((a, i) => a + d[i] * k); } }   // よける地図ができる前と、軒の下にいるときは、線を飛ばして確かめる。軒の下から離れる（上がる）ときは通す
    return [r[0], Math.max(r[1], ground(r[0], r[2]) + min), r[2]]; }
  /** 注視点を、向きを変えずに地面より上へ置き直す（もぐったままだと main.js の chijou が視線を上げてしまう） */
  function naosu() { const p = c.position, g = C.target; for (let R = p.distanceTo(g); R > 1.6 && g.y < ground(g.x, g.z) - .9; R *= .95) g.sub(p).multiplyScalar(.95).add(p); }
  // 止めた分だけ、カメラと注視点を同じだけ戻す（向きは変わらない）
  const mae = C.update; C.update = function (...a) { if (!C.enabled) return mae.apply(this, a); const p = c.position, g = C.target, p0 = p.toArray(), r = mae.apply(this, a), q = p.toArray(); if (nagasa(p0, q) < 1e-6) return r; hajime(p0); const s = tomaru(p0, q); p.set(...s); g.set(g.x + s[0] - q[0], g.y + s[1] - q[1], g.z + s[2] - q[2]); naosu(); return r; };

  // ---- 動く ----
  let tsukami = null;   // つかんだ所 { D:そこまでの距離, H:カメラからどれだけ低いか。空や水平に近い所なら null }
  const hou = (x, y) => c.position.clone().set(...ndc(x, y), .5).unproject(c).sub(c.position).normalize();
  function tsukamu(x, y) { c.updateMatrixWorld(); sora.chushin(...ndc(x, y)); const D = kagiru(o.kyori(...ndc(x, y)), c.position.y - ground(c.position.x, c.position.z)), d = hou(x, y); tsukami = { D, H: d.y < -.1 ? -d.y * D : null }; }
  /** 指が (x0,y0) から (x1,y1) へ動いた分だけ、つかんだ所が指の下に来るように、水平に動かす。空をつかんだときは OrbitControls の計算 */
  function hipparu(x0, y0, x1, y1) { const { D, H } = tsukami; if (H === null) return C._pan(x1 - x0, y1 - y0); c.updateMatrixWorld(); const P = (x, y) => { const d = hou(x, y); return d.multiplyScalar(d.y < 0 ? Math.min(H / -d.y, 2 * D) : 2 * D); }, a = P(x0, y0).sub(P(x1, y1)); C._panOffset.x += a.x; C._panOffset.z += a.z; }

  // ---- 高さ ----
  /** 足元の地面の高さ。まわり3mをならし、段や池の縁で急に上下しないようにする */
  const ashi = (x, z) => MAWARI.reduce((s, [a, b]) => s + ground(x + a * 3, z + b * 3), 0) / MAWARI.length;
  /** 2m以内の屋根のうち、カメラより1m上までに収まる物の、いちばん高い所。それより高い建物は壁として横で止める */
  function yane(x, y, z) { let m = -Infinity; for (const [a, b] of MAWARI) { const X = x + a * 2, Z = z + b * 2; if (!miru.kabe(X, y - 1.5, Z) || miru.kabe(X, y + 1, Z)) continue; let lo = y - 1.5, hi = y + 1; for (let i = 0; i < 7; i++) { const k = (lo + hi) / 2; if (miru.kabe(X, k, Z)) lo = k; else hi = k; } m = Math.max(m, hi); } return m; }
  /** 動く・高さを変える操作の始め。今の高さを保つ。範囲の外にいたら、ゆっくり範囲へ入れる */
  function hajime(p = c.position.toArray()) { if (saki !== null) return; const h = p[1] - ashi(p[0], p[2]); saki = seigen(h, TAKASA.min, TAKASA.max); osoi = Math.abs(h - saki) > .3; v = 0; }
  const kaeru = bai => { hajime(); saki = takasaKae(saki, bai); };
  function takasa(t) { if (saki === null) return; const p = c.position, g = C.target, G = ashi(p.x, p.z), Y = Math.max(G + saki, Math.min(yane(p.x, p.y, p.z) + 1.2, Math.max(G + TAKASA.max, p.y))), d = Y - p.y; if (Math.abs(d) < .004 && Math.abs(v) < .05) { v = 0; osoi = false; return; }
    const [y, w] = bane(p.y, Y, v, osoi ? .7 : .12, t), s = tomaru(p.toArray(), [p.x, y, p.z]); v = Math.abs(s[1] - y) < 1e-6 ? w : 0; g.y += s[1] - p.y; p.y = s[1]; naosu(); }

  // ---- 2回たたいて降りる ----
  const jikoku = e => (e.timeStamp || performance.now()) / 1000;
  function osu(e) { if (!o.ka()) { yubi.clear(); return; } if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return; if (e.isPrimary && yubi.size) for (const [i, q] of yubi) if (e.pointerType !== 'touch' || jikoku(e) - q.T > 1.5) yubi.delete(i);   // v120：離し忘れの指だけ消す。前は全部消したので、2本のうち1本を置き直すと1本指と数えて見回すだけになることがあった
    futari = null;
    if (yubi.size) { fusei = true; if (V121) C._panOffset.set(0, 0, 0); } else { fusei = e.button === 2; tomeru(); if (osoi) { saki = null; v = 0; osoi = false; } } if (!yubi.size && (e.button === 2) !== V121) tsukamu(e.clientX, e.clientY);
    yubi.set(e.pointerId, { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, d: 0, t: jikoku(e), T: jikoku(e), b: e.button, asobi: V121 && e.pointerType === 'touch' && !yubi.size ? 6 : 0 }); }   // x,y=当てた所、X,Y=今の所、asobi=この画素数を動くまでは見回さない
  const nazoru = (dx, dy, v) => { const h = o.muki()[0]; o.mawaru(dx, dy, Math.min(-MIAGE, h), Math.max(MIAGE, h), v); };
  function ugoita(e) { const y = yubi.get(e.pointerId); if (!y) return; if (!o.ka()) { yubi.clear(); return; } y.T = jikoku(e); y.d = Math.max(y.d, Math.hypot(e.clientX - y.x, e.clientY - y.y)); const dx = e.clientX - y.X, dy = e.clientY - y.Y;
    if (yubi.size === 1) { if (y.asobi && Math.hypot(dx, dy) < y.asobi) return; if (y.asobi) { y.asobi = 0; if (V121) tsukamu(e.clientX, e.clientY); } else if ((y.b === 2) !== V121) hipparu(y.X, y.Y, e.clientX, e.clientY); else nazoru(dx, dy, e.pointerType === 'mouse' ? -1.1 : 1.5); y.X = e.clientX; y.Y = e.clientY; return; }
    const F = [...yubi.values()].slice(0, 2), hakaru = () => [Math.hypot(F[0].X - F[1].X, F[0].Y - F[1].Y), (F[0].X + F[1].X) / 2, (F[0].Y + F[1].Y) / 2, Math.atan2(F[1].Y - F[0].Y, F[1].X - F[0].X)], [d0, x0, y0, k0] = hakaru(); y.X = e.clientX; y.Y = e.clientY; if (!F.includes(y)) return; const [d1, x1, y1, k1] = hakaru();
    futari ??= { d0, x0, y0, k0, m: null }; if (futari.m === 'yoko') V121 ? nazoru(x1 - x0, y1 - y0, 1.5) : hipparu(x0, y0, x1, y1); else if (futari.m === 'hineru') nazoru(-kakudo(k1 - k0) * innerHeight / (c.fov * DO), 0, 1); else if (futari.m === 'taka') kaeru((Math.max(40, d0) / Math.max(40, d1)) ** 1.3);   // 始めの動きで決め、指を足す・離すまで変えない
    else if (!V121 && (futari.m = dochira(d1 - futari.d0, Math.hypot(x1 - futari.x0, y1 - futari.y0)))) { if (futari.m === 'yoko') tsukamu(x1, y1); }
    if (V121) { const f = futari, A = [d1 - f.d0, Math.hypot(x1 - f.x0, y1 - f.y0), Math.abs(kakudo(k1 - f.k0)) * d1], mae = f.m; f.m = wakeru(mae, ...A); if (f.m !== mae || mae && Math.max(Math.abs(A[0]), A[1], A[2]) >= 48) Object.assign(f, { d0: d1, x0: x1, y0: y1, k0: k1 }); } }
  function hanasu(e, yameta) { const y = yubi.get(e.pointerId); if (!y) return; yubi.delete(e.pointerId); futari = null; for (const q of yubi.values()) q.asobi = 12;   // 2本をほぼ同時に離すとき、残った1本のわずかな動きで見回さない
    if (yameta || yubi.size || fusei || !o.ka()) { tap.kesu(); tapM.kesu(); return; } if ((e.pointerType === 'mouse' ? tapM : tap).hanasu(e.clientX, e.clientY, y.t, jikoku(e), y.d)) tataita(e.clientX, e.clientY); }
  /** 印を出し、いちばん近い立てる所へ降りる */
  function tataita(X, Y) { sora.tomeru(); const cc = ndc(X, Y), k = o.kyori(...cc), S = c.position.clone().set(...cc, .5).unproject(c).sub(c.position).normalize().multiplyScalar(k ?? 60).add(c.position); shirushi(S); if (k === null) return dame();
    const [x, z] = o.ikeru.chikai(S.x, S.z); if (Math.hypot(x - S.x, z - S.z) > TODOKU) return dame(); const y = o.world.floor(ground, x, z), L = miru.atsumeru(), hi = (a, b, m) => miru.hikari(a, b, m, L);
    o.oriru(x, z, hiraku(o.muki()[1], a => o.akiru(x, y, z, a, hi), a => hi([x, y + o.ME, z], [-Math.sin(a), 0, -Math.cos(a)], 12)?.t ?? 12)); }
  const dame = () => o.hint('ここには降りられません');
  function shirushi(S) { if (!rin) { const e = document.createElement('div'); e.id = 'sRin'; e.style.cssText = 'position:fixed;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #0008,inset 0 0 0 2px #0006;box-sizing:border-box;pointer-events:none;z-index:4;opacity:0'; document.body.append(e); rin = { e }; } rin.S = S; rin.t = 0; rinKaku(); }
  function rinKaku() { c.updateMatrixWorld(); const q = rin.S.clone().project(c), r = el.getBoundingClientRect(), k = rin.t / .7, s = rin.e.style; if (k >= 1 || q.z > 1) { s.opacity = 0; rin.S = null; return; } s.opacity = 1 - k * k; s.transform = `translate(${r.left + (q.x + 1) / 2 * r.width}px,${r.top + (1 - q.y) / 2 * r.height}px) scale(${1.4 - .6 * Math.min(1, k * 3)})`; }

  /** 毎コマ（t 秒）。説明を1回だけ出し、印を動かす（降り始めた後も出し切る） */
  function tick(t) { if (o.ka()) { C.dampingFactor = 1 - Math.exp(-t * 12); if (C._panOffset.length() < .02) C._panOffset.set(0, 0, 0); takasa(t); }   // 滑る長さをコマ数によらず同じにし、最後の2cmは切って早く止める（止まって0.5秒で main.js が細かく描く）
    if (!oshieta && o.ka() && !document.getElementById('load')) { oshieta = true; o.hint(V121 ? o.yubiKa() ? '1本指でなぞると動く ／ 2本指でなぞると見回す ／ 2本指でつまむと上がり、広げると下りる ／ 行きたい所を2回たたくと、そこへ降りる' : 'ドラッグで動く ／ 右ドラッグで見回す ／ ホイールで高さが変わる ／ 行きたい所をダブルクリックすると、そこへ降りる' : o.yubiKa() ? '1本指で見回す ／ 2本指でなぞると動く ／ 2本指でつまむと上がり、広げると下りる ／ 行きたい所を2回たたくと、そこへ降りる' : 'ドラッグで見回す ／ 右ドラッグで動く ／ ホイールで高さが変わる ／ 行きたい所をダブルクリックすると、そこへ降りる'); } if (rin?.S) { rin.t += t; rinKaku(); } }

  addEventListener('pointerdown', e => { if (e.target === el || e.pointerType === 'touch' && yubi.size === 1 && !yubi.has(e.pointerId)) osu(e); }, true); addEventListener('pointermove', ugoita, true); el.addEventListener('wheel', e => { if (!o.ka()) return; e.preventDefault(); kaeru(Math.exp(seigen(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -200, 200) * .0015)); }, { passive: false });
  addEventListener('pointerup', e => hanasu(e, false), true); addEventListener('pointercancel', e => hanasu(e, true), true);   // OrbitControls より前に動く
  let tE = -1e9; el.addEventListener('touchend', () => { tE = performance.now(); }, { passive: true }); el.addEventListener('touchstart', e => { if (performance.now() - tE < 400 || e.touches.length > 1) e.preventDefault(); }, { passive: false });   // iPhone の、2回たたく・つまむときのページの拡大を止める
  return { tick, kagiru: d => kagiru(d, c.position.y - ground(c.position.x, c.position.z)) }; }
