// 鬼ごっこの間に、朝 → 昼 → 夜と変える。残り時間は全員で同じなので、どの人の画面でも同じ時に変わる
import { KIMARI } from './oni_rule.js';
const JUN = [2, 0, 1];   // main.js の番号：2朝・0昼・1夜
/** 段階 f と残り秒 t から、今の時間帯。遊んでいない時は null */
export const jikantai = (f, t) => f === 'nige' ? JUN[0] : f === 'oni' ? JUN[Math.min(2, Math.max(0, Math.floor((1 - t / KIMARI.jikan) * 3)))] : null;
/** v157：昼の1分のうち、終わりの22秒は夕方（日が低く赤い）。夜へ直に変わらないようにする。?v157=old で夕方なし */
const V157 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v157') === 'old');
export const yuugata = (f, t) => V157 && f === 'oni' && t > KIMARI.jikan / 3 && t <= KIMARI.jikan / 3 + 22;
/** v182：昼夜を少しずつ変える。残り秒から、朝・昼・夕方・夜の割合を決める（部屋の全員が同じ値になる）。?v182=old で一瞬で変わる前の動き
 *  朝になるのは始まってから20秒、朝→昼は残り130〜110秒、昼→夕方は90〜70秒、夕方→夜は70〜50秒（前の境の120秒と60秒が真ん中） */
const V182 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v182') === 'old'), KAKERU = 20, HITO = { 2: { 2: 1, 0: 0, 3: 0, 1: 0 }, 0: { 2: 0, 0: 1, 3: 0, 1: 0 }, 3: { 2: 0, 0: 0, 3: 1, 1: 0 }, 1: { 2: 0, 0: 0, 3: 0, 1: 1 } };
const nameraka = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mazeru = (a, b, t) => ({ 2: a[2] + (b[2] - a[2]) * t, 0: a[0] + (b[0] - a[0]) * t, 3: a[3] + (b[3] - a[3]) * t, 1: a[1] + (b[1] - a[1]) * t });
/** 段階 f・残り秒 t・何回目か n から、時間帯の割合 {2 朝, 0 昼, 3 夕方, 1 夜}。moto＝始まる前の割合（無ければ、1回目は昼、2回目からは夜）。遊んでいない時は null */
export function wariai(f, t, n = 1, moto = null) { if (f !== 'nige' && f !== 'oni') return null; const J = KIMARI.jikan, a = J * 2 / 3, b = J / 3, tatta = f === 'nige' ? KIMARI.nige - t : KIMARI.nige + J - t; if (tatta < KAKERU) return mazeru(moto ?? HITO[n > 1 ? 1 : 0], HITO[2], nameraka(tatta / KAKERU));
  if (t > a - KAKERU / 2) return mazeru(HITO[2], HITO[0], nameraka((a + KAKERU / 2 - t) / KAKERU)); if (!V157) return mazeru(HITO[0], HITO[1], nameraka((b + KAKERU / 2 - t) / KAKERU));
  return t > b + KAKERU / 2 ? mazeru(HITO[0], HITO[3], nameraka((b + KAKERU * 1.5 - t) / KAKERU)) : mazeru(HITO[3], HITO[1], nameraka((b + KAKERU / 2 - t) / KAKERU)); }
function tokiKawari182(app) { const H = app.hiru, asobi = f => f === 'nige' || f === 'oni'; let te = -1, n = -1, maeF = null, motoN = -1, moto = null, tozMae = null;
  document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', e => { if (e.isTrusted) te = n; }));
  return (s, toz = null) => { n = s.n;
    if (asobi(s.f) && s.n !== motoN) { moto = s.f === 'nige' && maeF && !asobi(maeF) ? H.w : null; motoN = s.n; }   // 始まりを見ていた人は、その時の空から朝へ。途中から入った人は、回の番号から
    maeF = s.f; if (toz !== null) { if (toz !== tozMae || omo(H.saki) !== toz) H.osu(toz); tozMae = toz; return; } tozMae = null;
    const v = te === s.n ? null : wariai(s.f, s.t, s.n, moto); if (v) H.awaseru(v, s.n); else if (te !== s.n) H.hanasu(); }; }
const omo = w => [2, 0, 3, 1].reduce((a, b) => w[b] > w[a] ? b : a);
export function tokiKawari(app) { if (V182 && app.hiru) return tokiKawari182(app); let te = -1, n = -1, moto = null, machi = false; const B = m => document.querySelector(`[data-m="${m}"]`);
  // 自分でボタンを押した人は、その回は自動で変えない
  document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', e => { if (e.isTrusted) te = n; }));
  /** 今の画面の写しを上に重ねて、約1.6秒でうすく消す。描いた直後（同じ仕事の中）でないと、画面の中身が取れない */
  const kaeru = (m, y) => { const g = app.renderer.domElement, c = document.createElement('canvas'), k = Math.min(1, 900 / g.width); c.width = g.width * k; c.height = g.height * k; try { c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;transition:opacity 1.6s ease-in-out'; g.after(c); setTimeout(() => { c.style.opacity = 0; }, 60); setTimeout(() => c.remove(), 1800); } catch { } if (y === undefined) B(m)?.onclick?.(); /* 追いかけている間はボタンを押せなくしてあり、click() では動かない */ else app.yuuKae(y); };
  return (s, toz = null) => { n = s.n; const m = toz ?? (te === s.n ? null : jikantai(s.f, s.t)); if (m === null || m === app.toki || m === moto || !app.junbiZumi) { if (m === app.toki) { moto = null; const y = m === 0 && toz === null && te !== s.n && yuugata(s.f, s.t); if (app.yuuKae && app.junbiZumi && y !== app.yuu && !machi) { machi = true; queueMicrotask(() => { kaeru(0, y); machi = false; }); } } return; } moto = m; queueMicrotask(() => kaeru(m)); }; }
