// 通行人の振る舞い（計算だけ。画面が無くても動く）。座標は main.js と同じ（単位m、x・z は地面）。向き yaw は 0 が +z、増えると +x の方へ回る（sanpo.js の yaw とは半回転ちがう：yaw = sanpo + π）
// 世界は { free(x,z) } があればよい（sanpo.js の makeWorld が返す物をそのまま渡せる）
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, chi = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
export const RH = .24, RU = .30;                                       // 人と利用者の半径
const ICHIDO = { tumeru: 1, watasu: 1, uketoru: 1 };                   // 1回だけの動き（よろめきも）
export class Machi {
  constructor(ugoki, world, seed = 1) { this.U = ugoki; this.w = world; this.P = []; this.mise = []; this.t = 0; this.s = seed; this.kiroku = { yorome: 0, karui: 0, max: 0 }; }
  rnd() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  /** o = { x, z, yaw, sin:身長/1.7, kata:'otona'|'ko'|'tosi'|'mise', aruki:動きの名前, hayasa:足の速さの倍率, iku:[x,z]（行き先）, ture:先頭の人, yoko:連れの横のずれ } */
  hito(o) {
    const p = Object.assign({ id: this.P.length, x: 0, z: 0, yaw: 0, sin: 1, kata: 'otona', aruki: 'aruku', hayasa: .93 + this.rnd() * .16, jotai: 'aruku', L: [], sx: 0, sz: 0, vx: 0, vz: 0, tw: 0, tv: 0, kubi: 0, kubiV: 0, miru: 0, mt: 0, hiya: 0, hiya2: 0, kt: this.rnd() * .15, my: 0, w: 1, tomaru: 0, ma: 0, ux: 0, uz: 0 }, o); p.my = p.yaw;
    const st = p.jotai === 'aruku'; p.L.push({ k: st ? p.aruki : p.taiki || 'matu', f: this.rnd() * this.U[st ? p.aruki : 'matu'].n * .99, w: 1, g: 1 }); this.P.push(p); return p; }
  fps(p, k) { const c = this.U[k]; return c.hz ? c.n * c.hz / 2 * p.hayasa : (c.n - (c.loop ? 0 : 1)) / c.sec * (c.loop ? p.hayasa : p.oto || 1); }
  /** 動きの混ぜ方の目標を決める。m = {名前:重さ}、T = 切り替えの秒 */
  kaeru(p, m, T = .3) { for (const l of p.L) l.g = m[l.k] ?? 0; for (const k in m) if (!p.L.some(l => l.k === k)) p.L.push({ k, f: this.hajime(p, k), w: 0, g: m[k] }); p.T = T; }
  hajime(p, k) { const c = this.U[k]; return c.hz ? c.n * (p.asi = (p.asi || 0) ^ 1 ? .285 : .785) : c.loop ? this.rnd() * c.n * .99 : 0; }   // 歩き出しは、両足がそろう瞬間のコマから
  nuku(p, k) { if (p.L.length > 1) p.L = p.L.filter(l => l.k !== k); if (p.L.some(l => l.k === k)) p.L = [{ k: 'matu', f: 0, w: 1, g: 1 }]; }      // 前に使った同じ動きの残りを外す
  sokudo(p) { const c = this.U[p.aruki]; return c.v * p.hayasa * p.sin; }
  iso(p) { const l = p.L.find(l => this.U[l.k].hz && l.w > .3); return l ? l.f / this.U[l.k].n : -1; }                                          // 歩きの位相
  soroi(p) { const h = this.iso(p); return h < 0 || (h > .17 && h < .36) || (h > .67 && h < .86); }                                       // 片足で立ち、もう一方が横を通る時（止まる・切り替えるのに良い時）
  _S(k, f, o) { const s = this.U[k].s, i = Math.min(f | 0, s.length - 2), a = s[i], b = s[i + 1], u = f - i; for (let j = 0; j < 4; j++) o[j] = a[j] + (b[j] - a[j]) * u; o[4] = a[4]; return o; }
  /** 動きを進め、支えの足が地面で止まるように体の位置を決める */
  susumu(p, dt, dyaw) {
    const q0 = [0, 0, 0, 0], q1 = [0, 0, 0, 0], A = [], B = []; let W = 0, W1 = 0, best = -1, foot = 0, owari = null; const d = dt / (p.T || .3);
    for (const l of p.L) { const c = this.U[l.k]; W += l.w; this._S(l.k, l.f, A); const w0 = l.w; l.w += clamp(l.g - l.w, -d, d); const planted = !(c.hz || !c.loop) || l.k === 'watasu' || l.k === 'uketoru'; if (!planted && w0 > best && l.w > .02) { best = w0; foot = A[4]; }
      let f = l.f + this.fps(p, l.k) * dt, z = 0, x = 0; if (c.loop) { if (f >= c.n) { f -= c.n; l.tobi = 1; } } else if (f >= c.n - 1) { f = c.n - 1; if (l.g > 0) owari = l.k; } this._S(l.k, f, B); if (l.tobi) { l.tobi = 0; const s = c.s, e = s[s.length - 1], h = s[0]; for (let j = 0; j < 4; j++) A[j] += h[j] - e[j]; }      // 1周して戻った分を消す
      l.f = f; for (let j = 0; j < 4; j++) { q0[j] += A[j] * w0; q1[j] += B[j] * l.w; } W1 += l.w; }
    const j = foot ? 2 : 0, h = p.sin, a = p.yaw, b = p.yaw + dyaw, x0 = q0[j] / W * h, z0 = q0[j + 1] / W * h, x1 = q1[j] / W1 * h, z1 = q1[j + 1] / W1 * h; for (const l of p.L) l.w /= W1; p.L = p.L.filter(l => l.w > .001 || l.g > 0);
    const nx = p.x + (Math.cos(a) * x0 + Math.sin(a) * z0) - (Math.cos(b) * x1 + Math.sin(b) * z1), nz = p.z + (-Math.sin(a) * x0 + Math.cos(a) * z0) - (-Math.sin(b) * x1 + Math.cos(b) * z1); p.ux = (nx - p.x) / dt; p.uz = (nz - p.z) / dt; p.x = nx; p.z = nz; p.yaw = b; p.foot = foot; return owari; }
  /** 進む向きを選ぶ：何通りかの向きを試し、ぶつかるまでの時間・曲がりの大きさで比べる */
  michi(p, gx, gz, v, U) {
    const y0 = Math.atan2(gx - p.x, gz - p.z), N = []; for (const o of this.P) if (o !== p) { const d = hyp(o.x - p.x, o.z - p.z); if (d < 5) { const nk = (o.ture || o) === (p.ture || p); N.push([o.x - p.x, o.z - p.z, o.ux, o.uz, nk ? .40 : RH * 2 + .10]); } }
    if (U && hyp(U.x - p.x, U.z - p.z) < 6) N.push([U.x - p.x, U.z - p.z, U.vx, U.vz, RU + RH + (p.kata === 'otona' ? .22 : .50)]);
    const naka = this.w.free(p.x, p.z); let bc = 1e9, by = null, bt = 9; for (const da of [0, .16, -.16, .34, -.34, .56, -.56, .85, -.85, 1.25, -1.25]) { const y = y0 + da, vx = Math.sin(y) * v, vz = Math.cos(y) * v; let c = Math.abs(da) * 1.15 + Math.abs(chi(y - p.yaw)) * .45 + (da < 0 ? .06 : 0), t0 = 9;      // 同じなら、日本の人混みに多い左よけ
      for (const [x, z, ox, oz, r] of N) { const rx = ox - vx, rz = oz - vz, B = x * rx + z * rz, C = x * x + z * z - r * r, A = rx * rx + rz * rz; let t = 9; if (C < 0) { t = B < 0 ? .05 : 9; } else if (B < 0) { const D = B * B - A * C; if (D > 0) t = (-B - Math.sqrt(D)) / A; } t0 = Math.min(t0, t); }
      if (naka) for (const l of [.45, .9, 1.5]) if (!this.w.free(p.x + Math.sin(y) * l, p.z + Math.cos(y) * l)) { t0 = Math.min(t0, l / Math.max(v, .3) * .8); break; }
      c += t0 < 3 ? 1.6 * (3 - t0) / (t0 + .35) : 0; if (c < bc) { bc = c; by = y; bt = t0; } }
    return [by, bt]; }
  aite(p, x, z) { return chi(Math.atan2(x - p.x, z - p.z) - p.yaw); }   // 相手のいる向き（体から見て）
  aki(p, d) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = (c * d[0] + s * d[1]) * p.sin, z = (-s * d[0] + c * d[1]) * p.sin; for (const t of [.5, 1, 1.25]) { const X = p.x + x * t, Z = p.z + z * t; if (!this.w.free(X, Z)) return false; for (const o of this.P) if (o !== p && hyp(o.x - X, o.z - Z) < RH * 2 - .04) return false; } return true; }
  oseru(p, px, pz, oki) { // 押された向き (px,pz) で動きを選ぶ。行き先がふさがっていれば小さくする
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), lx = c * px - s * pz, lz = s * px + c * pz, left = !p.foot, U = this.U; let k = Math.abs(lz) > Math.abs(lx) * .9 ? (lz > 0 ? 'mae' : 'usiro') : 'yoko';
    for (let n = oki; n > 0; n--) { const m = k + n + (k === 'yoko' ? (lx > 0 ? '' : 'k') : left ? '' : 'k'); if (this.aki(p, U[m].d) && !p.L.some(l => l.k === m && l.w > .02)) return m; } return null; }
  /** 利用者 U = { x, z, vx, vz }。当たったら、押し戻した利用者の位置を返す */
  atari(U) { let x = U.x, z = U.z; for (const p of this.P) { let dx = p.x - x, dz = p.z - z, d = hyp(dx, dz) || 1e-3; const R = RU + RH; if (d > R) continue; dx /= d; dz /= d; const imp = (U.vx - p.ux) * dx + (U.vz - p.uz) * dz, sp = hyp(U.vx, U.vz), side = this.aite(p, x, z);
      if (p.jotai === 'yorome' || p.hiya > 0) { if (p.jotai === 'yorome' && imp > .3 && !(p.hiya2 > 0)) { this.bane(p, dx, dz, .5, side); p.hiya2 = .4; } }                                          // よろめきの途中：やり直さず、傾きだけ足す
      else if (imp > .12) { let k = null; const n = imp > 2.3 ? 2 : imp > .75 ? 1 : 0; if (n && p.kata === 'otona') k = this.oseru(p, dx * .7 + U.vx / (sp + .01) * .3, dz * .7 + U.vz / (sp + .01) * .3, n);
        this.bane(p, dx, dz, k ? .45 + .35 * n : clamp(imp, .35, 1.1), side); p.miru = k ? 0 : 1.5; p.hiya = k ? 0 : .9;
        if (k) { if (p.jotai !== 'mitu') p.moto = p.jotai; p.jotai = 'yorome'; p.dou = k; p.machi = this.soroi(p) ? 0 : .30; p.oto = .94 + this.rnd() * .14; this.kiroku.yorome++; } else this.kiroku.karui++; }
      const o = R - d; x -= dx * o; z -= dz * o; } return [x, z]; }
  bane(p, dx, dz, a, side) { p.vx = clamp(p.vx + dx * a * 2.3, -3, 3); p.vz = clamp(p.vz + dz * a * 2.3, -3, 3); p.tv = clamp(p.tv + (Math.abs(side) > 1.9 ? (side > 0 ? 1 : -1) : -Math.sign(side || 1)) * a * 5, -6, 6); }   // 傾きと、肩のひねりに勢いを与える
  tick(dt, U) { dt = Math.min(dt, .05); this.t += dt; for (const m of this.mise) this.uru(m, dt); for (const p of this.P) this.one(p, dt, U); }
  one(p, dt, U) {
    let mk = 0, ds = 1e9, uv = 0; p.hiya -= dt; p.hiya2 -= dt; p.miru -= dt; p.kt -= dt; p.mt -= dt; if (U) { ds = hyp(U.x - p.x, U.z - p.z); uv = ((p.x - U.x) * (U.vx - p.ux) + (p.z - U.z) * (U.vz - p.uz)) / ds; }
    const a = U ? this.aite(p, U.x, U.z) : 0; let hine = 0, w = 1, dy = 0;
    if (U && p.miru < 0 && ds < 2.4 && uv > .25 && Math.abs(a) < 1.9 && p.kizuku !== 1) { p.miru = .7 + this.rnd() * .6; p.kizuku = 1; } if (ds > 3.2) p.kizuku = 0;                                                    // 近づく利用者に、ちらっと気づく
    if (U && ds < 1.05 && uv > .2 && p.jotai !== 'yorome') hine = (a > 0 ? -1 : 1) * .50 * clamp((1.05 - ds) / .4, 0, 1);                                                                          // すれ違うとき、体をひねる
    const go = (gx, gz, v = 1) => { if (p.kt < 0) { p.kt = .12 + this.rnd() * .06; const V = this.sokudo(p) * v, [y, t] = this.michi(p, gx, gz, V, U); p.my = y; const d0 = (p.mae || 9); p.w0 = t < .55 ? 0 : t < 1.3 ? .62 * v : v; } w = p.w0 ?? v; if (p.kata !== 'otona' && ds < 1.25 && uv > .5) w = 0; dy = clamp(chi(p.my - p.yaw) * 3.2, -1.9, 1.9) * dt * (.25 + .75 * Math.min(1, w + .3)); };
    const aruke = (w, T = .32) => { if (w > .05) { w = clamp(w, .45, 1); if (p.tomaru) p.tomaru = 0; this.kaeru(p, w > .97 ? { [p.aruki]: 1 } : { [p.aruki]: w, matu: 1 - w }, T); } else tomare('matu'); };
    const tomare = k => { if (this.iso(p) < 0 || this.soroi(p) || p.L.find(l => l.k === k)?.g === 1) { this.kaeru(p, { [k]: 1 }, .38); p.tomaru = 1; } };
    if (p.jotai === 'yorome') { if (p.machi !== null) { p.machi -= dt; if (p.machi <= 0 || this.soroi(p)) { p.machi = null; this.nuku(p, p.dou); this.kaeru(p, { [p.dou]: 1 }, .24); } } }
    else if (p.jotai === 'mitu') { tomare('matu'); if (p.mt < 0) { p.jotai = p.moto === 'narabi' || p.moto === 'tume' ? 'modoru' : p.moto === 'kau' ? 'narabi' : p.moto || 'aruku'; p.hiya = .8; } }
    else if (p.jotai === 'aruku') { let g = p.iku, v = 1; if (p.ture) { const l = p.ture, s = Math.sin(l.yaw), c = Math.cos(l.yaw), ex = l.x + c * p.yoko - s * p.ato - p.x, ez = l.z - s * p.yoko - c * p.ato - p.z, f = ex * s + ez * c, r = ex * c - ez * s; if (l.jotai !== 'aruku' && hyp(ex, ez) < .35) v = 0; else if (hyp(ex, ez) > 2.5) g = [p.x + ex, p.z + ez]; else { v = clamp((l.w ?? 1) * this.sokudo(l) / this.sokudo(p) + f * .55, .45, 1); g = [p.x + s * 2.2 + c * clamp(r, -1, 1) * 1.1, p.z + c * 2.2 - s * clamp(r, -1, 1) * 1.1]; } p.hayasa += (clamp(l.hayasa * this.sokudo(l) / l.hayasa * p.hayasa / this.sokudo(p) * (1 + f * .12), .8, 1.25) - p.hayasa) * dt; if (p.miru < -2 && this.rnd() < dt * .15) { p.miru = 1.2; p.hanasu = l; } }
      if (v === 0) { aruke(0); } else if (g) { go(g[0], g[1], v); aruke(w); if (!p.ture && hyp(g[0] - p.x, g[1] - p.z) < 1) this.tuita?.(p); } else aruke(0); p.w = w; }
    else if (p.jotai === 'narabu' || p.jotai === 'modoru') { const m = p.m, [sx, sz] = this.basyo(m, p.ban), d = hyp(sx - p.x, sz - p.z), al = Math.atan2(-m.dx, -m.dz), dl = chi(al - p.yaw); if (d > (p.jotai === 'modoru' ? .22 : p.tk > .8 ? .32 : .16) && !p.tuki) { const e = p.jotai === 'narabu' ? Math.min(1.6, d * .8) : 0; if (d > .9) { go(sx + m.dx * e, sz + m.dz * e); } else { w = .5; dy = clamp(chi(Math.atan2(sx - p.x, sz - p.z) - p.yaw) * 3.5, -2.2, 2.2) * dt; if (Math.abs(chi(Math.atan2(sx - p.x, sz - p.z) - p.yaw)) > 1.6 && p.jotai === 'narabu' && d < .4) p.tuki = 1; } p.tk = (p.tk || 0) + (d < .6 ? dt : 0); if (p.tk > 3) p.tuki = 1; aruke(w); } else if (Math.abs(dl) > .22) { p.tuki = 1; dy = clamp(dl * 3, -1.7, 1.7) * dt; aruke(.45, .25); } else { p.tuki = 0; p.tk = 0; p.jotai = 'narabi'; p.mt = this.rnd(); } }      // 列の後ろへ回り込み、前を向く
    else if (p.jotai === 'narabi') { const m = p.m, [sx, sz] = this.basyo(m, p.ban), f = (sx - p.x) * Math.sin(p.yaw) + (sz - p.z) * Math.cos(p.yaw); dy = clamp(chi(Math.atan2(-m.dx, -m.dz) - p.yaw), -.15, .15) * dt * .5; const mae = this.P.find(o => o.m === m && o.ban === p.ban - 1), g = mae ? hyp(mae.x - p.x, mae.z - p.z) : 9; if (f > .30 && g > .85) { p.tm = (p.tm ?? .25 + this.rnd() * .8) - dt; if (p.tm < 0) { p.tm = undefined; p.jotai = 'tume'; p.oto = .9 + this.rnd() * .25; const q = clamp(f / (.6 * p.sin), .5, 1); this.nuku(p, 'tumeru'); this.kaeru(p, { tumeru: q, ...(q < 1 ? { matu: 1 - q } : {}) }, .2); } } else { if (p.mt < 0) { p.mt = 6 + this.rnd() * 12; p.taiki = this.rnd() < .45 ? 'sumaho' : 'matu'; } tomare(p.ban === 0 ? 'matu' : p.taiki || 'matu'); }
      if (p.kata !== 'otona' && ds < .85 && uv > .5 && p.hiya < 0) { const k = this.oseru(p, (p.x - U.x) / ds, (p.z - U.z) / ds, 1); if (k) { p.moto = 'narabi'; p.jotai = 'yorome'; p.dou = k; p.machi = 0; p.oto = .85; } } }                                                    // 子ども・年配の人は、当たる前に1歩よける
    else if (p.jotai === 'tatu' && !p.L.some(l => l.k === 'watasu' && l.g)) tomare(p.taiki || 'matu');
    const e = this.susumu(p, dt, dy); if (e) { if (p.jotai === 'yorome' && e === p.dou) { p.jotai = 'mitu'; p.mt = .9 + this.rnd() * .9; p.miru = p.mt + .5; p.hanasu = null; this.kaeru(p, { matu: 1 }, .35); } else if (p.jotai === 'tume' && e === 'tumeru') { p.jotai = 'narabi'; this.kaeru(p, { matu: 1 }, .3); } else if (e === 'uketoru' || e === 'watasu') { this.kaeru(p, { matu: 1 }, .35); p.sunda = 1; } }
    if (p.jotai === 'yorome' && p.machi === null && p.L.find(l => l.k === p.dou)?.f > this.U[p.dou].n * .55) p.miru = Math.max(p.miru, .3);
    if (p.jotai !== 'yorome') for (const o of this.P) if (o !== p) { const x = p.x - o.x, z = p.z - o.z, d = x * x + z * z; if (d < .16 && d > 1e-6) { const q = Math.sqrt(d), v = Math.min(.25, (.40 - q) * 2.5) * dt; if (this.w.free(p.x + x / q * v, p.z + z / q * v)) { p.x += x / q * v; p.z += z / q * v; } } }      // 重なったら、ゆっくり離れる（毎秒25cmまで）
    // 傾き・ひねり・首：軽いばね
    const K = 62, C = 9.5; p.vx += (-K * p.sx - C * p.vx) * dt; p.vz += (-K * p.sz - C * p.vz) * dt; p.sx += p.vx * dt; p.sz += p.vz * dt; p.tv += ((hine - p.tw) * 55 - 10 * p.tv) * dt; p.tw += p.tv * dt;
    const T = p.miru > 0 && (p.hanasu || U) ? (p.hanasu ? this.aite(p, p.hanasu.x, p.hanasu.z) : a) : 0; if (p.miru < 0) p.hanasu = null; if (p.miru > 0 && Math.abs(T) < 2.5) mk = clamp(T, -1.25, 1.25); p.kubiV += ((mk - p.kubi) * 60 - 14 * p.kubiV) * dt; p.kubi += p.kubiV * dt; p.ds = ds; }
  // ---------- 店と列 ----------
  basyo(m, i) { return [m.x + m.dx * (.62 + i * .74), m.z + m.dz * (.62 + i * .74)]; }
  mise_(o) { const m = Object.assign({ retu: [], t: 0 }, o); this.mise.push(m); return m; }
  narabe(m, p) { p.m = m; p.ban = m.retu.length; m.retu.push(p); p.jotai = 'narabu'; p.ture = null; p.tuki = 0; p.tk = 0; }
  uru(m, dt) { const R = m.retu, D = i => { const [x, z] = this.basyo(m, i); return R[i].jotai === 'narabu' ? hyp(R[i].x - x, R[i].z - z) : 0; }; for (let i = 0; i + 1 < R.length; i++) if (D(i) > 1.5 + D(i + 1) && R[i + 1].jotai !== 'yorome') { [R[i], R[i + 1]] = [R[i + 1], R[i]]; R[i].ban = i; R[i + 1].ban = i + 1; }      // まだ遠い人より、先に着いた人を前にする
    const p = m.retu[0], k = m.ten; m.t -= dt; if (m.kau) { const q = m.kau; if (q.sunda) { q.sunda = 0; k.sunda = 0; m.kau = null; m.retu.shift(); m.retu.forEach((r, i) => r.ban = i); q.m = null; q.motu = 1; if (q.fukuro && !this.U.nashi) q.sugata |= q.fukuro; q.jotai = 'aruku'; q.kt = 0; this.owatta?.(q, m); m.t = .8 + this.rnd() * 1.5; } else if (q.jotai !== 'kau') { m.kau = null; m.t = 1.5; q.sunda = 0; } }
    else if (p && p.jotai === 'narabi' && m.t < 0 && !(k && k.L.some(l => l.k === 'watasu')) && !p.L.some(l => l.k === 'uketoru') && hyp(p.x - this.basyo(m, 0)[0], p.z - this.basyo(m, 0)[1]) < .42) { m.kau = p; p.jotai = 'kau'; p.sunda = 0; for (const [q, c] of [[p, 'uketoru'], [k, 'watasu']]) if (q) { q.oto = 1; this.nuku(q, c); this.kaeru(q, { [c]: 1 }, .3); } } }
}
