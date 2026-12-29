// 鬼ごっこの決まりと、部屋の中のやり取り（画面が無くても動く。試験は tools/oni_test.mjs）。湯畑のページは読まない
// 全員が自分の位置を約0.1秒ごとに送り、進行役（一番先に入った人）だけが、鬼・残り時間・タッチを決めて送る。進行役が抜けたら次の人が続きを引き継ぐ
export const KIMARI = { nige: 6, jikan: 180, todoku: 1.35, takasa: 1.2, yasumi: 3, owari: 12, kieru: 6, nin: 8, haya: 1.15 };   // 逃げる時間(秒)、1回の長さ、タッチの届く距離(m)、高さの差、交代してからタッチできない時間、結果を出す時間、返事が無い人を消すまで、人数の上限、鬼の速さの倍率
export const BASHO = [[.6, -42], [.6, 36.6], [-10.3, 6], [14, -20], [-12, -17], [-8, 38], [8, -60], [-20, 14]];   // 始まりの場所 x,z（0番が鬼。立てない所なら、近くの立てる所へ寄せられる）
const num = Number.isFinite, moji = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, n).join('');
export const namae = s => moji(s, 10) || 'ななし';
const HAJIME = () => ({ f: 'matsu', oni: null, t: 0, y: 0, n: 0, ban: [], kai: {} });   // f=段階（matsu 待つ／nige 逃げる／oni 追いかける／owari 結果）、t=残り秒、y=タッチできない残り秒、n=何回目か、ban=始まりの場所の順、kai=鬼になった回数

export class Heya {
  constructor({ id, na, okuru, rnd = Math.random }) { Object.assign(this, { id, na: namae(na), okuru, rnd, toki: 0, hito: new Map(), st: HAJIME(), pose: null, tP: 0, tS: 0, t0: 0 }); this.okuru({ k: 'yaa', id, na: this.na }); }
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
    if (m.k === 'hajime' && this.boku && h) this.hajimeru();
    if (m.k === 'st' && h && m.id === this.shinkou) { const s = m.st; if (s && ['matsu', 'nige', 'oni', 'owari'].includes(s.f) && num(s.t) && num(s.y) && num(s.n) && Array.isArray(s.ban) && s.ban.length <= KIMARI.nin && (s.oni === null || typeof s.oni === 'string')) this.st = { f: s.f, oni: s.oni, t: s.t, y: s.y, n: s.n, ban: s.ban.map(String), kai: s.kai && typeof s.kai === 'object' ? s.kai : {} }; } }
  hajimeru() { if (!this.boku) { this.okuru({ k: 'hajime', id: this.id }); return; } const Z = this.zenin; if (Z.length < 2 || !['matsu', 'owari'].includes(this.st.f)) return;
    const oni = Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id; this.st = { f: 'nige', oni, t: KIMARI.nige, y: 0, n: this.st.n + 1, ban: [oni, ...Z.map(z => z.id).filter(i => i !== oni)], kai: { [oni]: 1 } }; this.tS = 9; }
  tick(dt, pose) { this.toki += dt; if (pose) this.pose = pose; for (const h of this.hito.values()) { h.t0 += dt; if ((h.mi += dt) > KIMARI.kieru) this.hito.delete(h.id); }
    const s = this.st; s.t = Math.max(0, s.t - dt); s.y = Math.max(0, s.y - dt); if (this.boku) this.susumeru();
    if ((this.tP += dt) > .1) { this.tP = 0; this.okuru({ k: 'pos', id: this.id, na: this.na, t0: +this.toki.toFixed(2), p: this.pose }); }
    if (this.boku && (this.tS += dt) > .5) { this.tS = 0; this.okuru({ k: 'st', id: this.id, st: this.st }); } }
  susumeru() { const s = this.st, Z = this.zenin, kawaru = i => { s.oni = i; s.y = KIMARI.yasumi; s.kai = { ...s.kai, [i]: (s.kai[i] || 0) + 1 }; this.tS = 9; };
    if (s.f === 'matsu') return; if (Z.length < 2) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; return; }
    if (s.f === 'owari') { if (s.t <= 0) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; } return; }
    const o = Z.find(z => z.id === s.oni); if (!o) { kawaru(Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id); return; }   // 鬼が抜けたら、残りの人から選び直す
    if (s.t <= 0) { if (s.f === 'nige') Object.assign(s, { f: 'oni', t: KIMARI.jikan }); else Object.assign(s, { f: 'owari', t: KIMARI.owari }); this.tS = 9; return; }
    if (s.f === 'oni' && s.y <= 0 && o.p) { let m = KIMARI.todoku, a = null; for (const z of Z) if (z !== o && z.p && Math.abs(z.p[1] - o.p[1]) < KIMARI.takasa) { const d = Math.hypot(z.p[0] - o.p[0], z.p[2] - o.p[2]); if (d < m) { m = d; a = z; } } if (a) kawaru(a.id); } }
  bai() { this.okuru({ k: 'bai', id: this.id }); }
}
