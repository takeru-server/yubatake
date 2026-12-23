// 歩き回る操作（PCとスマホ）。main.js とのつなぎは tools/sanpo_つなぎ.md を参照。つなぎが無いときは何もしない。
// 座標は main.js と同じ（単位m、x=滝を正面に見て右、y=高さ、z=湯が流れる向き）。向き yaw は three.js と同じで、0 が -z 向き、増えると左へ回る（ラジアン）。
export const ME = 1.55, HABA = .32, HAYASA = 1.4, HAYAARUKI = 4.0;   // 目の高さ、体の半径、歩く速さ、小走りの速さ
export const START = { x: -10.3, z: 6, to: [0, 4.5] };                // 最初の立ち位置（西側の柵の外の道）と、最初に向く所（樋の下流側）
export const HANI = [-58.2, 46, -86, 62];                                // 歩ける範囲 x0,x1,z0,z1。これより外は作り込みが粗い

// ---------- 計算だけの部分（画面が無くても動く。単体テストの対象） ----------
export const mukiTo = (dx, dz) => Math.atan2(-dx, -dz);                // (dx,dz) の方を向く yaw
export const chijime = a => Math.atan2(Math.sin(a), Math.cos(a));      // 角度を -π〜π にする
const RAD = Math.PI / 180;
// 縦長の画面で横の視野が minH 度より狭くなるときだけ、縦の視野を maxV 度まで広げる。横長の画面では base のまま
export function shiya(base, aspect, minH = 40, maxV = 80) { const v = 2 * Math.atan(Math.tan(minH * RAD / 2) / aspect) / RAD; return Math.max(base, Math.min(v, maxV)); }
// キー・スティックの入力（右 sx、前 sf、長さ1まで）を、向き yaw の地面の上の速度に直す
export function sokudo(sx, sf, yaw, v) { const l = Math.hypot(sx, sf), k = l > 1 ? v / l : v, s = Math.sin(yaw), c = Math.cos(yaw); return [(sx * c - sf * s) * k, (-sx * s - sf * c) * k]; }
const nameraka = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// スティックの倒し具合 l（輪の縁で1。指が輪の外へ出ると1より大きい）から歩く速さ(m/s)を決める。小さく倒すとゆっくり、中ほど〜8割は普通の歩き、縁まで倒すと早歩き
export const taoshi = (l, dead = .14) => HAYASA * nameraka(dead, .5, l) + (HAYAARUKI - HAYASA) * nameraka(.8, 1, l);
// スティックの指の位置（中心からの画素）を入力に直す。中心近くは無視する。v は、いっぱいに入力したときの速さ
export function stick(dx, dy, R, dead = .14) { const l = Math.hypot(dx, dy) / R; if (l < dead) return { sx: 0, sf: 0, v: HAYASA, kx: dx, ky: dy }; const h = taoshi(l, dead), m = Math.min(1, h / HAYASA), u = dx / (l * R), v = dy / (l * R), q = Math.min(l, 1) * R; return { sx: u * m, sf: -v * m, v: Math.max(HAYASA, h), kx: u * q, ky: v * q }; }
export const naka = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };

// 足湯の湯船の形（ashiyu.js が描き、下の makeWorld が通れない所にする）。位置は地図と写真から、寸法は推定
export const YUKE = { A: [-10.985, -2.52], B: [-13.535, -2.58], s0: -.14, s1: 2.69, d0: .14, d1: -6.04, rim: .34, y: 6.2 };   // 湯けむり亭：A→B が横(s)、奥行きは d
export const TAKI = { c: [2.2, 34.5], r: 4.1, a0: 23 * RAD, a1: 88 * RAD, rim: .34, y: 1.06, hi: { x: 6.8, z: 35.25, w: .5 } };   // 滝の湯：c を中心にした弧。hi は石碑
/** 滝の湯の湯船の輪郭（そら豆・ひょうたん形）。o だけ外へ広げる。前半が道の側、後半が滝の側 */
export function yubune(o = 0, n = 34) { const { c, r, a0, a1 } = TAKI, P = []; for (const g of [1, -1]) for (let i = 0; i < n; i++) { const t = Math.sin((i + .5) / n * Math.PI - Math.PI / 2) * g, a = (a0 + a1) / 2 + (a1 - a0) / 2 * t, w = (.70 - .15 * Math.exp(-((t * 3) ** 2)) + .07 * t) * Math.sqrt(1 - t ** 6); P.push([c[0] + Math.cos(a) * (r + g * w), c[1] + Math.sin(a) * (r + g * w)]); }
  return o ? P.map((p, i) => { const q = P[(i + P.length - 1) % P.length], s = P[(i + 1) % P.length], u = s[0] - q[0], v = s[1] - q[1], l = Math.hypot(u, v); return [p[0] + v / l * o, p[1] - u / l * o]; }) : P; }

// 射的の店の並び（shateki.js）。s=湯畑側の角から坂の上へ、d=2階の通路の先から道へ。高さと寸法は tools/make_shateki.py と同じ。?shateki=old なら前のまま
export const SHATEKI = typeof location === 'undefined' || new URLSearchParams(location.search).get('shateki') !== 'old';
const shaW = (s, d) => [-14.47 - .93564 * s + .35296 * d, -53.12 - .35296 * s - .93564 * d];
export const SHA = { W: shaW, id: 605085502, F: 11.22,
  naka: [[2.07, -2.07], [24.9, -2.07], [24.9, 0], [30.3, 0], [30.3, -23.3], [24.4, -23.3], [24.4, -7.45], [6.75, -7.45], [6.75, -4.9], [2.07, -4.9]].map(p => shaW(...p)),   // 店の中（入れない所）
  sen: [[[24.9, 0], [0, 0], [0, -6.06], [5.42, -6.06]], [[-.05, -7.36], [6.75, -7.36]], [[0, -.05], [-1.18, -.05], [-1.18, -3.3], [0, -3.3]]].map(L => L.map(p => shaW(...p))) };   // 柵と壁：通路の縁、階段の両わき、繕の前の縁台
