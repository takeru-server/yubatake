# 射的の店の並び（1階 繕、2階 そばきち・SORAN・まんだら堂・ともえやの階段口）を Blender で作り、光を焼き込む。
# v29：1階「ZEN 繕」の正面を 射的の店_実物メモ.md 7章に合わせて直した写し。元は tools/make_shateki.py。実行はどのフォルダからでもよい
# 実行: python tools/v29/make_shateki.py shape ／ bake [lm=1024] [n=64] [th=4]   出力: tools/v29/out/{shateki.json, shateki.bin, hi.webp, yo.webp}。絵は make_shateki_tex.py
# 部品（板・箱・窓・焼き込み面）は make_goza.py の前半と後半をそのまま読んで使う。
# 座標 (s,y,d)：s=湯畑側の角から坂の上へ、d=通路の先から道へ（建物の側がマイナス）。寸法の元は 射的の店_実物メモ.md
import os, sys
V29 = os.path.dirname(os.path.abspath(__file__)); HERE = os.path.dirname(V29); G_ = open(os.path.join(HERE, 'make_goza.py'), encoding='utf-8').read(); BK = open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read()
def kae(s, *p):
    for a, b in p: assert a in s, '見つからない: ' + a; s = s.replace(a, b)
    return s
exec(kae(G_[:G_.index('# ========== 形 ==========')], ("HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'goza')", "OUT = os.path.join(V29, 'out')"), ('A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4])', 'A0 = np.array([-14.47, 0, -53.12]); E_ = np.array([-42.86 + 14.47, 0, -63.83 + 53.12])'), ("('ki', 'yane', 'mono')}", "('ki', 'mono')}"), ('NV = dict(ki=0, yane=0, mono=0)', 'NV = dict(ki=0, mono=0)')))
from make_shateki_tex import MM
MM = dict(MM)
for k, q in (('kabe', 10), ('kane', 10), ('yuka', 1)): x, y, w, h = MM[k]; MM[k] = (x + q, y + q, w - 2 * q, h - 2 * q)      # 絵の端のにじみが継ぎ目の線に見えないように内側だけ使う
F2 = 11.22; TEN = 14.06; KB = -2.07; SE = 24.9; WF = 7.4      # 2階の床、通路の天井、店の壁、通路の右端、正面の幅。どれも写真から計算（±0.3m）
KURO = np.array([.34, .33, .35]); KOGE = np.array([.62, .60, .60])
R = Kao((0, KB), (1, 0)); D0 = Kao((0, 0), (1, 0)); S1 = Kao((0, -WF), (0, 1)); S2 = Kao((-KB, -WF), (0, 1))      # 2階の店の壁／道側の面／正面（湯畑側）の面。S1.s=本多側から角へ／2階の正面の壁
def haru(f, key, s0, s1, y0, y1, o=0, c=None, dens=18, m=1.2, col=1):      # 絵を m メートル角でくり返して張る
    c = f.men(s0, s1, y0, y1, o, dens) if c is None else c; nx = max(1, math.ceil((s1 - s0) / m - .02)); ny = max(1, math.ceil((y1 - y0) / m - .02))
    for i in range(nx):
        for j in range(ny): a, b = s0 + m * i, min(s1, s0 + m * (i + 1)); p, q = y0 + m * j, min(y1, y0 + m * (j + 1)); f.rect('mono', a, b, p, q, o, muv(key, 0, 0, (b - a) / m, (q - p) / m), c, col=col)
def yuka(P, U, Q, key, m=1.2, c=None, dens=16, col=1, want=(0, 1, 0)):
    P, U, Q = V(*P), V(*U), V(*Q); lu, lq = np.linalg.norm(U), np.linalg.norm(Q); c = chart(P + V(*want) * .03, U, Q, dens) if c is None and np.cross(U, Q) @ V(*want) > 0 else chart(P + U + V(*want) * .03, -U, Q, dens) if c is None else c; nu, nq = math.ceil(lu / m - .02), math.ceil(lq / m - .02)
    for i in range(nu):
        for j in range(nq): a, b = m * i, min(lu, m * (i + 1)); p, q = m * j, min(lq, m * (j + 1)); quad('mono', P + U / lu * a + Q / lq * p, U / lu * (b - a), Q / lq * (q - p), want, muv(key, 0, 0, (b - a) / m, (q - p) / m), c, col=col)
def kanban(f, key, s0, s1, y0, y1, o, th=.05, dens=40, col=1.15, glow=0): f.box('ki', s0, s1, y0, y1, o, o + th, faces='xXyY', dens=14, col=.5); f.rect('mono', s0, s1, y0, y1, o + th, muv(key), None, dens=dens, col=col, glow=glow)
def tateita(f, s0, s1, y0, y1, o=0, w=.12, col=1, th=.025, dens=16):      # 縦板の壁
    c = f.men(s0, s1, y0, y1, o, dens); n = max(1, round((s1 - s0) / w))
    for i in range(n): a = s0 + (s1 - s0) * i / n; b = s0 + (s1 - s0) * (i + 1) / n; quad('ki', f.P(b - .004, y0, o), f.u * (y1 - y0), -f.e * (b - a - .008), f.n, hari_uv(y1 - y0, w), c, col=np.ones(3) * col * rng.uniform(.8, 1.2))
    f.rect('ki', s0, s1, y0, y1, o - .015, hari_uv(1, .3), c, col=.12)
def yokoita(f, s0, s1, y0, y1, o=0, w=.105, gap=.02, col=1, dens=14):      # すき間のある横板（繕の道側の壁）
    c = f.men(s0, s1, y0, y1, o, dens); n = round((y1 - y0) / w)
    for i in range(n): y = y0 + (y1 - y0) * i / n; f.box('ki', s0, s1, y, y + w - gap, o - .02, o, faces='yYZ', c=c, col=np.ones(3) * col * rng.uniform(.75, 1.25))
    f.rect('ki', s0, s1, y0, y1, o - .03, hari_uv(1, .3), c, col=.1)
def saku(f, s0, s1, o=0, y=F2, h=1.17, step=.32, dens=22):      # 通路の柵：縦の丸太、横2本、1.9mごとに太い柱
    c = f.men(s0, s1, y, y + h, o + .03, dens); cu = chart(f.P(s1, y, o - .10), -f.e * (s1 - s0), f.u * h, dens * .6); n = max(1, round((s1 - s0) / step))
    for i in range(n + 1):
        s = s0 + (s1 - s0) * i / n; fu = i % 6 == 0; w = .07 if fu else .042; t = np.array([1.0, 1.05, 1.1]) if fu else KOGE * rng.uniform(.85, 1.2); f.box('ki', s - w, s + w, y + (-.02 if fu else .12), y + h + (.04 if fu else 0), o - w, o + w, faces='xXYZ', c=c, col=t); quad('ki', f.P(s + w, y + .1, o - w), -f.e * 2 * w, f.u * (h - .1), -f.n, hari_uv(.1, h), cu, col=t)
    for q in (.17, h - .14): f.box('ki', s0, s1, y + q - .03, y + q + .03, o - .06, o - .02, faces='yYzZ', dens=8, col=KOGE * .9)
