// 鬼ごっこの決まりと、部屋の中のやり取り（画面が無くても動く。試験は tools/oni_test.mjs）。湯畑のページは読まない
// 全員が自分の位置を約0.1秒ごとに送り、進行役（一番先に入った人）だけが、鬼・残り時間・タッチを決めて送る。進行役が抜けたら次の人が続きを引き継ぐ
export const KIMARI = { nige: 6, jikan: 180, todoku: 1.35, takasa: 1.2, yasumi: 3, owari: 30, kieru: 6, nin: 8, haya: 1.15 };   // 逃げる時間(秒)、1回の長さ、タッチの届く距離(m)、高さの差、交代してからタッチできない時間、結果を出す時間、返事が無い人を消すまで、人数の上限、鬼の速さの倍率
export const BASHO = [[.6, -42], [.6, 36.6], [-10.3, 6], [14, -20], [-12, -17], [-8, 38], [8, -60], [-20, 14]];   // 始まりの場所 x,z（0番が鬼。立てない所なら、近くの立てる所へ寄せられる）
/** v175：変わり身の術と、道をたどる影分身。?v175=old で前の動きに戻る */
export const V175 = new URLSearchParams(globalThis.location?.search ?? '').get('v175') !== 'old';
/** v176：ボタンの並べ直しと、飛雷神のフリック。前に戻す時は ?v176=old */
export const V176 = new URLSearchParams(globalThis.location?.search ?? '').get('v176') !== 'old';
/** v178：チャクラを練る。前に戻す時は ?v178=old */
export const V178 = new URLSearchParams(globalThis.location?.search ?? '').get('v178') !== 'old';
/** v198：重りを外して走る間はナルト走り。重りを外す術はチャクラを使わず、息が切れる（練っても早く戻らず、止まるか歩くと早く戻る）。?v198=old で前の動き */
export const V198 = new URLSearchParams(globalThis.location?.search ?? '').get('v198') !== 'old';
/** v199：天手力を、影分身とは別の術にする（分身がいなくても、正面の人・分身と入れ替わる）。?v199=old で前の動き */
export const V199 = new URLSearchParams(globalThis.location?.search ?? '').get('v199') !== 'old';
/** v181：チャクラを練る時、渦を巻いて何本もの線が立ち上る。前（v178 の光の幕）に戻す時は ?v181=old */
export const V181 = new URLSearchParams(globalThis.location?.search ?? '').get('v181') !== 'old';
/** v184：背後の気配の知らせ（赤いにじみ・足音・変わり身のボタンの脈打ち）と、変わり身の受け付け1.5秒・触られた後0.3秒。前（知らせなし、1.0秒・0.2秒）に戻す時は ?v184=old */
export const V184 = new URLSearchParams(globalThis.location?.search ?? '').get('v184') !== 'old';
/** v185：術で遅くされた人を、走る姿のままゆっくり動かす。前（歩く姿に変わる）に戻す時は ?v185=old */
export const V185 = new URLSearchParams(globalThis.location?.search ?? '').get('v185') !== 'old';
/** v183：鬼の影分身が追いつけるようにする（鬼と同じ速さ・1人1回の瞬身・2人目の回り込み）と、クロックアップで遅くされた人の術の煙などもゆっくりにする。前に戻す時は ?v183=old */
export const V183 = new URLSearchParams(globalThis.location?.search ?? '').get('v183') !== 'old';
/** v190：初めて遊ぶ人が迷う所の直し（操作の案内をもう一度出す・止まった理由を書く・同じ名前に番号を付ける・影分身の2度押し）。前に戻す時は ?v190=old */
export const V190 = new URLSearchParams(globalThis.location?.search ?? '').get('v190') !== 'old';
const num = Number.isFinite, moji = (s, n) => [...(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, n).join('');
export const namae = s => moji(s, 10) || 'ななし';
/** 画面に出す名前。同じ名前の人が2人以上いたら「ななし1」「ななし2」と番号を付ける（id の順なので、どの人の画面でも同じ番号）。L=[{ id, na }]、答えは id→名前（v190） */
export const yobina = L => { const M = new Map(), S = [...L].sort((a, b) => a.id < b.id ? -1 : 1); for (const z of S) { const O = S.filter(o => o.na === z.na); M.set(z.id, V190 && O.length > 1 ? `${[...z.na].slice(0, 9).join('')}${O.indexOf(z) + 1}` : z.na); } return M; };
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
    if (m.k === 'pos' || m.k === 'yaa') { if (!h) { if (this.hito.size >= KIMARI.nin - 1) return; this.hito.set(m.id, h = { id: m.id, na: 'ななし', t0: 0, p: null, mi: 0 }); } h.mi = 0; h.na = namae(m.na); if (m.k === 'pos') { h.a = m.a ? 1 : 0; h.o = m.o ? 1 : 0; /* 影分身に足止めされている（v185。前の版の人からは来ないので0） */ if (m.w) this.kw = Math.max(this.kw ?? 0, .5); if (V175 && m.m && h.a) { h.kari = 0; this.muteki(m.id, .2); } }
      if (m.k === 'yaa') { this.tP = this.tS = 9; return; }
      if (num(m.t0) && m.t0 >= 0) h.t0 = m.t0; if (!(h.kari > 0) /* 変わり身で移った直後は、移る前の場所の知らせが遅れて届いても戻さない */ && Array.isArray(m.p) && m.p.length === 4 && m.p.every(v => num(v) && Math.abs(v) < 1e3)) h.p = m.p; return; }
    if (V175 && m.k === 'mi' && h && this.st.f === 'oni' && m.id !== this.st.oni) this.miUke(m.id);
    if (V175 && m.k === 'kawarimi' && h && this.st.f === 'oni' && (m.id === this.shinkou || m.id === m.t) && typeof m.t === 'string' && m.t !== this.st.oni && (m.t === this.id || this.hito.has(m.t)) && Array.isArray(m.p) && m.p.length === 6 && m.p.every(v => num(v) && Math.abs(v) < 1e3) && !(this.mu?.get(m.t) > .5)) this.miNaru(m);
    if (m.k === 'waza' && h && m.w === 'kawari' && m.t) { this.kw = 1; if (m.t === this.id) this.kj = 1; }   // 人と入れ替わった直後は、2人の新しい位置がそろうまでタッチにしない
    if (m.k === 'pi' && h && m.t === this.id && num(m.j)) this.okuru({ k: 'po', id: this.id, t: m.id, j: m.j }); if (m.k === 'po' && h && m.t === this.id && num(m.j)) { const s = ((this.ima ?? 0) - m.j) / 2; if (s >= 0 && s < 1) h.lat = h.lat === undefined ? s : h.lat + (s - h.lat) * .4; }   // 通信の遅れを測る（v184）。前の版の人は返事をしないだけ
    if (m.k === 'yuki' && this.boku && h) this.yukiKae(!!m.on);
    if (m.k === 'toz' && this.boku && h) this.tozKae(m.v);
    if (m.k === 'hajime' && this.boku && h) this.hajimeru();
    if (m.k === 'st' && h && this.boku && m.id < this.id && Math.abs(h.t0 - this.toki) < 1) this.toki = Math.max(0, h.t0 - 1);   // ほぼ同時に入った2人が、どちらも自分を進行役だと思った時
    if (m.k === 'st' && h && m.id === this.shinkou) { const s = m.st; if (s && ['matsu', 'nige', 'oni', 'owari'].includes(s.f) && num(s.t) && num(s.y) && num(s.n) && Array.isArray(s.ban) && s.ban.length <= KIMARI.nin && (s.oni === null || typeof s.oni === 'string')) this.st = { f: s.f, oni: s.oni, t: s.t, y: s.y, n: s.n, ban: s.ban.map(String), ten: kiroku(s.ten) }; if (typeof m.yu === 'boolean') this.yuki = m.yu; if ([null, 0, 1, 2].includes(m.tz)) this.toz = m.tz; } }
  /** 雪にする・やめる。部屋の全員で同じにするため、進行役が決めて配る。追いかけている間は変えない */
  yukiKae(b) { if (!['matsu', 'owari'].includes(this.st.f)) return false; if (!this.boku) { this.okuru({ k: 'yuki', id: this.id, on: b }); return true; } this.yuki = b; this.tS = 9; return true; }
  /** 昼夜を、時間で変える（null）か、1つに決める（0〜2）。雪と同じで全員にそろえる */
  tozKae(v) { if (![null, 0, 1, 2].includes(v) || !['matsu', 'owari'].includes(this.st.f)) return false; if (!this.boku) { this.okuru({ k: 'toz', id: this.id, v }); return true; } this.toz = v; this.tS = 9; return true; }
  // ---------- 変わり身の術（v175）。使った人は 'mi' を送るだけで、間に合ったかは進行役が決める ----------
  // 触れた時：押した後の WAZA.mi.byou 秒の中なら変わり身。まだ押していなければ、WAZA.mi.ato 秒だけ交代を待ち、その間に押した分も間に合った事にする。先に「捕まった」と知らせてから取り消す事は無い
  // 押した知らせと位置の知らせは同じだけ遅れて届くので、待つ秒を通信の遅れの分だけ長くする必要は無い
  /** 押す。使えたら true（待ち時間は Waza が数える） */
  miOsu() { if (!V175 || this.st.f !== 'oni' || this.st.oni === this.id) return false; this.okuru({ k: 'mi', id: this.id }); this.miUke(this.id); return true; }
  miUke(i) { if (this.miMada(i)) return; const t = this.ima ?? 0; (this.mi ??= new Map()).set(i, { osi: t, made: t + WAZA.mi.byou, yasumi: WAZA.mi.yasumi }); if (i === this.id && this.bunMachi) { const b = this.bunMachi; this.bunMachi = null; if (!this.miYaru(i, b.kara, this.pose)) b.tomaru(); } }
  /** まだ次を使えないか（知らせの遅れの分、1秒ゆるくする） */
  miMada(i) { const e = this.mi?.get(i); return !!e && (this.ima ?? 0) - e.osi < e.yasumi - 1; }
  /** 間に合っていて、移る先もあれば、入れ替わって true。kara=触った鬼か分身 [x,y,z,向き]、p=触られた人のいる所 */
  miYaru(i, kara, p) { const e = this.mi?.get(i); if (!e || !kara || !p || (this.ima ?? 0) > e.made) return false; const q = this.miSaki?.(kara, p); if (!q) return false; const m = { k: 'kawarimi', id: this.id, t: i, p: [p[0], p[1], p[2], ...q].map(v => +v.toFixed(2)) }; this.okuru(m); this.miNaru(m); return true; }
  /** 決まった変わり身を、自分の画面に当てはめる。見た目と自分が移るのは onMi（oni.js） */
  miNaru(m) { const t = this.ima ?? 0; (this.mi ??= new Map()).set(m.t, { osi: this.mi.get(m.t)?.osi ?? t, made: -1, yasumi: WAZA.mi.kimeru }); (this.mu ??= new Map()).set(m.t, WAZA.mi.muteki); const h = this.hito.get(m.t); if (h) { h.p = [m.p[3], m.p[4], m.p[5], h.p?.[3] ?? 0]; h.kari = .8; } if (this.machi?.a === m.t) this.machi = null; if (m.t === this.id) { this.bunMachi = null; if (this.pose) this.pose = [m.p[3], m.p[4], m.p[5], this.pose[3]]; } this.onMi?.(m); }
  muteki(i, s) { (this.mu ??= new Map()).set(i, Math.max(this.mu.get(i) ?? 0, s)); }
  /** 自分が影分身に触られた。tomaru()=足止めになる時に呼ぶ */
  bunshinNi(kara, tomaru) { if (!V175 || this.st.oni === this.id) return tomaru(); if (this.mu?.get(this.id) > 0) return; if (this.miYaru(this.id, kara, this.pose)) return; if (this.miMada(this.id)) return tomaru(); this.bunMachi ??= { t: WAZA.mi.ato, kara, tomaru }; }
  miTick(dt) { if (this.st.f !== 'oni') { this.mi?.clear(); this.mu?.clear(); this.machi = this.bunMachi = null; return; } if (this.mu) for (const [i, n] of this.mu) n - dt <= 0 ? this.mu.delete(i) : this.mu.set(i, n - dt); for (const h of this.hito.values()) h.kari = Math.max(0, (h.kari ?? 0) - dt); const b = this.bunMachi; if (b && (b.t -= dt) <= 0) { this.bunMachi = null; b.tomaru(); } }
  hajimeru() { if (!this.boku) { this.okuru({ k: 'hajime', id: this.id }); return; } const Z = this.zenin; if (Z.length < 2 || !['matsu', 'owari'].includes(this.st.f)) return;
    const oni = Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id; this.st = { f: 'nige', oni, t: KIMARI.nige, y: 0, n: this.st.n + 1, ban: [oni, ...Z.map(z => z.id).filter(i => i !== oni)], ten: Object.fromEntries(Z.map(z => [z.id, { na: z.na, s: 0, a: 0, b: 0, k: false }])) }; this.tS = 9; }
  tick(dt, pose) { this.toki += dt; this.ima = (this.ima ?? 0) + dt; this.kw = Math.max(0, (this.kw ?? 0) - dt); this.kj = Math.max(0, (this.kj ?? 0) - dt); if (pose) this.pose = pose; for (const h of this.hito.values()) { h.t0 += dt; if ((h.mi += dt) > KIMARI.kieru) this.hito.delete(h.id); }
    const s = this.st; s.t = Math.max(0, s.t - dt); s.y = Math.max(0, s.y - dt); if (V175) this.miTick(dt); if (V184 && s.f === 'oni' && s.oni !== this.id && (this.tL = (this.tL ?? 9) + dt) > 1) { this.tL = 0; this.okuru({ k: 'pi', id: this.id, t: s.oni, j: +this.ima.toFixed(3) }); } if (this.boku) this.susumeru(dt);
    if ((this.tP += dt) > .1) { this.tP = 0; this.okuru({ k: 'pos', id: this.id, na: this.na, t0: +this.toki.toFixed(2), p: this.pose, a: +(this.st.f !== 'matsu'), w: +(this.kj > 0), ...(this.mu?.get(this.id) > 0 ? { m: 1 } : {}), ...(V185 && this.oso ? { o: 1 } : {}) }); }
    if (this.boku && (this.tS += dt) > .5) { this.tS = 0; this.okuru({ k: 'st', id: this.id, st: this.st, yu: this.yuki, tz: this.toz }); } }
  susumeru(dt) { const s = this.st, Z = this.zenin, kawaru = i => { s.oni = i; s.y = KIMARI.yasumi; this.tS = 9; };
    if (s.f === 'matsu') return; if (Z.length < 2) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; return; }
    if (s.f === 'owari') { if (s.t <= 0) { this.st = { ...HAJIME(), n: s.n }; this.tS = 9; } return; }
    const o = Z.find(z => z.id === s.oni); if (!o) { kawaru(Z[Math.min(Z.length - 1, this.rnd() * Z.length | 0)].id); return; }   // 鬼が抜けたら、残りの人から選び直す
    for (const z of Z) { const r = s.ten[z.id] ??= { na: z.na, s: 0, a: 0, b: 0, k: false }; if (s.f === 'oni' && z !== o) r.s = +(r.s + Math.min(dt, 1)).toFixed(2); }   // 途中で入った人も、入った時から数える
    const tatta = i => { s.ten[o.id].a++; s.ten[i].b++; kawaru(i); };
    if (this.machi) { const m = this.machi, a = Z.find(z => z.id === m.a); if (m.o !== o.id || !a || s.f !== 'oni') this.machi = null; else if (this.miYaru(m.a, o.p, a.p)) return; else if ((m.t -= dt) <= 0 || s.t <= 0) { this.machi = null; tatta(m.a); } if (s.t > 0) return; }   // 触れたあと、押すのを待っている間
    if (s.t <= 0) { if (s.f === 'nige') Object.assign(s, { f: 'oni', t: KIMARI.jikan }); else { for (const i of Object.keys(s.ten)) if (Z.some(z => z.id === i)) s.ten[i].k = i !== s.oni; else delete s.ten[i]; /* 途中で抜けた人は、結果に載せない */ Object.assign(s, { f: 'owari', t: KIMARI.owari }); } this.tS = 9; return; }
    if (s.f === 'oni' && s.y <= 0 && !(this.kw > 0) && o.p) { let m = KIMARI.todoku, a = null; for (const z of Z) if (z !== o && z.p && !(V175 && this.mu?.get(z.id) > 0) && Math.abs(z.p[1] - o.p[1]) < KIMARI.takasa) { const d = Math.hypot(z.p[0] - o.p[0], z.p[2] - o.p[2]); if (d < m) { m = d; a = z; } } if (a) { if (!V175 || !this.miYaru(a.id, o.p, a.p)) { if (V175 && !this.miMada(a.id)) this.machi = { o: o.id, a: a.id, t: WAZA.mi.ato }; else tatta(a.id); } } } }
  bai() { this.okuru({ k: 'bai', id: this.id }); }
}
// 能力：湯けむり渡り＝向いている方へ一瞬で移る（跡に湯けむりが残るので、どこへ行ったかは見える）、早駆け＝少しの間だけ速く走る。鬼も逃げる人も同じように使える
export const WAZA = { tobu: { na: '瞬身の術', yasumi: 20, tooi: 8, tikai: 2.5 }, kake: { na: '重りを外す', yasumi: 24, byou: 3, bai: 2.4, iki: 2.5 /* 止まるか歩いている間、息が戻る速さの倍率 */, aruki: 2.2 /* これより遅ければ歩き(m/s) */ }, clock: { na: 'クロックアップ', na2: 'クロックオーバー', yasumi: 40, byou: 5, okure: .35 }, bun: { na: '影分身の術', na2: '天手力', kawaru: 20, yasumi: 26, byou: 8, haya: 4, kazu: 2, kaku: .7, sawaru: 1.2, ou: 4.3, hiraku: .5, tomeru: 2, osoi: .5 }, oku: { na: '飛雷神の印', yasumi: 3, kazu: 3, tooi: 14, haba: 1.3, hito: 12 }, tobi: { na: '飛雷神の術', yasumi: 25, tame: .3, tikai: 5, ushiro: 2.4 },
  ame: { na: '天手力', yasumi: 30 } /* 届く距離と向きは Bunshin.nerau */,
  mi: { na: '変わり身の術', byou: V184 ? 1.5 : 1, ato: V184 ? .3 : .2, yasumi: 15, kimeru: 40, muteki: 1, tikai: 6, tooi: 9 } /* 変わり身の術（逃げる人だけ）：byou=押した後の受け付ける秒、ato=触られた後に押しても間に合う秒、yasumi=空振りの後・kimeru=決まった後の、次に使えるまでの秒、muteki=移った後に触られない秒、tikai・tooi=移る距離 */,
  neru: { na: 'チャクラを練る', bai: 3, tooi: 28, tikai: 18 } /* 押し続けている間、待ち時間が減る速さが bai 倍になる（動けない）。tooi・tikai=練習相手が、鬼がこれより遠いと練り始め、これより近いとやめる距離(m) */ };   // yasumi=次に使えるまでの秒、tooi・tikai=移る距離(m)、byou=続く秒、bai=速さの倍率
