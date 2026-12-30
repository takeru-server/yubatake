// 鬼ごっこの決まりと、部屋の中のやり取り（画面が無くても動く。試験は tools/oni_test.mjs）。湯畑のページは読まない
// 全員が自分の位置を約0.1秒ごとに送り、進行役（一番先に入った人）だけが、鬼・残り時間・タッチを決めて送る。進行役が抜けたら次の人が続きを引き継ぐ
export const KIMARI = { nige: 6, jikan: 180, todoku: 1.35, takasa: 1.2, yasumi: 3, owari: 30, kieru: 6, nin: 8, haya: 1.15 };   // 逃げる時間(秒)、1回の長さ、タッチの届く距離(m)、高さの差、交代してからタッチできない時間、結果を出す時間、返事が無い人を消すまで、人数の上限、鬼の速さの倍率
export const BASHO = [[.6, -42], [.6, 36.6], [-10.3, 6], [14, -20], [-12, -17], [-8, 38], [8, -60], [-20, 14]];   // 始まりの場所 x,z（0番が鬼。立てない所なら、近くの立てる所へ寄せられる）
const num = Number.isFinite, moji = (s, n) => [...(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, n).join('');
export const namae = s => moji(s, 10) || 'ななし';
// 点数：逃げた時間1秒で1点、タッチすると+10点、されると-10点（わざと捕まって点を稼げないように、同じだけ引く）、時間が来た時に鬼でなければ+30点。0点より下にはしない
export const TEN = { sawaru: 10, nige: 30 };
export const tensu = r => Math.max(0, Math.floor(r.s) + (r.a - r.b) * TEN.sawaru + (r.k ? TEN.nige : 0));
/** 点の高い順。同じ点なら同じ順位 */
export const juni = ten => { const L = Object.entries(ten).map(([id, r]) => ({ id, ...r, ten: tensu(r) })).sort((a, b) => b.ten - a.ten || (a.id < b.id ? -1 : 1)); return L.map(r => ({ ...r, i: 1 + L.filter(q => q.ten > r.ten).length })); };
const kiroku = o => { const R = {}; if (o && typeof o === 'object') for (const [id, r] of Object.entries(o).slice(0, KIMARI.nin * 2)) if (id.length <= 40 && r && [r.s, r.a, r.b].every(v => num(v) && v >= 0 && v < 1e4)) R[id] = { na: namae(r.na), s: r.s, a: r.a, b: r.b, k: !!r.k }; return R; };
const HAJIME = () => ({ f: 'matsu', oni: null, t: 0, y: 0, n: 0, ban: [], ten: {} });   // f=段階（matsu 待つ／nige 逃げる／oni 追いかける／owari 結果）、t=残り秒、y=タッチできない残り秒、n=何回目か、ban=始まりの場所の順、ten=一人ずつの記録 { na 名前, s 逃げた秒数, a タッチした回数, b タッチされた回数, k 最後まで逃げ切ったか }

export class Heya {
  constructor({ id, na, okuru, rnd = Math.random }) { Object.assign(this, { id, na: namae(na), okuru, rnd, toki: 0, hito: new Map(), st: HAJIME(), pose: null, tP: 0, tS: 0, t0: 0, yuki: false, toz: null /* 昼夜：null=時間で変わる、0昼・1夜・2朝=固定 */ }); this.okuru({ k: 'yaa', id, na: this.na }); }
  /** 自分も入れた全員。先に入った順（同じなら id の順） */
  get zenin() { return [{ id: this.id, na: this.na, t0: this.toki, p: this.pose, a: +(this.st.f !== 'matsu') }, ...[...this.hito.values()].map(h => ({ id: h.id, na: h.na, t0: h.t0, p: h.p, a: h.a ?? 0 }))].sort((a, b) => b.a - a.a || b.t0 - a.t0 || (a.id < b.id ? -1 : 1)); }
  get shinkou() { return this.zenin[0].id; }
  get boku() { return this.shinkou === this.id; }
  uke(m) { if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !m.id || m.id.length > 40 || m.id in {} || m.id === this.id) return;
    if (m.k === 'bai') { this.hito.delete(m.id); (this.nuketa ??= new Map()).set(m.id, this.ima ?? 0); return; }
    if (m.k === 'pos' && (this.ima ?? 0) - (this.nuketa?.get(m.id) ?? -9) < 2) return;   // ima は戻らない時計（toki は進行役をゆずる時に戻る）
    let h = this.hito.get(m.id);
    if (m.k === 'pos' || m.k === 'yaa') { if (!h) { if (this.hito.size >= KIMARI.nin - 1) return; this.hito.set(m.id, h = { id: m.id, na: 'ななし', t0: 0, p: null, mi: 0 }); } h.mi = 0; h.na = namae(m.na); if (m.k === 'pos') { h.a = m.a ? 1 : 0; if (m.w) this.kw = Math.max(this.kw ?? 0, .5); }
      if (m.k === 'yaa') { this.tP = this.tS = 9; return; }
      if (num(m.t0) && m.t0 >= 0) h.t0 = m.t0; if (Array.isArray(m.p) && m.p.length === 4 && m.p.every(v => num(v) && Math.abs(v) < 1e3)) h.p = m.p; return; }
    if (m.k === 'waza' && h && m.w === 'kawari' && m.t) { this.kw = 1; if (m.t === this.id) this.kj = 1; }   // 人と入れ替わった直後は、2人の新しい位置がそろうまでタッチにしない
    if (m.k === 'yuki' && this.boku && h) this.yukiKae(!!m.on);
    if (m.k === 'toz' && this.boku && h) this.tozKae(m.v);
    if (m.k === 'hajime' && this.boku && h) this.hajimeru();
    if (m.k === 'st' && h && this.boku && m.id < this.id && Math.abs(h.t0 - this.toki) < 1) this.toki = Math.max(0, h.t0 - 1);   // ほぼ同時に入った2人が、どちらも自分を進行役だと思った時
    if (m.k === 'st' && h && m.id === this.shinkou) { const s = m.st; if (s && ['matsu', 'nige', 'oni', 'owari'].includes(s.f) && num(s.t) && num(s.y) && num(s.n) && Array.isArray(s.ban) && s.ban.length <= KIMARI.nin && (s.oni === null || typeof s.oni === 'string')) this.st = { f: s.f, oni: s.oni, t: s.t, y: s.y, n: s.n, ban: s.ban.map(String), ten: kiroku(s.ten) }; if (typeof m.yu === 'boolean') this.yuki = m.yu; if ([null, 0, 1, 2].includes(m.tz)) this.toz = m.tz; } }
  /** 雪にする・やめる。部屋の全員で同じにするため、進行役が決めて配る。追いかけている間は変えない */
  yukiKae(b) { if (!['matsu', 'owari'].includes(this.st.f)) return false; if (!this.boku) { this.okuru({ k: 'yuki', id: this.id, on: b }); return true; } this.yuki = b; this.tS = 9; return true; }
  /** 昼夜を、時間で変える（null）か、1つに決める（0〜2）。雪と同じで全員にそろえる */
  tozKae(v) { if (![null, 0, 1, 2].includes(v) || !['matsu', 'owari'].includes(this.st.f)) return false; if (!this.boku) { this.okuru({ k: 'toz', id: this.id, v }); return true; } this.toz = v; this.tS = 9; return true; }
  hajimeru() { if (!this.boku) { this.okuru({ k: 'hajime', id: this.id }); return; } const Z = this.zenin; if (Z.length < 2 || !['matsu', 'owari'].includes(this.st.f)) return;
    const oni = Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id; this.st = { f: 'nige', oni, t: KIMARI.nige, y: 0, n: this.st.n + 1, ban: [oni, ...Z.map(z => z.id).filter(i => i !== oni)], ten: Object.fromEntries(Z.map(z => [z.id, { na: z.na, s: 0, a: 0, b: 0, k: false }])) }; this.tS = 9; }
  tick(dt, pose) { this.toki += dt; this.ima = (this.ima ?? 0) + dt; this.kw = Math.max(0, (this.kw ?? 0) - dt); this.kj = Math.max(0, (this.kj ?? 0) - dt); if (pose) this.pose = pose; for (const h of this.hito.values()) { h.t0 += dt; if ((h.mi += dt) > KIMARI.kieru) this.hito.delete(h.id); }
    const s = this.st; s.t = Math.max(0, s.t - dt); s.y = Math.max(0, s.y - dt); if (this.boku) this.susumeru(dt);
    if ((this.tP += dt) > .1) { this.tP = 0; this.okuru({ k: 'pos', id: this.id, na: this.na, t0: +this.toki.toFixed(2), p: this.pose, a: +(this.st.f !== 'matsu'), w: +(this.kj > 0) }); }
    if (this.boku && (this.tS += dt) > .5) { this.tS = 0; this.okuru({ k: 'st', id: this.id, st: this.st, yu: this.yuki, tz: this.toz }); } }
  susumeru(dt) { const s = this.st, Z = this.zenin, kawaru = i => { s.oni = i; s.y = KIMARI.yasumi; this.tS = 9; };
    if (s.f === 'matsu') return; if (Z.length < 2) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; return; }
    if (s.f === 'owari') { if (s.t <= 0) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; } return; }
    const o = Z.find(z => z.id === s.oni); if (!o) { kawaru(Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id); return; }   // 鬼が抜けたら、残りの人から選び直す
    for (const z of Z) { const r = s.ten[z.id] ??= { na: z.na, s: 0, a: 0, b: 0, k: false }; if (s.f === 'oni' && z !== o) r.s = +(r.s + Math.min(dt, 1)).toFixed(2); }   // 途中で入った人も、入った時から数える
    if (s.t <= 0) { if (s.f === 'nige') Object.assign(s, { f: 'oni', t: KIMARI.jikan }); else { for (const i of Object.keys(s.ten)) if (Z.some(z => z.id === i)) s.ten[i].k = i !== s.oni; else delete s.ten[i]; /* 途中で抜けた人は、結果に載せない */ Object.assign(s, { f: 'owari', t: KIMARI.owari }); } this.tS = 9; return; }
    if (s.f === 'oni' && s.y <= 0 && !(this.kw > 0) && o.p) { let m = KIMARI.todoku, a = null; for (const z of Z) if (z !== o && z.p && Math.abs(z.p[1] - o.p[1]) < KIMARI.takasa) { const d = Math.hypot(z.p[0] - o.p[0], z.p[2] - o.p[2]); if (d < m) { m = d; a = z; } } if (a) { s.ten[o.id].a++; s.ten[a.id].b++; kawaru(a.id); } } }
  bai() { this.okuru({ k: 'bai', id: this.id }); }
}
// 能力：湯けむり渡り＝向いている方へ一瞬で移る（跡に湯けむりが残るので、どこへ行ったかは見える）、早駆け＝少しの間だけ速く走る。鬼も逃げる人も同じように使える
export const WAZA = { tobu: { na: '瞬身の術', yasumi: 20, tooi: 8, tikai: 2.5 }, kake: { na: '重りを外す', yasumi: 24, byou: 3, bai: 2.4 }, clock: { na: 'クロックアップ', na2: 'クロックオーバー', yasumi: 40, byou: 5, okure: .35 }, bun: { na: '影分身の術', na2: '天手力', kawaru: 20, yasumi: 26, byou: 8, haya: 4, kazu: 2, kaku: .7, sawaru: 1.2, ou: 4.3, hiraku: .5, tomeru: 2, osoi: .5 }, oku: { na: '飛雷神の印', yasumi: 3, kazu: 3, tooi: 14, haba: 1.3, hito: 12 }, tobi: { na: '飛雷神の術', yasumi: 25, tame: .3, tikai: 5, ushiro: 2.4 } };   // yasumi=次に使えるまでの秒、tooi・tikai=移る距離(m)、byou=続く秒、bai=速さの倍率
/** 湯けむり渡りの行き先。向いている方の、街の道につながる立てる所のうち、一番遠い所（柵や段は越えられる）。無ければ null */
export function tobuSaki(chizu, x, z, yaw, { tooi, tikai } = WAZA.tobu) { if (!chizu?.omo) return null; const u = -Math.sin(yaw), v = -Math.cos(yaw); for (let d = tooi; d >= tikai; d -= .25) { const X = x + u * d, Z = z + v * d, k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) return [X, Z]; } return null; }
/** 湯の印：好きな所に3つまで置き、向いている方の印へ飛ぶ（4つ目を置くと、一番古い印が動く）。印はほかの人にも見え、飛ぶ少し前に行き先から湯けむりが上がるので、待ち伏せも避ける事もできる */
export class Shirushi { constructor() { this.M = new Map(); }
  /** 置く。入れた番号（0〜2）を返す */
  oku(id, p, i, t = null) { const L = this.M.get(id) ?? []; this.M.set(id, L); this.n = (this.n ?? 0) + 1; if (i === undefined) { i = Array.from({ length: WAZA.oku.kazu }, (_, j) => j).find(j => !L[j]); i ??= L.reduce((a, b, j) => b.n < L[a].n ? j : a, 0); } L[i] = { p, n: this.n, t, nokori: t ? WAZA.oku.hito : Infinity }; return i; }
  /** 人に付いた印は、その人と一緒に動き、時間が来るか、その人がいなくなると消える。basho(id)=その人の場所 [x,y,z] */
  ugoku(dt, basho) { for (const L of this.M.values()) L.forEach((o, i) => { if (!o?.t) return; const p = basho(o.t); if (!p || (o.nokori -= dt) <= 0) { L[i] = null; return; } o.p = [p[0], p[1], p[2]]; }); }
  /** 飛ぶ先：向いている方に一番近い印。近すぎる印は選ばない。無ければ null */
  saki(id, x, z, yaw) { let a = null; (this.M.get(id) ?? []).forEach((o, i) => { if (!o) return; const dx = o.p[0] - x, dz = o.p[2] - z, d = Math.hypot(dx, dz); if (d < WAZA.tobi.tikai) return; const w = Math.atan2(-dx, -dz) - yaw, k = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); if (!a || k < a.k) a = { i, k, d, p: o.p, t: o.t }; }); return a; } }