DEN2 = []
def den(s, d, y=TEN, r=.09): quad('mono', (s - r, y - .012, d - r), (2 * r, 0, 0), (0, 0, 2 * r), (0, -1, 0), muv('m2', .35, .4, .45, .5), None, 20, 1.3, glow=2.4); DEN2.append((s, y - .10, d))
# ---------- 2階の床と天井、大きな平らな屋根 ----------
yuka((0, F2, KB), (SE, 0, 0), (0, 0, -KB), 'yuka', 1.2, dens=20); yuka((0, F2, -WF + 2.5), (-KB, 0, 0), (0, 0, WF - 2.5 + KB), 'yuka', dens=20); yuka((0, F2, -WF + 1.35), (6.75, 0, 0), (0, 0, 1.15), 'yuka', dens=18); yuka((5.45, F2, -WF + .05), (1.3, 0, 0), (0, 0, 1.30), 'yuka', dens=18)
Z0 = .22      # 軒の先が通路より外へ出る量（推定）
def tenjo(P, U, Q): quad('ki', P, U, Q, (0, -1, 0), hari_uv(np.linalg.norm(U), .8), None, 16, KURO * .9)
tenjo((0 - Z0, TEN, KB), (SE + Z0, 0, 0), (0, 0, -KB + Z0)); tenjo((-Z0, TEN, -WF), (-KB + Z0, 0, 0), (0, 0, WF + KB)); tenjo((-KB, TEN, -WF), (4.7, 0, 0), (0, 0, 2.5))
for a in np.arange(1.5, SE, 1.82): box3('ki', (a, TEN - .012, KB), (.03, 0, 0), (0, .012, 0), (0, 0, -KB + Z0), faces='xXy', dens=6, col=KURO)
YR = 14.78; hako_ = [(-Z0, Z0), (SE + 5.4, Z0), (SE + 5.4, -7.7), (-Z0, -WF - .05)]
c_ = Kao((-Z0, Z0), (1, 0)); c_.box('ki', 0, 21 + Z0, TEN - .04, TEN + .40, -.06, 0, dens=12, faces='xXyYZ', col=KURO * 1.1); c_.box('mono', 0, 21 + Z0, TEN + .40, YR, -.12, .05, dens=8, faces='xXyYZ', key='kane')
c_.box('ki', 21 + Z0, SE + Z0, TEN - .10, TEN + .02, -.30, 0, dens=12, faces='xXyYZ', col=KURO * 1.1); c2 = Kao((-Z0, -WF - .05), (0, 1)); c2.box('ki', 0, WF + .05 + Z0, TEN - .04, TEN + .40, -.06, 0, dens=12, faces='xXyYZ', col=KURO * 1.1); c2.box('mono', 0, WF + .05 + Z0, TEN + .40, YR, -.12, .05, dens=8, faces='xXyYZ', key='kane')
yuka((-Z0, YR, -7.65), (21.3 + Z0, 0, 0), (0, 0, 7.65 + Z0), 'kane', 2.4, dens=4, col=1.3)
for f, L_ in ((Kao((-.05, .02), (1, 0)), 20.9), (Kao((-.05, -WF), (0, 1)), WF)):      # 屋根の上の手すり
    for s in np.arange(0, L_ + .1, 1.86): f.box('mono', s - .04, s + .04, YR, YR + .62, -.04, .04, dens=8, faces='xXYzZ', key='shiro', col=(.62, .56, .50))
    for y in (.30, .56): f.box('ki', 0, L_, YR + y - .025, YR + y + .025, -.02, .02, dens=5, faces='yYzZ', col=KURO)
for s in range(8): den(1.3 + s * 3.3, -.95)
den(.95, -3.4); den(.95, -5.3)
# ---------- そばきち（2階の角。白い壁、大きなガラス窓、右に戸） ----------
haru(R, 'kabe', -KB, 2.75, F2, TEN); haru(R, 'kabe', 7.43, 8.35, F2, TEN); haru(R, 'kabe', 2.75, 7.43, 13.32, TEN); haru(R, 'kabe', 8.35, 10.35, 13.35, TEN); haru(R, 'kabe', 10.35, 12.2, F2, TEN)
R.mado(2.75, 7.43, 12.05, 13.28, 3, .03, (1, 1), .12, .07, dens=18); R.ita(2.70, 7.48, F2, 11.98, .04, None, 20, .52, KURO * 1.1)
R.box('ki', 8.35, 10.35, 13.30, 13.42, 0, .08, dens=16, col=KURO); R.mado(8.45, 10.25, F2 + .06, 13.28, 2, .02, (1, 3), .12, .09, naka=12.1, dens=18, waku=.10); R.rect('mono', 8.45, 10.1, 13.52, 14.02, .012, muv('soba'), None, dens=44)
R.rect('mono', 7.62, 8.12, 12.1, 12.95, .02, muv('kami'), None, dens=34); R.mado(10.75, 11.85, 12.2, 13.2, 2, .125, (0,), .1, .06, dens=16)
haru(S2, 'kabe', 2.5, WF + KB, 13.32, TEN); haru(S2, 'kabe', 2.5, 2.75, F2, 13.32); haru(S2, 'kabe', 5.05, WF + KB, F2, 13.32); S2.mado(2.75, 5.05, 12.05, 13.28, 3, .03, (1,), .12, .07, dens=18); S2.ita(2.70, 5.1, F2, 11.98, .04, None, 18, .52, KURO * 1.1); S2.rect('mono', 2.95, 4.65, 13.46, 13.98, .012, muv('soba'), None, dens=44)
for f, a in ((R, -KB), (S2, WF + KB)): f.box('ki', a - .01, a + .06, F2, TEN, -.02, .03, dens=14, col=KURO)
w_ = Kao((6.70, -WF + 2.5), (-1, 0)); haru(w_, 'kabe', 0, 6.70 + KB, F2, TEN, dens=12, col=.9)      # 階段の上から正面へ抜ける所の壁（位置は推定）
w_ = Kao((6.75, -WF - .02), (0, 1)); tateita(w_, 0, 2.55, F2 - 3.6, TEN, 0, .2, KURO, dens=10); q_ = Kao((6.75, -WF - .02), (0, 1))
# ---------- 本多との間の石の階段、縦板の壁（そばきち 湯畑店） ----------
y0 = round(gnd(-.45, -WF + .75), 2); N_D = 20; print('石段の下の高さ', y0); rs = (F2 - y0) / N_D; tr = 5.8 / N_D
for i in range(N_D):
    a = -.35 + tr * i; y = y0 + rs * (i + 1); c = chart((a + tr, y + .03, -WF + .12), (-tr, 0, 0), (0, 0, 1.2), 26) if False else None; quad('mono', (a - .02, y, -WF + .12), (tr + .02, 0, 0), (0, 0, 1.2), (0, 1, 0), muv('ishi', .1, 0, .3, 1), None, 26, np.array([1.9, 1.75, 1.5]) * rng.uniform(.9, 1.1)); quad('mono', (a - .02, y - rs, -WF + .12), (0, 0, 1.2), (0, rs, 0), (-1, 0, 0), muv('ishi', 0, .5, 1, .66), None, 26, np.array([1.5, 1.4, 1.2]))