/** 鬼の影分身（v183）：haya=速さ(m/s。鬼本人と同じ)、tobu=瞬身で詰める一番遠い距離(m)、tame=その前に足元から煙が出る秒、temae=相手の何m手前に出るか、tikai・tooi=相手がこの間の距離(m)の時に使う、hajime=出てから使えるまでの秒、
 *  mawari=2人目の回り込みを考え直す間の秒、saki=相手より何秒早く着ける見込みなら回るか */
export const KAGE = { haya: 4 * KIMARI.haya, tobu: 7, tame: .8, temae: 1.3, tikai: 3.5, tooi: 10, hajime: .6, mawari: .5, saki: 1 };
/** 術で遅くされている倍率（1=ふつう）。clock=クロックアップ中の人の id の集まり、tome=影分身に足止めされているか */
export const osoiBai = (clock, id, tome) => (clock.size && !clock.has(id) ? WAZA.clock.okure : 1) * (tome ? WAZA.bun.osoi : 1);
// ---------- 背後の気配（v184）。数はここだけを変える ----------
/** hikari=赤いにじみと足音が出始める距離(m)、byou=触られるまでがこの秒より短くなったらボタンが脈打つ、kieru=この秒だけ長くなったら脈打ちをやめる、sagasu=この道のり(m)までを調べる、okure=通信の遅れ(片道の秒)の、測る前の見込み */
export const KEHAI = { hikari: 6, byou: 1.1 /* 受け付け1.5秒より短くして、光った直後に押しても間に合うようにする */, kieru: .5, sagasu: 12, okure: .05 };
/** [時刻, 値…] の列の i 番目の値の、1秒あたりの変わり方と、時刻 t での値 */
const katamuki = (L, i, t) => { let a = 0, b = 0, c = 0, d = 0; for (const r of L) { a += r[0]; b += r[i]; } a /= L.length; b /= L.length; for (const r of L) { c += (r[0] - a) * (r[i] - b); d += (r[0] - a) ** 2; } const s = d > 1e-6 ? c / d : 0; return [s, b + s * (t - a)]; };
/** 速さ (vx,vz) のうち、向き (ux,uz) へ進む分。向きがだいたい合っていれば、そのままの速さとみなす（角を曲がる間は、向きが一瞬ずれても、すぐ後ろを同じ道でたどられるため） */
const sotte = (vx, vz, ux, uz) => { const v = Math.hypot(vx, vz), c = vx * ux + vz * uz; return Math.abs(c) > v * .6 ? Math.sign(c) * v : c; };
export class Kehai { constructor() { this.modosu(); }
  modosu() { this.R = new Map(); this.M = []; this.t = this.ma = 0; this.tuku = false; this.ph = 0; }
  /** 1コマ進める。me=自分の [x,y,z,向き]、teki=[{ id, p:[x,y,z], todoku 触れる距離, furui その場所が届いてからの秒, kimeru タッチを決めるのがほかの人なら 'oni'（鬼が決める）か 'hoka'、自分なら無し, okure 鬼との通信の遅れ(秒), mada まだ触れない残り秒, bai 術で遅い倍率 }]、michi(相手, 自分, 触れる距離)=触れるまでの道のり、回り道なら { l 道のり, oni 鬼の進む向き, boku 自分から鬼へ向かう道の向き }（oni_renshu.js の fureruMichi）
   *  答え：L=近い相手 [{ id, k 濃さ0〜1, w 向き（0=前、正=左、±π=後ろ）, ichi 一番危ない人か, fumu 今、足音を出すか }]、byou=触られるまでの秒、myaku=脈打ちの強さ（0=光らせない）、hado=脈打ちの波0〜1 */
  tick(dt, me, teki, michi) { const t = this.t += dt, HABA = .35, D = [], mm = this.M, mo = mm.at(-1); if (mo && Math.hypot(me[0] - mo[1], me[2] - mo[2]) > 2.5) mm.length = 0; mm.push([t, me[0], me[2]]); while (t - mm[0][0] > HABA) mm.shift(); const [ax] = katamuki(mm, 1, t), [az] = katamuki(mm, 2, t);
    for (const i of this.R.keys()) if (!teki.some(o => o.id === i)) this.R.delete(i);
    for (const o of teki) { let r = this.R.get(o.id); if (!r) this.R.set(o.id, r = { P: [], ho: 0, p: null }); if (r.p !== o.p) { const q = r.p; r.p = o.p; if (q && Math.hypot(o.p[0] - q[0], o.p[2] - q[2]) > 2.5) { r.P.length = 0; r.v = undefined; } r.P.push([t - o.furui, o.p[0], o.p[2]]); } while (r.P.length > 1 && t - r.P[0][0] > HABA + .15) r.P.shift();
      const [vx] = katamuki(r.P, 1, t), [vz] = katamuki(r.P, 2, t), v = Math.hypot(vx, vz), u = Math.min(.35, o.furui);   // 場所は0.1秒おきに届くので、その間は同じ速さで進めておく
      const q = [o.p[0] + vx * u, o.p[1], o.p[2] + vz * u]; let a = Math.hypot(q[0] - me[0], q[2] - me[2]) > KEHAI.sagasu ? Infinity : michi(q, me, o.todoku); if (a === Infinity && u) a = michi(o.p, me, o.todoku); const l = a.l ?? a; let saki = Infinity; if (o.tobu) { /* 分身の瞬身（v183）：煙が出ている間から、着いた後に触られるまでの秒を見込む */ const e = michi(o.tobu.p, me, o.todoku), n = e.l ?? e, X = me[0] - o.tobu.p[0], Z = me[2] - o.tobu.p[2], h = Math.hypot(X, Z) || 1, va = sotte(ax, az, ...(e.boku ?? [-X / h, -Z / h])), tika = o.tobu.haya + va; if (n < KEHAI.sagasu) { const g = Math.max(0, n - va * o.tobu.t); saki = Math.max(o.mada ?? 0, o.tobu.t + (g < .05 ? 0 : tika > .2 ? g / tika : Infinity)); } } 
      if (!(l < KEHAI.sagasu) || t - r.P[0][0] < .15) { r.v = undefined; if (saki < Infinity) D.push({ id: o.id, k: .3, w: 0, byou: saki, abunai: saki, fumu: false }); continue; }
      // 近づく速さ＝鬼が道なりにこちらへ来る速さ＋自分が道なりに鬼へ向かう速さ（逃げていれば負）。道のりの差から出すと、角で道の見積もりが跳んだ時に「急に近づいた」と間違える
      const X = me[0] - q[0], Z = me[2] - q[2], X1 = Math.hypot(X, Z) || 1, [ux, uz] = a.oni ?? [X / X1, Z / X1], [sx, sz] = a.boku ?? [-X / X1, -Z / X1], vo = sotte(vx, vz, ux, uz), va = sotte(ax, az, sx, sz); r.v = r.v === undefined ? vo + va : r.v + (vo + va - r.v) * (1 - Math.exp(-dt * 10));
      const tika = r.v, nokori = Math.max(0, l - (o.kimeru ? (o.kimeru === 'oni' ? vo * o.okure : 0) - va * (o.okure + .08) : 0) /* 通信の遅れの分：鬼はもう先におり、決める人からは自分が少し前の場所に見えている */), byou = Math.min(saki, Math.max(o.mada ?? 0, nokori < .05 ? 0 : tika > .2 ? Math.max(0, nokori / tika - (o.kimeru ? o.okure : 0) /* 押した知らせが届くまで */) : Infinity));
      const dx = o.p[0] - me[0], dz = o.p[2] - me[2], w = Math.atan2(-dx, -dz) - me[3], k = Math.min(1, Math.max(0, (KEHAI.hikari - nokori - o.todoku) / (KEHAI.hikari - 1.6))); r.ho += v * dt / (.68 + .13 * Math.max(0, v / (o.bai ?? 1) - 1.4)); const fumu = r.ho >= 1; if (fumu) r.ho %= 1; D.push({ id: o.id, k, w: Math.atan2(Math.sin(w), Math.cos(w)), byou, abunai: nokori / Math.max(.6, tika), fumu: fumu && k > 0 }); }
    const ichi = D.reduce((a, b) => !a || b.abunai < a.abunai ? b : a, null), byou = D.reduce((a, b) => Math.min(a, b.byou), Infinity); if (byou < KEHAI.byou + (this.tuku ? KEHAI.kieru : 0)) { this.tuku = true; this.ma = 0; } else if ((this.ma += dt) > .2) this.tuku = false; /* 一瞬だけ物の陰に入った時に、ちらつかせない */ const myaku = this.tuku ? Math.min(1, Math.max(.3, 1 - .7 * byou / KEHAI.byou)) : 0;   // 近いほど強く速く（1秒に1.4回→2.9回。1秒に3回を超える点滅にはしない）
    if (myaku) this.ph = (this.ph + dt * (.76 + 2.14 * myaku)) % 1; else this.ph = 0; return { L: D.filter(d => d.k > 0).map(d => ({ id: d.id, k: d.k, w: d.w, ichi: d === ichi, fumu: d.fumu })), byou, myaku, hado: myaku ? .5 - .5 * Math.cos(this.ph * 2 * Math.PI) : 0 }; } }
