# 日帰り温泉「御座之湯」を Blender で作り、空の光の陰・照り返し（昼）と、夜の明かりを焼き込む。
# 実行: blender_env/Scripts/python make_goza.py shape            … 形だけ書き出す（焼き込みは仮の一様な明るさ）
#       blender_env/Scripts/python make_goza.py bake [lm=1024] [n=64] [th=4]  … 焼き込んで書き出す
# 出力: assets/goza/goza.json, goza.bin, hi.webp（昼：空の光）, yo.webp（夜：灯りの光）。木目などの絵は make_goza_tex.py
# 座標 (s,y,d)：s=正面の左端から右へ、y=高さ、d=正面の壁から手前へ。世界へは W() で直す。寸法の元は 御座之湯_実物メモ.md と CC0写真 1130-02
import json, math, os, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'goza'); ARG = dict(a.split('=') if '=' in a else (a, '1') for a in sys.argv[1:]); rng = np.random.default_rng(5)
S = json.load(open(os.path.join(HERE, '..', 'assets', 'scene.json'), encoding='utf-8')); GG = S['dem']; Hh = np.array(GG['h'], float).reshape(GG['m'], GG['n'])
def Hw(x, z):
    a = min(max((x - GG['x0']) / GG['st'], 0), GG['n'] - 1.01); b = min(max((z - GG['z0']) / GG['st'], 0), GG['m'] - 1.01); i, j = int(a), int(b); a -= i; b -= j
    return (Hh[j, i] * (1 - a) + Hh[j, i + 1] * a) * (1 - b) + (Hh[j + 1, i] * (1 - a) + Hh[j + 1, i + 1] * a) * b
A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4]); E_ /= np.linalg.norm(E_); N_ = np.array([-E_[2], 0, E_[0]])
def W(p): p = np.atleast_2d(np.asarray(p, float)); return A0 + p[:, :1] * E_ + p[:, 2:3] * N_ + p[:, 1:2] * np.array([0, 1, 0])
def Wn(n): n = np.atleast_2d(np.asarray(n, float)); return n[:, :1] * E_ + n[:, 2:3] * N_ + n[:, 1:2] * np.array([0, 1, 0])
gnd = lambda s, d: Hw(*W((s, 0, d))[0][[0, 2]])
V = lambda *a: np.array(a, float); nrm = lambda v: v / np.linalg.norm(v)
# ---------- 部品 ----------
B = {k: {q: [] for q in ('p', 'n', 'uv', 'c', 'ab', 'col', 'k', 'i')} for k in ('ki', 'yane', 'mono')}; charts = []; NV = dict(ki=0, yane=0, mono=0)
def chart(P, U, Q, dens): charts.append((V(*P), V(*U), V(*Q), dens)); return len(charts) - 1
def on(c, p): P, U, Q, _ = charts[c]; d = p - P; return np.clip(np.stack([d @ U / (U @ U), d @ Q / (Q @ Q)], 1), 0, 1)
KT = np.ones(3)      # 木の色の調整（白旗源泉の小屋は、写真では御座之湯より黒っぽい）
def emit(m, p, n, uv, c, ab, col, idx, glow=0, gloss=0):
    col = np.asarray(col, float) * KT if m == 'ki' else col
    b = B[m]; k = len(p); b['p'].append(p); b['n'].append(n); b['uv'].append(uv); b['c'].append(np.full(k, c)); b['ab'].append(ab); b['col'].append(np.clip(np.broadcast_to(np.asarray(col, float), (k, 3)), 0, 2)); b['k'].append(np.tile([glow, gloss], (k, 1))); b['i'].append(np.asarray(idx) + NV[m]); NV[m] += k
def quad(m, P, U, Q, want=None, uv=None, c=None, dens=10, col=1, glow=0, gloss=0, nn=None):
    """四角1枚。want=外向き。uv=[u0,v0,u1,v1]（U に沿って u）"""
    P, U, Q = V(*P), V(*U), V(*Q); n = np.cross(U, Q)
    if want is not None and n @ V(*want) < 0: P = P + U; U = -U; n = -n; uv = None if uv is None else [uv[2], uv[1], uv[0], uv[3]]
    n = nrm(n); c = chart(P, U, Q, dens) if c is None else c; p = np.array([P, P + U, P + U + Q, P + Q]); u = uv or [0, 0, 1, 1]
    emit(m, p, np.tile(n if nn is None else nn, (4, 1)), np.array([[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]], float), c, on(c, p), np.ones(3) * col, [0, 1, 2, 0, 2, 3], glow, gloss)
TK = (3.6, 1.8)
def hari_uv(l, w):   # 柱・梁の木目（継ぎ目の無い上半分）
    v0 = .505 + rng.random() * max(0, .485 - w / TK[1]); u0 = rng.random(); return [u0, v0, u0 + l / TK[0], min(.995, v0 + w / TK[1])]
MM = {'shiro': (662, 266, 34, 34), 'dan': (4, 428, 328, 328), 'ishi': (348, 428, 328, 328), 'shikkui': (692, 428, 328, 328), 'noren': (1, 1, 1022, 254), 'kan': (1, 265, 638, 148), 'kan2': (705, 313, 314, 86), 'noren2': (1, 1537, 1022, 254), **{f'm{i}': (i * 256 + 5, 773, 246, 374) for i in range(4)}}
def muv(k, a=0, b=0, c=1, d=1): x, y, w, h = MM[k]; return [(x + a * w) / 1024, 1 - (y + (1 - b) * h) / 1792, (x + c * w) / 1024, 1 - (y + (1 - d) * h) / 1792]
def box3(m, C, X, Y, Z, faces='xXyYzZ', c=None, dens=10, col=1, key=None, bev=0, vary=.10, men=None):
    """箱。C=隅、X,Y,Z=辺。小文字＝負の側の面。c=明るさを借りる面（無ければ面ごとに焼く）"""
    C, A = V(*C), [V(*X), V(*Y), V(*Z)]; L = [np.linalg.norm(a) for a in A]; e = [a / l for a, l in zip(A, L)]; t = 1 + vary * (rng.random() * 2 - 1); b = min(bev, min(L) * .4)
    for i, (lo, hi) in enumerate(('xX', 'yY', 'zZ')):
        for f, sg in ((lo, -1), (hi, 1)):
            if f not in faces: continue
            j, k = (i + 1) % 3, (i + 2) % 3
            if L[j] < L[k]: j, k = k, j
            P = C + (A[i] if sg > 0 else 0) + e[j] * b + e[k] * b; U, Q = e[j] * (L[j] - 2 * b), e[k] * (L[k] - 2 * b); end = m == 'ki' and L[i] > 2.5 * max(L[j], L[k])
            uv = hari_uv(L[j], min(L[k], .87)) if m == 'ki' else muv(key or 'shiro', 0, 0, min(1, L[j] / 1.6), min(1, L[k] / 1.6)) if key in ('dan', 'ishi', 'shikkui') else muv(key or 'shiro')
            quad(m, P, U, Q, e[i] * sg, uv, c, dens, np.ones(3) * col * t * (.62 if end else .74 if men is not None and abs(e[i] @ men) < .3 else 1), nn=men)      # men=壁の細い縁は、壁と同じ向きとして光を計算する（裏の日が漏れて光らないように）
    if b:
        ce = C + sum(A) / 2; h = [l / 2 for l in L]
        for i in range(3):
            j, k = (i + 1) % 3, (i + 2) % 3
            for sj in (-1, 1):
                for sk in (-1, 1):
                    if ('xX', 'yY', 'zZ')[j][sj > 0] not in faces or ('xX', 'yY', 'zZ')[k][sk > 0] not in faces: continue
                    p1 = ce + e[j] * sj * h[j] + e[k] * sk * (h[k] - b); p2 = ce + e[j] * sj * (h[j] - b) + e[k] * sk * h[k]; quad(m, p1 - e[i] * (h[i] - b), e[i] * 2 * (h[i] - b), p2 - p1, e[j] * sj + e[k] * sk, hari_uv(L[i], .03) if m == 'ki' else muv(key or 'shiro', 0, 0, 1, .05), c, dens, np.ones(3) * col * t * 1.12)
