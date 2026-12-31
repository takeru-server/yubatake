// v201：術の音。録音は使わず、全部を計算で作る（本家の音の写しではない）。前は、どの術も雑音の高さを変えただけだった。?v201=old で前の音
export const V201 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v201') === 'old');
const PI2 = 2 * Math.PI, cl = (x, a, b) => Math.min(b, Math.max(a, x));
function dai(byou, SR) {   // 音を重ねていく台
  const N = Math.round(byou * SR), o = new Float32Array(N); let s = 9176; const r = () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0) >>> 0) / 2147483648 - 1;
  const naru = (t0, h, f) => { const a = Math.max(0, Math.round(t0 * SR)), n = Math.min(N, a + Math.round(h * SR)); for (let i = a; i < n; i++) o[i] += f((i - a) / SR, (i - a) / (h * SR)); };
  const agaru = (t, a) => 1 - Math.exp(-t / a);
  return { o, r, naru,
    /** 風・煙：雑音を、高さ f(割合) の帯で切り出す。q＝帯の細さ、low＝低い側を全部通す */
    kaze(t0, h, f, e, q = 1.2, low = false) { let l = 0, b = 0; naru(t0, h, (t, u) => { const F = 2 * Math.sin(Math.PI * cl(f(u), 20, SR / 6.5) / SR), n = r(); l += F * b; const hi = n - l - b / q; b += F * hi; return (low ? l : b / Math.sqrt(q)) * e(t, u); }); },
    /** 音程のある音 */
    koe(t0, h, f, e, w = Math.sin) { let p = 0; naru(t0, h, (t, u) => { p += PI2 * f(u, t) / SR; return w(p) * e(t, u); }); },
    /** 木・鉄を打つ音：いくつかの高さが、別々の速さで消える */
    utsu(t0, L, v) { for (const [f, d, a] of L) naru(t0, d * 7, t => Math.sin(PI2 * f * t) * Math.exp(-t / d) * agaru(t, .0004) * a * v); },
    /** 腹に響く「ドンッ」 */
    don(t0, a, z, d, v) { this.koe(t0, d * 6, (u, t) => z + (a - z) * Math.exp(-t / (d * .28)), t => Math.exp(-t / d) * agaru(t, .002) * v); },
    /** 煙がはじける「ボンッ」 */
    bon(t0, v = 1) { this.don(t0, 210, 52, .085, .95 * v); this.kaze(t0, .5, u => 3200 * Math.exp(-u * 5) + 260, t => Math.exp(-t / .075) * agaru(t, .001) * 1.5 * v, .8, true); this.kaze(t0 + .03, .9, u => 1500 - 900 * u, (t, u) => agaru(t, .03) * (1 - u) ** 3 * .30 * v, .7); },
    /** 印を結ぶ、手の打ち合う短い音 */
    inn(t0, n, aida = .062, v = .5) { for (let i = 0; i < n; i++) { this.kaze(t0 + i * aida, .05, () => 1500 + 420 * (i % 3), t => Math.exp(-t / .008) * v * 2.2, 2.2); this.don(t0 + i * aida, 420, 210, .010, v * .5); } },
    /** 金物の「キィン」 */
    kin(t0, f, v, d = .28) { this.utsu(t0, [[f, d, .5], [f * 1.503, d * .7, .36], [f * 2.76, d * .4, .26], [f * 4.07, d * .22, .16], [f * 1.004, d, .4]], v); } };
}
const bi = (a, z) => u => a * (z / a) ** u, yama = (p, k = 2) => (t, u) => (u < p ? (u / p) ** k : ((1 - u) / (1 - p)) ** k);
const T = {
  bun: [1.5, d => { d.inn(0, 3); d.bon(.20); d.bon(.285, .72); d.bon(.345, .5); }],                                        // 影分身：印 → 煙が3つ
  mi: [1.35, d => { d.bon(0); const K = [[410, .050, .8], [690, .036, .6], [1130, .022, .42], [1840, .012, .3]]; d.utsu(.17, K, .9); d.utsu(.33, K.map(([f, a, b]) => [f * 1.07, a, b]), .48); d.utsu(.43, K.map(([f, a, b]) => [f * .96, a, b]), .24); }],   // 変わり身：煙 → 丸太が転がる
  tobu: [.75, d => { d.kaze(0, .30, u => u < .45 ? 500 + 9500 * u : 4775 - 6400 * (u - .45), yama(.42, 1.6), 2.0); d.kaze(0, .30, bi(260, 900), yama(.4), 1.2); d.don(.10, 150, 60, .04, .5); d.kaze(.14, .55, () => 4200, (t, u) => (1 - u) ** 2 * .22 * (.5 + .5 * Math.sin(PI2 * 27 * t)), 1.4); }],   // 瞬身：風切りと木の葉
  kake: [1.7, d => { d.kin(0, 310, .55, .16); d.don(.13, 130, 34, .20, 1.5); d.kaze(.13, .8, u => 1100 * Math.exp(-u * 4) + 90, t => Math.exp(-t / .16) * 1.8, .7, true); for (let i = 0; i < 9; i++) d.kaze(.24 + .055 * i + .02 * d.r(), .06, () => 900 + 700 * d.r() * .5, t => Math.exp(-t / .012) * .42 * (1 - i / 11), 2); d.kaze(.55, .9, bi(420, 2600), yama(.35), 1.3); }],   // 重り：鎖が鳴り、地面に落ち、風が立つ
  oku: [.95, d => { d.kaze(0, .16, bi(2600, 6200), yama(.3), 2.2); d.kaze(.05, .28, () => 3400, (t, u) => (1 - u) * .5 * Math.max(0, Math.sin(PI2 * 34 * t)), 2); d.don(.34, 330, 120, .02, .8); d.kaze(.34, .05, () => 2600, t => Math.exp(-t / .007) * 1.2, 1.5); d.kin(.342, 2150, .34, .16); }],   // クナイを投げ、刺さる
  tobi: [1.05, d => { d.kaze(0, .95, bi(260, 3600), (t, u) => u ** 1.8 * .9 * (.7 + .3 * Math.sin(PI2 * (9 + 22 * u) * t)), 2.4); for (const [k, a] of [[1, .30], [1.5, .2], [2.01, .16]]) d.koe(0, .95, bi(170 * k, 760 * k), (t, u) => u ** 1.6 * a * (1 - u ** 14)); }],   // 飛雷神の溜め
  tonda: [1.2, d => { d.kaze(0, .13, bi(6500, 700), (t, u) => (1 - u) ** .7 * 1.5, 1.6); d.don(.045, 240, 44, .10, 1.2); d.kin(.03, 1720, .30, .22); for (let i = 0; i < 14; i++) d.kaze(.06 + .4 * (i / 14) ** 1.4, .022, () => 5200 + 1500 * d.r(), t => Math.exp(-t / .004) * .8 * (1 - i / 15), 1.2); }],   // 飛んだ瞬間：閃光と火花
  clock: [1.7, d => { d.koe(0, 1.2, bi(980, 52), (t, u) => (1 - u) * .55 * Math.min(1, t / .01), p => Math.sin(p + .8 * Math.sin(p * .5))); d.kaze(0, .9, bi(5200, 160), (t, u) => (1 - u) ** 1.5 * .9, 2.5); d.don(.10, 120, 36, .26, 1.1); let t = .22; for (let i = 0; i < 6; i++) { d.utsu(t, [[2350 - 190 * i, .010, .8], [3900 - 300 * i, .006, .5]], .55 - .06 * i); t += .10 + .055 * i; } }],   // 時の流れが遅くなる：下がる音と、間のびする刻み
  yame: [.8, d => { d.koe(0, .5, bi(150, 720), yama(.75, 1.5), p => .5 * Math.sin(p) + .2 * Math.sin(2 * p)); d.kaze(0, .5, bi(300, 3200), yama(.7), 1.8); d.don(.40, 160, 70, .05, .6); }],   // 元の速さへ戻る
  kawari: [1.35, d => { d.kaze(0, .20, bi(300, 4200), (t, u) => u ** 2.2 * 1.3, 2); d.koe(0, .20, bi(90, 420), (t, u) => u ** 2 * .6); d.don(.205, 190, 38, .15, 1.35); d.kaze(.205, .3, bi(3600, 240), t => Math.exp(-t / .05) * 1.1, 1, true); for (const [f, a] of [[196, .34], [207.5, .26], [588, .16], [831, .10]]) d.koe(.21, 1.05, () => f, t => Math.exp(-t / .28) * a, p => Math.sin(p + 1.6 * Math.sin(p * 1.414))); }],   // 天手力：吸いこまれ、場所が入れ替わる
  neru: [1.5, d => { for (const [k, a] of [[1, .42], [1.498, .22], [2.01, .16], [3.0, .07]]) d.koe(0, 1.4, u => (74 + 74 * u) * k, (t, u) => yama(.55, 1.2)(t, u) * a * (.78 + .22 * Math.sin(PI2 * 7 * t))); d.kaze(0, 1.4, bi(280, 1500), (t, u) => yama(.6, 1.4)(t, u) * .7 * (.6 + .4 * Math.sin(PI2 * (5 + 6 * u) * t)), 2); }],   // チャクラを練る：低いうなりが立ち上る
};
export const JUTSU_OTO = Object.keys(T);
/** 術 k の音（-1〜1）。短い響きを足し、大きさをそろえて返す */
export function makeJutsu(k, SR = 44100) {
  const [h, f] = T[k] ?? T.tobu, d = dai(h, SR); f(d); const o = d.o, N = o.length, w = new Float32Array(N);
  for (const [ms, g] of [[29.7, .60], [37.1, .57], [41.3, .55], [47.9, .52]]) { const n = Math.round(ms * SR / 1000), b = new Float32Array(n); let l = 0; for (let i = 0; i < N; i++) { const y = b[i % n]; l += (y - l) * .45; b[i % n] = o[i] + l * g; w[i] += y * .25; } }   // 建物に囲まれた広場の短い響き
  let l = 0, m = 0; for (let i = 0; i < N; i++) { const x = o[i] + w[i] * .30; l += (x - l) * .003; o[i] = Math.tanh((x - l) * 1.25); m = Math.max(m, Math.abs(o[i])); }
  const e = Math.round(.06 * SR); for (let i = 0; i < N; i++) o[i] *= .92 / (m || 1) * Math.min(1, (N - 1 - i) / e); return o; }