const TATEMONO_NASHI = new Set([898032026, 898032029, 12857069, 955188993, 955188994, 955188997, 605309935, 605309933, 896878999, 896879000, 896879001, 954910747]);   // 地図の輪郭のうち、画面では別の形で作ってあるか、作っていない建物
const SAKU0 = [[11.4, 3.1], [11.5, .4], [11.8, -5.5], [11.95, -7.8], [12.12, -9.8], [11.3, -14.2], [7.6, -23.2], [5.35, -32.3], [4.1, -34.6], [2.6, -35.8], [.8, -36.2], [-2.3, -35.5], [-6.5, -34], [-7.9, -33.1], [-9.2, -31.4], [-10.6, -26.3], [-11, -21.8], [-11.05, -14.2], [-10.5, -7.8], [-9.7, -3.7], [-8.8, -1.3], [-7.7, 1.8], [-7.2, 3.2], [-6.6, 4.6], [-6.35, 5.6], [-6.1, 8], [-5.75, 10.8]];
const az = (x, z) => [-6.75 + x * .5 - z * .866, 33.8 + x * .866 + z * .5];   // 左のあずまや（main.js と同じ置き方）
// 地面より上にある床：坂は a→b、w は幅の半分
// dan：段のある階段。i=足を置いた段の番号、y=その段の高さ（main.js が描く踏み板と同じ）
const YS = 7.38;   // 射的の店の石段の下の高さ
const YUKA = [{ a: [...az(-4.3, -.36), 3.37], b: [...az(2.5, -.36), 3.37], w: 2.05 }, { a: [...az(-4.1, -2.1), 3.37], b: [...az(-2.7, -1.3), 3.37], w: 1.2 }, { a: [...az(-7.24, .08), 4.5], b: [...az(-3.89, -1.98), 3.37], w: .87, dan: { i: t => Math.min(8, t * 9 | 0), y: i => 4.5 - .113 * (i + 1) } }, { a: [...az(2.46, .62), 3.37], b: [...az(6.88, .62), .5], w: 1.0, dan: { i: t => Math.min(16, t * 17 | 0), y: i => 3.40 - 2.87 * (i + 1) / 18 } }, { a: [8.35, 20, 4.6], b: [8, 31.4, .85], w: .85, dan: { i: t => Math.min(22, Math.max(0, Math.round((11.4 * t - .2) / .5))), y: i => 4.545 - 3.65 * i / 22 } }, { a: [8.35, 20.1, 4.53], b: [9.72, 8.8, 5], w: 1.45 }, { a: [10.1, 3.2, 5], b: [10.1, 8.8, 5], w: 1.7 }, ...(typeof location === 'undefined' || new URLSearchParams(location.search).get('goza') !== 'old' ? [{ a: [4.41, -83.45, 9.02], b: [11.16, -78.84, 9.02], w: 1.1 }, { a: [11.0, -77.75, 8.87], b: [12.1, -79.55, 8.87], w: .35 }] : []), ...(SHATEKI ? [[[0, -1.03], [24.9, -1.03], 1.05], [[1.03, 0], [1.03, -4.95], 1.05], [[0, -5.48], [6.75, -5.48], .6], [[6.1, -4.9], [6.1, -7.4], .67], [[-.35, -6.68], [5.45, -6.68], .64, { i: t => Math.min(19, t * 20 | 0), y: i => YS + (11.22 - YS) * (i + 1) / 20 }]].map(([a, b, w, dan]) => ({ a: [...shaW(...a), dan ? YS : 11.22], b: [...shaW(...b), 11.22], w, dan })) : [])];   // 最後は東の見晴らし台。地面との間に幅20cmほどの溝があるので、床を東へ45cm広げて足が落ちないようにする

// 南側の広場の区切りと木の車止め（minami.js が描く）。ki=低い木の柵（奥へ進めない所。実物には無い）、ishi=低い石積みと植え込み（位置は地図）
// 御座之湯（goza.js）を新しい形にしたときの、白旗源泉の小屋の柱の線・玄関の石段と手すり・小さい灯。?goza=old なら前のまま
const GOZA = typeof location === 'undefined' || new URLSearchParams(location.search).get('goza') !== 'old';
export const KOYA = GOZA && { id: 955804968, p: [[5.53, -83.88], [11.31, -80.06], [13.49, -83.35], [7.71, -87.17]] }, GENKAN = { p: [[17.27, -84.11], [15.7, -81.2], [19.66, -79.07], [21.23, -81.97]], tou: [[9.55, -86.33], [12.26, -84.82], [14.81, -83.44], [21.68, -79.74], [24.23, -78.37], [26.78, -76.99], [29.25, -75.66]], te: [[15.99, -80.71], [19.09, -79.04]] };
export const MINAMI = { ki: [[[-14.7, -53.0], [-15.6, -57.6], [-16.0, -61.9]], ...(GOZA ? [[[-3.5, -84.4], [1.6, -84.2], [5.4, -84.0]], [[31.0, -76.55], [30.6, -74.2]], [[13.6, -83.45], [14.65, -85.35]]] : [[[-3.5, -84.4], [1.6, -84.2], [6.5, -83.0], [6.8, -82.95]], [[12.5, -79.2], [12.7, -78.9], [20.2, -73.0], [20.6, -72.8]]]), [[12.6, -61.3], [12.8, -62.1], [18.2, -67.2], [18.6, -67.3]], [[27.5, -51.1], [29.9, -51.2]]],
  ishi: [[-13.2, -64.6], [-12.6, -66.3], [-11.6, -67.8], [-9.7, -70.6], [-6.7, -74.9], [-4.8, -78.1], [-2.8, -81.4], [-3.2, -84.0]], kui: Array.from({ length: 8 }, (_, i) => [9.3 - i * .77, -66.4 + i * 1.42]), kui2: [[-7.9, -57.3], [-6.3, -56.8], [-4.6, -56.2], [-2.9, -55.6], [-1.3, -55.1], [.1, -54.8], [1.0, -55.4], [1.6, -57.0], [2.2, -58.6], [2.8, -60.2], [3.4, -61.8], [4.0, -63.4], [4.6, -65.0]], fuchi: [[[-8.4, -56.6], [-.4, -54.0], [.7, -54.1], [1.6, -54.9], [6.0, -66.2]], [[3.2, -51.6], [10.2, -67.6]]] };