class Kao:   # 壁の面。s=横、y=高さ、o=外へ
    def __init__(f, O, e): f.O = V(O[0], 0, O[1]); f.e = nrm(V(e[0], 0, e[1])); f.u = V(0, 1, 0); f.n = np.cross(f.e, f.u)
    def P(f, s, y, o=0): return f.O + f.e * s + f.u * y + f.n * o
    def box(f, m, s0, s1, y0, y1, o0, o1, **k): box3(m, f.P(s0, y0, o0), f.e * (s1 - s0), f.u * (y1 - y0), f.n * (o1 - o0), men=f.n if k.get('c') is not None else None, **k)
    def men(f, s0, s1, y0, y1, o=0, dens=24): return chart(f.P(s0, y0, o + .055), f.e * (s1 - s0), f.u * (y1 - y0), dens)
    def rect(f, m, s0, s1, y0, y1, o, uv, c, **k): quad(m, f.P(s0, y0, o), f.e * (s1 - s0), f.u * (y1 - y0), f.n, uv, c, **k)
    def ita(f, s0, s1, y0, y1, o=0, c=None, dens=24, step=.45, col=1, shita=True):   # 横板の壁と、縦の押さえ縁
        c = f.men(s0, s1, y0, y1, o, dens) if c is None else c; y = y0
        while y < y1 - 1e-3:
            q = min(y1, y + .9); u0 = rng.random(); f.rect('ki', s0, s1, y, q, o, [u0, .001, u0 + (s1 - s0) / TK[0], .001 + (q - y) / TK[1] * .996], c, col=np.array([.88, .93, .96]) * col * rng.uniform(.88, 1.10)); y = q
        n = max(1, round((s1 - s0) / step)) if step else 0
        for i in range(n + 1 if step else 0): s = s0 + .022 + (s1 - s0 - .044) * i / n; f.box('ki', s - .022, s + .022, y0, y1, o, o + .028, faces='xXZ', c=c, col=col * .92)
        if shita: f.box('ki', s0, s1, y0, y0 + .09, o, o + .045, faces='YZ', c=c, col=col * .9)
    def shikkui(f, s0, s1, y0, y1, o=0, c=None, dens=20):
        c = f.men(s0, s1, y0, y1, o, dens) if c is None else c; n = max(1, round((s1 - s0) / 2.4))
        for i in range(n): a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; f.rect('mono', a, b, y0, y1, o, muv('shikkui', 0, 0, min(1, (b - a) / 2.4), min(1, (y1 - y0) / 2.4)), c)
    def mado(f, s0, s1, y0, y1, n, o=0, kind=(1,), oku=.11, w=.05, naka=None, glow=1, c=None, waku=.075, koshi=0, dens=20):
        """引き戸・窓。枠より oku だけ奥にガラス。kind=ガラスの奥の絵の番号の並び。koshi=下の低い手すりの高さ"""
        cg = f.men(s0, s1, y0, y1, o - oku, dens * .6); f.rect
        for i in range(n):
            a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; k = kind[i % len(kind)]; zu = .02 * (i % 2); u = rng.random() * .25; f.rect('mono', a, b, y0, y1, o - oku + zu, muv(f'm{k}', u if k != 0 else 0, 0, u + .75 if k != 0 else 1, 1) if rng.random() < .5 or k == 3 else muv(f'm{k}', 1 - (u if k else 0), 0, 1 - (u + .75 if k else 1), 1), cg, glow=glow * (rng.uniform(.7, 1.15) if rng.random() < .78 or k == 3 else rng.uniform(.18, .4)), gloss=.35 if k == 0 else 1, col=rng.uniform(.88, 1.1))
            for q in (a, b): f.box('ki', q - w / 2, q + w / 2, y0, y1, o - oku, o - oku + .035 + zu, faces='xXZ', c=cg, col=.95)
            if naka: f.box('ki', a, b, naka - w / 2, naka + w / 2, o - oku, o - oku + .03 + zu, faces='yYZ', c=cg, col=.95)
        for y in (y0, y1): f.box('ki', s0, s1, y - w * .6, y + w * .6, o - oku, o - oku + .05, faces='yYZ', c=cg, col=.95)
        for P, U, wn in ((f.P(s0, y0, o - oku), f.u * (y1 - y0), f.e), (f.P(s1, y0, o - oku), f.u * (y1 - y0), -f.e), (f.P(s0, y0, o - oku), f.e * (s1 - s0), f.u), (f.P(s0, y1, o - oku), f.e * (s1 - s0), -f.u)): quad('ki', P, U, f.n * oku, wn, hari_uv(np.linalg.norm(U), oku), None, 14, .85)   # 窓の奥行きの面
        q = waku
        for a, b, d_, e in ((s0 - q, s0, y0 - q, y1 + q), (s1, s1 + q, y0 - q, y1 + q), (s0, s1, y0 - q, y0), (s0, s1, y1, y1 + q)): f.box('ki', a, b, d_, e, o, o + .045, dens=14, faces='xXyYZ')
        if koshi:
            cc = f.men(s0, s1, y0, y0 + koshi, o + .05, 16); f.box('ki', s0, s1, y0 + koshi - .05, y0 + koshi, o + .0, o + .06, faces='yYZ', c=cc); m = round((s1 - s0) / .13)
            for i in range(m + 1): a = s0 + (s1 - s0) * i / m; f.box('ki', a - .014, a + .014, y0, y0 + koshi - .05, o + .015, o + .04, faces='xXZ', c=cc)
def men_poly(m, P, n, key, c, col=1):   # 凸の多角形（漆喰・板）
    P = np.array(P, float); n = nrm(V(*n)); a = np.cross(P[1] - P[0], P[2] - P[0]); P = P if a @ n > 0 else P[::-1]; ex = nrm(np.cross(V(0, 1, 0), n)); u = P @ ex; v = P[:, 1]
    if m == 'ki': uv = np.stack([u / TK[0], .505 + (v - v.min()) / 3.7], 1)
    else: x0, y0, x1, y1 = muv(key); uv = np.stack([x0 + (u - u.min()) / max(np.ptp(u), 1e-6) * (x1 - x0), y0 + (v - v.min()) / max(np.ptp(u), np.ptp(v)) * (y1 - y0)], 1)
    emit(m, P, np.tile(n, (len(P), 1)), uv, c, on(c, P), np.ones(3) * col, np.array([[0, i, i + 1] for i in range(1, len(P) - 1)]).ravel())
def yane(P, U, Q, dens=9, row=.30, kizami=0, atsu=.16, ura=True, noki=True, col=1):
    """板葺きの面。P=軒の端、U=軒に沿う、Q=棟へ上る。段を1つずつ形で作る。kizami=軒に沿って刻む幅（厚みを不ぞろいに）。ura=軒裏の板"""
    P, U, Q = V(*P), V(*U), V(*Q); n = np.cross(U, Q)
    if n[1] < 0: P = P + U; U = -U; n = -n
    n = nrm(n); lu, lq = np.linalg.norm(U), np.linalg.norm(Q); c = chart(P + n * .066, U, Q, dens); R = max(1, round(lq / row)); K = max(1, round(lu / kizami)) if kizami else 1; e = Q / lq; ou, ov = rng.random(), int(rng.integers(0, 20)) / 20
    for r in range(R):
        a0, a1 = lq * r / R, min(lq, lq * (r + 1) / R + .02); edge = np.linspace(0, 1, K + 1) + np.r_[0, rng.uniform(-.25, .25, max(0, K - 1)) / K, 0]
        for k in range(K):
            h = .046 + (rng.uniform(-.012, .014) if K > 1 else 0); x0, x1 = edge[k], edge[k + 1]; t = rng.uniform(.88, 1.12) * col; dr = rng.uniform(-.018, .018) if K > 1 else 0; p0 = P + U * x0 + e * (a0 + dr); w_ = U * (x1 - x0); u0, u1 = ou + x0 * lu / 2, ou + x1 * lu / 2; v0 = ov + r * .15
            quad('yane', p0 + n * h, w_, e * (a1 - a0 - dr) - n * (h - .004), n, [u0, v0, u1, v0 + (a1 - a0) / 2], c, col=t); quad('yane', p0 - n * .01, w_, n * (h + .01), -e, [u0, v0 + .004, u1, v0 + .022], c, col=t * .62)
    if ura: quad('ki', P - n * atsu, U, Q, -n, hari_uv(lu, .85), None, max(6, dens * .7), .82)
    if noki: quad('ki', P - n * atsu, U, n * (atsu + .0), -e, hari_uv(lu, atsu), None, 14, .95); quad('ki', P - n * .02 - e * .035, U, n * .055, -e, hari_uv(lu, .06), None, 14, 1.05); quad('ki', P - n * .02 - e * .035, U, e * .035, -n, hari_uv(lu, .04), None, 6, .8)
    return n
def hafu(a, b, dep, o, th=.10, want=(0, 0, 1), col=1, dens=16):   # 破風板：a→b（板の上の線）に沿う厚い板。dep=板の幅、o=厚みの向き
    a, b = V(*a), V(*b); n = V(*o); up = V(0, 1, 0); box3('ki', a - up * dep, b - a, up * dep, n * th, dens=dens, col=col, bev=.012, vary=.05)
