// 試すページの置き方：平らな石畳（x -13〜13, z -6〜8）、店1軒と列、行き交う人
import { Machi } from './machi.js';
export const MISE = { x: 3.2, z: -4.2, dx: 0, dz: 1, w: 3.6, d: 2.4 };                       // 店の前面の真ん中、列の伸びる向き、幅、奥行き
export const world = { free: (x, z) => x > -14 && x < 14 && z > -6 && z < 8 && !(x > MISE.x - MISE.w / 2 - .25 && x < MISE.x + MISE.w / 2 + .25 && z < MISE.z + .25) };
const FUKU = { otona: ['daun'], ko: ['daun'], tosi: ['daun'], mise: ['daun'] };
export function narabetate(ugoki, n, seed = 1) {
  const M = new Machi(ugoki, world, seed), r = () => M.rnd(), saki = p => { const s = p.x < 0 ? 1 : -1; p.iku = [s * (11.5 + r()), -1.5 + r() * 8.5]; }; M.uretaKazu = 0;
  const m = M.mise_(MISE), sei = () => { const k = r(); return k < .12 ? { kata: 'ko', sin: .66 + r() * .12, aruki: 'aruku_ko', hayasa: 1.12 } : k < .26 ? { kata: 'tosi', sin: .88 + r() * .06, aruki: 'aruku_tosi' } : { kata: 'otona', sin: .90 + r() * .14, aruki: r() < .3 ? 'aruku_ko' : 'aruku' }; };
  m.ten = M.hito({ x: MISE.x, z: MISE.z - .32, yaw: 0, kata: 'mise', jotai: 'tatu', sin: .98 }); const nr = Math.min(6, Math.round(n * .22) + 1);
  for (let i = 0; i < nr; i++) { const [x, z] = M.basyo(m, i), p = M.hito({ x, z, yaw: Math.PI, ...sei(), jotai: 'narabi', taiki: 'matu', mt: r() * 5 }); p.m = m; p.ban = i; m.retu.push(p); }
  for (let i = 0; i < Math.max(1, n * .08 | 0); i++) M.hito({ x: -6 + i * 1.7, z: 6.6 + r() * .6, yaw: Math.PI + (r() - .5), jotai: 'tatu', taiki: i % 2 ? 'sumaho' : 'satuei', sin: .92 + r() * .1 });
  while (M.P.length < n) { const k = Math.min(n - M.P.length, r() < .45 ? 1 : r() < .7 ? 2 : r() < .6 ? 3 : 4); let x, z; for (let t = 0; t < 60; t++) { x = -12 + r() * 24; z = -2 + r() * 8.5; if (world.free(x, z) && world.free(x, z - 1) && M.P.every(o => Math.hypot(o.x - x, o.z - z) > (t < 40 ? 1.7 : .8))) break; } const s = r() < .5 ? 1 : -1, l = M.hito({ x, z, yaw: s * Math.PI / 2, ...sei() }); l.iku = [s * 12, z]; if (l.kata !== 'otona' && k > 1) { l.kata = 'otona'; l.sin = .95; l.aruki = 'aruku_ko'; }
    for (let j = 1; j < k; j++) { const yo = (j % 2 ? 1 : -1) * .64 * (j > 2 ? 0 : 1), at = j > 2 ? .9 : .05 + r() * .15, c = Math.cos(l.yaw), q = Math.sin(l.yaw); M.hito({ x: x + c * yo - q * at, z: z - q * yo - c * at, yaw: l.yaw, ...sei(), ture: l, yoko: yo, ato: at }); } }
  M.tuita = p => { if (p.kata === 'otona' && !M.P.some(o => o.ture === p) && m.retu.length < 6 && r() < .5) M.narabe(m, p); else { p.iku = null; saki(p); } }; M.owatta = p => { M.uretaKazu++; p.iku = [p.x > MISE.x ? 12 : 12 * (r() < .5 ? 1 : -1), 1 + r() * 5]; };
  return M; }