/** 画面の端ごとの赤の濃さ [左, 右, 下]。前にいる人は見えているので出さない。一番危ない1人を強く、ほかは半分 */
export const hasiIro = L => L.reduce((a, { k, w, ichi }) => { const q = k * (ichi ? 1 : .5), s = Math.sin(w), yoko = Math.min(1, Math.max(0, (Math.abs(s) - .35) / .5)) * (Math.cos(w) > .8 ? 0 : 1), usiro = Math.min(1, Math.max(0, -Math.cos(w) * 1.5)); return [Math.max(a[0], s > 0 ? q * yoko : 0), Math.max(a[1], s < 0 ? q * yoko : 0), Math.max(a[2], q * usiro)]; }, [0, 0, 0]);
/** 湯けむり渡りの行き先。向いている方の、街の道につながる立てる所のうち、一番遠い所（柵や段は越えられる）。無ければ null */
export function tobuSaki(chizu, x, z, yaw, { tooi, tikai } = WAZA.tobu) { if (!chizu?.omo) return null; const u = -Math.sin(yaw), v = -Math.cos(yaw); for (let d = tooi; d >= tikai; d -= .25) { const X = x + u * d, Z = z + v * d, k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) return [X, Z]; } return null; }
/** 変わり身の行き先：触られた所 p から6〜9mで、鬼（か分身）kara から見て横か後ろの、街の道につながる立てる所。無ければ null */
export function miSaki(chizu, kara, p, rnd = Math.random) { if (!chizu?.omo) return null; const { tikai, tooi } = WAZA.mi, L = [], a0 = rnd() * 6.283; for (let i = 0; i < 48; i++) for (let d = tikai + .3; d < tooi; d += .6) { const a = a0 + i * Math.PI / 24, X = p[0] + Math.cos(a) * d, Z = p[2] + Math.sin(a) * d, x = X - kara[0], z = Z - kara[2], w = Math.atan2(-x, -z) - kara[3]; if (Math.cos(w) > .35 /* 正面から左右70度の中 */ || Math.hypot(x, z) < tikai) continue; const k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) L.push([X, Z]); } return L[Math.min(L.length - 1, rnd() * L.length | 0)] ?? null; }
/** 湯の印：好きな所に3つまで置き、向いている方の印へ飛ぶ（4つ目を置くと、一番古い印が動く）。印はほかの人にも見え、飛ぶ少し前に行き先から湯けむりが上がるので、待ち伏せも避ける事もできる */
export class Shirushi { constructor() { this.M = new Map(); }
  /** 置く。入れた番号（0〜2）を返す */
  oku(id, p, i, t = null) { const L = this.M.get(id) ?? []; this.M.set(id, L); this.n = (this.n ?? 0) + 1; if (i === undefined) { i = Array.from({ length: WAZA.oku.kazu }, (_, j) => j).find(j => !L[j]); i ??= L.reduce((a, b, j) => b.n < L[a].n ? j : a, 0); } L[i] = { p, n: this.n, t, nokori: t ? WAZA.oku.hito : Infinity }; return i; }
  /** 人に付いた印は、その人と一緒に動き、時間が来るか、その人がいなくなると消える。basho(id)=その人の場所 [x,y,z] */
  ugoku(dt, basho) { for (const L of this.M.values()) L.forEach((o, i) => { if (!o?.t) return; const p = basho(o.t); if (!p || (o.nokori -= dt) <= 0) { L[i] = null; return; } o.p = [p[0], p[1], p[2]]; }); }
  /** 飛ぶ先：向いている方に一番近い印。近すぎる印は選ばない。無ければ null */
  saki(id, x, z, yaw) { let a = null; (this.M.get(id) ?? []).forEach((o, i) => { if (!o) return; const dx = o.p[0] - x, dz = o.p[2] - z, d = Math.hypot(dx, dz); if (d < WAZA.tobi.tikai) return; const w = Math.atan2(-dx, -dz) - yaw, k = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); if (!a || k < a.k) a = { i, k, d, p: o.p, t: o.t }; }); return a; }
  /** 番号で選んだ印（v176）。近すぎる印は tikai=true */
  no(id, i, x, z) { const o = this.M.get(id)?.[i]; if (!o) return null; const d = Math.hypot(o.p[0] - x, o.p[2] - z); return { i, d, p: o.p, t: o.t, tikai: d < WAZA.tobi.tikai }; } }
