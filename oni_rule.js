// 鬼ごっこの決まりと、部屋の中のやり取り（画面が無くても動く。試験は tools/oni_test.mjs）。湯畑のページは読まない
// 全員が自分の位置を約0.1秒ごとに送り、進行役（一番先に入った人）だけが、鬼・残り時間・タッチを決めて送る。進行役が抜けたら次の人が続きを引き継ぐ
export const KIMARI = { nige: 6, jikan: 180, todoku: 1.35, takasa: 1.2, yasumi: 3, owari: 30, kieru: 6, nin: 8, haya: 1.15 };   // 逃げる時間(秒)、1回の長さ、タッチの届く距離(m)、高さの差、交代してからタッチできない時間、結果を出す時間、返事が無い人を消すまで、人数の上限、鬼の速さの倍率
export const BASHO = [[.6, -42], [.6, 36.6], [-10.3, 6], [14, -20], [-12, -17], [-8, 38], [8, -60], [-20, 14]];   // 始まりの場所 x,z（0番が鬼。立てない所なら、近くの立てる所へ寄せられる）
const num = Number.isFinite, moji = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, n).join('');
export const namae = s => moji(s, 10) || 'ななし';
// 点数：逃げた時間1秒で1点、タッチすると+10点、されると-10点（わざと捕まって点を稼げないように、同じだけ引く）、時間が来た時に鬼でなければ+30点。0点より下にはしない
export const TEN = { sawaru: 10, nige: 30 };
export const tensu = r => Math.max(0, Math.floor(r.s) + (r.a - r.b) * TEN.sawaru + (r.k ? TEN.nige : 0));
/** 点の高い順。同じ点なら同じ順位 */
export const juni = ten => { const L = Object.entries(ten).map(([id, r]) => ({ id, ...r, ten: tensu(r) })).sort((a, b) => b.ten - a.ten || (a.id < b.id ? -1 : 1)); return L.map(r => ({ ...r, i: 1 + L.filter(q => q.ten > r.ten).length })); };
const kiroku = o => { const R = {}; if (o && typeof o === 'object') for (const [id, r] of Object.entries(o).slice(0, KIMARI.nin * 2)) if (id.length <= 40 && r && [r.s, r.a, r.b].every(v => num(v) && v >= 0 && v < 1e4)) R[id] = { na: namae(r.na), s: r.s, a: r.a, b: r.b, k: !!r.k }; return R; };
const HAJIME = () => ({ f: 'matsu', oni: null, t: 0, y: 0, n: 0, ban: [], ten: {} });   // f=段階（matsu 待つ／nige 逃げる／oni 追いかける／owari 結果）、t=残り秒、y=タッチできない残り秒、n=何回目か、ban=始まりの場所の順、ten=一人ずつの記録 { na 名前, s 逃げた秒数, a タッチした回数, b タッチされた回数, k 最後まで逃げ切ったか }