/** 印を投げる：向いている方へまっすぐ飛び、途中に人がいればその人に付く。いなければ、届く中で一番遠い立てる所に刺さる。戻り値 { x, z, t 付いた人の id } */
export function nageru(chizu, x, z, yaw, hito = [], { tooi, haba } = WAZA.oku) { const u = -Math.sin(yaw), v = -Math.cos(yaw); let s = [x, z], D = 0; for (let d = .5, ma = 0; d <= tooi && ma < 3; d += .25) { const X = x + u * d, Z = z + v * d, k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) { s = [X, Z]; D = d; ma = 0; } else ma += .25; }
  let a = null; for (const h of hito) { const dx = h.x - x, dz = h.z - z, d = dx * u + dz * v; if (d > .3 && d < D + .6 && Math.abs(dx * v - dz * u) < haba && (!a || d < a.d)) a = { d, h }; } return a ? { x: a.h.x, z: a.h.z, t: a.h.id } : { x: s[0], z: s[1], t: null }; }
export class Waza { constructor() { this.modosu(); }
  modosu() { this.ato = { tobu: 0, kake: 0, bun: 0, oku: 0, tobi: 0, clock: 0 }; this.hasiri = this.clock = 0; }
  tick(dt) { for (const k in this.ato) this.ato[k] = Math.max(0, this.ato[k] - dt); this.hasiri = Math.max(0, this.hasiri - dt); this.clock = Math.max(0, this.clock - dt); }
  tsukau(k) { if (this.ato[k] > 0) return false; this.ato[k] = WAZA[k].yasumi; if (k === 'kake') this.hasiri = WAZA.kake.byou; if (k === 'clock') this.clock = WAZA.clock.byou; return true; }
  /** クロックアップを途中でやめる（クロックオーバー）。残した時間の割合だけ、次に使えるまでの秒も短くなる */
  yameru() { if (this.clock <= 0) return false; const { yasumi, byou } = WAZA.clock; this.ato.clock = Math.max(1, this.ato.clock - yasumi * .7 * this.clock / byou); this.clock = 0; return true; }
  get bai() { return this.hasiri > 0 ? WAZA.kake.bai : 1; } }
