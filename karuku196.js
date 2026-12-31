// v196：見た目を変えずに、1コマの描画を軽くする。?v196=old で前の動き
// 遠い時だけ、画面の1〜2点より細かい違いしか無い粗い形に替える。1つの形に「細かい形」「粗い形」を続けて入れておき、描く範囲だけを替えるので、描く回数も読み込む量も増えない
import * as THREE from 'three';
const Q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
export const V196 = Q.get('v196') !== 'old';
const L = [], v = new THREE.Vector3(); let id = 0;
const mi = () => { const c = globalThis.window?.__app?.camera?.position; if (!c) return; for (const e of L) { let d = 1e9; for (const b of e.H) d = Math.min(d, b.distanceToPoint(c)); const t = V196 && !api.moto && d > (e.tooi ? e.r * .93 : e.r); if (t !== e.tooi) { e.tooi = t; e.g.setDrawRange(...(t ? e.ato : e.mae)); } } };   // 境目で行き来してもちらつかないよう、戻す距離は7%近くする
/** g：形。mae・ato：細かい形・粗い形の範囲 [始め, 数]。H：物のある範囲（Box3 の列）。r：この距離（m）より遠ければ粗い形 */
export function tooku(g, mae, ato, H, r) { L.push({ g, mae, ato, H, r, tooi: false }); g.setDrawRange(...mae); id ||= setInterval(mi, 120); }
/** 2つの形（番号なし・同じ種類の値）を続けて1つにする */
export function tsunagu(a, b) { const g = new THREE.BufferGeometry(), n = a.attributes.position.count, m = b.attributes.position.count; for (const k in a.attributes) { const p = a.attributes[k], q = b.attributes[k], A = new p.array.constructor(p.array.length + q.array.length); A.set(p.array); A.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(A, p.itemSize, p.normalized)); } return [g, [0, n], [n, m]]; }
/** 木（ki.bin）の粗い形：枝の板は細かく折ってあるので、抜いてもずれが e(m) に届かない折り目だけを抜く。幹と枝の筒はそのまま。P：点、I：三角形の番号 */
export function itaHerasu(P, I, e) { const T = [], hi = (x, y, z) => Math.hypot(P[x * 3] - (P[y * 3] + P[z * 3]) / 2, P[x * 3 + 1] - (P[y * 3 + 1] + P[z * 3 + 1]) / 2, P[x * 3 + 2] - (P[y * 3 + 2] + P[z * 3 + 2]) / 2); let S = [];
  for (let k = 0; k < I.length;) { const a = I[k], b = I[k + 1], c = I[k + 2]; if (c === a + 1 && b > c && I[k + 3] === c && I[k + 4] === b && I[k + 5] === b + 1) { S.push([a, b, c, b + 1]); k += 6; } else { T.push(a, b, c); k += 3; } }
  for (const u of [true, false]) { const A = new Map(S.map(q => [q[0], q])), sumi = new Set(), O = []; for (const q of S) { if (sumi.has(q)) continue; sumi.add(q); const [a, b, c, d] = q, p = A.get(u ? b : c); if (p && !sumi.has(p) && (u ? p[2] === d && Math.max(hi(b, a, p[1]), hi(d, c, p[3])) < e : p[1] === d && Math.max(hi(c, a, p[2]), hi(d, b, p[3])) < e)) { sumi.add(p); O.push(u ? [a, p[1], c, p[3]] : [a, b, p[2], p[3]]); } else O.push(q); } S = O; }
  for (const [a, b, c, d] of S) T.push(a, b, c, c, b, d); return T; }
export const api = { L, moto: !V196, mi };   // moto＝前の形に戻す（測る時に使う）
if (typeof window !== 'undefined') window.__v196 = api;