/** 印を投げる：向いている方へまっすぐ飛び、途中に人がいればその人に付く。いなければ、届く中で一番遠い立てる所に刺さる。戻り値 { x, z, t 付いた人の id } */
export function nageru(chizu, x, z, yaw, hito = [], { tooi, haba } = WAZA.oku) { const u = -Math.sin(yaw), v = -Math.cos(yaw); let s = [x, z], D = 0; for (let d = .5, ma = 0; d <= tooi && ma < 3; d += .25) { const X = x + u * d, Z = z + v * d, k = chizu.masu(X, Z); if (k >= 0 && chizu.omo[k] && chizu.free(X, Z)) { s = [X, Z]; D = d; ma = 0; } else ma += .25; }
  let a = null; for (const h of hito) { const dx = h.x - x, dz = h.z - z, d = dx * u + dz * v; if (d > .3 && d < D + .6 && Math.abs(dx * v - dz * u) < haba && (!a || d < a.d)) a = { d, h }; } return a ? { x: a.h.x, z: a.h.z, t: a.h.id } : { x: s[0], z: s[1], t: null }; }
export class Waza { constructor() { this.modosu(); }
  modosu() { this.ato = { tobu: 0, kake: 0, bun: 0, oku: 0, tobi: 0, clock: 0, mi: 0, ame: 0 }; this.hasiri = this.clock = this.kamae = 0; this.neru = false; }
  /** 待っている術があるか。鬼は変わり身を使えないので数えない */
  matu(oni = false) { for (const k in this.ato) if (this.ato[k] > 0 && !(oni && k === 'mi') && !(V198 && k === 'kake')) return true; return false; }
  /** haya=今の進む速さ(m/s。術で遅くされた分は除いた速さ) */
  tick(dt, haya = Infinity) { const n = this.neru ? WAZA.neru.bai : 1; /* 続いている術の残りは、練っても早くならない */ this.ikiN = V198 && this.ato.kake > 0 && !(this.hasiri > 0) && !this.neru && haya < WAZA.kake.aruki; for (const k in this.ato) this.ato[k] = Math.max(0, this.ato[k] - dt * (V198 && k === 'kake' ? this.ikiN ? WAZA.kake.iki : 1 : n)); this.hasiri = Math.max(0, this.hasiri - dt); this.clock = Math.max(0, this.clock - dt); this.kamae = Math.max(0, this.kamae - dt); }
  tsukau(k) { if (this.ato[k] > 0) return false; this.ato[k] = WAZA[k].yasumi; if (k === 'kake') this.hasiri = WAZA.kake.byou; if (k === 'clock') this.clock = WAZA.clock.byou; if (k === 'mi') this.kamae = WAZA.mi.byou; return true; }
  /** 変わり身が決まった */
  kimatta() { this.ato.mi = WAZA.mi.kimeru; this.kamae = 0; }
  /** クロックアップを途中でやめる（クロックオーバー）。残した時間の割合だけ、次に使えるまでの秒も短くなる */
  yameru() { if (this.clock <= 0) return false; const { yasumi, byou } = WAZA.clock; this.ato.clock = Math.max(1, this.ato.clock - yasumi * .7 * this.clock / byou); this.clock = 0; return true; }
  get bai() { return this.hasiri > 0 ? WAZA.kake.bai : 1; } }
