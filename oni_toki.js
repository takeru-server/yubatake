// 鬼ごっこの間に、朝 → 昼 → 夜と変える。残り時間は全員で同じなので、どの人の画面でも同じ時に変わる
import { KIMARI } from './oni_rule.js';
const JUN = [2, 0, 1];   // main.js の番号：2朝・0昼・1夜
/** 段階 f と残り秒 t から、今の時間帯。遊んでいない時は null */
export const jikantai = (f, t) => f === 'nige' ? JUN[0] : f === 'oni' ? JUN[Math.min(2, Math.max(0, Math.floor((1 - t / KIMARI.jikan) * 3)))] : null;
/** v157：昼の1分のうち、終わりの22秒は夕方（日が低く赤い）。夜へ直に変わらないようにする。?v157=old で夕方なし */
const V157 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v157') === 'old');
export const yuugata = (f, t) => V157 && f === 'oni' && t > KIMARI.jikan / 3 && t <= KIMARI.jikan / 3 + 22;
export function tokiKawari(app) { let te = -1, n = -1, moto = null, machi = false; const B = m => document.querySelector(`[data-m="${m}"]`);
  // 自分でボタンを押した人は、その回は自動で変えない
  document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', e => { if (e.isTrusted) te = n; }));
  /** 今の画面の写しを上に重ねて、約1.6秒でうすく消す。描いた直後（同じ仕事の中）でないと、画面の中身が取れない */
  const kaeru = (m, y) => { const g = app.renderer.domElement, c = document.createElement('canvas'), k = Math.min(1, 900 / g.width); c.width = g.width * k; c.height = g.height * k; try { c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;transition:opacity 1.6s ease-in-out'; g.after(c); setTimeout(() => { c.style.opacity = 0; }, 60); setTimeout(() => c.remove(), 1800); } catch { } if (y === undefined) B(m)?.onclick?.(); /* 追いかけている間はボタンを押せなくしてあり、click() では動かない */ else app.yuuKae(y); };
  return (s, toz = null) => { n = s.n; const m = toz ?? (te === s.n ? null : jikantai(s.f, s.t)); if (m === null || m === app.toki || m === moto || !app.junbiZumi) { if (m === app.toki) { moto = null; const y = m === 0 && toz === null && te !== s.n && yuugata(s.f, s.t); if (app.yuuKae && app.junbiZumi && y !== app.yuu && !machi) { machi = true; queueMicrotask(() => { kaeru(0, y); machi = false; }); } } return; } moto = m; queueMicrotask(() => kaeru(m)); }; }