def hisashi(f, s0, s1, ye, yt, de, dt=0, tar=.62, dens=16, kizami=1.1, fl=0, fr=0):   # 片流れのひさし＋垂木。fl,fr=両端を斜めに延ばす量
    yane(f.P(s0, ye, de), f.e * (s1 - s0), f.P(0, yt, dt) - f.P(0, ye, de), dens, .3, kizami, .07)
    n = round((s1 - s0) / tar); X = f.P(0, yt, dt) - f.P(0, ye, de); up = nrm(np.cross(X, f.e)); up = up if up[1] > 0 else -up; ch = chart(f.P(s0, ye, de) - up * .12, f.e * (s1 - s0), X, 8)
    for i in range(n + 1): s = s0 + .05 + (s1 - s0 - .1) * i / n; box3('ki', f.P(s - .03, ye, de) + nrm(X) * .06 - up * .15, f.e * .06, up * .085, X * .96, faces='xXyz', c=ch, col=.88)
    for s in (s0, s1): box3('ki', f.P(s - .025, ye, de) - up * .16, f.e * .05, up * .2, X, faces='xXyYz', dens=12)
# ========== 形 ==========
F = Kao((0, 0), (1, 0)); L = 9.4; M = 4.7; DP = 19.8; HL = Kao((0, -DP), (0, 1)); bk = 24.9; X0 = 11.3
SL = .455; RY = 18.45; yL = lambda s: RY - SL * abs(s - M)      # 左の棟の屋根
def mochi(f, s0, s1, y, o0, o1, step=.9):   # 窓台の下に並ぶ木の先
    n = round((s1 - s0) / step); c = f.men(s0, s1, y - .14, y, o0 + .02, 14)
    for i in range(n + 1): s = s0 + .1 + (s1 - s0 - .2) * i / n; f.box('ki', s - .05, s + .05, y - .13, y, o0, o1, faces='xXyZ', c=c, col=.9)
def dodai(f, s0, s1, y1, o=.06, yb=None):   # 石の土台。地面の高さに合わせて下げる
    n = max(1, round((s1 - s0) / 1.55))
    for i in range(n):
        a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; g = min(gnd(*f.P(q, 0, .1)[[0, 2]]) for q in (a, b)) - .25; g = min(g, y1 - .1); u = (i % 3) / 3 * .05
        quad('mono', f.P(a, g, o), f.e * (b - a), f.u * (y1 - g), f.n, muv('ishi', u, 0, .95 + u, min(1, (y1 - g) / 1.55)), None, 18)
    quad('mono', f.P(s0, y1, 0), f.e * (s1 - s0), f.n * o, f.u, muv('ishi', 0, .3, 1, .34), None, 12)
F.box('ki', 12.9, bk, 12.08, 12.86, -.10, -.02, dens=6, faces='Zz'); F.box('ki', 0, 12.9, 12.0, 12.5, -.10, -.02, dens=6, faces='Zz')      # 日が裏から漏れないように、ひさしの奥をふさぐ
for a, b, y0, y1, d in ((L, 12.9, 14.62, 14.88, 0), (12.9, 18.3, 15.2, 15.60, .35), (18.3, bk, 13.95, 14.17, -1.0), (18.3, bk, 16.25, 16.58, -2.0), (8.8, 13.6, 17.85, 18.02, -1.6)): F.box('ki', a, b, y0, y1, d - .08, d - .01, dens=6, faces='Zz')
# ---- 左の棟 正面 ----
dodai(F, 0, L, 9.28); c = F.men(0, L, 9.28, 12.45, 0, 30); F.ita(0, L, 9.28, 10.80, .02, c)
F.box('ki', 0, L, 10.80, 10.90, 0, .09, dens=20); F.box('ki', 0, L, 11.92, 12.04, 0, .09, dens=20)
F.shikkui(3.2, 6.3, 10.90, 11.92, .01, c); F.mado(.35, 3.05, 10.98, 11.84, 4, .02, (0, 2, 0, 2), naka=None); F.mado(6.5, 9.1, 10.98, 11.84, 4, .02, (2, 0, 2, 2)); F.rect('ki', 0, .28, 10.9, 11.92, .015, hari_uv(1, .28), c); F.rect('ki', 9.17, L, 10.9, 11.92, .015, hari_uv(1, .2), c)
for s in (0, 3.2, 6.3, L): F.box('ki', s - .09, s + .09, 10.90, 11.92, 0, .075, dens=18)
hisashi(F, -1.0, 9.75, 12.02, 12.50, 1.0); F.ita(0, L, 12.45, 13.42, .02)
F.box('ki', -.06, L + .06, 13.42, 13.60, 0, .16, dens=20, bev=.012); mochi(F, 0, L, 13.42, .02, .15)
F.box('ki', -.02, .52, 13.60, 15.46, -.1, .10, dens=18, bev=.012); F.box('ki', 8.88, L + .02, 13.60, 15.46, -.1, .10, dens=18, bev=.012); F.mado(.60, 8.80, 13.70, 15.38, 10, .06, (2, 1, 1, 0, 1, 1, 1, 1, 0, 2), .13, .06, koshi=.42)
F.box('ki', -.04, L + .04, 15.46, 15.62, 0, .13, dens=20, bev=.012); hisashi(F, -.25, L + .25, 15.60, 15.86, .62, 0, .5, 18, .9)
c = F.men(0, L, 15.8, 18.3, 0, 26); men_poly('mono', [F.P(0, 15.84), F.P(L, 15.84), F.P(L, yL(L) - .2), F.P(M, yL(M) - .2), F.P(0, yL(0) - .2)], F.n, 'shikkui', c); F.box('ki', 0, L, 15.84, 16.02, 0, .10, dens=18)
for s in (1.0, 2.95, 6.45, 8.4): F.box('ki', s - .075, s + .075, 16.02, yL(s) - .24, 0, .08, dens=16)
men_poly('mono', [F.P(3.1, 16.36, .03), F.P(6.3, 16.36, .03), F.P(6.3, 16.98, .03), F.P(M, 17.72, .03), F.P(3.1, 16.98, .03)], F.n, 'm1', c); B['mono']['k'][-1][:] = [1, 1]
def naname(f, s0, y0, s1, y1, w, o0, o1, **k): d = f.e * (s1 - s0) + f.u * (y1 - y0); q = nrm(np.cross(f.n, d)); box3('ki', f.P(s0, y0, o0) - q * w / 2, d, q * w, f.n * (o1 - o0), **k)
for a in ((3.1, 16.36, 6.3, 16.36), (3.1, 16.98, M, 17.72), (6.3, 16.98, M, 17.72)): naname(F, *a, .11, 0, .10, dens=18)
for s, t in ((3.1, 16.98), (4.17, 17.47), (5.23, 17.47), (6.3, 16.98)): F.box('ki', s - .045, s + .045, 16.36, t, 0, .10, dens=18)
# 屋根（右へ下がる面と左へ下がる面）
eL, eR, fo, bo = -.95, 10.35, 1.15, -DP - .7
yane((eR, yL(eR), fo), (0, 0, bo - fo), (M - eR, RY - yL(eR), 0), 9, .3, 1.7, .17); yane((eL, yL(eL), bo), (0, 0, fo - bo), (M - eL, RY - yL(eL), 0), 9, .3, 1.7, .17)
def tsuma(c0, half, ye, yr, z, sg, dep=.36, koya=()):   # 切妻の端：太い破風板2段と、受ける桁
    for q in (-1, 1): e = (c0 + q * half, ye, z); hafu((c0, yr + .07, z), (e[0], ye + .07, z), dep, (0, 0, sg), .11, dens=20); hafu((c0, yr + .13, z), (e[0] + q * .06, ye + .13 - .03, z), .13, (0, 0, sg), .16, col=.85)
tsuma(M, eR - M, yL(eR), RY, fo - .10, 1); tsuma(M, eR - M, yL(eR), RY, bo + .1, -1)
for s in (.05, 2.4, M, 7.0, L - .05): F.box('ki', s - .11, s + .11, yL(s) - .46, yL(s) - .2, 0, fo - .14, dens=16, faces='xXyZ')
F.box('ki', M - .14, M + .14, RY + .02, RY + .13, bo, fo + .04, dens=8, col=.8)
# 上に載る小さい切妻
r2, h2 = 20.05, 2.75; y2 = lambda s: r2 - .45 * abs(s - M); z0, z1 = -3.4, -13.5; G2 = Kao((0, z0), (1, 0)); c = G2.men(2.4, 7.0, 17.2, 19.9, 0, 14); men_poly('ki', [G2.P(2.4, 17.3), G2.P(7.0, 17.3), G2.P(7.0, y2(7) - .1), G2.P(M, r2 - .1), G2.P(2.4, y2(2.4) - .1)], G2.n, None, c, .95)
for s in np.arange(2.4, 7.01, .46): G2.box('ki', s - .02, s + .02, 17.3, y2(s) - .1, 0, .028, faces='xXZ', c=c, col=.9)
for q in (Kao((2.4, z1), (0, 1)), Kao((7.0, z0), (0, -1))):
    w = z0 - z1; q.ita(0, w, 17.2, 18.05, 0, None, 9, .9); q.ita(0, w, 18.65, 18.95, 0, None, 9, 0, shita=False)
    for i in range(4): a = w * i / 4; q.mado(a + .3, a + w / 4 - .3, 18.14, 18.56, 3, 0, (1, 2), .08, dens=9); q.rect('ki', a, a + .24, 18.05, 18.65, 0, hari_uv(.6, .24), c)