// 一井の前の広場と、湯畑の西の歩道（ichiba.js が描く）。位置は2026年10月のGoogleストリートビューの画面から計算。fuchi=湯畑の側の歩道と車道の境、fuchi2=一井・熱乃湯の側の境（どちらも地図の線）、kui=黒っぽい四角い杭、maru=頭が丸く光る石柱、dai=波形の木の台、kinen=黒い記念の石、ueki=植え込み、tearai=手洗乃湯
const naraberu = (L, off, hi, s0, x = []) => { const R = []; let s = -s0; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; for (; s < l; s += hi) if (s >= 0) { const p = [a + u * s + v * off, b + v * s - u * off, Math.atan2(u, v)]; if (!x.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2])) R.push(p); } s -= l; } return R; };
export const ICHIBA = (() => { const fuchi = [[5.41, -39.78], [10.17, -28.1], [11.87, -24.15], [14.18, -20.05], [16.85, -14.76], [17.67, -11.91], [18.22, -9.02], [17.93, -6.82], [16.93, -3.78], [15.9, -1.77], [14.32, .77], [12.95, 3.35]], fuchi2 = [[8.9, -43], [11.0, -34.5], [13.6, -29.3], [16.6, -22.96], [19.36, -18.08], [21.61, -13.17], [21.97, -10.28], [22.38, -7.82], [23.22, -6.09], [24.61, -5.32]], maru = [[16.05, -12.4], [12.3, -19.0], [14.35, -.6]];
  const fuchi3 = [[27.5, -1.69], [23.52, -1.73], [21.15, -1.16], [17.12, 3.05], [15.95, 4.79], [15.8, 10.8]]; return { fuchi, fuchi2, fuchi3, kui: naraberu(fuchi3, .5, 1.8, .4).concat(naraberu(fuchi, -1.0, 2.4, 1.2, [[16.05, -12.4, 1.1], [14.35, -.6, 1.1], [12.95, 3.35, 2.2]]), naraberu(fuchi2, .55, 1.7, .8)), maru, kinen: [13.6, -12.85, 2.6], dai: [{ c: [14.35, -9.2], a: .15, L: 1.9, W: 1.35 }, { c: [13.75, -5.3], a: -.1, L: 1.5, W: 1.2 }, { c: [10.45, -20.2], a: .39, L: 4.1, W: .72, B: .55 }, { c: [25.2, -11.3], a: .04, L: 2.6, W: 1.25, B: .3 }], ueki: [[26.75, -12.2, 1.0, 1.35]], tearai: [13.1, -2.2, 2.95] }; })();