tateita(Kao((6.75, -WF + .06), (-1, 0)) if False else Kao((-.05, -WF + .10), (1, 0)), 0, 6.8, 7.3, TEN, 0, .2, KURO, dens=9)      # 本多側の壁
w_ = Kao((5.45, -WF + 1.33), (-1, 0)); tateita(w_, 0, 5.45, 7.3, F2, 0, .2, KURO, dens=9); saku(Kao((0, -WF + 1.36), (1, 0)), .1, 5.42, 0, dens=12)
tateita(S1, 1.32, 2.95, 7.2, TEN, .02, .10, KURO * 1.05, dens=20); kanban(S1, 'sobat', 2.32, 2.76, 12.0, 13.93, .02, .03, 40, 1.5); S1.box('ki', 0, 1.36, TEN - .5, TEN, -.05, .02, dens=12, col=KURO); w_ = Kao((.0, -WF + 2.95), (-1, 0)); w_ = Kao((.03, -WF + 1.32), (0, 1))
quad('ki', (0.02, F2, -WF + 2.95), (0, 0, -1.6), (0, TEN - F2, 0), (1, 0, 0), hari_uv(1.6, .8), None, 12, KURO); quad('ki', (-.02, 7.2, -WF + 1.32), (.06, 0, 0), (0, TEN - 7.2, 0), (0, 0, -1), hari_uv(.1, .1), None, 8, KURO)
# ---------- 正面の2階の手すりと看板（射的2階・スマートボール3階）、1階の繕 ----------
S1.box('ki', 2.95, WF, F2 - .06, F2 + .03, -.1, .06, dens=16, col=KOGE); saku(S1, 5.0, WF - .05, -.02); tateita(S1, 2.98, 5.0, F2 + .02, F2 + 1.0, .0, .2, KURO, dens=16)
kanban(S1, 'te2', 5.12, 6.02, 11.34, 12.30, .10); kanban(S1, 'sma', 6.04, 6.96, 11.34, 12.30, .10)
for y in np.arange(10.72, F2 - .06, .085): S1.box('ki', 2.95, WF + .02, y, y + .06, .0 + (F2 - y) * .25, .05 + (F2 - y) * .25, dens=18, faces='xXyYZ', col=np.array([1.15, 1.2, 1.2]) * rng.uniform(.9, 1.1))      # 横の細い板を重ねたひさし
S1.rect('ki', 2.95, WF, 10.7, F2, -.05, hari_uv(4, .5), None, col=.2)
g1 = min(gnd(-.3, d) for d in (-6, -4, -2, 0)); gz_ = 8.52      # 繕の床（縁台の高さ。写真から）
c = S1.men(1.3, 3.2, g1 - .1, 10.72, .10, 18)
for s in np.arange(1.36, 3.18, .075): S1.box('ki', s, s + .045, gnd(-.3, s - WF) - .1, 10.72, .05, .11, faces='xXZ', c=c, col=np.array([1.25, 1.35, 1.35]) * rng.uniform(.85, 1.1))      # 縦の細い格子
RS_ = rng.bit_generator.state      # 繕の直しで乱数の順がずれて、ほかの店の景品や木の色が変わらないように、ここの分を下でそろえる
gk = 7.72; OW = -.18; ZA, ZB, ZO, ZT = 6.72, 7.43, .16, 10.70; EA, EB, EO = 6.05, 7.42, .76      # 入口の床／窓の壁の奥行き／看板の箱（左、右、前、上）／縁台（左、右、前）。奥行きはどれも推定
# 入口：道とほぼ同じ高さの石の床、ガラスの引き戸、右の1枚に小さい貼り紙
S1.mado(3.26, 4.95, gk + .06, 10.55, 2, -.45, (2, 1), .08, .08, dens=20); S1.rect('mono', 4.36, 4.60, 9.10, 9.42, -.49, muv('kami'), None, dens=30)
quad('mono', S1.P(3.0, gk, -.62), S1.e * 2.45, S1.n * .74, S1.u, muv('ishi'), None, 14, 1.2); S1.rect('mono', 3.0, 5.45, 7.3, gk, .12, muv('ishi', 0, .5, 1, .7), None, dens=12, col=1.1)
S1.rect('ki', 3.2, 5.46, 10.5, 10.75, -.44, hari_uv(3, .25), None, col=.6); quad('ki', (.45, 10.7, -WF + 3.2), (-.5, 0, 0), (0, 0, 3.6), (0, -1, 0), hari_uv(3, .5), None, 14, .7)
for a, b, k in ((3.05, 3.26, 0), (4.95, 5.45, .22)):      # 斜めの厚い柱（明るい茶色）
    P = [S1.P(a + k, 7.6, .10), S1.P(b, 7.6, .10), S1.P(b, 10.74, .10), S1.P(a, 10.74, .10)]; men_poly('ki', P, S1.n, None, chart(S1.P(a, 7.6, .155), S1.e * (b - a), S1.u * 3.14, 18), (1.6, 1.5, 1.3)); quad('ki', S1.P(b, 7.6, -.45), S1.n * .55, S1.u * 3.14, S1.e, hari_uv(3, .5), None, 14, 1.15); quad('ki', S1.P(a + k, 7.6, -.45), S1.n * .55, S1.u * 3.14 - S1.e * k, -S1.e, hari_uv(3, .5), None, 14, 1.15)