for q in (-1, 1): yane((M + q * h2, y2(M + h2), z0 + .85 if q > 0 else z1 - .5), (0, 0, (z1 - z0 - 1.35) * q), (-q * h2, r2 - y2(M + h2), 0), 8, .3, 2.4, .14)
tsuma(M, h2, y2(M + h2), r2, z0 + .75, 1, .28); tsuma(M, h2, y2(M + h2), r2, z1 - .4, -1, .28)
# 左の側面
f = HL; w = DP; dodai(f, 0, w, 9.28); f.ita(0, w, 9.28, 12.35, 0, None, 11, .9); hisashi(f, 0, w + 1.0, 12.02, 12.50, 1.0, 0, 1.2, 8, 1.8); f.ita(0, w, 12.45, 16.0, 0, None, 11, .9); f.box('ki', 0, w, 13.42, 13.60, 0, .14, dens=8); mochi(f, w - 6, w, 13.42, 0, .13)
f.mado(w - 5.6, w - .7, 13.75, 15.3, 5, .1, (2, 1, 1, 1, 2), .12, .06, dens=14); f.mado(w - 9.4, w - 8.2, 14.2, 15.1, 2, .06, (2,), dens=10); f.mado(w - 3.4, w - 1.6, 10.9, 11.8, 3, .06, (0, 2), dens=12); f.mado(w - 11, w - 9.6, 10.9, 11.7, 2, .06, (2,), dens=8); hisashi(f, w - 6.1, w + .1, 15.60, 15.86, .6, 0, .6, 12, 1.1)
# ---- つなぎ（重なる屋根3段）と高い屋根 ----
F.shikkui(L, 9.62, 10.9, 11.92, .01); c = F.men(L, 12.9, 11.8, 14.7, 0, 20); F.ita(L, 12.9, 11.9, 13.75, .01, c); F.mado(9.85, 12.6, 13.9, 14.45, 4, .02, (1, 2), naka=None); F.box('ki', L, 12.9, 13.72, 13.84, 0, .09); F.box('ki', L, 12.9, 14.5, 14.66, 0, .10); F.rect('ki', L, 9.78, 13.84, 14.5, .01, hari_uv(.6, .3), c); F.rect('ki', 12.67, 12.9, 13.84, 14.5, .01, hari_uv(.6, .2), c)
hisashi(F, 9.5, 13.0, 12.98, 13.42, .95, 0, .5, 16, .9); hisashi(F, 9.45, 13.1, 14.70, 15.52, .55, -1.62, .5, 14, .9)
f = Kao((0, -1.6), (1, 0)); c = f.men(8.6, 13.6, 15.3, 17.9, 0, 16); f.ita(8.8, 13.6, 15.4, 16.2, 0, c); f.ita(8.8, 13.6, 17.3, 17.9, 0, c); f.box('ki', 8.8, 13.6, 16.12, 16.24, 0, .08); f.box('ki', 8.8, 13.6, 17.25, 17.38, 0, .08); f.mado(9.9, 12.9, 16.32, 17.18, 6, .02, (1,), naka=16.75, dens=14); f.rect('ki', 8.8, 9.82, 16.2, 17.3, 0, hari_uv(1, .8), c); f.rect('ki', 12.98, 13.6, 16.2, 17.3, 0, hari_uv(1, .6), c)
for q in (Kao((8.8, -9), (0, 1)), Kao((13.6, -1.6), (0, -1))): q.ita(0, 7.4, 15.2, 18.1, 0, None, 8, .9)
TY = lambda d: 17.72 - .455 * (d + .75); yane((8.35, TY(-.75), -.75), (5.75, 0, 0), (0, TY(-7.6) - TY(-.75), -6.85), 13, .3, 1.0, .17)
for s in (8.35, 14.1): hafu((s - .05, TY(-.75) + .06, -.75), (s - .05, TY(-7.6) + .06, -7.6), .32, (.1, 0, 0), .10 / .1 * 1.0 if 0 else 1, dens=12)
f = Kao((0, -7.7), (1, 0)); f.ita(8.7, 13.8, 20.3, 21.35, 0, None, 10, .6)
for q in (Kao((8.7, -14), (0, 1)), Kao((13.8, -7.7), (0, -1))): q.ita(0, 6.3, 14.5, 21.0, 0, None, 6, .9)
yane((8.2, 20.35, -14.6), (6.1, 0, 0), (0, 1.2, 7.6), 6, .3, 2, .15); hafu((8.2, 21.62, -7.0), (14.3, 21.62, -7.0), .30, (0, 0, .1), 1, dens=12); Kao((13.8, -14), (-1, 0)).ita(0, 5.1, 9.2, 20.3, 0, None, 4, 0)
# ---- 中央の2階（前に出た部屋） ----
f = Kao((0, .35), (1, 0)); a, b = 12.9, 18.3; f.ita(a, b, 12.42, 12.95, 0, None, 22); f.box('ki', a - .05, b + .05, 12.95, 13.12, -.05, .14, dens=20, bev=.012); mochi(f, a, b, 12.95, 0, .13); f.mado(a + .3, b - .3, 13.20, 14.98, 8, .04, (2, 1, 0, 1, 1, 0, 1, 2), .13, .06, koshi=.42)
for s0, s1 in ((a - .02, a + .22), (b - .22, b + .02)): f.box('ki', s0, s1, 13.12, 15.2, -.1, .08, dens=18, bev=.012)
f.box('ki', a - .03, b + .03, 15.06, 15.24, -.1, .11, dens=18); quad('ki', f.P(a, 12.42, -.4), f.e * (b - a), f.n * .4, -f.u, hari_uv(3, .4), None, 12, .8)
for q in (Kao((a, -3), (0, 1)), Kao((b, .35), (0, -1))): q.ita(0, 3.35, 12.42, 15.3, 0, None, 14)
RP = lambda d: 15.30 + .42 * (1.25 - d); yane((12.25, RP(1.25), 1.25), (6.7, 0, 0), (0, RP(-1.2) - RP(1.25), -2.45), 14, .3, 1.0, .16)
for s in (12.25, 18.95): hafu((s - .05, RP(1.25) + .06, 1.25), (s - .05, RP(-1.2) + .06, -1.2), .30, (.1, 0, 0), 1, dens=14)
for s in np.arange(12.6, 18.8, .62): box3('ki', (s - .035, RP(1.2) - .29, 1.2), (.07, 0, 0), (0, .10, 0), (0, .42 * 1.3, -1.3), faces='xXyZz', dens=6, col=.88)
# ---- 右の棟 ----
dodai(F, 13.6, bk, 9.42); dodai(F, L, 9.7, 9.3); c = F.men(12.9, bk, 9.42, 12.6, 0, 26); F.ita(13.35, bk, 9.42, 10.50, .02, c); F.box('ki', 12.9, bk, 10.50, 10.60, 0, .09, dens=18); F.shikkui(12.9, bk, 10.60, 11.08, .01, c); F.box('ki', 12.9, bk, 11.08, 11.18, 0, .09, dens=18); F.mado(13.4, bk - .2, 11.26, 11.86, 16, .02, (1, 2, 1, 1), waku=.06); F.box('ki', 12.9, bk, 11.94, 12.1, 0, .09, dens=16); F.rect('ki', 12.9, 13.34, 11.1, 12, .012, hari_uv(1, .4), c)
for s in np.arange(15.2, bk, 1.94): F.box('ki', s - .06, s + .06, 10.6, 11.08, 0, .07, c=c)
hisashi(F, 12.95, bk + .6, 12.02, 12.98, 1.0, -1.0); f = Kao((0, -1.0), (1, 0)); f.ita(b, bk, 12.85, 13.9, 0); f.box('ki', b, bk, 13.82, 13.98, 0, .1, dens=14)
hisashi(f, b - .02, bk + .55, 13.92, 14.52, .85, -1.0, .62, 14); yk = chart(F.P(b, 13.9, .3), F.e * (bk - b), V(0, .3, -1), 6)
for s in np.arange(b + .3, bk + .4, .62): f.box('mono', s - .03, s + .03, 14.12, 14.20, .42, .55, c=yk, col=(.05, .05, .055), key='shiro')   # 雪止めの金具
f = Kao((0, -2.0), (1, 0)); f.ita(b, bk, 14.45, 14.92, 0, None, 16); f.mado(b + .3, bk - .3, 15.0, 15.98, 9, .03, (1, 2, 1, 1), .11, dens=16); f.box('ki', b, bk, 16.06, 16.3, 0, .1, dens=14); yane((b + .1, RP(-1.05), -1.05), (bk + .7 - b - .1, 0, 0), (0, RP(-7.2) - RP(-1.05), -6.15), 11, .3, 1.5, .16); yane((12.25, RP(-1.2), -1.2), (b + .1 - 12.25, 0, 0), (0, RP(-7.2) - RP(-1.2), -6.0), 11, .3, 1.5, .16, noki=False)
yb = RP(-7.2); yane((12.25, 15.0, -16.4), (bk + .7 - 12.25, 0, 0), (0, yb - 15.0, 9.2), 6, .3, 0, .16)
for s in (bk + .65,): hafu((s - .05, RP(-1.05) + .06, -1.05), (s - .05, yb + .06, -7.2), .32, (.1, 0, 0), 1, dens=10); hafu((s - .05, yb + .06, -7.2), (s - .05, 15.06, -16.4), .32, (.1, 0, 0), 1, dens=8)
q = Kao((bk, 0), (0, -1)); q.ita(0, 15.8, 8.6, 12.6, 0, None, 9, .9); q.ita(1, 15.8, 12.6, 14.3, 0, None, 9, .9); men_poly('ki', [q.P(2, 14.3), q.P(15.8, 14.3), q.P(15.8, 15.2), q.P(7.2, yb - .15), q.P(2, RP(-2) - .15)], q.n, None, chart(q.P(2, 14.3), q.e * 13.8, V(0, 4.6, 0), 8)); q.mado(3, 6.4, 10.7, 11.7, 4, .04, (2, 1), dens=8); q.mado(9, 12.4, 10.7, 11.7, 4, .04, (2, 1), dens=8)
Kao((bk, -15.8), (-1, 0)).ita(0, bk - 13.8, 9.0, 15.1, 0, None, 4, 0); Kao((L, -DP), (-1, 0)).ita(0, L, 9.0, 16.1, 0, None, 4, 0); men_poly('ki', [(0, 16.1, -DP), (L, 16.1, -DP), (M, 18.3, -DP)], (0, 0, -1), None, chart((L, 16.1, -DP), (-L, 0, 0), (0, 2.2, 0), 4)); Kao((L, 0), (0, -1)).ita(0, DP, 13.8, 16.1, 0, None, 5, 0)
# よろい戸の越屋根
z0, z1, a, b2 = -5.0, -9.2, 16.4, 25.2; f = Kao((0, z0), (1, 0)); c = f.men(a, b2, 17.2, 19.4, 0, 14); f.ita(a, b2, 17.2, 18.35, 0, c); f.rect('ki', a, b2, 18.35, 19.4, -.06, hari_uv(3, .8), c, col=.35)
for i in range(3):
    s0, s1 = a + .2 + i * 2.87, a + .2 + i * 2.87 + 2.66
    for y in np.arange(18.42, 19.2, .095): box3('ki', f.P(s0, y, -.05), f.e * (s1 - s0), f.u * .02, f.n * .08 - f.u * .05, faces='YZy', c=c, col=1.05)