/** 湯けむり分身：使った人と同じ姿が2人、左右へ走る。分身はタッチの相手にならず、鬼がさわると消える。出した人は、消える前に1回だけ分身と場所を入れ替われる
 *  どの人の画面でも、出した場所と向きから同じ計算で走らせる（位置は送らない） */
export class Bunshin { constructor(sekai) { this.sekai = sekai; this.M = new Map(); }
  deru(id, x, z, yaw, mae = 0) { const { kazu, kaku, byou } = WAZA.bun; this.M.set(id, Array.from({ length: kazu }, (_, i) => ({ id: `${id}#${i}`, nushi: id, i, ...this.mae(x, z, yaw, mae, i), yaw: yaw + (i % 2 ? -kaku : kaku), t: byou }))); if (V175) for (const b of this.M.get(id)) for (let i = 0; i < 6; i++) [b.x, b.z] = this.hanareru(b.x, b.z, .06); }
  /** 出る所：使った人の少し前の左右（本人の画面でも、煙の中から現れるのが見えるように）。壁があればその手前 */
  mae(x, z, yaw, d, i) { if (!d) return { x, z }; const s = i % 2 ? 1 : -1, [X, Z] = this.sekai.move(x, z, -Math.sin(yaw) * d + Math.cos(yaw) * s * d * .33, -Math.cos(yaw) * d - Math.sin(yaw) * s * d * .33); return { x: X, z: Z }; }
  /** 壁から0.5mより近ければ、離れる方へ max(m) まで寄せる。両側が壁の狭い路地では動かさない */
  hanareru(x, z, max) { const f = this.sekai.free; if (!f) return [x, z]; let u = 0, v = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); if (!f(x + c * .2, z + s * .2)) { u -= c; v -= s; } } const l = Math.hypot(u, v); return l < .35 ? [x, z] : this.sekai.move(x, z, u / l * max, v / l * max); }
  /** 進める（v175）。鬼の分身は近い人を追う。逃げる人の分身は、1人目が鬼へ向かい触れたら足止め、2人目が鬼から離れるおとり（鬼が触ると消える）。
   *  どれも道をたどって走り、進めない時は足を止める。michi=道の探し方（oni_renshu.js の bunMichi。無ければまっすぐ）。jibun=自分の id、shirase(b)=自分の分身の行き先が変わった時（ほかの画面と行き先をそろえるために送る） */
  ugoku(dt0, hito, oni, michi, clock = null, { jibun = null, shirase = null } = {}) { if (!V175) return this.ugokuMae(dt0, hito, oni, michi, clock); const K = [], tsukamae = [], kara = [], { haya, ou, sawaru } = WAZA.bun, O = hito.find(h => h.id === oni), kyori = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); dt0 = Math.min(dt0, .1); const tobi = this.matu ?? []; this.matu = null; this.hv ??= new Map(); if (V183) for (const h of hito) { const q = this.hv.get(h.id); if (!q || kyori(q, h) > 2.5) this.hv.set(h.id, { x: h.x, z: h.z, vx: 0, vz: 0 }); else { const k = 1 - Math.exp(-dt0 * 4); q.vx += ((h.x - q.x) / dt0 - q.vx) * k; q.vz += ((h.z - q.z) / dt0 - q.vz) * k; q.x = h.x; q.z = h.z; } }
    for (const [id, L] of this.M) { const dt = clock && !(clock.has ? clock.has(id) : clock === id) ? dt0 * WAZA.clock.okure : dt0, gawa = id === oni, nigeta = hito.filter(h => h.id !== oni && h.id !== id);
      const N = L.filter(b => { b.t -= dt; const kie = () => { K.push([b.x, this.sekai.floor(b.x, b.z), b.z]); return false; }; if (b.t <= 0) return kie(); const yaku = gawa || b.i % 2 === 0 ? 'ou' : 'nige'; if (b.yaku !== yaku) Object.assign(b, { yaku, a: null, g: null, D: null, mei: false, tM: 0 });
        const makase = b.mei && id !== jibun; b.tM -= dt; let v = haya, s = null;   // makase=出した人の画面から行き先が届いている
        if (yaku === 'ou') { const T = gawa ? nigeta : O ? [O] : []; let a = T.find(h => h.id === b.a); if (!a || b.tM <= 0 && !makase) { b.tM = .35; a = [...T].sort((p, q) => kyori(p, b) - kyori(q, b))[T.length > 1 ? b.i % 2 : 0]; if (a && a.id !== b.a) { b.a = a.id; if (id === jibun) shirase?.(b); } }
          if (a) { const oi = V183 && gawa; v = oi ? KAGE.haya : ou; if (oi) this.oni183(b, a, L, T.length, dt, michi, id === jibun || !b.mei, id === jibun ? shirase : null, tobi); const d = kyori(a, b); b.mati = b.saigo && d < 2.2 ? (b.mati ?? 0) + dt : 0; if (d < sawaru * (gawa ? .8 : 1) || b.mati > .4 /* 相手が物のかげの狭い所に立っていて、一番近くまで来てもあと少し届かない時 */) { tsukamae.push(a.id); kara.push({ id: a.id, nushi: id, x: b.x, z: b.z, yaw: b.yaw }); return kie(); } s = !michi || d < 2.5 && michi.massugu(b.x, b.z, a.x, a.z) ? [a.x, a.z] : b.F ? michi.eF(b, a, L.find(o => o.i === 0), dt) ?? michi.e(b, a.x, a.z, dt) : michi.e(b, a.x, a.z, dt); } }
        else if (O) { const d = kyori(O, b); if (d < sawaru) return kie(); if (!makase && (b.tM <= 0 || !b.g)) { b.tM = 1.4; const l = d || 1, g = michi ? michi.nige(b, O) : [b.x + (b.x - O.x) / l * 12, b.z + (b.z - O.z) / l * 12]; if (g && (!b.g || Math.hypot(g[0] - b.g[0], g[1] - b.g[1]) > 1)) { b.g = g; if (id === jibun) shirase?.(b); } } if (b.g) { if (Math.hypot(b.g[0] - b.x, b.g[1] - b.z) > .6) s = michi ? michi.e(b, ...b.g, dt) : b.g; else b.tM = Math.min(b.tM, .25); } }
        const h = b.i % 2 && L.find(o => o !== b); if (h && kyori(h, b) < .9) v *= .7;   // 2人が重なって走らないように、2人目が少し遅れる
        if (s) { const l = Math.hypot(s[0] - b.x, s[1] - b.z); if (l > .05) { const k = Math.min(1, v * dt / l), w = Math.atan2(-(s[0] - b.x), -(s[1] - b.z)) - b.yaw, [X, Z] = this.sekai.move(b.x, b.z, (s[0] - b.x) * k, (s[1] - b.z) * k); if (Math.hypot(X - b.x, Z - b.z) < v * dt * .25 && k < 1) b.gk = -1; /* 進めないので、道を探し直す */ b.x = X; b.z = Z; b.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-dt * 10)); } }
        [b.x, b.z] = this.hanareru(b.x, b.z, dt * (s && b.semai ? .4 : 1.5)); return true; }); N.length ? this.M.set(id, N) : this.M.delete(id); } return { K, tsukamae, kara, tobi }; }
  /** 鬼の分身の考え方（v183）。kimeru=行き先をこの画面で決めるか（出した人の画面か、出した人から知らせが来ない時）。tobi に { k:'tame'|'tobu', … } を足すと、画面側が煙を出す */
  oni183(b, a, L, nin, dt, michi, kimeru, shirase, tobi) { const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (b.syu) { if ((b.syu.t -= dt) <= 0) { const [x, z] = b.syu.p; tobi.push({ k: 'tobu', nushi: b.nushi, a: [b.x, b.z], b: [x, z] }); b.x = x; b.z = z; b.yaw = Math.atan2(-(a.x - x), -(a.z - z)); b.syu = null; b.gk = -1; b.m = null; } }
    else if (kimeru && !b.sumi && !b.F && WAZA.bun.byou - b.t > KAGE.hajime && d > KAGE.tikai && (d <= KAGE.tooi || b.t < 3.5)) { const p = this.syunSaki(b, a, michi); if (p) { this.tameru(b, p, tobi); shirase?.(b, 'tobu'); } }
    if (b.i !== 1 || !michi?.mawaru) return; if (b.F && (d < 3.5 || Math.hypot(b.F[0] - b.x, b.F[1] - b.z) < 1.2)) { b.F = null; b.gk = -1; b.tN = .5; if (kimeru) shirase?.(b); }
    if (kimeru && (b.tN = (b.tN ?? .15) - dt) <= 0) { b.tN = KAGE.mawari; const o = L.find(o => o.i === 0), F = nin === 1 && o && !b.syu && d > 4 ? michi.mawaru(b, a, o, this.hv.get(a.id)) : null; if (F || b.F) { if (!F) b.gk = -1; b.F = F; b.DF = null; shirase?.(b); } } }
  tameru(b, p, tobi = null) { b.sumi = true; b.syu = { t: KAGE.tame, p }; (tobi ?? (this.matu ??= [])).push({ k: 'tame', nushi: b.nushi, a: [b.x, b.z], b: p }); }
  /** 瞬身の行き先：今の相手の場所の、少し手前（追いかけて変えない）。届かなければ、届く中で一番近い所。立てない所・道のつながらない所は選ばない */
  syunSaki(b, a, michi) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), l = Math.min(KAGE.tobu, d - KAGE.temae), q = [b.x + dx / d * l, b.z + dz / d * l]; return michi?.tobi ? michi.tobi(b, a, q, KAGE) : this.sekai.free?.(...q) === false ? null : q; }
  /** ほかの画面で決まった瞬身 */
  syunMei(id, i, [x, , z, X, , Z]) { const b = (this.M.get(id) ?? []).find(b => b.i === i); if (!V183 || !b?.yaku || b.sumi || Math.hypot(X - x, Z - z) > KAGE.tobu + 2 || this.sekai.free?.(X, Z) === false) return; b.mei = true; b.x = x; b.z = z; this.tameru(b, [X, Z]); }
  /** 出した人の画面で決まった行き先（追う相手 a か、逃げる先 g）に合わせる。いる所が0.8mよりずれていたら、それも合わせる */
  meirei(id, i, a, [x, , z, gx, , gz], mawaru = false) { const b = (this.M.get(id) ?? []).find(b => b.i === i); if (!b?.yaku) return; b.mei = true; if (b.yaku === 'ou') { b.a = a; const F = V183 && mawaru ? [gx, gz] : null; if (F || b.F) { b.F = F; b.DF = null; b.gk = -1; } } else b.g = [gx, gz]; if (Math.hypot(b.x - x, b.z - z) > .8 && this.sekai.free?.(x, z) !== false) { b.x = x; b.z = z; b.gk = -1; } }
  /** v174 までの進め方（v152）。影分身が自分で考えて動く：鬼が出した分身は一番近い人を追い、逃げる人が出した分身は鬼から逃げる。
   *  hito=いる人全員 [{ id, x, z }]、oni=鬼の id、michi(x,z,X,Z)=X,Z へ向かう次の足場（練習相手と同じ道の探し方。無ければまっすぐ）。消えた分身の場所と、つかまえた相手を返す */
  ugokuMae(dt0, hito, oni, michi, clock = null /* クロックアップ中の人の id。その人以外の分身は遅くなる */) { const K = [], tsukamae = [], { haya, ou, hiraku, byou, sawaru } = WAZA.bun; dt0 = Math.min(dt0, .1); const O = hito.find(h => h.id === oni);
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
  kawaru(id, i, x, z) { const b = (this.M.get(id) ?? []).find(b => b.i === i); if (b) { b.x = x; b.z = z; b.gk = -1; } return b; }
  get zenin() { return [...this.M.values()].flat(); } }