# 窓：濃い茶の枠の上下2段、白い棚板、その下に大きいガラス、足元と右下は石張り
KT = np.array([.42, .44, .50]); S1.mado(5.54, 6.28, 9.30, 10.40, 1, OW, (1,), .08, .07, naka=9.85, dens=20); S1.mado(5.54, 6.28, 8.12, 9.06, 1, OW, (1,), .08, .06, dens=20); KT = np.ones(3); S1.box('mono', 5.46, 6.36, 9.14, 9.22, OW, .02, dens=20, faces='xXyYZ', key='shiro', col=.95)
S1.rect('mono', 5.45, 6.36, 7.5, 8.05, OW + .01, muv('ishi', 0, 0, 1, .6), None, dens=14, col=1.15); S1.rect('mono', 6.36, ZA, 8.2, 9.0, OW + .01, muv('mori', 0, .27, .30, 1), None, dens=16, col=.9); S1.rect('mono', 6.36, ZA, 7.5, 8.2, OW + .01, muv('ishi', 0, 0, .4, .6), None, dens=10, col=1.0)
c = S1.men(6.36, ZA, 9.0, 10.72, OW, 20); S1.rect('ki', 6.36, ZA, 9.0, 10.72, OW, hari_uv(1.7, .4), c, col=.2)
for s in np.arange(6.37, ZA - .02, .06): S1.box('ki', s, s + .032, 9.0, 10.72, OW, OW + .05, faces='xXZ', c=c, col=np.array([1.25, 1.35, 1.35]) * rng.uniform(.85, 1.1))      # 窓の右の縦の細い格子
c = S1.men(5.45, 6.36, 10.48, 10.72, OW, 20); S1.rect('ki', 5.45, 6.36, 10.48, 10.72, OW, hari_uv(1, .2), c, col=.2)
for s in np.arange(5.47, 6.34, .06): S1.rect('ki', s, s + .032, 10.48, 10.72, OW + .04, hari_uv(.24, .04), c, col=np.array([1.25, 1.35, 1.35]) * rng.uniform(.85, 1.1))
# 看板：厚みのある赤茶の箱。前の面は1枚の板を区切って張る（重ねないので、ちらつかず、何にも隠れない）。字は y=8.98 より上、縁台は 8.52
g0 = gnd(-.3, -.4) - .15; S1.box('mono', ZA, ZB, g0, ZT, -.30, ZO, dens=20, key='zenm', faces='xX', vary=0); c = S1.men(ZA, ZB, g0, ZT, ZO, 30); X_ = (ZA, 6.76, 7.18, 7.24, 7.38, ZB); Y_ = (g0, 8.98, 9.17, 10.15, 10.60, ZT)
S1.rect('mono', ZA, ZB, g0, Y_[1], ZO, muv('zenm'), c); S1.rect('mono', ZA, ZB, Y_[4], ZT, ZO, muv('zenm', 0, 0, 1, .1), c); S1.rect('mono', ZA, X_[1], Y_[1], Y_[4], ZO, muv('zenm', 0, 0, .1, 1), c); S1.rect('mono', X_[2], X_[3], Y_[1], Y_[4], ZO, muv('zenm', 0, 0, .1, 1), c); S1.rect('mono', X_[4], ZB, Y_[1], Y_[4], ZO, muv('zenm', 0, 0, .1, 1), c)
S1.rect('mono', X_[1], X_[2], Y_[1], Y_[2], ZO, muv('zenm', 0, 0, 1, .3), c); S1.rect('mono', X_[1], X_[2], Y_[2], Y_[3], ZO, muv('zenl'), c); S1.rect('mono', X_[1], X_[2], Y_[3], Y_[4], ZO, muv('zenm', 0, 0, 1, .6), c)
u0, v0, u1, v1 = muv('zenj'); p = np.array([S1.P(a, y, ZO) for a, y in ((X_[3], Y_[1]), (X_[4], Y_[1]), (X_[4], Y_[4]), (X_[3], Y_[4]))]); emit('mono', p, np.tile(S1.n, (4, 1)), np.array([[u1, v0], [u1, v1], [u0, v1], [u0, v0]]), c, on(c, p), np.ones(3), [0, 1, 2, 0, 2, 3])      # 字の列。絵の中では横倒し（左が上、上が右）
# 左の袖の小さい看板（ロゴだけ）
S1.box('mono', 2.46, 2.90, 9.44, 10.20, .11, .16, dens=20, key='zenm', faces='xXyY', vary=0); S1.rect('mono', 2.46, 2.90, 9.44, 9.76, .16, muv('zenm', 0, 0, 1, .3), None, dens=24); S1.rect('mono', 2.46, 2.90, 9.76, 10.20, .16, muv('zenl', 0, .57, 1, 1), None, dens=24)
# 縁台：灰色に古びた木の箱。看板の前から窓の右下まで
ED = EO - ZO; n_ = 5
for i in range(n_): quad('mono', S1.P(EA, gz_, ZO + ED * i / n_), S1.e * (EB - EA), S1.n * (ED / n_ - .012), S1.u, muv('ishi', 0, .18 * i, 1, .18 * i + .14), None, 16, np.array([1.5, 1.42, 1.28]) * rng.uniform(.85, 1.1))
quad('mono', S1.P(EA, gz_, OW), S1.e * (ZA - EA), S1.n * (ZO - OW - .01), S1.u, muv('ishi'), None, 14, (1.4, 1.33, 1.2)); quad('ki', S1.P(EA, gz_ - .02, ZO), S1.e * (EB - EA), S1.n * (ED - .01), S1.u, hari_uv(1.3, .5), None, 8, .2)
for i in range(4):
    a, b = gz_ - .02 - .25 * i, gz_ - .02 - .25 * i - .24; k = np.array([1.35, 1.28, 1.15]) * rng.uniform(.85, 1.1); S1.rect('mono', EA, EB, b, a, EO - .015, muv('ishi', 0, .2 * i, 1, .2 * i + .18), None, dens=16, col=k)
    for q, e, o0 in ((EA + .01, -1, OW), (EB - .01, 1, ZO)): quad('mono', S1.P(q, b, o0), S1.n * (EO - .02 - o0), S1.u * .25, S1.e * e, muv('ishi', 0, .2 * i, .6, .2 * i + .18), None, 14, k * .95)
S1.rect('ki', EA, EB, gz_ - 1.02, gz_ - .02, EO - .03, hari_uv(1.3, .8), None, dens=6, col=.2)
# 銀色の筒の照明（看板の左上）
def tsutsu(a, b, r, n=8, col=(.60, .61, .63)):
    a, b = V(*a), V(*b); w_ = nrm(b - a); e1 = nrm(np.cross(w_, V(0, 1, 0))); e2 = np.cross(w_, e1); c = chart(a - e1 * r - e2 * (r + .02), e1 * 2 * r, b - a, 30); R_ = [e1 * math.cos(t) + e2 * math.sin(t) for t in np.arange(n) * 2 * math.pi / n]
    for i in range(n): p, q = R_[i], R_[(i + 1) % n]; quad('mono', a + p * r, (q - p) * r, b - a, p + q, muv('shiro'), c, col=col)
    men_poly('mono', [a + q * r for q in R_], -w_, 'shiro', c, col); men_poly('mono', [b + q * r for q in R_], w_, 'shiro', c, (1, .95, .85))
tsutsu(S1.P(6.50, 10.55, .20), S1.P(6.60, 10.40, .26), .035); S1.box('ki', 6.50, 6.53, 10.56, 10.59, OW, .22, faces='xXyZ', dens=8, col=.3)
DEN2.append((.18, 10.5, -WF + 4.1)); DEN2.append((-.05, 10.5, -WF + 6.0))
S1.rect('ki', 2.95, ZA, 7.2, 10.75, -.62, hari_uv(3, .5), None, col=.22)
rng.bit_generator.state = RS_; rng.bit_generator.advance(341)      # 元の台本がここまでに使った乱数の数
for i in range(5):      # 白いのれん（2025年11月の写真。字は読めないので無地）
    a, b = 3.5 + .36 * i, 3.86 + .36 * i; q = .03 * (i % 2); S1.rect('mono', a, b - .012, 9.92 + .02 * (i % 3), 10.60, .13 + q, muv('shiro'), None, dens=24, col=.95); quad('mono', S1.P(b - .012, 9.92 + .02 * (i % 3), .125 + q), -S1.e * .348, S1.u * (.68 - .02 * (i % 3)), -S1.n, muv('shiro'), None, 14, .9)
S1.box('ki', 3.42, 5.38, 10.58, 10.61, .125, .155, dens=10, col=.5)
for s in (.55, 1.05, 1.55):      # 白い壁の丸い換気口
    s += -KB; o_c = [R.P(s + .11 * math.cos(-i * math.pi / 5), 13.62 + .11 * math.sin(-i * math.pi / 5), .03) for i in range(10)]; men_poly('mono', o_c[::-1], R.n, 'shiro', R.men(s - .12, s + .12, 13.5, 13.74, 0, 24), (.55, .55, .56))