for i in range(4): s = a + .1 + i * 2.87; f.box('ki', s - .1, s + .1, 18.35, 19.4, -.02, .07, c=c)
f.box('ki', a, b2, 18.32, 18.42, 0, .08, c=c); f.box('ki', a, b2, 19.2, 19.4, 0, .08, c=c)
for q in (Kao((a, z1), (0, 1)), Kao((b2, z0), (0, -1))): w = z0 - z1; q.ita(0, w, 16.5, 19.4, 0, None, 9); men_poly('ki', [q.P(0, 19.4), q.P(w, 19.4), q.P(w / 2, 20.25)], q.n, None, chart(q.P(0, 19.4), q.e * w, V(0, .85, 0), 8))
Kao((b2, z1), (-1, 0)).ita(0, b2 - a, 17.0, 19.4, 0, None, 4, 0); zm = (z0 + z1) / 2
yane((a - .7, 19.38, z0 + .75), (b2 - a + 1.4, 0, 0), (0, 1.12, zm - z0 - .75), 10, .3, 1.3, .13); yane((a - .7, 19.38, z1 - .75), (b2 - a + 1.4, 0, 0), (0, 1.12, zm - z1 + .75), 6, .3, 0, .13)
for s in (a - .7, b2 + .7):
    for z in (z0 + .75, z1 - .75): hafu((s - .05, 20.56, zm), (s - .05, 19.44, z), .26, (.1, 0, 0), 1, dens=10)
# ---- 右端の、引っ込んだ棟（地図の輪郭。ほぼ隠れるので簡単に。推定） ----
f = Kao((0, -3.5), (1, 0)); s1 = 37.6; dodai(f, bk, s1, 9.5); f.ita(bk, s1, 9.5, 11.0, 0, None, 9, .9); f.shikkui(bk, s1, 11.0, 11.5, 0, None, 8); f.mado(bk + .4, s1 - .4, 11.6, 12.3, 12, .02, (1, 2), dens=8); f.ita(bk, s1, 12.35, 13.6, 0, None, 9, .9, shita=False); f.rect('ki', bk, s1, 11.5, 12.4, -.01, hari_uv(3, .8), f.men(bk, s1, 11.5, 12.4, 0, 6)); yane((bk - .1, 13.4, -2.6), (13.3, 0, 0), (0, 2.6, -6.2), 6, .3, 0, .15); yane((bk - .1, 13.4, -15), (13.3, 0, 0), (0, 2.6, 6.2), 5, .3, 0, .15)
q = Kao((s1, -3.5), (0, -1)); q.ita(0, 10.6, 8, 13.5, 0, None, 5, .9); men_poly('ki', [q.P(0, 13.5), q.P(10.6, 13.5), q.P(5.3, 15.8)], q.n, None, chart(q.P(0, 13.5), q.e * 10.6, V(0, 2.3, 0), 5)); hafu((s1 + .5, 16.05, -8.8), (s1 + .5, 13.45, -2.6), .28, (.1, 0, 0), 1, dens=8); hafu((s1 + .5, 16.05, -8.8), (s1 + .5, 13.45, -15), .28, (.1, 0, 0), 1, dens=8)
# ========== 玄関 ==========
FL = 9.52; P2 = 2.03; z3 = 3.15; HW = 3.45; yt, ya = 11.80, 13.05; fA = lambda x: yt + (ya - yt) * (1 - abs(x) ** 1.55); zf = 4.0; K = 12
xs = np.sin(np.linspace(-1, 1, 2 * K + 1) * np.pi / 2 * .92) / np.sin(np.pi / 2 * .92)
for i in range(2 * K):      # 丸みのある板葺き。1段ずつ厚みを付ける
    x0, x1 = (xs[i], xs[i + 1]) if i < K else (xs[i + 1], xs[i]); p0, p1 = V(X0 + x0 * HW, fA(x0), 0), V(X0 + x1 * HW, fA(x1), 0)      # p0=軒側 p1=棟側
    d = p1 - p0; q = -1 if i < K else 1; n = nrm(np.cross(V(0, 0, 1), d) * -q); n = n if n[1] > 0 else -n; cc = chart(p0 + n * .07 + V(0, 0, .25), (0, 0, zf + .1 - .25), d, 34); vv = i * .15 % 1
    for k in range(4): za, zb = [(-.02, .95, 1.98, 3.02, zf + .12)[j] for j in (k, k + 1)]; h = .055 + rng.uniform(-.008, .012); t = rng.uniform(.88, 1.12); quad('yane', p0 + n * h + V(0, 0, za), (0, 0, zb - za), d * 1.02 - n * (h - .006), n, [za / 2 + i * .37, vv, zb / 2 + i * .37, vv + .15], cc, col=t); quad('yane', p0 - n * .01 + V(0, 0, za), (0, 0, zb - za), n * (h + .01), -d, [za / 2, vv + .004, zb / 2, vv + .03], cc, col=t * .6)
    quad('yane', p0 + V(0, 0, zf + .12) - n * .01, d, n * .06, (0, 0, 1), [0, .3, .15, .33], cc, col=.7)
    quad('ki', p0 - n * .07 + V(0, 0, 0), d, (0, 0, zf), -n, hari_uv(4, .3) if 0 else [i * .13, .6, i * .13 + .08, .98], None, 16, .9)      # 天井の板
    for o0, th, dep, up, co in ((zf - .06, .13, .36, .0, 1.0), (zf - .10, .20, .12, .055, .86), (.9, .10, .22, -.02, .9)):      # 破風：太い板と上の細い板。奥にも化粧の弓形の梁
        Y = V(0, 1, 0); a, b_ = p0 + Y * up, p1 + Y * up; ta = 1 - .22 * abs(x0); tb = 1 - .22 * abs(x1); cf = chart((min(a[0], b_[0]), min(a[1], b_[1]) - dep, o0 + th), (abs(d[0]), 0, 0), (0, dep + abs(d[1]), 0), 30) if o0 > 1 else chart((min(a[0], b_[0]), a[1] - dep, o0 + th), (abs(d[0]), 0, 0), (0, dep + abs(d[1]), 0), 12)
        for z, wn in ((o0 + th, 1), (o0, -1)):
            Pq = np.array([a - Y * dep * ta, b_ - Y * dep * tb, b_, a]); Pq[:, 2] = z; Pq = Pq if np.cross(Pq[1] - Pq[0], Pq[2] - Pq[0])[2] * wn > 0 else Pq[::-1]; u = (Pq[:, 0] - X0) / TK[0] * q; ytop = np.interp(Pq[:, 0], X0 + xs * HW, [fA(x) + up for x in xs]); emit('ki', Pq, np.tile(V(0, 0, wn), (4, 1)), np.stack([u + (3.1 if q > 0 else 0), .72 + (Pq[:, 1] - ytop) / TK[1]], 1), cf, on(cf, Pq), np.ones(3) * co, [0, 1, 2, 0, 2, 3])
        quad('ki', a - Y * dep * ta + V(0, 0, o0), b_ - Y * dep * tb - a + Y * dep * ta, (0, 0, th), (0, -1, 0), [i * .1, .8, i * .1 + .08, .8 + th / TK[1]], None, 14, .85 * co)