// ---------- ボタンの指の動き（v176）。画面の部品は oni_waza.js ----------
/** nazoru=これより大きく動いたら見回しに変わる(px)、hajiku=これより動いたら「はじいた」(px)、ugoku=これより動いたら長押しにしない(px)、naga=長押しの秒、mi=変わり身だけは、指を離さなくてもこの秒で出す */
export const YUBI = { nazoru: 14, hajiku: 24, ugoku: 10, naga: .35, mi: .15 };
/** はじいた向き（右と下が正の px）→ 印の番号。左=0、左上=1、上=2。ほかの向きは null */
export function hajikiMuki(dx, dy) { const a = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360; return a < 60 || a > 215 ? null : a < 112.5 ? 2 : a < 157.5 ? 1 : 0; }
/** 飛雷神のボタンに置いた指1本。ボタンの中心 (cx,cy) と半径 r。離した時の答えは { k: 'muku' 向いた方へ飛ぶ | 'i' 選んだ印へ飛ぶ（i=番号）| 'yame' 何もしない } */
export class Hajiki { constructor(x, y, cx, cy, r) { Object.assign(this, { x0: x, y0: y, x, y, cx, cy, r, t: 0, soto: false, ugoita: false, naga: false }); this.ugoku(x, y); }
  ugoku(x, y) { this.x = x; this.y = y; if (this.d > YUBI.ugoku) this.ugoita = true; if (!this.naka) this.soto = true; if (this.erabu !== null) this.eranda = true; /* 一度でも印を選んだら、戻して離した時は取り消し（ボタンの中だけで動かした時も） */ }
  get d() { return Math.hypot(this.x - this.x0, this.y - this.y0); }
  get naka() { return Math.hypot(this.x - this.cx, this.y - this.cy) <= this.r; }
  /** 今、指している印。ボタンの外なら中心から、中なら置いた所からの向きで決める。1度外へ出てから中へ戻したら、取り消し */
  get erabu() { if (this.naga || this.naka && this.soto || this.d < YUBI.hajiku) return null; return this.naka ? hajikiMuki(this.x - this.x0, this.y - this.y0) : hajikiMuki(this.x - this.cx, this.y - this.cy); }
  /** 時間を進める。長押しが決まった時だけ true */
  tick(dt) { if (this.naga || this.ugoita || (this.t += dt) < YUBI.naga) return false; return this.naga = true; }
  /** 指を離した。mada=印を投げる待ち時間中か、byou=置いてからの秒。待ち時間中に長く押した時は、飛ばずに「まだ」と返す（v190。前は、印を付けるつもりで長く押すと飛んでしまった） */
  hanasu(mada = false, byou = 0) { if (V190 && mada && !this.naga && !this.ugoita && byou >= YUBI.naga) return { k: 'mada' }; if (this.naga) return { k: 'yame' }; const i = this.erabu; if (i !== null) return { k: 'i', i }; return { k: this.soto || this.eranda || this.d >= YUBI.hajiku ? 'yame' : 'muku' }; } }