# 坂道の二股の街灯（写真で見えた物。道からの離れは推定）
gl_ = gnd(10.9, .75); L1 = V(10.9, gl_, .75); box3('ki', L1 - V(.05, .2, .05), (.10, 0, 0), (0, 3.6, 0), (0, 0, .10), dens=10, col=.16); box3('ki', L1 + V(-.5, 3.3, -.03), (1.0, 0, 0), (0, .06, 0), (0, 0, .06), dens=10, col=.16)
for q in (-.48, .48):
    for P_, U_, N_z in ((V(-.11, 0, .11), V(.22, 0, 0), V(0, 0, 1)), (V(.11, 0, -.11), V(-.22, 0, 0), V(0, 0, -1)), (V(.11, 0, .11), V(0, 0, -.22), V(1, 0, 0)), (V(-.11, 0, -.11), V(0, 0, .22), V(-1, 0, 0))): quad('mono', L1 + V(q, 2.85, 0) + P_, U_, (0, .38, 0), N_z, muv('m2', .3, .3, .6, .6), None, 14, 1.2, glow=1.6)
    box3('ki', L1 + V(q - .15, 3.23, -.15), (.30, 0, 0), (0, .05, 0), (0, 0, .30), dens=10, col=.16); box3('ki', L1 + V(q - .13, 2.82, -.13), (.26, 0, 0), (0, .03, 0), (0, 0, .26), dens=10, col=.16)
# ---------- 道側の下の壁：繕の横板（s<8.6）、その先は塗り壁と丸い穴、足元は石積み ----------
def iwa(s0, s1, h, o):      # 地面に沿う石積み
    n = max(1, round((s1 - s0) / 1.2)); c = D0.men(s0, s1, gnd(s0, .3) - .3, gnd(s1, .3) + h, o, 10)
    for i in range(n): a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; ga, gb = gnd(a, .25), gnd(b, .25); quad('mono', D0.P(a, ga - .3, o), D0.e * (b - a) + D0.u * (gb - ga), D0.u * (h + .3), D0.n, muv('mori', .05, .05, .95, .95 * min(1, (h + .3) / 1.1) + .05), c); quad('mono', D0.P(a, ga + h, -.04), D0.e * (b - a) + D0.u * (gb - ga), D0.n * (o + .04), (0, 1, 0), muv('ishi'), None, 8, 1.1)
iwa(0, 8.6, .55, .10); iwa(8.6, SE, .30, .20)
yokoita(D0, .02, 8.6, 7.9, F2 - .02, .0, col=KURO * 1.5); kanban(D0, 'menu', 5.1, 6.4, 9.98, 10.72, .0, .04, 40, 1.1); kanban(D0, 'kami', 1.2, 1.9, 9.85, 10.5, .0, .03, 30)
haru(D0, 'kane', 8.6, SE, 8.3, F2 - .16, 0, m=2.4, dens=14, col=np.array([1.75, 1.55, 1.35]))
for s in (13.4, 14.35, 15.3):
    P = [D0.P(s + .24 * math.cos(i * math.pi / 6), 10.28 + .24 * math.sin(i * math.pi / 6), .012) for i in range(12)]; men_poly('ki', P, D0.n, None, D0.men(s - .24, s + .24, 10.04, 10.52, 0, 12), .08)
D0.box('mono', 15.75, 16.25, 9.9, 10.45, 0, .05, dens=16, key='shiro', col=(.62, .6, .58))
D0.box('mono', -.02, SE, F2 - .16, F2, -.05, .06, dens=16, key='ishi', faces='xXyYZ', col=1.5); saku(D0, .05, SE - .1, -.06)
# ---------- SORAN（木の壁と引き戸） ----------
R.ita(12.2, 18.33, 13.42, TEN, 0, None, 18, 0, .95); R.ita(12.2, 15.62, F2, 12.15, 0, None, 18, .5, .55); R.mado(12.32, 15.5, 12.2, 13.36, 4, .02, (0, 2, 1, 2), .10, .08, dens=18)
R.mado(15.75, 18.25, F2 + .72, 13.36, 3, -.02, (0, 1, 2), .09, .10, naka=None, dens=20); R.ita(15.75, 18.25, F2, F2 + .68, -.06, None, 18, .83, 1.15); kanban(R, 'soran', 15.66, 17.45, 13.50, 14.04, .02, .05, 44, 1.1)
R.box('ki', 15.55, 15.72, F2, TEN, 0, .10, dens=16, col=.8); R.box('mono', 13.4, 14.2, F2 + .06, F2 + .66, .06, .38, dens=18, key='shiro', col=(.52, .52, .50)); R.box('ki', 13.48, 13.92, F2 + .13, F2 + .59, .38, .385, dens=14, faces='Z', col=.12); R.rect('mono', 16.1, 16.45, 12.5, 12.95, .09, muv('kami'), None, dens=34)
# ---------- れんがの柱と、まんだら堂（ガラス戸の中に、台と景品の段） ----------
MA, MB = 19.18, 21.72
haru(R, 'renga', 18.33, MA, F2, TEN, .03); haru(R, 'renga', MB, 22.12, F2, TEN, .03); haru(R, 'renga', MA, MB, 13.98, TEN, .0)
for s, e in ((MA, 1), (MB, -1)): quad('mono', R.P(s, F2, -.30), R.n * .33, R.u * (TEN - F2), R.e * e, muv('renga', 0, 0, .27, 1), None, 12)
kanban(R, 'hon', MA, MB, 13.42, 13.98, .05, .06, 48, 1.15); R.rect('mono', 18.48, 19.05, 12.3, 12.95, .045, muv('kami'), None, dens=34)
R.box('ki', MA, MB, 13.05, 13.13, -.10, -.02, dens=14, col=KURO * .5); R.rect('mono', MA, MB, 13.13, 13.42, -.06, muv('m2', .1, .1, .9, .3), None, dens=14, col=.8, glow=.7); R.box('ki', MA, MB, F2, F2 + .05, -.14, .0, dens=14, col=KURO * .7)
for s, o in ((MA, 0), (MA + .85, -.02), (MA + .93, -.06), (MA + 1.72, -.06), (MB - .07, 0)): R.box('ki', s, s + .07, F2 + .04, 13.06, -.12 + o, -.04 + o, dens=16, col=KURO * .5)      # 黒い枠の引き戸。右の1枚は開いている
R.box('ki', MA, MA + .9, F2 + .04, F2 + .26, -.10, -.06, dens=14, col=KURO * .5); R.rect('mono', MA + .14, MA + .5, 12.45, 12.93, -.05, muv('kami'), None, dens=34); R.rect('mono', MB + .05, MB + .35, 12.35, 12.76, .045, muv('kami'), None, dens=34)
IA, IB, ID_ = MA - .35, MB + .35, -6.9; I = Kao((IA, ID_), (1, 0)); w = IB - IA      # 店の中（奥行き・段の数は推定）
yuka((IA, F2 + .01, ID_), (w, 0, 0), (0, 0, KB - ID_ - .1), 'yuka', dens=16, col=.8); quad('mono', (IA, 13.75, ID_), (w, 0, 0), (0, 0, KB - ID_ - .1), (0, -1, 0), muv('kabe'), None, 14); haru(I, 'kabe', 0, w, F2, 13.75, 0, dens=16)
for P, e in ((V(IA, F2, ID_), 1), (V(IB, F2, ID_), -1)): quad('mono', P, (0, 0, KB - ID_ - .1), (0, 13.75 - F2, 0), (e, 0, 0), muv('kabe'), None, 16)
quad('mono', (IA, F2, KB - .10), (MA - IA, 0, 0), (0, 2.53, 0), (0, 0, -1), muv('kabe'), None, 8); quad('mono', (MB, F2, KB - .10), (IB - MB, 0, 0), (0, 2.53, 0), (0, 0, -1), muv('kabe'), None, 8)
AKA = (.80, .10, .075); KE = [(.86, .18, .14), (.95, .72, .16), (.16, .40, .78), (.20, .62, .34), (.94, .92, .86), (.88, .42, .60), (.55, .32, .18), (.96, .52, .16)]
for r in range(4):      # 赤い段と、上に並ぶ的の景品（箱・筒・人形の形。色だけで、商品の絵は無い）
    y = F2 + .78 + .34 * r; d = .95 - .24 * r; I.box('mono', .12, w - .12, F2 if r == 0 else y - .34, y, .0, d, dens=20, faces='xXYZ', key='shiro', col=AKA); s = .28
    while s < w - .35:
        k = KE[int(rng.integers(0, 8))]; q = rng.random(); sw = rng.uniform(.07, .15); h = rng.uniform(.11, .24)
        if q < .7: I.box('mono', s, s + sw, y, y + h, d - .17, d - .17 + min(.1, sw), dens=30, faces='xXYZ', key='shiro', col=k); I.rect('mono', s + .01, s + sw - .01, y + h * .35, y + h * .7, d - .17 + min(.1, sw) + .002, muv('shiro'), None, dens=20, col=KE[int(rng.integers(0, 8))])
        else:      # 人形：胴と頭
            I.box('mono', s, s + .10, y, y + .11, d - .16, d - .07, dens=30, faces='xXYZ', key='shiro', col=k); I.box('mono', s + .01, s + .09, y + .11, y + .20, d - .155, d - .075, dens=30, faces='xXYZ', key='shiro', col=(.95, .80, .62))
        s += sw + rng.uniform(.05, .12)