/** 湯けむり分身：使った人と同じ姿が2人、左右へ走る。分身はタッチの相手にならず、鬼がさわると消える。出した人は、消える前に1回だけ分身と場所を入れ替われる
 *  どの人の画面でも、出した場所と向きから同じ計算で走らせる（位置は送らない） */
export class Bunshin { constructor(sekai) { this.sekai = sekai; this.M = new Map(); }
  deru(id, x, z, yaw, mae = 0) { const { kazu, kaku, byou } = WAZA.bun; this.M.set(id, Array.from({ length: kazu }, (_, i) => ({ id: `${id}#${i}`, nushi: id, i, ...this.mae(x, z, yaw, mae, i), yaw: yaw + (i % 2 ? -kaku : kaku), t: byou }))); }
  /** 出る所：使った人の少し前の左右（本人の画面でも、煙の中から現れるのが見えるように）。壁があればその手前 */
  mae(x, z, yaw, d, i) { if (!d) return { x, z }; const s = i % 2 ? 1 : -1, [X, Z] = this.sekai.move(x, z, -Math.sin(yaw) * d + Math.cos(yaw) * s * d * .33, -Math.cos(yaw) * d - Math.sin(yaw) * s * d * .33); return { x: X, z: Z }; }
  /** 進める（v152）。影分身が自分で考えて動く：鬼が出した分身は一番近い人を追い、逃げる人が出した分身は鬼から逃げる。
   *  hito=いる人全員 [{ id, x, z }]、oni=鬼の id、michi(x,z,X,Z)=X,Z へ向かう次の足場（練習相手と同じ道の探し方。無ければまっすぐ）。消えた分身の場所と、つかまえた相手を返す */
  ugoku(dt0, hito, oni, michi, clock = null /* クロックアップ中の人の id。その人以外の分身は遅くなる */) { const K = [], tsukamae = [], { haya, ou, hiraku, byou, sawaru } = WAZA.bun; dt0 = Math.min(dt0, .1); const O = hito.find(h => h.id === oni);
    for (const [id, L] of this.M) { const dt = clock && !(clock.has ? clock.has(id) : clock === id) ? dt0 * WAZA.clock.okure : dt0, nigeta = hito.filter(h => h.id !== oni && h.id !== id), N = L.filter(b => { b.t -= dt; let v = haya, w = null; const tatta = byou - b.t;
      if (tatta > hiraku) { if (id === oni) { const a = [...nigeta].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[nigeta.length > 1 ? b.i % 2 : 0]; if (a) { v = ou; b.tM = (b.tM ?? 0) - dt; if (b.tM <= 0) { b.tM = .35; b.saki = michi?.(b.x, b.z, a.x, a.z) ?? [a.x, a.z]; } const s = Math.hypot(a.x - b.x, a.z - b.z) < 2.5 ? [a.x, a.z] : b.saki; w = Math.atan2(-(s[0] - b.x), -(s[1] - b.z)); if (Math.hypot(a.x - b.x, a.z - b.z) < sawaru * .8) { tsukamae.push(a.id); K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return false; } } }
        else if (O) { const d = Math.hypot(O.x - b.x, O.z - b.z); if (d < 12 && !(b.kabe > 0)) w = Math.atan2(-(b.x - O.x), -(b.z - O.z)) + (b.i % 2 ? -.5 : .5); if (d < sawaru) { K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return false; } } }
      if (w !== null) b.yaw += Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)) * (1 - Math.exp(-dt * 9)); const d = v * dt, [X, Z] = this.sekai.move(b.x, b.z, -Math.sin(b.yaw) * d, -Math.cos(b.yaw) * d), u = Math.hypot(X - b.x, Z - b.z); b.x = X; b.z = Z; b.kabe = Math.max(0, (b.kabe ?? 0) - dt); if (u < d * .5) { b.yaw += (b.i % 2 ? -1 : 1) * dt * 6; b.kabe = .6; }
      if (b.t <= 0) K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return b.t > 0; }); N.length ? this.M.set(id, N) : this.M.delete(id); } return { K, tsukamae }; }
  /** 進める。oni＝鬼のいる所 { id, x, z }。消えた分身の [x, y, z] を返す */
  tick(dt, oni) { const K = [], { haya, sawaru, byou } = WAZA.bun; dt = Math.min(dt, .1); for (const [id, L] of this.M) { const N = L.filter(b => { b.t -= dt; const d = haya * dt, [X, Z] = this.sekai.move(b.x, b.z, -Math.sin(b.yaw) * d, -Math.cos(b.yaw) * d), u = Math.hypot(X - b.x, Z - b.z); b.x = X; b.z = Z; if (u < d * .5) b.yaw += (b.i % 2 ? -1 : 1) * dt * 6; /* 壁に当たったら向きを変える */ const kie = b.t <= 0 || oni && oni.id !== id && b.t < byou - .5 && Math.hypot(oni.x - b.x, oni.z - b.z) < sawaru; if (kie) K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return !kie; }); N.length ? this.M.set(id, N) : this.M.delete(id); } return K; }
  /** 天手力の相手：向いている方（左右40度）の20m以内で、一番正面にいる分身か人。無ければ null */
  static nerau(L, x, z, yaw) { let a = null; for (const b of L) { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < 1 || d > WAZA.bun.kawaru) continue; const w = Math.atan2(-dx, -dz) - yaw, k = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); if (k < .7 && (!a || k < a.k)) a = { b, k }; } return a?.b ?? null; }
  /** 入れ替わる相手：いまの場所から一番遠い分身 */
  saki(id, x, z) { return (this.M.get(id) ?? []).reduce((a, b) => !a || Math.hypot(b.x - x, b.z - z) > Math.hypot(a.x - x, a.z - z) ? b : a, null); }
  /** i 番の分身を (x,z) へ移す */
  kawaru(id, i, x, z) { const b = (this.M.get(id) ?? []).find(b => b.i === i); if (b) { b.x = x; b.z = z; } return b; }
  get zenin() { return [...this.M.values()].flat(); } }
