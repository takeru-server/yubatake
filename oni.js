// 鬼ごっこの画面。湯畑（main.js・sanpo.js）はそのまま使い、ここでは表示とやり取りだけを足す。空から見る操作と視点選びは、隠れた人が見えてしまうので使えない（oni.html の見た目の指定で隠す）
import { Heya, KIMARI, BASHO, namae } from './oni_rule.js';
import { konoNaka, toku } from './oni_tsunagi.js';
const el = (t, id, s) => { const e = document.createElement(t); e.id = id; if (s) e.textContent = s; return e; };
// 部屋の名前：URL の #heya=… を使う。無ければ、当てられにくい名前を作って URL に入れる（そのURLを送った相手と同じ部屋になる）。?tame=1 は同じブラウザの中だけでつなぐ試し用
const TAME = new URLSearchParams(location.search).get('tame') === '1', heyaNa = (new URLSearchParams(location.hash.slice(1)).get('heya') || '').replace(/[^\w-]/g, '').slice(0, 24) || [...crypto.getRandomValues(new Uint8Array(10))].map(v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
history.replaceState(null, '', '#heya=' + heyaNa); let jo = 'tsunagichu';
const hyou = el('div', 'oHyou'), dai = el('b', 'oDai', '鬼ごっこ'), setsu = el('div', 'oSetsu'), yaji = el('div', 'oYaji'), botan = el('button', 'oBotan', '始める'); botan.type = 'button'; const sasou = el('button', 'oSasou', 'URLを送って誘う'); sasou.type = 'button'; yaji.append(el('i', 'oYa', '↑'), el('span', 'oM')); hyou.append(dai, setsu, yaji, botan, sasou); document.body.append(hyou); { const m = document.querySelector('#menu summary'); if (m) m.textContent = '朝・昼・夜'; }
const iri = el('form', 'oIri'), waku = el('input', 'oNa'), hairu = el('button', 'oHairu', '入る'); waku.maxLength = 10; waku.placeholder = '名前（10文字まで）'; waku.autocomplete = 'off'; try { waku.value = localStorage.getItem('yubatakeOniNa') || ''; } catch { } iri.append(el('b', '', '鬼ごっこに入る'), el('p', '', '鬼にさわられたら鬼を交代します。' + KIMARI.jikan / 60 + '分たった時に鬼の人が負けです。'), waku, hairu); document.body.append(iri); hyou.hidden = true;
let H = null, S = null, T = null, maeN = 0, maeOni = null, maeF = '';
const kaku = (e, s) => { if (e.textContent !== s) e.textContent = s; }, id = () => (crypto.randomUUID?.() ?? String(Math.random()).slice(2) + Date.now()), fun = t => `${Math.floor(Math.ceil(t) / 60)}:${String(Math.ceil(t) % 60).padStart(2, '0')}`;
export function hairuYo(na) { if (H) return H; na = namae(na); try { localStorage.setItem('yubatakeOniNa', na); } catch { } T = (TAME ? konoNaka : toku)(heyaNa, m => H?.uke(m), j => jo = j); H = new Heya({ id: id(), na, okuru: m => T.okuru(m) }); iri.remove(); hyou.hidden = false; return H; }
iri.addEventListener('submit', e => { e.preventDefault(); waku.blur(); hairuYo(waku.value); }); botan.onclick = () => { H?.hajimeru(); botan.blur(); }; sasou.onclick = async () => { const url = location.origin + location.pathname + '#heya=' + heyaNa; sasou.blur(); try { if (navigator.share) await navigator.share({ title: '湯畑で鬼ごっこ', url }); else { await navigator.clipboard.writeText(url); kaku(sasou, 'URLを写しました'); setTimeout(() => kaku(sasou, 'URLを送って誘う'), 2500); } } catch (e) { if (e?.name !== 'AbortError') prompt('このURLを送ってください', url); } };
addEventListener('pagehide', () => { H?.bai(); T?.tojiru(); }); addEventListener('pageshow', e => { if (e.persisted && H) location.reload(); }); for (const n of ['keydown', 'pointerdown']) iri.addEventListener(n, e => e.stopPropagation());
function hyouji(p) { const s = H.st, Z = H.zenin, na = i => Z.find(z => z.id === i)?.na ?? 'だれか', boku = s.oni === H.id, asobi = s.f === 'nige' || s.f === 'oni';
  hyou.className = asobi ? boku ? 'oni' : 'nige' : ''; botan.hidden = asobi || Z.length < 2; sasou.hidden = asobi || jo !== 'tsunagatta'; kaku(botan, s.f === 'owari' ? 'もう1回' : '始める');
  if (s.f === 'matsu') { kaku(dai, `鬼ごっこ　${Z.length}人`); kaku(setsu, Z.length < 2 ? jo === 'tsunagatta' ? 'ほかの人が入るのを待っています' : jo === 'dame' ? 'つながりません。電波を確かめてください（つなぎ直しています）' : '部屋につないでいます…' : Z.map(z => z.na).join('、')); }
  if (s.f === 'nige') { kaku(dai, boku ? 'あなたが鬼です' : `鬼は ${na(s.oni)}。逃げてください`); kaku(setsu, boku ? `あと${Math.ceil(s.t)}秒で動けます` : `あと${Math.ceil(s.t)}秒で鬼が動きます`); }
  if (s.f === 'oni') { kaku(dai, boku ? `あなたが鬼　${fun(s.t)}` : `鬼は ${na(s.oni)}　${fun(s.t)}`); kaku(setsu, s.y > 0 ? `鬼が交代しました（あと${Math.ceil(s.y)}秒はさわれません）` : boku ? '近づくとタッチになります' : '近づかれるとタッチされます'); }
  if (s.f === 'owari') { kaku(dai, boku ? '時間です。あなたの負けです' : `時間です。${na(s.oni)}の負けです`); kaku(setsu, 'もう1回遊べます'); }
  let a = null; if (asobi) for (const z of Z) if (z.id !== H.id && z.p && (boku || z.id === s.oni)) { const d = Math.hypot(z.p[0] - p.x, z.p[2] - p.z); if (!a || d < a.d) a = { d, z }; }   // 鬼には一番近い人、逃げる人には鬼の、向きと距離を出す
  yaji.hidden = !a; if (a) { const w = Math.atan2(a.z.p[0] - p.x, -(a.z.p[2] - p.z)) + p.yaw; yaji.firstChild.style.transform = `rotate(${w.toFixed(2)}rad)`; kaku(yaji.lastChild, `${a.z.na}まで ${Math.round(a.d)}m`); } }
function mawasu(dt) { const p = S.getPose(); if (!p || !H) return; const t = Math.min(dt, 1000) / 1000; H.tick(t, [p.x, p.y, p.z, p.yaw].map(v => +v.toFixed(2))); const s = H.st, boku = s.oni === H.id;
  if (s.n !== maeN && s.f === 'nige') { maeN = s.n; const i = s.ban.indexOf(H.id); if (i >= 0) { const [x, z] = BASHO[i % BASHO.length]; S.teleport(x, z, Math.atan2(x, z)); } }
  S.bairitsu = s.f === 'nige' && boku ? 0 : s.f === 'oni' && boku ? s.y > 0 ? 0 : KIMARI.haya : 1;   // 鬼は逃げる時間と交代の直後は動けず、そのあとは少し速い
  if ((s.oni !== maeOni || s.f !== maeF) && boku && s.f !== 'matsu') navigator.vibrate?.(200); maeOni = s.oni; maeF = s.f;
  S.setOthers([...H.hito.values()].filter(h => h.p).map(h => ({ id: h.id, name: (h.id === s.oni && s.f !== 'matsu' ? '鬼 ' : '') + h.na, x: h.p[0], y: h.p[1], z: h.p[2], yaw: h.p[3] }))); hyouji(p); }
const mt = setInterval(() => { S = window.Sanpo; if (!S?.getPose()) return; clearInterval(mt); const m = S.tick; S.tick = dt => { m(dt); mawasu(dt); }; if (!S.walking) S.start(); }, 200);
window.__oni = { hairuYo, heyaNa, get T() { return T; }, get jo() { return jo; }, get H() { return H; } };