/** 階段での速さ。v=平らな所での速さ、up=上りなら true。普通の歩き→上り1.0・下り1.2、小走り→上り2.4・下り2.8 */
export const danHayasa = (v, up) => { const [a, b] = up ? [1.0, 2.4] : [1.2, 2.8]; return v <= HAYASA ? v * a / HAYASA : a + (b - a) * Math.min(1, (v - HAYASA) / (HAYAARUKI - HAYASA)); };
export const HOHABA = v => .68 + .13 * Math.max(0, v - HAYASA);   // 1歩の長さ(m)。小走りでは広くなる
/** 通れない線を集めて、歩く・滑る計算をする。S=scene.json、saku=湯畑の石の柵の線（main.js の SAKU）、kabe=[{p:[[x,z],...],w:厚みの半分}] で追加できる */
export function makeWorld(S, { saku = SAKU0, kabe = [], yuka = YUKA, hani = HANI } = {}) {
  const W = S.way, seg = [], poly = [], cell = new Map(), C = 2, r = HABA;
  const line = (P, w = .1, close) => { for (let i = close ? 0 : 1; i < P.length; i++) { const A = P[(i + P.length - 1) % P.length], B = P[i]; seg.push([A[0], A[1], B[0], B[1], w + r]); } };
  const dot = (x, z, w) => seg.push([x, z, x, z, w + r]);
  for (const b of S.bld) if (!TATEMONO_NASHI.has(b.id) && !(SHATEKI && b.id === SHA.id)) { const p = b.id === KOYA.id ? KOYA.p : b.p; line(p, .05, true); poly.push(p); }
  if (SHATEKI) { line(SHA.naka, .05, true); poly.push(SHA.naka); for (const L of SHA.sen) line(L, .06); }   // 射的の店の並び
  if (GOZA) { line(GENKAN.p, .06); for (const [x, z] of GENKAN.te) dot(x, z, .1); for (const [x, z] of GENKAN.tou) dot(x, z, .07); }   // 御座之湯の玄関：石段の前で止まる
  const inn = [[-14.48, 36.79], [-17.25, 32.89], [-20.3, 32.28], [-26.6, 39.1], [-20, 44], [-12, 43]], yk = [[-10.8, -2.7], [-14.02, -2.77], [-14.13, 3.88], [-10.92, 3.94]], ty = yubune(TAKI.rim + .02);   // 大東舘の玄関の張り出し、湯けむり亭の足湯（石の段まで）、滝の湯
  { const { x, z, w } = TAKI.hi, a = Math.atan2(TAKI.c[0] - x, TAKI.c[1] - z), u = Math.cos(a) * w, v = -Math.sin(a) * w; line([[x - u, z - v], [x + u, z + v]], .25); }   // 滝の湯の石碑
  // 頼朝の横の路地（roji.js の ROJI と同じ線）。両側の建物と、そのすき間。路地のほかは x=-38 で止める
  const roji = [[[-23.5, -5.0], [-34.8, -7.75], [-37.6, -1.7], [-25.2, 1.2]], [[-20.7, -16.7], [-36.3, -20.6], [-37.5, -11.4], [-23, -7.65]], [[-46.6, -13.65], [-39, -11.55], [-37.1, -18.3], [-44.7, -20.4]], [[-36.7, -7.65], [-45.5, -9.55], [-47.1, -2.1], [-38.3, -.2]], [[-46.1, -10.25], [-61.5, -13.72], [-63.3, -5.9], [-47.9, -2.4]], [[-60.5, -18.5], [-47, -15.3], [-45.2, -23.1], [-58.7, -26.3]]];
  line([[-37.5, -11.4], [-39, -11.55]], .12); line([[-34.8, -7.75], [-36.7, -7.65]], .12); line([[-45.5, -9.55], [-46.1, -10.25]], .12); line([[-46.6, -13.65], [-47, -15.3]], .12); line([[-38, -90], [-38, -18]], .05); line([[-38, -1], [-38, 66]], .05);
  for (const [x, z] of [[-47.3, -14.3], [-46, -10.95]]) dot(x, z, .14);
  line([[22.2, 7.9], [23.8, 7.9], [23.8, 9.5], [22.2, 9.5]], .02, true); line([[25.03, 2.75], [24.17, 3.65]], .06); line([[9.1, -61.15], [8.0, -59.25], [8.65, -58.87], [9.75, -60.77]], .1, true); dot(-19.9, -7.1, .2); dot(-21.2, -6.3, .2); line([[-21.0, -6.02], [-22.0, -5.1]], .3); line([[-17.04, -42.63], [-16.27, -42.42], [-16.01, -43.41], [-16.78, -43.61]], .05); line([[-19.34, -25.09], [-19.1, -26.01]], .12); line([[-14.83, -50.41], [-14.56, -51.17]], .12);   // komono.js：カエデの根元の枠、茶色の案内板、白旗の湯の前の案内板
  for (const P of roji) { line(P, .05, true); poly.push(P); }
  for (const P of [inn, yk, ty]) { line(P, .05, true); poly.push(P); }
  // 湯畑を囲む柵。石の柵→西の道沿い→木の柵→左のあずまやの床の縁（下は岩で約1.8m低い）→池の手前の柵→右の木の階段→東の柵→右の木の通路→東の見晴らし台（東からも上がれる）、で一周する
  line(saku.concat(W['912422980'].slice(1)), .17); line([saku[0], [11.35, 3.2], [8.4, 3.2], [8.4, 8.8]], .08); line(W['954629649'], .17); line(W['954629668'], .08);
  line(W['954629669'], .07);   // 道から下りる段→床の池の側→降りる階段の、板の柵
  line([W['954629668'].at(-1), az(.5, -2.5), az(2.5, -2.3), az(2.5, -.8), az(6.9, -.78), W['954629669'].at(-1)], .06);   // 床と階段の下の斜面のすそ
  line([W['954629665'][3], az(6.88, 1.62), az(2.46, 1.62), az(-2.5, 1.62), W['954629665'][1]], .06); for (const a of [-1.7, 1.7]) for (const b of [-1.15, 1.15]) dot(...az(a, b), .09);
  line([W['954629668'][0], [7.1, 31.2], [7.45, 20.2], [8.4, 8.8]], .04); line([W['954629649'][0], [11.05, 8.8], [9.25, 20.2], [8.9, 31.2], W['954629649'][1]], .04);  // 右の木の階段と通路の手すり。上は東の見晴らし台へ続く
  line([[5.24, 32.1], [3.39, 33.09]], .25);   // 階段の下のベンチ
  line([[15.9, 11.45], [14.03, 11.45], [13.76, 23.29], [15.2, 23.35]], .03);   // セブン-イレブンの外階段の下の、コンクリートの壁
  line(W['954629665'], .21); line(W['954629666'], .21);
  for (const [x, z] of [[13.4, 19.1], [-16.27, 29.78], [-27.24, 26.6], [-10.48, 11.75], [13.6, 4.7], [-13.7, -50.2], [10.33, -19.55], [12.2, -15], [3.15, -36.95], [-13.35, 25.7], [14.9, 41.5]]) dot(x, z, .1);   // 街灯・標識・電柱
  for (const [x, z] of [[-18.35, 10.52], [-17.85, 11.99], [-16.88, 15.32], [-16.35, 16.84], [-15.65, 19.01], [-15.08, 20.34]]) dot(x, z, .11);   // 木の車止め
  { const [x, z, h] = ICHIBA.tearai, u = Math.cos(h), v = -Math.sin(h); line([[x - u * .3, z - v * .3], [x + u * .3, z + v * .3]], .55); dot(x + u * 1.2 - Math.sin(h) * .1, z + v * 1.2 - Math.cos(h) * .1, .22); }   // 一井の向かいの手洗乃湯（石の台）
  for (const [x, z, h] of [[-11.65, -10.3, -1.5], [-1.02, 38.5, -.39]]) { const u = Math.cos(h), v = -Math.sin(h); line([[x - u * .45, z - v * .45], [x + u * .45, z + v * .45]], .42); dot(x + u * 1.2 - Math.sin(h) * .1, z + v * 1.2 - Math.cos(h) * .1, .22); }   // 手洗乃湯（kanban.js の TEARAI と同じ）と立て札
  line([az(-6.70, .90), az(-4.42, -.52), az(-4.42, 1.86), az(-2.4, 1.86)], .08);   // あずまやの階段の右の縁と、床のまわりの低い石垣
  for (const P of MINAMI.ki) line(P, .1); line(MINAMI.ishi, .16); line([[-16, -61.8], [-13.2, -61.8], [-13.2, -64.6]], .1); for (const [x, z] of MINAMI.kui) dot(x, z, .11); for (const [x, z] of MINAMI.kui2) dot(x, z, .09);   // 南側の広場
  for (const [x, z] of ICHIBA.kui) dot(x, z, .09); for (const [x, z] of ICHIBA.maru) dot(x, z, .19); for (const [x, z, R] of ICHIBA.ueki) dot(x, z, R * .7); dot(ICHIBA.kinen[0], ICHIBA.kinen[1], .4);
  for (const { c: [x, z], a, L, W = 1, B = 0 } of ICHIBA.dai) { const u = Math.sin(a), v = Math.cos(a), P = []; for (let t = -1; t <= 1.01; t += .5) { const q = t * (L - .5 * W), m = B * (Math.cos(q / L * 2.2) - .4); P.push([x + u * q + v * m, z + v * q - u * m]); } line(P, .6 * W); }   // 波形の木の台
  line([[-6.5, 59.2], [-3.4, 55.7]], .35); line([[29.6, 45.0], [44, 48.5]], .15);   // 養神堂薬局のタイルの段、玉屋商店の自動販売機と段
  for (const [a, b] of [[[10.7, -58.3], [11.1, -54.65]], [[11.02, -53.45], [11.5, -49.35]]]) { const u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v), p = (s, d) => [a[0] + u / l * s - v / l * d, a[1] + v / l * s + u / l * d]; line([p(.6, 0), p(.6, .72), p(l - .6, .72), p(l - .6, 0)], .05); }   // 白旗の湯の玄関の段と手すり
  for (const k of kabe) line(k.p, k.w ?? .1, k.close);
  const [x0, x1, z0, z1] = hani; line([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, true);
  for (const s of seg) { const m = s[4] + .15; for (let i = Math.floor((Math.min(s[0], s[2]) - m) / C); i <= Math.floor((Math.max(s[0], s[2]) + m) / C); i++) for (let j = Math.floor((Math.min(s[1], s[3]) - m) / C); j <= Math.floor((Math.max(s[1], s[3]) + m) / C); j++) { const k = i * 4096 + j; let L = cell.get(k); if (!L) cell.set(k, L = []); L.push(s); } }
  const near = (x, z) => cell.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) || [];
  const foot = (s, x, z) => { const u = s[2] - s[0], v = s[3] - s[1], q = u * u + v * v, t = q ? Math.min(1, Math.max(0, ((x - s[0]) * u + (z - s[1]) * v) / q)) : 0; return [x - s[0] - t * u, z - s[1] - t * v]; };
  const clear = (x, z, e = 1e-3) => near(x, z).every(s => { const [a, b] = foot(s, x, z); return Math.hypot(a, b) >= s[4] - e; });
  const free = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && clear(x, z) && !poly.some(P => naka(P, x, z));
  const side = (ax, az, bx, bz, px, pz) => (bx - ax) * (pz - az) - (bz - az) * (px - ax);
  const cross = (x, z, X, Z) => near(x, z).some(s => side(x, z, X, Z, s[0], s[1]) * side(x, z, X, Z, s[2], s[3]) < 0 && side(s[0], s[1], s[2], s[3], x, z) * side(s[0], s[1], s[2], s[3], X, Z) < 0);
  function step(x, z, dx, dz) { let X = x + dx, Z = z + dz;
    for (let n = 0; n < 8; n++) { let hit = null, deep = 1e-6; for (const s of near(X, Z)) { const [a, b] = foot(s, X, Z), d = Math.hypot(a, b), k = s[4] - d; if (k > deep && d > 1e-9) { deep = k; hit = [a / d, b / d]; } } if (!hit) break; X += hit[0] * (deep + 1e-5); Z += hit[1] * (deep + 1e-5); }
    return clear(X, Z) && !cross(x, z, X, Z) ? [X, Z] : [x, z]; }
  /** (x,z) から (dx,dz) 動こうとした結果。ぶつかったら壁に沿って滑る */
  function move(x, z, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .1)); for (let i = 0; i < n; i++) [x, z] = step(x, z, dx / n, dz / n); return [x, z]; }
  /** 通れない所を指定されたとき、いちばん近い通れる所を返す */
  function nearest(x, z) { if (free(x, z)) return [x, z]; for (let d = .25; d < 40; d += .25) for (let i = 0, n = Math.ceil(d * 12); i < n; i++) { const a = i / n * 2 * Math.PI, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (free(X, Z)) return [X, Z]; } return [START.x, START.z]; }
  /** 足元の高さ。階段とあずまやの床は、地面より高い所だけ使う */
  const yukaAt = (x, z, y) => { let r = null; for (const { a, b, w, dan } of yuka) { const u = b[0] - a[0], v = b[1] - a[1], q = u * u + v * v, t = ((x - a[0]) * u + (z - a[1]) * v) / q; if (t >= 0 && t <= 1 && Math.abs((x - a[0]) * v - (z - a[1]) * u) / Math.sqrt(q) <= w) { const i = dan ? dan.i(t) : -1, h = dan ? dan.y(i) : a[2] + (b[2] - a[2]) * t; if (h >= y) { y = h; r = { i, y, ys: a[2] + (b[2] - a[2]) * t, u, v, up: Math.sign(b[2] - a[2]) }; } } } return r; };
  function floor(ground, x, z) { const y = ground(x, z); return yukaAt(x, z, y)?.y ?? y; }
  /** 木の床・階段の上なら { i:段の番号（階段でなければ-1）, y:高さ, (u,v)*up:上る向き }、地面なら null */
  const ashimoto = (ground, x, z) => yukaAt(x, z, ground(x, z));
  return { seg, free, move, nearest, floor, ashimoto };
}

