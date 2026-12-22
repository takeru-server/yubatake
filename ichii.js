// 一井本館。写真は貼らず、写真から測った寸法で窓まで立体に作る（質感は tools/make_ichii.py）
// 位置：客室の窓の間隔・高さ、左端、低層部の柱の間隔（5.42m）はCC0写真 1130-02 から計算。右端・奥行き・裏・1階は推定
import * as THREE from 'three';
import { hotelKit } from './hotel.js';
export function buildIchii({ frame, block, put, prism, text, plane, scene, U, C, roofM }) {
  const { sf, mT, alu, dark, pipeM, rnd, push, pane, wall, mould, pipe, sash, vecs } = hotelKit({ block, put, U }), mWall = sf('ichii/wall.jpg', [15, 8]), mSide = sf('ichii/side.jpg', [13, 8]), mBase = sf('ichii/base.jpg', [18, 4]);

  // ---- 高い棟 ----
  const T1 = 31.1, P1 = 15.7, base = 15, f = frame([29.85, -47.9], [29.35, -15.5]), e = frame([29.35, -15.5], [60.4, -15.5]), U0 = 3.084, X0 = 2.4, COL = [0, 1.45, 3.16, 4.59, 6.28, 7.73].map(c => X0 + U0 * (.55 + c)), WW = U0 * .95, WH = 1.49, TOP = 30.09, FL = 2.72, DEP = .2;
  { const inner = [vecs(f, .02, -.6), vecs(f, f.L - .02, -.6), [60.3, -16.1], [61, -37], [60.2, -47.2]]; prism(inner, base, T1, mT, C.gray); push(frame([60.2, -47.2], [29.85, -47.9]), mT, [[0, base, 0], [30.3, base, 0], [30.3, T1, 0], [0, T1, 0]], [[0, 0], [8, 0], [8, 5], [0, 5]]);
    const holes = [], sills = [[0, 0], [.52, 0], [.56, -.04], [.56, -.17], [.50, -.19], [.24, -.36], [0, -.42]]; COL.forEach((c, i) => { for (let r = 0; r < 5; r++) { const y = TOP - r * FL, a = c, b = c + WW; holes.push([a, b, y - WH, y]); const v = [0, 0, 1, 2, 1, 0, 3][rnd() * 7 | 0]; pane(f, a, b, y - WH, y, -DEP + .01, v, rnd() < .42); sash(f, a, b, y - WH, y, DEP, [.345, .69]); block(f, a + WW * .36, a + WW * .68, y - WH + .17, y - WH + .21, -DEP + .05, -DEP + .1, alu); mould(f, a - .42, b + .42, y - WH, sills, mT, .34);
        if (i % 2 === 0 && i > 0 || i === 1) for (const o of i === 1 ? [.75] : [WW + .72, WW + 1.12]) { const g = new THREE.SphereGeometry(.085, 8, 5, 0, 6.3, 0, 1.6); g.rotateX(Math.PI / 2); g.rotateY(f.ry); g.translate(...f.p((i === 1 ? a + WW : a) + o, y + .12 - (o > WW + 1 ? .12 : 0), .0)); put(g, pipeM); } } });
    wall(f, f.L, base, T1, mWall, holes, DEP);
    for (const c of [COL[1], COL[5]]) for (const o of [-.62, -.40]) { pipe(f, c + o, base, T1 - .1, .13, .055); for (let y = 16.4; y < T1; y += 1.55) block(f, c + o - .1, c + o + .1, y, y + .05, 0, .2, pipeM); }
    // 屋上すぐ下の庇、右端の角は側面へ回り込む
    const cor = [[0, .9], [1.15, .9], [1.15, .55], [.98, .48], [.98, .32], [.42, .02], [0, -.06]]; mould(f, .9, f.L + .5, T1 - .1, cor); mould(e, -.5, 10, T1 - .1, cor); block(f, 0, f.L, T1 + .8, T1 + 1.05, -.6, .25, mT);
    block(f, 0, 7.4, T1 + .7, T1 + 3.6, -.5, .2, mT); { const m = text('一井', 5, 2.3, { fg: '#5b574f' }); plane(f, 1, 5.7, T1 + 1, T1 + 3.3, .23, m); } for (const [a, b, c, d] of [[.7, 6, 1, 1.05], [.7, 6, 3.3, 3.35], [.7, .75, 1, 3.35], [5.95, 6, 1, 3.35]]) block(f, a, b, T1 + c, T1 + d, .2, .25, dark);
    block(f, 10, 25, T1 + .7, T1 + 3.6, -16, -5, mT); block(f, 13, 17, T1 + 3.6, T1 + 5, -13, -8, C.gray); for (let i = 0; i < 5; i++) block(f, 27 + i * 1.3, 28 + i * 1.3, T1 + .8, T1 + 2, -5, -4, alu);
    // 低層部の屋根ごしに見える帯窓
    for (let s = 12.7; s < f.L - .5; s += 5.3) { pane(f, s, s + 4.4, 15, 16.42, .05, 3, rnd() < .7); sash(f, s, s + 4.4, 15, 16.42, -.06, [.125, .25, .375, .5, .625, .75, .875], dark, .05); block(f, s + 4.4, s + 5.3, 15, 16.45, .02, .1, dark); } block(f, 12.6, f.L, 16.42, 16.55, 0, .16, dark);
    // 右の側面：細い窓
    const sh = []; for (const [x, dy] of [[4.2, 0], [7.4, 1.2]]) for (let r = 0; r < 5; r++) { const y = 28.6 - dy - r * FL; sh.push([x, x + .75, y - 1.55, y]); pane(e, x, x + .75, y - 1.55, y, -.17, 3, rnd() < .3); sash(e, x, x + .75, y - 1.55, y, .18, [], dark, .06); block(e, x - .1, x + .85, y - 1.63, y - 1.55, 0, .1, mT); } wall(e, e.L, base, T1, mSide, sh, .18); pipe(e, 11.6, base, T1, .1, .06); pipe(e, 20, base, T1, .1, .06); block(e, 19.4, e.L, base, T1, 0, .02, mT); }

  // ---- 洋風の低層部 ----
  const p = frame([29.77, -51.43], [29.1, -7.19]), q = frame([29.1, -7.19], [59.9, -9.5]); prism([vecs(p, .02, -.9), vecs(p, p.L - .9, -.9), vecs(q, q.L, -.9), [61.06, -37.07], [60.24, -50.68]], 4, P1 - .9, dark, C.gray);
  // 手すり子：つぼ形
  const bal = new THREE.LatheGeometry([[.075, 0], [.075, .06], [.045, .10], [.085, .24], [.05, .46], [.045, .54], [.075, .58], [.075, .64]].map(a => new THREE.Vector2(...a)), 8);
  for (const s of [p, q]) { const ps = []; for (let x = .75; x < s.L; x += 5.42) ps.push(x); if (s.L - ps.at(-1) > 2) ps.push(s.L - .55); const holes = []; for (let i = 0; i + 1 < ps.length; i++) { const w = ps[i + 1] - ps[i]; if (w < 3.4) continue; const m = (ps[i] + ps[i + 1]) / 2, h = w / 2 - .78; holes.push([m - h, m + h, 10.55, 12.55]); pane(s, m - h, m + h, 10.55, 12.55, -.27, 3, rnd() < .8); sash(s, m - h, m + h, 10.55, 12.55, .28, [.25, .5, .75], dark, .07); holes.push([m - h - .4, m + h + .4, 6.2, 8.75]); pane(s, m - h - .4, m + h + .4, 6.2, 8.75, -.5, 3, true); sash(s, m - h - .4, m + h + .4, 6.2, 8.75, .5, [.2, .4, .6, .8], dark, .08);
        for (const [y0, y1] of [[12.95, 13.85], [9.25, 10.05]]) { const a = m - h - .25, b = m + h + .25; for (const t of [[a, b, y0, y0 + .07], [a, b, y1 - .07, y1], [a, a + .07, y0, y1], [b - .07, b, y0, y1]]) block(s, ...t, 0, .06, mT); } block(s, m - .6, m + .6, 9.45, 9.85, 0, .05, mT); mould(s, m - h - .35, m + h + .35, 12.95, [[0, .12], [.24, .12], [.24, .02], [.1, -.14], [0, -.2]]); mould(s, m - h - .2, m + h + .2, 10.55, [[0, .03], [.17, .03], [.17, -.07], [0, -.14]]); }
    wall(s, s.L, 5, 15, mBase, holes, .3);
    for (const x of ps) { block(s, x - .55, x + .55, 5, 14, 0, .20, mT); block(s, x - .68, x + .68, 5, 5.9, 0, .30, mT); block(s, x - .66, x + .66, 10.15, 10.42, 0, .32, mT); block(s, x - .66, x + .66, 13.78, 14, 0, .34, mT); for (const t of [[x - .3, x + .3, 12.95, 13], [x - .3, x + .3, 13.5, 13.55], [x - .3, x - .25, 12.95, 13.55], [x + .25, x + .3, 12.95, 13.55]]) block(s, ...t, .2, .24, mT); block(s, x - .5, x + .5, 14.9, 15.95, -.1, .72, mT); block(s, x - .6, x + .6, 15.95, 16.08, -.2, .82, mT); for (const t of [[x - .3, x + .3, 15.1, 15.14], [x - .3, x + .3, 15.7, 15.74], [x - .3, x - .26, 15.1, 15.74], [x + .26, x + .3, 15.1, 15.74]]) block(s, ...t, .72, .75, mT); }
    mould(s, 0, s.L, 10.1, [[0, .3], [.14, .3], [.26, .22], [.26, .08], [.10, 0], [0, -.05]]); mould(s, 0, s.L, 8.95, [[0, .22], [.34, .22], [.34, .1], [.12, -.04], [0, -.1]]);
    mould(s, -.6, s.L, 14, [[0, .92], [.95, .92], [.95, .74], [.82, .66], [.72, .52], [.56, .48], [.56, .30], [.30, .26], [.22, .06], [0, 0]]); for (let x = .3; x < s.L; x += .32) block(s, x, x + .16, 14.3, 14.47, .3, .5, mT); for (let x = 0; x < s.L; x += 1.28) block(s, x + .02, x + .2, 14.2, 14.5, .28, .66, mT);
    for (let x = .2; x < s.L; x += .30) { if (ps.some(v => Math.abs(v - x) < .62)) continue; const g = bal.clone(); g.translate(...s.p(x, 14.98, .42)); put(g, mT); } mould(s, 0, s.L, 15.62, [[.26, .14], [.60, .14], [.60, .04], [.54, 0], [.30, 0], [.26, .04]]); block(s, 0, s.L, 14.9, 14.99, .24, .62, mT); }
}
