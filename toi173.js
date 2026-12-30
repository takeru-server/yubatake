// v173：滝の上の樋の口（写真 1129-08・1129-17）と、夜の樋の灯り（1128-16）。?v173=old で前の姿
// 前は、奥行き1mの薄い升に横木が1.3mおきに載り、はしごに見えた。7本の樋が落ちる「受けの升」と、湯が縁まで満ちた「深い箱」の2つに分ける。寸法は写真を見て決めた推定
export const V173 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v173') === 'old');
/** 受けの升（uke）と深い箱（fuka）。z0・z1：内のり、y：湯の面 */
export const UKE = { z0: 16.26, z1: 16.84, y: 4.56 }, FUKA = { z0: 16.94, z1: 17.72, y: 4.44 };
const MIZO = [2.15, -.35, -2.6], MW = .86;   // 受けの升から深い箱へ湯があふれる切れ目
/** 7本の樋の口から、受けの升へ落ちる湯の帯の終わりの列。[z の増え, 高さ, 幅] */
export const ochiguchi = y0 => [[.05, y0 - .012, .27], [.10, y0 - .05, .262], [.145, y0 - .12, .255], [.18, UKE.y + .01, .25]];
/** 木の部分。box は main.js の箱を置く関数（同じ木はまとめて描かれる） */
export function kuchiKi({ box, mHi, mDark, mBar, x0, x1, hw, chx }) { const w = x0 - x1, xc = (x0 + x1) / 2, f = FUKA, u = UKE, soko = 3.74;
  // 深い箱：手前の厚い板は、滝の樋の所だけ切る
  const ita = (a, b, z, y, h, t, m = mHi) => box(Math.abs(a - b), h, t, m, (a + b) / 2, y - h / 2, z), fy = f.y + .055, k0 = chx + hw + .05, k1 = chx - hw - .05;
  ita(x0 + .06, k0, f.z1 + .055, fy, fy - soko, .11); if (k1 - x1 > .03) ita(k1, x1 - .06, f.z1 + .055, fy, fy - soko, .11); ita(k0, k1, f.z1 + .055, f.y - .10, f.y - .10 - soko, .11);
  for (const x of [x0, x1]) { box(.11, fy - soko, f.z1 - f.z0, mHi, x, (fy + soko) / 2, (f.z0 + f.z1) / 2); box(.10, u.y + .07 - soko, u.z1 - u.z0 + .1, mHi, x, (u.y + .07 + soko) / 2, (u.z0 + u.z1) / 2); }
  // 仕切りの板：切れ目の間だけ高い
  const zs = (u.z1 + f.z0) / 2, uy = u.y + .06, e = [x0, ...MIZO.flatMap(x => [x + MW / 2, x - MW / 2]), x1]; for (let i = 0; i < e.length; i += 2) ita(e[i], e[i + 1], zs, uy, uy - soko, .10); for (const x of MIZO) ita(x + MW / 2, x - MW / 2, zs, u.y - .025, u.y - .025 - soko, .10);
  ita(x0, x1, u.z0 - .03, u.y - .02, .60, .06, mDark);   // 樋の下の奥の板
  // 受けの升の上の太い枠：長い2本と、間をつなぐ短い木
  const yb = uy + .055; for (const z of [zs, u.z0 + .01]) if (z === zs) box(w + .3, .11, .15, mBar, xc, yb, z); for (const x of [x0 - .25, 1.05, -1.5, x1 + .2]) box(.15, .10, u.z1 - u.z0 + .16, mBar, x, yb + .012, (u.z0 + u.z1) / 2 + .02);
  box(w - .1, .03, .10, mDark, xc, f.y - .035, f.z0 + (f.z1 - f.z0) * .42);   // 湯の下に透ける縦の板
}
/** 湯の面と落ち口。ribbon の行の並びを1つの面にまとめて返す：[行の組, …]。行は main.js の ribbon と同じ [点の列, 流れの位置, 速さ, 番号] */
export function kuchiYu(V3, x0, x1) { const S = [-1, -.5, 0, .5, 1], f = FUKA, u = UKE, o = [], men = (q, id, sp) => { const r = []; for (let j = 0; j <= 10; j++) { const x = x0 - .05 + (x1 - x0 + .1) * j / 10; r.push([S.map(s => new V3(x, q.y, (q.z0 + q.z1) / 2 + s * (q.z1 - q.z0) / 2)), x0 - x, sp, id]); } return r; };
  o.push(men(u, .3, .7), men(f, .6, .9)); for (const x of MIZO) o.push([[u.z1 - .06, u.y, 0], [u.z1 + .02, u.y - .004, .1], [f.z0 - .005, u.y - .012, .2], [f.z0 + .05, u.y - .05, .3], [f.z0 + .075, f.y + .004, .42]].map(([z, y, t]) => [S.map(s => new V3(x + s * MW / 2 * .97, y, z)), t, 1.2, .4 + x * .1])); return o; }