export class Heya {
  constructor({ id, na, okuru, rnd = Math.random }) { Object.assign(this, { id, na: namae(na), okuru, rnd, toki: 0, hito: new Map(), st: HAJIME(), pose: null, tP: 0, tS: 0, t0: 0, yuki: false }); this.okuru({ k: 'yaa', id, na: this.na }); }
  /** 自分も入れた全員。先に入った順（同じなら id の順） */
  get zenin() { return [{ id: this.id, na: this.na, t0: this.toki, p: this.pose }, ...[...this.hito.values()].map(h => ({ id: h.id, na: h.na, t0: h.t0, p: h.p }))].sort((a, b) => b.t0 - a.t0 || (a.id < b.id ? -1 : 1)); }
  get shinkou() { return this.zenin[0].id; }
  get boku() { return this.shinkou === this.id; }
  uke(m) { if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !m.id || m.id.length > 40 || m.id === this.id) return;
    if (m.k === 'bai') { this.hito.delete(m.id); return; }
    let h = this.hito.get(m.id);
    if (m.k === 'pos' || m.k === 'yaa') { if (!h) { if (this.hito.size >= KIMARI.nin - 1) return; this.hito.set(m.id, h = { id: m.id, na: 'ななし', t0: 0, p: null, mi: 0 }); } h.mi = 0; h.na = namae(m.na);
      if (m.k === 'yaa') { this.tP = this.tS = 9; return; }
      if (num(m.t0) && m.t0 >= 0) h.t0 = m.t0; if (Array.isArray(m.p) && m.p.length === 4 && m.p.every(v => num(v) && Math.abs(v) < 1e3)) h.p = m.p; return; }
    if (m.k === 'yuki' && this.boku && h) this.yukiKae(!!m.on);
    if (m.k === 'hajime' && this.boku && h) this.hajimeru();
    if (m.k === 'st' && h && m.id === this.shinkou) { const s = m.st; if (s && ['matsu', 'nige', 'oni', 'owari'].includes(s.f) && num(s.t) && num(s.y) && num(s.n) && Array.isArray(s.ban) && s.ban.length <= KIMARI.nin && (s.oni === null || typeof s.oni === 'string')) this.st = { f: s.f, oni: s.oni, t: s.t, y: s.y, n: s.n, ban: s.ban.map(String), ten: kiroku(s.ten) }; if (typeof m.yu === 'boolean') this.yuki = m.yu; } }
  /** 雪にする・やめる。部屋の全員で同じにするため、進行役が決めて配る。追いかけている間は変えない */
  yukiKae(b) { if (!['matsu', 'owari'].includes(this.st.f)) return false; if (!this.boku) { this.okuru({ k: 'yuki', id: this.id, on: b }); return true; } this.yuki = b; this.tS = 9; return true; }
  hajimeru() { if (!this.boku) { this.okuru({ k: 'hajime', id: this.id }); return; } const Z = this.zenin; if (Z.length < 2 || !['matsu', 'owari'].includes(this.st.f)) return;
    const oni = Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id; this.st = { f: 'nige', oni, t: KIMARI.nige, y: 0, n: this.st.n + 1, ban: [oni, ...Z.map(z => z.id).filter(i => i !== oni)], ten: Object.fromEntries(Z.map(z => [z.id, { na: z.na, s: 0, a: 0, b: 0, k: false }])) }; this.tS = 9; }
  tick(dt, pose) { this.toki += dt; if (pose) this.pose = pose; for (const h of this.hito.values()) { h.t0 += dt; if ((h.mi += dt) > KIMARI.kieru) this.hito.delete(h.id); }
    const s = this.st; s.t = Math.max(0, s.t - dt); s.y = Math.max(0, s.y - dt); if (this.boku) this.susumeru(dt);
    if ((this.tP += dt) > .1) { this.tP = 0; this.okuru({ k: 'pos', id: this.id, na: this.na, t0: +this.toki.toFixed(2), p: this.pose }); }
    if (this.boku && (this.tS += dt) > .5) { this.tS = 0; this.okuru({ k: 'st', id: this.id, st: this.st, yu: this.yuki }); } }
  susumeru(dt) { const s = this.st, Z = this.zenin, kawaru = i => { s.oni = i; s.y = KIMARI.yasumi; this.tS = 9; };
    if (s.f === 'matsu') return; if (Z.length < 2) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; return; }
    if (s.f === 'owari') { if (s.t <= 0) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; } return; }
    const o = Z.find(z => z.id === s.oni); if (!o) { kawaru(Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id); return; }   // 鬼が抜けたら、残りの人から選び直す
    for (const z of Z) { const r = s.ten[z.id] ??= { na: z.na, s: 0, a: 0, b: 0, k: false }; if (s.f === 'oni' && z !== o) r.s = +(r.s + Math.min(dt, 1)).toFixed(2); }   // 途中で入った人も、入った時から数える
    if (s.t <= 0) { if (s.f === 'nige') Object.assign(s, { f: 'oni', t: KIMARI.jikan }); else { for (const i of Object.keys(s.ten)) if (Z.some(z => z.id === i)) s.ten[i].k = i !== s.oni; else delete s.ten[i]; /* 途中で抜けた人は、結果に載せない */ Object.assign(s, { f: 'owari', t: KIMARI.owari }); } this.tS = 9; return; }
    if (s.f === 'oni' && s.y <= 0 && o.p) { let m = KIMARI.todoku, a = null; for (const z of Z) if (z !== o && z.p && Math.abs(z.p[1] - o.p[1]) < KIMARI.takasa) { const d = Math.hypot(z.p[0] - o.p[0], z.p[2] - o.p[2]); if (d < m) { m = d; a = z; } } if (a) { s.ten[o.id].a++; s.ten[a.id].b++; kawaru(a.id); } } }
  bai() { this.okuru({ k: 'bai', id: this.id }); }
}
// 能力：湯けむり渡り＝向いている方へ一瞬で移る（跡に湯けむりが残るので、どこへ行ったかは見える）、早駆け＝少しの間だけ速く走る。鬼も逃げる人も同じように使える
export const WAZA = { tobu: { na: '湯けむり渡り', yasumi: 20, tooi: 8, tikai: 2.5 }, kake: { na: '早駆け', yasumi: 14, byou: 2, bai: 1.6 }, bun: { na: '湯けむり分身', na2: '入れ替わる', yasumi: 26, byou: 8, haya: 4, kazu: 2, kaku: .7, sawaru: 1.2 } };   // yasumi=次に使えるまでの秒、tooi・tikai=移る距離(m)、byou=続く秒、bai=速さの倍率
/** 湯けむり渡りの行き先。向いている方の、街の道につながる立てる所のうち、一番遠い所（柵や段は越えられる）。無ければ null */
export function tobuSaki(chizu, x, z, yaw, { tooi, tikai } = WAZA.tobu) { if (!chizu?.omo) return null; const u = -Math.sin(yaw), v = -Math.cos(yaw); for (let d = tooi; d >= tikai; d -= .25) { const X = x + u * d, Z = z + v * d, k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) return [X, Z]; } return null; }
export class Waza { constructor() { this.modosu(); }
  modosu() { this.ato = { tobu: 0, kake: 0, bun: 0 }; this.hasiri = 0; }
  tick(dt) { for (const k in this.ato) this.ato[k] = Math.max(0, this.ato[k] - dt); this.hasiri = Math.max(0, this.hasiri - dt); }
  tsukau(k) { if (this.ato[k] > 0) return false; this.ato[k] = WAZA[k].yasumi; if (k === 'kake') this.hasiri = WAZA.kake.byou; return true; }
  get bai() { return this.hasiri > 0 ? WAZA.kake.bai : 1; } }
/** 湯けむり分身：使った人と同じ姿が2人、左右へ走る。分身はタッチの相手にならず、鬼がさわると消える。出した人は、消える前に1回だけ分身と場所を入れ替われる
 *  どの人の画面でも、出した場所と向きから同じ計算で走らせる（位置は送らない） */
export class Bunshin { constructor(sekai) { this.sekai = sekai; this.M = new Map(); }
  deru(id, x, z, yaw) { const { kazu, kaku, byou } = WAZA.bun; this.M.set(id, Array.from({ length: kazu }, (_, i) => ({ id: `${id}#${i}`, nushi: id, i, x, z, yaw: yaw + (i % 2 ? -kaku : kaku), t: byou }))); }
  /** 進める。oni＝鬼のいる所 { id, x, z }。消えた分身の [x, y, z] を返す */
  tick(dt, oni) { const K = [], { haya, sawaru, byou } = WAZA.bun; dt = Math.min(dt, .1); for (const [id, L] of this.M) { const N = L.filter(b => { b.t -= dt; const d = haya * dt, [X, Z] = this.sekai.move(b.x, b.z, -Math.sin(b.yaw) * d, -Math.cos(b.yaw) * d), u = Math.hypot(X - b.x, Z - b.z); b.x = X; b.z = Z; if (u < d * .5) b.yaw += (b.i % 2 ? -1 : 1) * dt * 6; /* 壁に当たったら向きを変える */ const kie = b.t <= 0 || oni && oni.id !== id && b.t < byou - .5 && Math.hypot(oni.x - b.x, oni.z - b.z) < sawaru; if (kie) K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return !kie; }); N.length ? this.M.set(id, N) : this.M.delete(id); } return K; }
  /** 入れ替わる相手：いまの場所から一番遠い分身 */
  saki(id, x, z) { return (this.M.get(id) ?? []).reduce((a, b) => !a || Math.hypot(b.x - x, b.z - z) > Math.hypot(a.x - x, a.z - z) ? b : a, null); }
  /** i 番の分身を (x,z) へ移す */
  kawaru(id, i, x, z) { const b = (this.M.get(id) ?? []).find(b => b.i === i); if (b) { b.x = x; b.z = z; } return b; }
  get zenin() { return [...this.M.values()].flat(); } }