// ---------- 画面とつなぐ部分 ----------
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id), Qs = new URLSearchParams(location.search);
  let THREE, app, world, ground, ready = false, starting = false, walking = false, touched = false;
  let x = START.x, y = 0, z = START.z, yaw = mukiTo(START.to[0] - START.x, START.to[1] - START.z), pitch = -.06, vx = 0, vz = 0, dan = null, yA = 0, yB = 0, yT = 1, sizumi = 1, hosu = 0, yure = 0, danH = 1, naname = 0, sa = 0, tF = 1;   // dan=いまいる段の高さ（階段の外は null）、yA→yB=段の上げ下げ、sizumi=着地で沈む動き、hosu=歩いた歩数、yure=上下の揺れの大きさ
  const YURASU = !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);   // OSの「視差効果を減らす」がオンなら揺らさない
  let base = 0, applied = -1, lastView = Qs.get('v') || 'live', view0, canvas, euler, tOto = 0, otoOn = false, otoStarted = false, otoYoru = null;
  const key = new Set(), pad = { id: null, sx: 0, sf: 0, v: HAYASA }, look = { id: null, x: 0, y: 0 }, others = new Map(); let waiting = null;

  function setFov(minH, maxV) { const c = app.camera; if (c.fov !== applied) base = c.fov; const f = shiya(base, c.aspect, minH, maxV); if (f !== c.fov) { c.fov = f; c.updateProjectionMatrix(); } applied = c.fov; }
  function release() { key.clear(); look.id = null; pad.off?.(); }

  function start() { if (!ready || walking) return; walking = true; [x, z] = world.nearest(x, z); y = world.floor(ground, x, z); vx = vz = 0; dan = null; yT = 1; app.controls.enabled = false; app.camera.fov = base = 62; applied = -1; paint(); hint(touched ? '画面の左側を押さえて動かすと歩く。大きく動かすと小走り ／ 右側をなぞると見回す' : 'WASD・矢印キーで歩く ／ ドラッグで見回す ／ Shiftで小走り'); }
  function leave() { if (!walking) return false; walking = false; release(); app.controls.enabled = true; paint(); return true; }
  function stop() { if (leave()) view0(lastView); }
  function hint(t) { const h = $('sHint'); h.textContent = t; h.style.opacity = 1; clearTimeout(hint.t); hint.t = setTimeout(() => h.style.opacity = 0, 6000); }
  function paint() { document.body.classList.toggle('aruku', walking); document.body.classList.toggle('yubi', touched); $('sWalk').textContent = walking ? '視点に戻る' : '歩く'; const s = $('sOto'); s.hidden = !window.Oto; s.textContent = otoOn ? '音：オン' : '音：オフ'; s.setAttribute('aria-pressed', otoOn); if (!walking) $('sHint').style.opacity = 0; }

  async function toggleOto() { const O = window.Oto; if (!O) return; otoOn = !otoOn; paint(); try { if (otoOn && !otoStarted) { otoStarted = true; await O.start(); } O.setMuted(!otoOn); } catch (e) { otoOn = otoStarted = false; paint(); hint('音を出せませんでした'); console.warn('音を始められない', e); } }

  function ui() {
    const el = (tag, id, text) => { const e = document.createElement(tag); e.id = id; if (text) e.textContent = text; return e; }, bar = el('div', 'sBar'), b = (id, t, f) => { const e = el('button', id, t); e.type = 'button'; e.onclick = () => { f(); e.blur(); }; return e; };
    bar.append(b('sWalk', '歩く', () => walking ? stop() : start()), b('sOto', '音：オフ', toggleOto)); $('ui').prepend(bar);
    const st = el('div', 'stick'), k = el('div', 'stickK'); st.append(k); document.body.append(st, el('div', 'sHint'));
    // 丸は触っている間だけ、触った所を中心に出す（画面の左半分。右半分と2本目の指は見回す）
    const put = e => { const s = stick(e.clientX - pad.cx, e.clientY - pad.cy, pad.R); pad.sx = s.sx; pad.sf = s.sf; pad.v = s.v; st.classList.toggle('haya', s.v > (HAYASA + HAYAARUKI) / 2); k.style.transform = `translate(${s.kx}px,${s.ky}px)`; };
    pad.oku = e => { pad.id = e.pointerId; pad.cx = e.clientX; pad.cy = e.clientY; st.classList.toggle('deru', true); const w = st.getBoundingClientRect().width; pad.R = w / 2 - 22; st.style.left = `${e.clientX - w / 2}px`; st.style.top = `${e.clientY - w / 2}px`; put(e); }; pad.put = put;
    pad.off = () => { pad.id = null; pad.sx = pad.sf = 0; pad.v = HAYASA; st.classList.toggle('haya', false); st.classList.toggle('deru', false); k.style.transform = ''; };
  }
  function input() {
    canvas = app.controls.domElement;
    canvas.addEventListener('pointerdown', e => { if (!walking || e.button > 0) return; const yubi = e.pointerType === 'touch'; if (yubi && pad.id === null && e.clientX < innerWidth / 2) { document.activeElement?.blur?.(); pad.oku(e); try { canvas.setPointerCapture(e.pointerId); } catch { } return; } if (look.id !== null) return; document.activeElement?.blur?.(); look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.k = e.pointerType === 'touch' ? -1 : 1; try { canvas.setPointerCapture(e.pointerId); } catch { } });
    // 指：なぞった方を向く（ゲームと同じ）。マウス：景色をつかんで動かす（ストリートビューと同じ）
    canvas.addEventListener('pointermove', e => { if (pad.id !== null && e.pointerId === pad.id) { pad.put(e); return; } if (!walking || e.pointerId !== look.id) return; const q = app.camera.fov * RAD / innerHeight * (look.k < 0 ? 1.5 : 1.1); yaw = chijime(yaw + (e.clientX - look.x) * q * look.k); pitch = Math.min(1.2, Math.max(-1.2, pitch + (e.clientY - look.y) * q * look.k)); look.x = e.clientX; look.y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (pad.id !== null && e.pointerId === pad.id) pad.off(); else if (e.pointerId === look.id) look.id = null; });
    const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'S', ShiftRight: 'S' };
    addEventListener('keydown', e => { if (!walking || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return; if (KEYS[e.code]) { key.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
    addEventListener('keyup', e => key.delete(e.code)); addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touched) { touched = true; paint(); } }, true);
    input.dir = () => { const h = n => [...key].some(c => KEYS[c] === n) ? 1 : 0; return { sx: h('r') - h('l') + pad.sx, sf: h('f') - h('b') + pad.sf, S: h('S') }; };
    document.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { lastView = b.dataset.v; leave(); view0(lastView); }));
    // 向きを変えた直後、iPhoneなどは古い画面の大きさを返すことがある。少し待って、ずれていれば合わせ直す
    const fit = () => { if (canvas.clientWidth !== innerWidth || canvas.clientHeight !== innerHeight) dispatchEvent(new Event('resize')); }; const ato = () => { for (const ms of [150, 500, 1200, 2500]) setTimeout(fit, ms); }; for (const n of ['orientationchange', 'pageshow']) addEventListener(n, () => { release(); ato(); });
    window.visualViewport?.addEventListener('resize', fit); if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(document.body); ato();   // ホーム画面から開いた直後は pageshow が済んでいるので、ここでも確かめる
    for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  }

  async function init() { starting = true; THREE = await import('three'); app = window.__app; ground = app.ground; world = makeWorld(app.S, { saku: app.SAKU, ...app.sanpo }); euler = new THREE.Euler(0, 0, 0, 'YXZ');
    view0 = app.setView; app.setView = n => { lastView = n; leave(); view0(n); }; touched = matchMedia('(pointer:coarse)').matches; ui(); input(); if (!window.Oto) await import('./oto.js').catch(() => { });
    ready = true; paint(); if (waiting) setOthers(waiting); if (Qs.get('aruku') === '1') start(); }

  /** main.js の tick から毎コマ呼ぶ。dt はミリ秒 */
  function tick(dt) { if (!ready) { if (!starting && window.__app?.ground && window.__app.S && window.__app.scene) init().catch(e => console.error('歩く操作の準備に失敗', e)); return; }
    const t = Math.min(dt, 100) / 1000, c = app.camera;
    if (walking) { const d = input.dir(), [ux, uz] = sokudo(d.sx, d.sf, yaw, d.S ? HAYAARUKI : pad.v), k = 1 - Math.exp(-t * 9); let f = world.ashimoto(ground, x, z), h = 1, fumu = false; if (f?.i >= 0) { const w = Math.hypot(ux, uz); if (w > .01) h = danHayasa(w, (ux * f.u + uz * f.v) * f.up > 0) / w; } danH += (h - danH) * (1 - Math.exp(-t / .13)); h = danH;   // 階段の出入りでは、速さを約0.4秒かけて変える
      vx += (ux * h - vx) * k; vz += (uz * h - vz) * k; const px = x, pz = z, v = Math.hypot(vx, vz); if (v > .01) { const [X, Z] = world.move(x, z, vx * t, vz * t); x = X; z = Z; }
      // 足元の高さ：階段では1段ずつ、約0.17秒で上げ下げし、下りの着地で1.4cmだけ沈む。ほかは坂としてなめらかに
      f = world.ashimoto(ground, x, z); const Y = f ? f.y : ground(x, z), id = f?.i >= 0 ? f.y : null, s = t > 0 ? Math.hypot(x - px, z - pz) / t : 0;
      if (id !== dan) { yA = y; yB = Y; yT = 0; dan = id; fumu = true; }
      if (yT < 1) { if (id === null) yB = Y; yT = Math.min(1, yT + t / Math.min(.17, .36 / Math.max(s, .1))); y = yA + (yB - yA) * yT * yT * (3 - 2 * yT); if (yT === 1 && yB < yA - .02) sizumi = 0; } else if (id === null) y += (Y - y) * (1 - Math.exp(-t * 12)); else y = Y;
      sizumi = Math.min(1, sizumi + t / .2); if (id === null) { const a = Math.floor(hosu); hosu += s * t / HOHABA(s); if (Math.floor(hosu) > a) fumu = true; } yure += ((id === null && s > .15 ? Math.min(1, s / HAYASA) : 0) - yure) * (1 - Math.exp(-t * 6));
      naname += ((id === null ? 0 : Math.min(1, Math.max(0, (s - 1.3) / 1.1))) - naname) * (1 - Math.exp(-t * 6)); sa = id === null ? sa * Math.exp(-t * 10) : (f.ys - y) * naname * .85;   // 小走りでは、1段ごとの上下を坂に近づけて揺れを抑える
      tF += t; if (fumu && tF < .2) fumu = false; if (fumu) tF = 0; if (fumu && otoOn) window.Oto?.ashioto?.(f ? 'ki' : 'ishi', Math.min(1.25, .7 + s * .16)); const yy = YURASU ? -.012 * yure * Math.cos(2 * Math.PI * hosu) - .014 * (1 - .6 * naname) * Math.sin(Math.PI * sizumi) : 0;
      c.position.set(x, y + sa + ME + yy, z); c.quaternion.setFromEuler(euler.set(pitch, yaw, 0)); const p = Math.cos(pitch) * 5; app.controls.target.set(x - Math.sin(yaw) * p, y + sa + ME + yy + Math.sin(pitch) * 5, z - Math.cos(yaw) * p); setFov(48, 84); } else setFov(40, 80);
    moveOthers(t); if (otoOn && (tOto += t) > .1) { tOto = 0; const p = getPose(); /* oto.js の yaw は 0 が +z 向きなので半回転させる */ try { const yo = app.U?.night.value > .5; if (yo !== otoYoru) window.Oto.setNight?.(otoYoru = yo); window.Oto.setListener({ x: p.x, z: p.z, yaw: chijime(p.yaw + Math.PI) }); } catch { } } }

  /** 自分の位置。y は足元の高さ、yaw は向き。歩いていないときは今のカメラの位置。準備前は null */
  function getPose() { if (!ready) return null; if (walking) return { x, y, z, yaw, pitch, walking }; const e = new THREE.Euler().setFromQuaternion(app.camera.quaternion, 'YXZ'), p = app.camera.position; return { x: p.x, y: p.y - ME, z: p.z, yaw: e.y, pitch: e.x, walking }; }

  // ---------- ほかの人（簡単な人形） ----------
  let GEO; const num = Number.isFinite;
  function doll(id, name) { GEO ??= { body: new THREE.CapsuleGeometry(.2, .78, 4, 12).translate(0, .62, 0), head: new THREE.SphereGeometry(.13, 16, 12).translate(0, 1.42, 0), face: new THREE.BoxGeometry(.13, .05, .05).translate(0, 1.44, -.12) };
    let h = 7; for (const ch of String(id)) h = (h * 31 + ch.codePointAt(0)) % 360; const g = new THREE.Group(), m = [new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(h / 360, .45, .42), roughness: .85 }), new THREE.MeshStandardMaterial({ color: '#d9b697', roughness: .8 }), new THREE.MeshStandardMaterial({ color: '#2a2624', roughness: .6 })];
    g.add(new THREE.Mesh(GEO.body, m[0]), new THREE.Mesh(GEO.head, m[1]), new THREE.Mesh(GEO.face, m[2])); g.traverse(o => { o.receiveShadow = true; }); const o = { g, m, name: null, tag: null, to: null }; label(o, name); return o; }
  function untag(o) { if (!o.tag) return; o.g.remove(o.tag); o.tag.material.map.dispose(); o.tag.material.dispose(); o.tag = null; }
  function label(o, name) { name = [...String(name ?? '')].slice(0, 12).join(''); if (o.name === name) return; o.name = name; untag(o); if (!name) return; const c = document.createElement('canvas'); c.width = 384; c.height = 72; const k = c.getContext('2d'); k.font = '700 40px "Yu Gothic UI","Hiragino Sans",sans-serif'; const w = Math.min(376, k.measureText(name).width + 32); k.fillStyle = 'rgba(0,0,0,.6)'; k.fillRect(192 - w / 2, 4, w, 64); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(name, 192, 38, 350);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; o.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); o.tag.scale.set(1.28, .24, 1); o.tag.position.y = 1.78; o.g.add(o.tag); }
  /** ほかの人の一覧を渡す。毎回、今いる全員を渡す（一覧にない id の人形は消える）。y は足元の高さで、省くと地面に立つ。最大30人 */
  function setOthers(list) { if (!ready) { waiting = list; return; } const seen = new Set(); for (const p of (Array.isArray(list) ? list : []).slice(0, 30)) { if (!p || p.id == null || !num(p.x) || !num(p.z)) continue; seen.add(p.id); let o = others.get(p.id); const Y = num(p.y) ? p.y : world.floor(ground, p.x, p.z), w = num(p.yaw) ? p.yaw : 0;
      if (!o) { o = doll(p.id, p.name); others.set(p.id, o); o.g.position.set(p.x, Y, p.z); o.g.rotation.y = w; app.scene.add(o.g); } else label(o, p.name); o.to = [p.x, Y, p.z, w]; }
    for (const [id, o] of others) if (!seen.has(id)) { untag(o); o.m.forEach(m => m.dispose()); app.scene.remove(o.g); others.delete(id); } }
  function moveOthers(t) { const k = 1 - Math.exp(-t * 8); for (const { g, to } of others.values()) { const p = g.position, far = Math.hypot(to[0] - p.x, to[2] - p.z) > 8; if (far) p.set(to[0], to[1], to[2]); else p.set(p.x + (to[0] - p.x) * k, p.y + (to[1] - p.y) * k, p.z + (to[2] - p.z) * k); g.rotation.y += chijime(to[3] - g.rotation.y) * k; } }

  window.Sanpo = { tick, start, stop, getPose, setOthers, get walking() { return walking; }, teleport(X, Z, w) { if (!ready || !num(X) || !num(Z)) return; [x, z] = world.nearest(X, Z); y = world.floor(ground, x, z); dan = null; yT = 1; if (num(w)) yaw = w; } };
}
export const { tick, getPose, setOthers } = typeof window !== 'undefined' && window.Sanpo || {};