for i in range(5): I.rect('mono', .3 + i * .5, .68 + i * .5, 13.02, 13.55, .02, muv('kami'), None, dens=20, col=KE[i])
CD = Kao((IA, -4.35), (1, 0)); CD.box('ki', 0, w - .7, F2, F2 + .86, -.42, 0, dens=22, faces='xXYzZ', col=1.15); CD.box('ki', -.02, w - .66, F2 + .86, F2 + .92, -.48, .06, dens=22, col=1.4)      # 撃つ台
for s in (.45, 1.05, 1.65): P = V(IA + s, F2 + .97, -4.36); box3('ki', P, (.05, 0, 0), (0, .06, 0), (.05, .06, -.42), dens=24, col=.7); box3('mono', P + V(.015, .05, -.38), (.022, 0, 0), (0, .022, 0), (.06, .05, -.42), dens=20, key='shiro', col=(.09, .09, .10))      # コルク銃
for s in (.75, 1.35): CD.box('mono', s, s + .14, F2 + .92, F2 + .97, -.30, -.16, dens=24, key='shiro', col=(.8, .62, .36))
for d in (-3.3, -5.3): quad('mono', (IA + .5, 13.72, d - .08), (w - 1., 0, 0), (0, 0, .16), (0, -1, 0), muv('m2', .3, .3, .6, .4), None, 16, 2.2, glow=2.3)
NAKA = [(IA + .8, 13.5, -3.3), (IB - .8, 13.5, -3.3), (IA + .8, 13.5, -5.3), (IB - .8, 13.5, -5.3)]
# ---------- ともえや（1階分上がる階段の口だけ。店は3階） ----------
TA, TB = 22.12, 24.72; kanban(R, 'showa', TA, TB, 13.32, 14.0, .08, .06, 48, 1.1); T_ = Kao((TA, -5.6), (1, 0)); TW = TB - TA
for s in (TA, TB - .1): R.box('ki', s, s + .10, F2, 13.4, -.10, .06, dens=18, col=(1.5, 1.6, 1.5))
for P, e in ((V(TA + .02, F2, -5.7), 1), (V(TB - .02, F2, -5.7), -1)): quad('mono', P, (0, 0, 5.7 + KB), (0, 4.6, 0), (e, 0, 0), muv('kabe'), None, 12, (.32, .27, .25))
quad('mono', (TA, F2 + .15, -3.6), (TW, 0, 0), (0, 0, 3.6 + KB), (0, 1, 0), muv('ishi'), None, 16, .9); quad('mono', (TA, F2, KB), (TW, 0, 0), (0, .15, 0), (0, 0, 1), muv('ishi', 0, 0, 1, .15), None, 16, 1.0)
for i in range(13): y = F2 + .15 + .185 * i; z = KB - .55 - .255 * i; T2 = TA + .06; quad('mono', (T2, y, z), (1.42, 0, 0), (0, .185, 0), (0, 0, 1), muv('ishi', 0, .1, 1, .24), None, 20, .75); quad('mono', (T2, y + .185, z - .255), (1.42, 0, 0), (0, 0, .255), (0, 1, 0), muv('ishi', 0, .4, 1, .6), None, 20, .95); quad('mono', (T2, y + .16, z + .004), (1.42, 0, 0), (0, .025, 0), (0, 0, 1), muv('shiro'), None, 14, (.55, .52, .46))
T_.rect('mono', 0, TW, F2, F2 + 4.6, .0, muv('kabe'), None, dens=8, col=(.20, .17, .16)); quad('mono', (T2 + 1.42, F2 + .15, -5.6), (0, 0, 3.6 + KB + .95), (0, 2.6, 0), (1, 0, 0), muv('kabe'), None, 8, (.22, .19, .18)); a = V(T2 + 1.36, F2 + 1.0, KB - .5); box3('ki', a, (.05, 0, 0), (0, .06, 0), (0, 2.2, -3.03), dens=10, col=.8)
quad('mono', (TA, 13.38, KB - .1), (TW, 0, 0), (0, 0, -.9), (0, -1, 0), muv('kabe'), None, 10, (.5, .45, .42)); R.rect('mono', TA, TB, 13.3, TEN, 0, muv('kabe'), None, dens=10, col=.5)
T4 = Kao((TA, KB), (1, 0)); T4.box('ki', 1.50, 2.02, F2 + .16, F2 + 2.0, -.22, -.17, dens=16, col=(1.6, 1.7, 1.5)); T4.rect('mono', 1.53, 1.99, F2 + .26, F2 + 1.95, -.165, muv('tate'), None, dens=44, col=1.1)
def cho(s, y, d, r=.13, h=.27, n=10):      # 赤白の丸いちょうちん
    cc = chart((s - r, y - h / 2, d + r + .02), (2 * r, 0, 0), (0, h, 0), 30); K = 5
    for i in range(n):
        for j in range(K):
            P = []
            for a_, b_ in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)): t = a_ / n * 2 * math.pi; q = (b_ / K - .5) * 2; rr = r * math.sqrt(max(.10, 1 - q * q * .9)); P.append(V(s + rr * math.sin(t), y + q * h / 2, d + rr * math.cos(t)))
            P = np.array(P); m_ = P.mean(0) - V(s, y, d); nn = np.array([nrm((p - V(s, y, d)) * V(1, .8, 1)) for p in P]); g_ = np.cross(P[1] - P[0], P[2] - P[0]); I_ = [0, 1, 2, 0, 2, 3] if g_ @ m_ > 0 else [0, 2, 1, 0, 3, 2]; k = (1, .16, .12) if i % 2 else (1, .97, .9); u = muv('shiro', .3, .3, .7, .7); emit('mono', P, nn, np.array([[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]), cc, on(cc, P), np.array(k), I_, 0, 0)
    for q in (-1, 1): box3('ki', (s - .05, y + q * h / 2 - .015, d - .05), (.10, 0, 0), (0, .03, 0), (0, 0, .10), dens=8, col=.2)
CHO = [(TA + .30 + .56 * i, 13.13, KB + .10) for i in range(4)]
for p in CHO: cho(*p)
B_ = Kao((23.98, KB - .1), (1, 0)); B_.box('mono', 0, .66, F2, F2 + 1.80, -.55, .10, dens=18, faces='xXYz', key='shiro', col=(.10, .09, .10)); B_.rect('mono', 0, .66, F2, F2 + 1.80, .10, muv('jihan'), None, dens=36, col=1.1); NAKA.append((24.3, F2 + 1.5, KB + .35))
# 右端のれんがの壁
w_ = Kao((SE, KB), (0, 1)); haru(w_, 'renga', 0, -KB, F2, TEN, 0, dens=16); w_ = Kao((SE + .38, 0), (0, -1)); haru(w_, 'renga', 0, 2.0, 9.8, TEN, 0, dens=8); haru(D0, 'renga', SE, SE + .38, 9.7, TEN, 0); haru(R, 'renga', TB, SE, F2, TEN, .02)
# ---------- 上の階（ともえやの店は3階）：薄い黄土色の壁。大きさは写真の1方向から、窓の並びは推定 ----------
U0, U1, UY = 21.0, 30.3, 18.7; U = Kao((0, -.03), (1, 0)); haru(U, 'kabe', U0, U1, TEN - .06, UY, 0, m=2.4, dens=9, col=(.93, .90, .84)); ul = Kao((U0, -7.7), (0, 1)); haru(ul, 'kabe', 0, 7.67, YR - .2, UY, 0, m=2.4, dens=7, col=(.90, .87, .82)); ur = Kao((U1, -.03), (0, -1)); haru(ur, 'kabe', 0, 23.3, 9.6, UY, 0, m=2.4, dens=4, col=(.90, .87, .82))
for y in (15.0, 17.0):
    for a, b in ((22.1, 23.9), (24.7, 26.5), (27.5, 29.3)): U.mado(a, b, y, y + 1.15, 2, .115, (2, 0) if y < 16 else (0, 2), .09, .06, glow=.55, dens=10)
U.box('mono', U0 - .3, U1 + .15, UY, UY + .22, -.3, .30, dens=6, key='kane', col=1.2); quad('mono', (U0 - .3, UY + .22, .27), (U1 - U0 + .45, 0, 0), (0, .7, -7.9), (0, 1, 0), muv('kane'), None, 3, 1.4); quad('mono', (U0 - .3, UY + .92, -7.63), (U1 - U0 + .45, 0, 0), (0, -.7, -16), (0, 1, 0), muv('kane'), None, 3, 1.4); quad('mono', (U0 - .3, UY, .27), (0, 0, -.6), (0, .22, 0), (-1, 0, 0), muv('kane'), None, 4)
tr_ = np.array([(U0, UY + .2, -.03), (U0, UY + .2, -7.7), (U0, UY + .9, -7.6)]); men_poly('mono', tr_, (-1, 0, 0), 'kabe', chart((U0 - .05, UY + .2, -7.7), (0, 0, 7.67), (0, .7, 0), 6), .9)
D1 = Kao((0, -.55), (1, 0)); haru(D1, 'kabe', SE + .38, U1, 9.7, TEN, 0, m=2.4, dens=10, col=(.93, .90, .84)); D1.mado(26.2, 28.0, 10.75, 12.9, 2, .145, (2, 3), .12, .07, dens=12); quad('mono', (SE + .38, TEN - .06, -.55), (U1 - SE - .38, 0, 0), (0, 0, .52), (0, -1, 0), muv('kabe'), None, 6, .8)
# ---------- のぼり ----------
def nobori(key, s, y, o=.02, w=.56, h=1.95):
    D0.box('mono', s - .014, s + .014, F2 - .1, y + h + .06, o - .014, o + .014, dens=8, faces='xXzZ', key='shiro', col=.8); D0.box('mono', s, s + w, y + h + .02, y + h + .035, o - .008, o + .008, dens=6, key='shiro', col=.8); c = D0.men(s, s + w, y, y + h, o + .03, 34); cu = chart(D0.P(s + w, y, o - .06), -D0.e * w, D0.u * h, 18); K = 7; x0, y0_, x1, y1 = muv(key); g = lambda a, b: D0.P(s + .02 + (w - .02) * a - .05 * (1 - b) * a, y + h * b, o + .035 * math.sin(a * 5 + b * 4) * (1 - b * .7))
    for i in range(4):
        for j in range(K):
            P = np.array([g(a / 4, b / K) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]); n = nrm(np.cross(P[1] - P[0], P[3] - P[0])); n = n if n @ D0.n > 0 else -n; t = np.array([[x0 + (x1 - x0) * a / 4, y0_ + (y1 - y0_) * b / K] for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]); g_ = np.cross(P[1] - P[0], P[2] - P[0]); I_ = np.array([0, 1, 2, 0, 2, 3] if g_ @ D0.n > 0 else [0, 2, 1, 0, 3, 2]); emit('mono', P, np.tile(n, (4, 1)), t, c, on(c, P), 1.1, I_); emit('mono', P - n * .004, np.tile(-n, (4, 1)), t, cu, on(cu, P), .85, I_.reshape(-1, 3)[:, ::-1].ravel())
nobori('nobS', 19.0, 11.72); nobori('nobB', 17.38, 11.72)
# すき間ふさぎ：受けの面が無く、向こうの空が透けていた所の奥に、暗い板を足す（見える形は変えない。乱数の順も変えない）
RS_ = rng.bit_generator.state
S1.rect('ki', 2.88, 3.22, 7.2, 10.75, .03, hari_uv(3.5, .4), None, dens=6, col=.2)      # 繕の入口の左、格子の端と斜めの柱の間
R.rect('ki', 11.80, 18.75, F2 - .05, TEN, -.20, hari_uv(7, .3), None, dens=5, col=.2)      # SORAN の窓と戸の左右のすき間の奥
yuka((15.60, F2, KB - .20), (2.85, 0, 0), (0, 0, .20), 'yuka', col=.6)      # SORAN の戸の足元（戸が床の端より 6cm 奥にある）
for s, e, o in ((18.332, -1, .03), (12.198, 1, 0)): quad('ki', R.P(s, F2 - .02, -.20), R.n * (.20 + o), R.u * (TEN - F2), R.e * e, hari_uv(.25, 1), None, 6, .2)      # 上のすき間の横の面（通路からすれすれに見たとき、奥へ抜けないように）
for f, s, e in ((R, 7.48, 1), (R, 2.70, -1), (S2, 5.10, 1), (S2, 2.70, -1)): quad('ki', f.P(s, F2, -.02), f.n * .07, f.u * (11.98 - F2), f.e * e, hari_uv(.07, .76), None, 8, KURO)      # そばきちの窓の下の板（壁から 4cm 前）の横の面
rng.bit_generator.state = RS_
# 外からは見えない側と裏
o_ = Kao((24.45, -7.7), (-1, 0)); tateita(o_, 0, 24.5, 7.2, YR, 0, .8, KURO, dens=4); o_ = Kao((24.4, -23.3), (0, 1)); haru(o_, 'kabe', 0, 15.6, 7.6, UY, 0, m=2.4, dens=3, col=(.85, .82, .78)); o_ = Kao((U1, -23.3), (-1, 0)); haru(o_, 'kabe', 0, 5.9, 9, UY, 0, m=2.4, dens=3, col=(.85, .82, .78))
TOU = []; DEN = DEN2
# まわりの地面：建物が落とす陰と、夜の明かりを重ねるための面（道の側と、正面の前だけ）
GS = (-5., 26., -WF, 5.2); jc = chart((GS[0], 0, GS[2]), (GS[1] - GS[0], 0, 0), (0, 0, GS[3] - GS[2]), 7)
sx = np.linspace(GS[0], GS[1], 32); dx = np.array([-WF, -5.9, -4.4, -2.9, -1.4, .0, .5, 1.1, 1.8, 2.6, 3.5, 4.4, 5.2]); nx_ = len(sx); B['ji'] = {q: [] for q in B['ki']}; NV['ji'] = 0; gx, gd = np.meshgrid(sx, dx)
gp = np.stack([gx.ravel(), [gnd(a, b) + .035 for a, b in zip(gx.ravel(), gd.ravel())], gd.ravel()], 1); gi = [t for j in range(len(dx) - 1) for i in range(nx_ - 1) if sx[i] < -.01 or dx[j] > -.01 for t in (j * nx_ + i, (j + 1) * nx_ + i, (j + 1) * nx_ + i + 1, j * nx_ + i, (j + 1) * nx_ + i + 1, j * nx_ + i + 1)]
fd = np.minimum(np.minimum(gp[:, 0] - GS[0], GS[1] - gp[:, 0]) / 2, (GS[3] - gp[:, 2]) / 2)
emit('ji', gp, np.tile(V(0, 1, 0), (len(gp), 1)), np.stack([np.clip(fd, 0, 1)] * 2, 1), jc, np.stack([(gp[:, 0] - GS[0]) / (GS[1] - GS[0]), (gp[:, 2] - GS[2]) / (GS[3] - GS[2])], 1), 1, gi)
T_ = G_[G_.index('# ---------- まとめ：焼き込み面の並べ方'):]
exec(kae(T_, ('goza.bin', 'shateki.bin'), ('goza.json', 'shateki.json'), ("exec(open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read())", '')))
# ---------- 焼き込み：make_goza_bake.py を、材質の色・まわりの建物・灯りだけ替えて使う ----------
i0 = BK.index("mk = flat('ki'"); i1 = BK.index('xs_ = np.arange'); i2 = BK.index("hako([loc(*q)"); i3 = BK.index("w = bpy.data.worlds"); i4 = BK.index('for i, (s, y, d_) in enumerate(DEN)'); i5 = BK.index("sc.render.engine = 'CYCLES'")
i6 = BK.index('ID = np.full'); i7 = BK.index('Yo = yogore(); ') + len('Yo = yogore(); ')      # 汚れの計算は Blender を読み込む前に済ませて、同時に使うメモリを減らす
exec(kae(BK[i6:i7], ('h = y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_)', 'h = np.where(y > F2 - .06, y - F2, y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_))'))); Yo = Yo.astype('f4'); del AB
import gc; gc.collect(); hirus = []
exec(BK[:i0])
mj = flat('ji', lin((140, 137, 132))); ms = flat('shiro', lin((205, 202, 194))); mgs = []
IMG = np.asarray(Image.open(f'{OUT}/mono.webp').convert('RGB'), float) / 255; KI = np.asarray(Image.open(f'{HERE}/../assets/goza/ki.webp').convert('RGB'), float).mean((0, 1)) / 255
for k in ('ki', 'mono'):      # 面ごとに、絵の平均の色×塗りの色を反射する色にする（近い色はまとめる）
    d = D[k]; t = d['i'].reshape(-1, 3); g = d['k'][t[:, 0], 0]; c = np.clip(d['col'][t[:, 0]], 0, 1.6)
    if k == 'ki': a = np.tile(KI ** 2.2, (len(t), 1)) * c
    else:
        u = d['uv'][t]; a = np.zeros((len(t), 3))
        for w_ in ((.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.34, .33, .33)): q = np.tensordot(np.array(w_), u, (0, 1)); a += IMG[np.clip(((1 - q[:, 1]) * 1792).astype(int), 0, 1791), np.clip((q[:, 0] * 1024).astype(int), 0, 1023)] ** 2.2 / 4
        a = a * c
    a = np.clip(a, .01, .85); key = np.round(np.sqrt(a) * 6).astype(int)
    for u_ in np.unique(key[g == 0], axis=0): m_ = (g == 0) & (key == u_).all(1); mkobj(k, d['p'], t[m_], flat(k, tuple(a[m_].mean(0))))
    for v in np.unique(np.round(g[g > 0], 2)): m_ = np.abs(g - v) < .006; mm = flat('gl', (.05, .05, .05), (1, .62, .30)); mgs.append((mm, float(v))); mkobj('gl', d['p'], t[m_], mm)
class MG_:      # 窓・灯りの光る強さをまとめて切り替える
    def __setattr__(s, n, v):
        for m, q in mgs: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v * q
exec(BK[i1:i2]); hako([(-1.7, -14.8), (9.7, -16.0), (12.4, -8.7), (12.4, -7.75), (-1.0, -7.55)], 7, 14.6, ms); exec(BK[i3:i4])      # 隣の本多
for s, y, d_ in DEN: lamp((s, y - .02, d_), 7)
for q in (-.48, .48): lamp(L1 + V(q, 2.7, .0), 8)
for q in NAKA: lamp(q, 14); lamp(q, 24, (1, .90, .76)); hirus.append(nights.pop())      # 昼も店の中の明かりは点いている（明るさは推定）
for q, w_ in ((S1.P(5.6, 12.75, .75), 5), (S1.P(6.5, 12.75, .75), 5), (S1.P(2.54, 14.0, .5), 2.5), (V((MA + MB) / 2, 13.95, KB + .75), 5), (S1.P(6.72, 10.30, .50), 3)): lamp(q, w_, (1, .78, .52))      # 看板を照らす灯り（推定）
del IMG; gc.collect()
for q in CHO: lamp((q[0], q[1] - .02, q[2] + .24), 1.6, (1, .5, .3))
exec(kae(BK[i5:i6] + BK[i7:], ("mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 if yoru else 0", 'MG_().v = .5 if yoru else 0'), ('for o in nights: o.hide_render = not yoru', 'for o in nights: o.hide_render = not yoru\n    for o in hirus: o.hide_render = yoru')))