for q in (-1, 1): quad('ki', (X0 + q * HW, yt - .3, 0), (0, 0, zf + .07), (0, .34, 0), (q, 0, 0), hari_uv(4, .34), None, 24); quad('ki', (X0 + q * (HW - .04), yt - .3, 0), (0, 0, zf), (0, .3, 0), (-q, 0, 0), hari_uv(4, .3), None, 14, .85)
def hashira(s, d, y0, y1, w=.24):
    g = gnd(s, d) if y0 is None else y0; box3('ki', (s - w / 2, g + .20, d - w / 2), (w, 0, 0), (0, y1 - g - .2, 0), (0, 0, w), faces='xXzZ', dens=40, bev=.016); box3('mono', (s - .19, g - .25, d - .19), (.38, 0, 0), (0, .47, 0), (0, 0, .38), faces='xXzZY', dens=30, key='dan', bev=.02)
for q in (-1, 1): hashira(X0 + q * P2, z3, None, 11.95); hashira(X0 + q * P2, 1.15, FL - .02, 11.95)
for z in (z3, 1.15): F.box('ki', X0 - 2.65, X0 + 2.65, 11.72, 11.98, z - .11, z + .11, dens=34, bev=.014)
for q in (-1, 1): box3('ki', (X0 + q * P2 - .11, 11.70, 0), (.22, 0, 0), (0, .24, 0), (0, 0, zf - .15), faces='xXyZ', dens=22, bev=.012)
F.box('ki', X0 - 2.9, X0 + 2.9, 12.0, 12.08, z3 - .08, z3 + .08, dens=20); men = chart((X0 - 2.6, 11.98, z3 + .03), (5.2, 0, 0), (0, 1.1, 0), 34)      # のれんの上の板壁
men_poly('ki', [(X0 + x * HW, fA(x) - .1, z3 - .02) for x in np.linspace(-.72, .72, 13)] + [(X0 + .72 * HW, 11.98, z3 - .02), (X0 - .72 * HW, 11.98, z3 - .02)][::1], (0, 0, 1), None, men, .92)
for s in np.arange(X0 - 2.25, X0 + 2.3, .45): F.box('ki', s - .02, s + .02, 12.08, fA((s - X0) / HW) - .1, z3 - .02, z3 + .015, faces='xXZ', c=men, col=.9)
box3('ki', (X0 - .92, 12.07, z3 + .10), (1.84, 0, 0), (0, .43, -.0), (0, 0, .06), dens=30, faces='xXyYz', bev=0); quad('mono', (X0 - .92, 12.07, z3 + .16), (1.84, 0, 0), (0, .43, 0), (0, 0, 1), muv('kan'), None, 44, 1.25)
# のれん：左右を絞り上げた布。中央へ向かって裾が上がり、斜めのひだが寄る
def noren(f, s0, s1, yt_, o, naga, sage, key, nu=18, nv=5):      # naga=柱側の丈、sage=中央で絞り上げる量
    m = (s0 + s1) / 2; hw = (s1 - s0) / 2; cn = chart(f.P(s0, yt_ - naga - .04, o + .13), f.e * (s1 - s0), f.u * (naga + .04), 36); cu = chart(f.P(s1, yt_ - naga - .04, o - .06), -f.e * (s1 - s0), f.u * (naga + .04), 14)
    for q in (-1, 1):
        a = np.linspace(0, 1, nu + 1); b = np.linspace(0, 1, nv + 1); p = np.zeros((nv + 1, nu + 1, 3)); uv = np.zeros((nv + 1, nu + 1, 2)); x0, y0, x1, y1 = muv(key)
        for j, v in enumerate(b):
            for i, u in enumerate(a):      # u=0 が柱側、1 が中央。v=0 が上
                dep = naga - sage * u ** 1.9; fold = .045 * math.sin((u + v * .55) * 15 + q) * v * (.35 + u) + .02 * math.sin(u * 31) * v; p[j, i] = f.P(m + q * (hw - (hw - .02) * u), yt_ - dep * v - .02 * math.sin(u * math.pi) * (1 - v), o + fold + .06 * v * (1 - u)); uv[j, i] = (x0 + (x1 - x0) * (.5 + q * (.5 - .5 * u)), y1 - (y1 - y0) * v * (dep / naga) ** .35)
        n = np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)); n /= np.linalg.norm(n, axis=2, keepdims=True); n *= np.sign(n @ f.n)[..., None]; w = nu + 1; I = []
        for j in range(nv):
            for i in range(nu): t = [j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i]; I += [t[0], t[1], t[2], t[0], t[2], t[3]]
        pp = p.reshape(-1, 3); I = np.array(I); tn = np.cross(pp[I[1]] - pp[I[0]], pp[I[2]] - pp[I[0]]); I = I if tn @ f.n > 0 else I.reshape(-1, 3)[:, ::-1].ravel()
        emit('mono', pp, n.reshape(-1, 3), uv.reshape(-1, 2), cn, on(cn, pp), 1, I); emit('mono', pp - f.n * .012, -n.reshape(-1, 3), uv.reshape(-1, 2), cu, on(cu, pp), .93, I.reshape(-1, 3)[:, ::-1].ravel())
noren(F, X0 - 1.9, X0 + 1.9, 11.72, z3 + .13, .93, .52, 'noren')
maru = [(X0 - 2.0, 11.70), (X0 + 2.0, 11.70)]; F.box('ki', X0 - 1.95, X0 + 1.95, 11.70, 11.735, z3 + .12, z3 + .155, dens=10)
# 石段5段と踊り場、両脇の石、斜めの手すり
g0 = min(gnd(X0 - 2, 3), gnd(X0 + 2, 3)); rs = (FL - g0) / 5
for i in range(6):
    y = FL - rs * i; za = 0 if i == 0 else 1.42 + .32 * (i - 1); zb = 1.42 + .32 * i
    if i == 5: break
    n = 3
    for k in range(n): a = X0 - 1.86 + 3.72 * k / n; b = a + 3.72 / n - .008; quad('mono', (a, y, za), (b - a, 0, 0), (0, 0, zb - za + .03), (0, 1, 0), muv('dan', .1 * k, .13 * i, .1 * k + .75, .13 * i + (.35 if i else .8)), None, 34, rng.uniform(1.7, 1.95)); quad('mono', (a, y - .035, zb + .03), (b - a, 0, 0), (0, .035, 0), (0, 0, 1), muv('dan', .1 * k, .9, .1 * k + .75, .92), None, 30, 1.95); quad('mono', (a, y - rs - (.3 if i == 4 else 0), zb), (b - a, 0, 0), (0, rs - .035 + (.3 if i == 4 else 0), 0), (0, 0, 1), muv('dan', .1 * k, .6 - .1 * i, .1 * k + .75, .72 - .1 * i), None, 34, rng.uniform(1.35, 1.55))
for q in (-1, 1):
    x = X0 + q * 1.86; w = q * .34; box3('mono', (min(x, x + w), 8.4, 0), (.34, 0, 0), (0, FL + .05 - 8.4, 0), (0, 0, 1.46), faces='xXYZ', key='ishi', dens=24, bev=.02)
    for i in range(1, 5): y = FL + .05 - rs * i; box3('mono', (min(x, x + w), 8.4, 1.46 + .32 * (i - 1)), (.34, 0, 0), (0, y - 8.4, 0), (0, 0, .32), faces='xXYZ', key='ishi', dens=20)
    a, b = V(X0 + q * 1.76, FL + .95, 1.0), V(X0 + q * 1.76, g0 + .86, 3.62); d = b - a; u = nrm(np.cross(d, (1, 0, 0))); u = u if u[1] > 0 else -u; box3('ki', a - V(.05, 0, 0) - u * .07, (.10, 0, 0), u * .14, d, dens=34, bev=.014)
    box3('ki', (X0 + q * 1.76 - .05, g0 - .1, 3.42), (.10, 0, 0), (0, .98, 0), (0, 0, .11), dens=26, faces='xXzZ', bev=.01); a2 = a - u * .42; box3('ki', a2 - V(.03, 0, 0), (.06, 0, 0), u * .09, d * .93, dens=18)
# 戸のまわり・基礎の角・石段の継ぎ目から裏の景色が見えないように、奥と下に暗い板を入れる
F.box('ki', 8.9, 14.1, 8.2, 12.0, -.34, -.30, dens=6, faces='Zz', col=.25)
for i in range(5): y, za, zb = FL - rs * i, 0 if i == 0 else 1.42 + .32 * (i - 1), 1.42 + .32 * i; quad('mono', (X0 - 1.86, y - .012, za), (3.72, 0, 0), (0, 0, zb - za), (0, 1, 0), muv('dan'), None, 8, .25); quad('mono', (X0 - 1.86, y - rs, zb - .012), (3.72, 0, 0), (0, rs - .012, 0), (0, 0, 1), muv('dan'), None, 8, .25)
# 玄関の戸と両脇のガラス
c = F.men(9.4, 13.4, 9.3, 11.75, 0, 26); F.rect('ki', 9.4, 9.62, 9.3, 11.9, .015, hari_uv(2.4, .22), c); F.rect('ki', 13.0, 13.4, 9.3, 11.9, .015, hari_uv(2.4, .4), c); F.box('ki', 9.4, 13.4, 11.60, 11.92, 0, .06, dens=16)
F.mado(9.66, 10.32, FL + .55, 11.55, 1, .02, (3,), .10, .06, naka=10.9, dens=20); F.mado(12.28, 12.94, FL + .55, 11.55, 1, .02, (3,), .10, .06, naka=10.9, dens=20)
for a, b in ((9.62, 10.38), (12.22, 12.98)): F.ita(a, b, FL, FL + .5, .015, c, step=.36)
for s in (10.40, 12.20): F.box('ki', s - .06, s + .06, FL, 11.62, -.12, .08, dens=26, bev=.01)
F.mado(10.47, 12.13, FL + .78, 11.52, 2, -.02, (3, 3), .07, .09, naka=None, dens=24, waku=.02); F.ita(10.47, 12.13, FL, FL + .76, -.06, F.men(10.47, 12.13, FL, FL + .8, -.06, 24), step=.42, col=.9)
for s in (11.22, 11.38): F.box('mono', s - .015, s + .015, FL + .85, FL + 1.25, -.05, .0, c=c, col=(.05, .05, .05))
# 小さい屋根つきの灯（正面の前に並ぶ）、玄関の裏の電球、鉢
TOU = [(1.2, 1.7), (4.3, 1.75), (7.2, 1.75), (15.0, 1.75), (17.9, 1.75), (20.8, 1.75), (23.6, 1.75)]
for s, d in TOU:
    g = gnd(s, d); box3('ki', (s - .04, g - .2, d - .04), (.08, 0, 0), (0, 1.45, 0), (0, 0, .08), faces='xXzZ', dens=14, col=.45); box3('mono', (s - .085, g + 1.25, d - .085), (.17, 0, 0), (0, .19, 0), (0, 0, .17), faces='xXzZy', dens=8, key='m2'); 
    for k in range(5): B['mono']['k'][-1 - k][:] = [2.2, 0]
    for q, a in ((1, V(-.2, 0, .2)), (-1, V(-.2, 0, -.2))): quad('ki', V(s, g + 1.45, d) + a * V(1, 1, 1), (.4, 0, 0), (0, .12, -.2 * q), (0, 1, q), hari_uv(.4, .2), None, 10, .4)
    box3('ki', (s - .11, g + 1.43, d - .11), (.22, 0, 0), (0, .035, 0), (0, 0, .22), dens=8, col=.4)
DEN = [(X0 - 1.3, 11.62, 3.62), (X0 - .45, 11.95 + .25, 3.75), (X0 + .45, 12.2, 3.75), (X0 + 1.3, 11.62, 3.62)]
# ========== 白旗源泉の小屋（両脇の板壁、中央の柱、木の台と段。湯の池は minami.js のまま） ==========
def loc(x, z): q = np.array([x, 0, z]) - A0; return np.array([q @ E_, q @ N_])
KT = np.array([.62, .68, .74]); KA, KB = loc(5.53, -83.88), loc(11.31, -80.06); K_ = Kao(KA, KB - KA); kl = float(np.linalg.norm(KB - KA)); kd = 3.95; gk = lambda s, o: gnd(*K_.P(s, 0, o)[[0, 2]]); YD = round(max(gk(s, o) for s in (0, kl / 2, kl) for o in (0, 1.2)) + .06, 3); KM = kl / 2; KE, KR = 10.98, 12.80
yk = lambda s: KR - (KR - KE) * abs(s - KM) / (KM + .65); PW = 1.0
for q in (-1, 1):
    a, b = (0, PW) if q < 0 else (kl - PW, kl); K_.ita(a, b, YD, 10.90, .06, None, 30); K_.box('ki', a, b, 10.86, 10.98, -.06, .10, dens=20); Kao(K_.P(b, 0, -.06)[[0, 2]], -K_.e[[0, 2]]).ita(0, PW, YD, 10.90, 0, None, 14, shita=False)
    for s in (a, b): K_.box('ki', s - .09, s + .09, YD - .2, 10.98, -.09, .10, dens=26, bev=.012)
    s = 0 if q < 0 else kl; R = Kao(K_.P(s, 0, -kd if q < 0 else 0)[[0, 2]], (K_.n if q < 0 else -K_.n)[[0, 2]]); x0 = kd if q < 0 else 0; g_ = min(gk(s, 0), gk(s, -kd))
    a, b = (kd - .8, kd) if q < 0 else (0, .8); R.ita(a, b, g_, 10.90, .06, None, 18); Kao(R.P(b, 0, -.06)[[0, 2]], -R.e[[0, 2]]).ita(0, .8, g_, 10.9, 0, None, 10, shita=False)
    a, b = (0, kd - .8) if q < 0 else (.8, kd); cc = R.men(a, b, g_, 10.0, -.02, 16); R.box('ki', a, b, g_ + .02, g_ + .30, -.06, .05, c=cc, col=.55)
    for y in (g_ + .42, g_ + 1.05): R.box('ki', a, b, y - .04, y + .04, -.03, .03, c=cc, col=.5)
    for x in np.arange(a + .1, b, .15): R.box('ki', x - .02, x + .02, g_ + .3, g_ + 1.05, -.02, .02, faces='xXzZ', c=cc, col=.45)
    for x, w in ((a if q < 0 else b, 1), ((a + b) / 2, 0)): R.box('ki', x - .09, x + .09, g_ - .1, 10.95, -.09, .09, dens=18)
    m_ = (a + b) / 2
    for u in (-1, 1): naname(R, m_ + u * .05, 9.95, m_ + u * .95, 10.92, .10, -.05, .05, dens=12)
    R.box('ki', -.45, kd + .3, 10.82, 11.0, -.10, .10, dens=16)
gb = min(gk(0, -kd), gk(kl, -kd)); R = Kao(K_.P(kl, 0, -kd)[[0, 2]], -K_.e[[0, 2]]); R.ita(0, kl, gb, 9.7, 0, None, 10, .9); cb = R.men(0, kl, 9.7, 10.9, -.03, 8)
for x in np.arange(.1, kl, .15): R.box('ki', x - .02, x + .02, 9.7, 10.8, -.03, .03, faces='xXzZ', c=cb, col=.5)
Kao(K_.P(0, 0, -kd)[[0, 2]], K_.e[[0, 2]]).ita(0, kl, gb, 9.7, .02, None, 10, .75, shita=False)
for s in (0, KM, kl): K_.box('ki', s - .1, s + .1, gb - .1, 10.95, -kd - .1, -kd + .1, dens=12)
K_.box('ki', KM - .11, KM + .11, YD - .1, 11.0, -.11, .11, dens=34, bev=.014)
for u in (-1, 1): naname(K_, KM + u * .06, 10.0, KM + u * .72, 10.72, .11, -.06, .06, dens=20)
for o in (0, -kd): K_.box('ki', -.55, kl + .55, 10.94, 11.16, o - .10, o + .10, dens=20, bev=.012)
for o in (0, -kd):      # 小屋組み
    K_.box('ki', KM - .1, KM + .1, 11.16, KR - .22, o - .09, o + .09, dens=14)
    for u in (-1, 1): naname(K_, KM + u * 1.75, 11.12, KM + u * .06, 12.0, .12, o - .06, o + .06, dens=14); K_.box('ki', KM + u * 1.9 - .08, KM + u * 1.9 + .08, 11.16, yk(KM + u * 1.9) - .2, o - .08, o + .08, dens=12)
    K_.box('ki', KM - 1.95, KM + 1.95, 11.70, 11.82, o - .07, o + .07, dens=14)
for u in (-1.9, 0, 1.9): K_.box('ki', KM + u - .10, KM + u + .10, yk(KM + u) - .40, yk(KM + u) - .20, -kd - .5, .30, dens=8, faces='xXyZz')
ce = K_.P(KM - .78, 11.24, .14); box3('ki', ce, K_.e * 1.56, K_.u * .43, K_.n * .05, faces='xXyYz', dens=14); quad('mono', K_.P(KM - .78, 11.24, .19), K_.e * 1.56, K_.u * .43, K_.n, muv('kan2'), None, 34, 1.2)
noren(K_, PW + .05, kl - PW - .05, 10.92, .16, .86, .30, 'noren2', 20, 4)
f1, f2 = .38, -kd - .55; hx = KM + .65
for u in (-1, 1): e_ = K_.P(KM + u * hx, KE, f1); yane(e_ if u < 0 else e_, K_.n * (f2 - f1), K_.P(KM, KR, f1) - e_, 12, .3, 1.0, .12)
for o, sg in ((f1 - .08, 1), (f2 + .08, -1)):
    for u in (-1, 1): hafu(K_.P(KM, KR + .05, o), K_.P(KM + u * hx, KE + .05, o), .26, K_.n * sg, .10 if 0 else 1 * .10, dens=22); hafu(K_.P(KM, KR + .10, o), K_.P(KM + u * (hx + .03), KE + .09, o), .10, K_.n * sg, .14, col=.85, dens=16)
# 木の台：手前は地面まで1段、右は2段の段で下がる
for i in range(3):
    y = YD - .15 * i; sa, sb = (-.7, kl + .55) if i == 0 else (kl + .55 + .34 * (i - 1), kl + .55 + .34 * i); cc = chart(K_.P(sb, y, 0), -K_.e * (sb - sa), K_.n * 2.2, 20); n = 15
    for j in range(n): o = 2.2 * j / n; quad('ki', K_.P(sa, y, o + .004), K_.e * (sb - sa), K_.n * (2.2 / n - .010), K_.u, hari_uv(sb - sa, .13), cc, 20, rng.uniform(.80, 1.02) * np.array([.92, .98, 1.02]) * 1.15)
    quad('ki', K_.P(sa, y - .012, 0), K_.e * (sb - sa), K_.n * 2.2, K_.u, hari_uv(1, .4), cc, 20, .12); quad('ki', K_.P(sa, y - .42, 2.2), K_.e * (sb - sa), K_.u * .42, K_.n, hari_uv(sb - sa, .4), None, 16, .8); quad('ki', K_.P(sb, y - .42, 0), K_.n * 2.2, K_.u * .42, K_.e, hari_uv(2.2, .4), None, 14, .8)
    if i == 0: quad('ki', K_.P(sa, y - .42, 0), K_.n * 2.2, K_.u * .42, -K_.e, hari_uv(2.2, .4), None, 10, .8)
KT = np.ones(3); print('木の台の高さ', YD, 'まわりの地面', [(s, o, round(gk(s, o), 2)) for s in (-.7, KM, kl + 1.2) for o in (0, 2.2, 3)], 'W', [W(K_.P(s, YD, o))[0].round(2).tolist() for s, o in ((-.7, 0), (-.7, 2.2), (kl + .55, 2.2), (kl + .55, 0), (kl + .55, 1.1))])
# 前庭の地面：建物が落とす陰と、夜の明かりを重ねるための面
GS = (-4., 26., .06, 12.0); jc = chart((GS[0], 0, GS[2]), (GS[1] - GS[0], 0, 0), (0, 0, GS[3] - GS[2]), 7)
B['ji'] = {q: [] for q in B['ki']}; NV['ji'] = 0; gx, gd = np.meshgrid(np.linspace(GS[0], GS[1], 31), np.linspace(GS[2], GS[3], 13)); gp = np.stack([gx.ravel(), [gnd(a, b) + .035 for a, b in zip(gx.ravel(), gd.ravel())], gd.ravel()], 1); gi = [t for j in range(12) for i in range(30) for t in (j * 31 + i, (j + 1) * 31 + i, (j + 1) * 31 + i + 1, j * 31 + i, (j + 1) * 31 + i + 1, j * 31 + i + 1)]
emit('ji', gp, np.tile(V(0, 1, 0), (len(gp), 1)), np.stack([np.clip(np.minimum(np.minimum(gp[:, 0] - GS[0], GS[1] - gp[:, 0]) / 2, (GS[3] - gp[:, 2]) / 2), 0, 1)] * 2, 1), jc, np.stack([(gp[:, 0] - GS[0]) / (GS[1] - GS[0]), (gp[:, 2] - GS[2]) / (GS[3] - GS[2])], 1), 1, gi)
# ---------- まとめ：焼き込み面の並べ方 ----------
LM = int(ARG.get('lm', 1024)); PAD = 1
def pack(k):
    sz = np.array([[max(2, math.ceil(np.linalg.norm(c[1]) * c[3] * k)), max(2, math.ceil(np.linalg.norm(c[2]) * c[3] * k))] for c in charts]) + 2 * PAD; sz = np.minimum(sz, LM); o = np.lexsort((-sz[:, 0], -sz[:, 1])); x = y = r = 0; pos = np.zeros_like(sz)
    for i in o:
        w, h = sz[i]
        if x + w > LM: x = 0; y += r; r = 0
        pos[i] = x, y; x += w; r = max(r, h)
    return sz, pos, y + r
lo, hi = .05, 3.
for _ in range(22): m_ = (lo + hi) / 2; lo, hi = (m_, hi) if pack(m_)[2] <= LM else (lo, m_)
sz, pos, used = pack(lo); print('面', len(charts), '倍率', round(lo, 3), '高さ', used)
def uv2(c, ab): s = sz[c] - 2 * PAD - 1; return (pos[c] + PAD + .5 + ab * s) / LM
tri = {k: sum(len(i) for i in b['i']) // 3 for k, b in B.items()}; print('三角形', tri, sum(tri.values()), '頂点', NV)
D = {k: {q: np.concatenate(b[q]) for q in b} for k, b in B.items()}
def shukka():
    P = {k: W(d['p']) for k, d in D.items()}; mn = np.min([p.min(0) for p in P.values()], 0) - .01; mx = np.max([p.max(0) for p in P.values()], 0) + .01; out = bytearray(); J = dict(mn=mn.tolist(), sc=((mx - mn) / 65535).tolist(), uv=2048, col=1.6, glow=2.5, m=[])
    def add(a):
        while len(out) % 4: out.append(0)
        o = len(out); out.extend(a.tobytes()); return o
    for k, d in D.items():
        q = np.round((P[k] - mn) / (mx - mn) * 65535).astype('<u2'); u = d['uv'].copy()
        if k != 'mono':      # くり返す絵：頂点3か4つの組ごとに整数を引いて、桁を節約
            t = d['i'].reshape(-1, 3); g = np.zeros(len(u), int); 
            u -= np.floor(np.repeat(np.array([0.]), len(u)))[:, None]
        n = np.round(Wn(d['n']) * 127).astype('i1'); col = np.round(np.clip(d['col'] / 1.6, 0, 1) * 255).astype('u1'); kk = d['k'] / [2.5, 1]; u2 = np.round(uv2(d['c'], d['ab']) * 65535).astype('<u2'); big = NV[k] > 65535
        J['m'].append(dict(k=k, n=NV[k], t=len(d['i']), pos=add(q), nor=add(n), uv=add(u.astype('<f4') if k != 'mono' else u.astype('<f4')), uv2=add(u2), col=add(np.hstack([col, np.round(np.clip(kk[:, :1], 0, 1) * 255).astype('u1')])), gl=add(np.round(d['k'][:, 1:] * 255).astype('u1')), idx=add(d['i'].astype('<u4' if big else '<u2')), big=int(big)))
    J['hi'], J['yo'] = SC; J['tou'] = [W((s, gnd(s, d) + 1.3, d))[0].round(3).tolist() for s, d in TOU]; J['den'] = [W(p)[0].round(3).tolist() for p in DEN]
    open(f'{OUT}/goza.bin', 'wb').write(out); json.dump(J, open(f'{OUT}/goza.json', 'w')); print('goza.bin', len(out) // 1024, 'KB')
SC = (1, 1); old = json.load(open(f'{OUT}/goza.json')) if os.path.exists(f'{OUT}/goza.json') else None
for k, d in D.items():
    t = d['i'].reshape(-1, 3); q = d['p'][t]; g = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); bad = (g * d['n'][t[:, 0]]).sum(1) < -1e-9; ar = np.linalg.norm(g, axis=1); print(k, '裏返り', bad.sum(), '面積0', (ar < 1e-8).sum(), 'NaN', np.isnan(q).sum()); 
    for i in np.where(bad)[0][:6]: print('  ', q[i].round(2).tolist(), d['n'][t[i, 0]].round(2))
if 'shape' in ARG:
    from PIL import Image
    Image.new('RGB', (8, 8), (150, 150, 150)).save(f'{OUT}/hi.webp'); Image.new('RGB', (8, 8), (20, 14, 8)).save(f'{OUT}/yo.webp'); shukka(); sys.exit()
exec(open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read())
