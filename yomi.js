// 読み込みの順番と、小さく詰めた形のデータの読み方。main.js がいちばん先に読む
import * as THREE from 'three';
export const V88 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v88') !== 'old';   // v88：西の河原通りと光泉寺の街灯の明かり、光泉寺の手前の5段、一井の横の酒瓶、祠、車寄せの天井。?v88=old で前の姿
/** 形のデータと一覧：index.html が先にまとめて取り始めている（window.SAKI）。無ければその場で取る */
export const saki = u => { const p = globalThis.SAKI?.[u]; if (!p) return fetch(u); if (u.endsWith('.bin')) delete globalThis.SAKI[u]; return p.then(r => u.endsWith('.bin') ? r : r.clone(), () => fetch(u)); };   // 一覧（json）は2か所で読む物があるので写しを渡す
/** tools/make_tsume.py が詰めた物を、元の並びに戻す。tz＝[始まり, 個数, 1個のバイト数, 差を取った間隔] */
export function hodoku(buf, tz) {
  const src = new Uint8Array(buf), out = new ArrayBuffer(buf.byteLength); new Uint8Array(out).set(src);
  for (const [o, n, b, lag] of tz) { const a = new (b === 4 ? Uint32Array : b === 2 ? Uint16Array : Uint8Array)(out, o, n);
    for (let i = 0; i < n; i++) { const z = (b === 1 ? src[o + i] : b === 2 ? src[o + i] | src[o + n + i] << 8 : src[o + i] | src[o + n + i] << 8 | src[o + 2 * n + i] << 16 | src[o + 3 * n + i] << 24) >>> 0; a[i] = (z >>> 1) ^ -(z & 1); }
    for (let k = lag.length - 1; k >= 0; k--) { const l = lag[k]; for (let i = l; i < n; i++) a[i] += a[i - l]; } }
  return out; }
// 夜だけに使う絵（窓明かり・夜の焼き込み）は、昼と朝に開いた人には表示のあとで読む。それまでは黒＝光らない
const YORU = /(_e\.(jpg|webp)|\/yo\.webp|\/ura_night\.webp)$/, hiru = typeof location !== 'undefined' && new URLSearchParams(location.search).get('t') !== 'night', L0 = THREE.TextureLoader.prototype.load;
let ato = [], nMi = 0, sumi = null; const machi = [];
const mada = new Set();   // まだ届いていない絵（夜の絵は入れない）
/** この絵がまだ届いていないか。写し（clone）は元と同じ source を持つので、source で見る */
export const matteiru = t => mada.has(t.source);
const owari = () => { if (!--nMi) for (const f of machi.splice(0)) f(); };
THREE.TextureLoader.prototype.load = function (u, ok, pr, ng) {
  if (ato && hiru && YORU.test(u)) { const t = new THREE.Texture(); ato.push(() => new Promise(r => L0.call(this, u, q => { t.image = q.image; t.needsUpdate = true; ok?.(t); r(); }, pr, e => { ng?.(e); r(); }))); return t; }
  nMi++; let t; const z = () => { mada.delete(t?.source); owari(); }; t = L0.call(this, u, q => { ok?.(q); z(); }, pr, e => { ng?.(e); z(); }); mada.add(t.source); return t; };
/** 今の時間に要る絵がそろうまで待つ（最大 ms ミリ秒）。先に1枚ずつGPUへ渡す案は、PCで測ると約3秒遅くなったので入れていない */
export const eMachi = ms => Promise.race([new Promise(r => nMi ? machi.push(r) : r()), new Promise(r => setTimeout(r, ms))]);
/** 夜の絵を読む。2回目からは同じ約束を返す */
export const yoruYomi = () => sumi ??= (() => { const q = ato; ato = null; return Promise.all(q.map(f => f())); })();
