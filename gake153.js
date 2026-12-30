// v153：滝の崖を、クラウドで計算した角ばった岩の形にする（tools/v153/naosu.py が assets/v153/ を作る）。?v153=old で前の姿
import { hodoku } from './yomi.js';
const Q = new URLSearchParams(location.search), IRU = !['v153', 'v105', 'v95', 'v79', 'v63', 'v59', 'v53', 'v50'].some(k => Q.get(k) === 'old'), N = 181653;
const LO = [-5.892775535583496, -0.4778036459802343, 19.90382194519043], SC = [0.000412097141203509, 0.0001439879828316176, 0.0003450426433689483];   // naosu.py が書き出す値
const bin = IRU ? fetch('./assets/v153/gake.t.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { console.warn('v153: 崖の形が読めないので、前の形のまま', e); return null; }) : null;
/** 崖の点（CLIFF.pos）の下から151行を、新しい位置で書きかえる。前の割れ目の印（ak6）は新しい形と合わないので消す。使えない時は false */
export async function gake153(C, ak) { const b = await bin; if (!b || C.w !== 401) return false; const q = new Uint16Array(hodoku(b, [[0, N, 2, [3, 1203]]]), 0, N); for (let i = 0; i < N; i++) C.pos[i] = LO[i % 3] + q[i] * SC[i % 3]; ak.fill(0); return true; }
/** 点の法線を、絵を焼いた時と同じ数え方（全部の升目）で計算する。スマホは三角を4分の1に減らすので、減らした形から計算すると絵の面の向きとずれる */
export function hou153(p, n, w, h) { n.fill(0); const T = (a, b, c) => { const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; } };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = (j * w + i) * 3, b = a + 3, d = a + w * 3, c = d + 3; T(a, b, c); T(a, c, d); } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } }
