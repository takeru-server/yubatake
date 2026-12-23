# 人の形（高精細）を距離の式だけで作る。外部の人体モデル・写真は使わない。単位m、y=上、z=前、x=本人の左。身長1.70の人を基本の形にする
import numpy as np
from scipy.ndimage import zoom, map_coordinates, gaussian_filter
A = np.array
from hone import HONE, OYA, KANSETU, J, UDE
ME_ = A([0, 1.585, .012])      # ME_＝目の高さの、頭の中心

# ---------- 式の部品 ----------
rng = np.random.default_rng(7); _N = rng.standard_normal((16, 16, 16)); _N = zoom(np.tile(_N, (3, 3, 3)), 8, order=3)[128:256, 128:256, 128:256].astype('f4'); _N /= _N.std()
def nz(x, y, z, s=0): return map_coordinates(_N, [(np.asarray(q, 'f4') * 8 + s * 37.3 * (i + 1)) for i, q in enumerate(np.broadcast_arrays(x, y, z))], order=1, mode='grid-wrap')      # なめらかな乱れ（1目盛りで1こぶ）
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(x, y, z, c, r): p = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]]; k0 = np.sqrt(p[0]**2 + p[1]**2 + p[2]**2); k1 = np.sqrt((p[0] / r[0])**2 + (p[1] / r[1])**2 + (p[2] / r[2])**2) + 1e-9; return k0 * (k0 - 1) / k1
def cap(x, y, z, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = A(a, float), A(b, float); d = b - a; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d), 0, 1); return np.sqrt((x - a[0] - d[0] * t)**2 + (y - a[1] - d[1] * t)**2 + (z - a[2] - d[2] * t)**2) - (ra + (rb - ra) * t)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def jiku(x, y, z, a, u, mae=(0, 0, 1)):      # a から u の向きの軸に沿った座標（t＝軸方向、p＝横、q＝前）
    u = A(u, float) / np.linalg.norm(u); q = A(mae, float) - u * (A(mae, float) @ u); q /= np.linalg.norm(q); p = np.cross(q, u); X, Y, Z = x - a[0], y - a[1], z - a[2]; return X * u[0] + Y * u[1] + Z * u[2], X * p[0] + Y * p[1] + Z * p[2], X * q[0] + Y * q[1] + Z * q[2]
def loft(t, p, q, tab, n=2.3):      # 断面を軸に沿って変える筒。tab＝(t, 横半径, 前後半径, 横のずれ, 前後のずれ)
    from scipy.interpolate import PchipInterpolator as PC
    T = A(tab, float); tc = np.clip(t, T[0, 0], T[-1, 0]); g = np.linspace(T[0, 0], T[-1, 0], 400); rx, rz, ox, oz = (np.interp(tc, g, PC(T[:, 0], T[:, i])(g)) for i in range(1, 5))
    d = ((np.abs((p - ox) / rx)**n + np.abs((q - oz) / rz)**n)**(1 / n) - 1) * np.minimum(rx, rz); e = np.maximum(T[0, 0] - t, t - T[-1, 0]); return smax(d, e, .012)

def ami(f, lo, hi, h):      # 等値面（surface nets）。まず粗く調べ、面の近くだけ細かく計算する
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; B = 24; V = np.full(n, 1., 'f4')
    for i in range(0, n[0], B):
        for j in range(0, n[1], B):
            ax = [lo[0] + h * np.arange(i, min(i + B, n[0])), lo[1] + h * np.arange(j, min(j + B, n[1])), lo[2] + h * np.arange(n[2])]; c = f(ax[0][::6, None, None], ax[1][None, ::6, None], ax[2][None, None, ::6])
            if np.abs(c).min() > h * 14: V[i:i + B, j:j + B] = np.sign(np.median(c)) if (np.sign(c) == np.sign(c.flat[0])).all() else 1; continue
            V[i:i + B, j:j + B] = f(ax[0][:, None, None], ax[1][None, :, None], ax[2][None, None])
    s = V < 0; m = np.zeros(A(n) - 1, 'u1')
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): m += s[a:n[0] - 1 + a, b:n[1] - 1 + b, c:n[2] - 1 + c]
    C = np.argwhere((m > 0) & (m < 8)); idx = np.full(A(n) - 1, -1, 'i4'); idx[tuple(C.T)] = np.arange(len(C)); P = np.zeros((len(C), 3)); W = np.zeros(len(C))
    for ax in range(3):
        for b in (0, 1):
            for c in (0, 1):
                o = np.zeros(3, int); o[(ax + 1) % 3] = b; o[(ax + 2) % 3] = c; p0 = C + o; p1 = p0.copy(); p1[:, ax] += 1; v0, v1 = V[tuple(p0.T)], V[tuple(p1.T)]; k = (v0 < 0) != (v1 < 0); t = v0[k] / (v0[k] - v1[k]); q = p0[k].astype(float); q[:, ax] += t; P[k] += q; W[k] += 1
    P = lo + P / W[:, None] * h; F = []
    for ax in range(3):
        a, b = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(1, -1)] * 3; sl[ax] = slice(0, -1); s0 = s[tuple(sl)]; sl2 = list(sl); sl2[ax] = slice(1, None); s1 = s[tuple(sl2)]; E = np.argwhere(s0 != s1); E[:, a] += 1; E[:, b] += 1; ea, eb = np.eye(3, dtype=int)[a], np.eye(3, dtype=int)[b]
        q = np.stack([idx[tuple((E - d).T)] for d in (ea + eb, eb, 0 * ea, ea)], 1); fl = s[tuple(E.T)]; q[~fl] = q[~fl][:, ::-1]; F.append(q)
    return P, np.concatenate(F)

# ---------- 頭 ----------（目の高さの頭の中心を原点にした座標で作る）
class Kao:      # 顔つきの数値。実在の人には合わせていない
    def __init__(s, ago=1., hana=1., hoho=0., hyo=1., toshi=0., me=1.): s.ago, s.hana, s.hoho, s.hyo, s.toshi, s.me = ago, hana, hoho, hyo, toshi, me      # 顎の幅、鼻の大きさ、頬のふくらみ、彫り、年齢（しわ）、目の大きさ
def kao(K):
    def f(X, Y, Z):
        x, y, z = X - ME_[0], Y - ME_[1], Z - ME_[2]; ax = np.sqrt(x * x + 9e-6); a = K.ago
        d = ell(x, y, z, (0, .034, -.014), (.0745, .083, .093)); d = smin(d, ell(x, y, z, (0, -.012, .024), (.0655, .072, .064)), .025); d = smin(d, ell(ax, y, z, (.024 * a, -.066, .030), (.036 * a, .040, .048)), .032)
        d = smin(d, ell(x, y, z, (0, -.098, .062), (.021 * a, .016, .020)), .030); d = smin(d, ell(ax, y, z, (.040, -.030, .056), (.022, .021, .022)), .020)      # あご先、頬骨
        if K.hoho: d = smin(d, ell(ax, y, z, (.038, -.050, .050), (.024, .024, .026)), .02) - .002 * K.hoho * sm(.05, .0, np.hypot(ax - .04, y + .05))
        d = smin(d, cap(ax, y, z, (.010, .0195, .080), (.040, .021, .066), .0085 * K.hyo), .016)                                                   # 眉の出っぱり
        d = smax(d, -ell(ax, y, z, (.0315, -.001, .0985), (.0195, .0125, .0175)), .012)                                                          # 目のくぼみ
        me = np.sqrt((ax - .0315)**2 + (y + .001)**2 + (z - .0705)**2); d = smin(d, me - .0128, .004)                                           # まぶた（目の球を包む）
        u = (ax - .0315) / .0148; ue = .0048 * K.me * np.clip(1 - u * u, 0, 1)**.7 + .0006; sita = -.0040 * K.me * np.clip(1 - u * u, 0, 1)**.8; yy = y + .0010 - .0012 * u                      # 目の開き（目じりがわずかに上）
        ana = np.maximum(np.maximum(yy - ue, sita - yy), np.maximum(ax - .0315 - .0150, .0315 - .0148 - ax)); d = smax(d, -np.maximum(ana, .0755 - z), .0014); d = np.minimum(d, me - .0117)          # 目の球
        d = smin(d, np.where(z > .05, np.sqrt(((yy - ue - .0055) * 1.0)**2 + (me - .0128)**2 + np.maximum(np.abs(ax - .0315) - .014, 0)**2) - .0008, .05), .004)                             # 上まぶたの二重のふち
        h = K.hana; d = smin(d, cap(x, y, z, (0, .010, .0800), (0, -.030, .0985), .0062, .0078 * h), .013); d = smin(d, ell(x, y, z, (0, -.0345, .1000), (.0098 * h, .0085, .0105)), .008)               # 鼻すじ・鼻先
        d = smin(d, ell(ax, y, z, (.0108 * h, -.0385, .0905), (.0068 * h, .0066, .0095)), .005); d = smax(d, -ell(ax, y, z, (.0056 * h, -.0452, .0960), (.0033, .0034, .0052)), .003)                       # 小鼻・鼻の穴
        d = smin(d, ell(x, y, z, (0, -.066, .072), (.030, .021, .024)), .014); d = smax(d, -(cap(x, y, z, (0, -.0465, .1015), (0, -.0555, .0985), .0024)), .006)                                   # 口まわりのふくらみ、鼻の下の溝
        yk = -.0648 + .0016 * (ax / .024)**2; d = smin(d, cap(ax, y, z, (.002, -.0612, .0952), (.0205, -.0640, .0850), .0036, .0014), .0045); d = smin(d, cap(ax, y, z, (.000, -.0695, .0940), (.0185, -.0660, .0850), .0046, .0016), .0050)      # くちびる
        d = smax(d, -np.maximum(np.sqrt((y - yk)**2 + np.maximum(z - .100, 0)**2) - .0007, np.maximum(ax - .0245, .078 - z)), .0022)                                                           # 口の合わせ目
        d = d + .0014 * (1 + 1.5 * K.toshi) * np.exp(-((ax - .020 - (-.040 - y) * .42) / .0045)**2) * sm(-.075, -.055, y) * sm(-.034, -.044, y) * (z > .04)                            # ほうれい線
        if K.toshi: d = d + K.toshi * (z > .03) * (.0007 * np.cos(y * 520 + 2.5 * nz(x * 25, y * 25, 0)) * sm(.036, .046, y) * sm(.075, .062, y) + .0012 * np.exp(-((y + .0165 + .10 * (ax - .031)**2 / .03) / .0028)**2) * sm(.026, .008, np.abs(ax - .032)))
        cx, s_ = ax - .0745, z + .008; el = np.sqrt((cx * .92 + s_ * .42)**2 / .0085**2 + ((s_ * .92 - cx * .42 + (y + .008) * .18) / .0175)**2 + ((y + .008) / .0315)**2)                      # 耳
        e = (el - 1) * .0085; e = smax(e, -(np.sqrt(((cx - .010) / .007)**2 + ((s_ - .001) / .0095)**2 + ((y + .005) / .0205)**2) - 1) * .007, .003); d = smin(d, e, .004)
        kb = cap(x, y, z, (0, -.040, -.018), (0, -.190, -.040), .054, .060); return smin(d, kb, .022)
    return f
def kaoiro(K, P):      # 肌の絵の色（1＝肌の色そのまま。あとで肌の色を掛ける）
    x, y, z = (P - ME_).T; ax = np.abs(x); c = np.ones((len(P), 3)); mz = lambda k, col: c.__imul__(1 - k[:, None] * (1 - A(col)))
    mz(.55 * np.exp(-((ax - .043)**2 + (y + .034)**2) / .017**2) * (z > .02), (1., .80, .76)); mz(.5 * np.exp(-((ax)**2 + (y + .036)**2 + (z - .1)**2) / .013**2), (1., .80, .76)); mz(.7 * np.exp(-(np.maximum(ax - .070, 0) - .012)**2 / .008**2) * (ax > .07) * (np.abs(y) < .04), (1, .76, .72))      # 頬・鼻先・耳の赤み
    mz(.35 * np.exp(-(((ax - .031) / .017)**2 + ((y + .0135) / .006)**2)) * (z > .04), (.80, .72, .74)); mz(.05 * np.clip(nz(x * 60, y * 60, z * 60, 1), -1, 2) + .05, (.8, .75, .75))
    yk = -.0648 + .0016 * (ax / .024)**2; w = np.clip(1 - (ax / .0245)**2, 0, 1); up = .0068 * w**.8 * (1 - .18 * np.exp(-(ax / .004)**2)); lo = -.0085 * w**.7; k = sm(.0010, -.0006, y - yk - up) * sm(.0012, -.0006, lo - (y - yk)) * (ax < .0245) * (z > .07); mz(.8 * k, (.80, .50, .50)); mz(np.exp(-((y - yk) / .0008)**2) * (ax < .025) * (z > .07) * .8, (.35, .2, .2))
    mz(sm(1.25, .8, np.sqrt(((ax - .0056) / .0036)**2 + ((y + .0455) / .0034)**2)) * (z > .085) * .85, (.25, .14, .12))
    u = (ax - .0315); yb = .0200 + .0055 * sm(-.016, .008, u) - .0085 * sm(.006, .023, u); th = .0032 * sm(-.0215, -.010, u) * (1 - .75 * sm(.004, .024, u)); mk = sm(1.25, .5, np.abs(y - yb) / (th + 1e-5)) * (u > -.021) * (u < .025) * (z > .03) * (.66 + .10 * np.sin(x * 5200 + y * 2600)); mz(np.clip(mk, 0, 1), (.13, .105, .10))      # 眉
    u /= .0148; yy = y + .0010 - .0012 * u; w = np.clip(1 - u * u, 0, 1); ue = .0048 * K.me * w**.7 + .0006; si = -.0040 * K.me * w**.8; r = np.sqrt((ax - .0315)**2 + (y + .001)**2 + (z - .0705)**2); me = (r < .01235) & (yy < ue) & (yy > si) & (z > .06)
    mz(np.exp(-((yy - ue) / .0011)**2) * (np.abs(u) < 1.12) * (z > .05) * .92, (.10, .08, .08)); mz(np.exp(-((yy - si) / .0008)**2) * (np.abs(u) < 1.) * (z > .05) * .45, (.35, .25, .25)); mz(.5 * np.exp(-((yy - ue - .0052) / .0008)**2) * (np.abs(u) < 1) * (z > .05), (.5, .38, .36))      # まつげ・二重
    ir = np.hypot(ax - .0312, y + .0002); c[me] = A([1.02, 1.17, 1.32]) * .80; k = sm(.0060, .0053, ir) * me; c[:] = c * (1 - k[:, None]) + k[:, None] * A([.085, .065, .06]); k = sm(.0027, .0021, ir) * me; c[:] = c * (1 - k[:, None]) + k[:, None] * .012; k = sm(.0012, .0008, np.hypot(x - np.sign(x) * .0312 + .0018, y - .0020)) * me; c[:] = c * (1 - k[:, None]) + k[:, None] * 1.9      # 白目・黒目・光
    return np.clip(c, 0, 2)
def kami(naga=0., mae=1., boshi=False):      # 髪。naga＝0 短い〜1 肩まで、mae＝前髪
    def f(X, Y, Z):
        x, y, z = X - ME_[0], Y - ME_[1], Z - ME_[2]; ax = np.abs(x); th = np.arctan2(x, z); nag = th + (y - .05) * 5 * (z > 0) * .9; ue = sm(.128, .095, y); suji = (nz(nag * 7, y * 6, 0, 2) * .0030 + nz(nag * 19, y * 8, 0, 3) * .0018 + nz(nag * 44, y * 8, 0, 6) * .0008) * ue + nz(x * 26, z * 26, 0, 8) * .0022 * (1 - ue)
        d = ell(x, y, z, (0, .036, -.016), (.0815, .0915, .1015)); fr = .050 - .010 * sm(.02, .066, ax) + .012 * nz(nag * 9, 0, 0, 7) * .6; fr = np.where(mae > .5, fr - .012 * mae + .010 * nz(th * 6, 0, 0, 5) * .6, fr + .012)
        cut = np.where(z > .012, fr - y, -.075 - .05 * naga - y); cut = np.where((z <= .012) & (z > -.030), np.minimum(cut, 1) * 0 + (.030 - .058 * sm(-.012, -.030, z) - .040 * np.exp(-((z - .006) / .006)**2) if naga < .3 else -.10 * naga) - y, cut)      # もみあげ・えりあし
        d = smax(d, cut, .010)
        if naga > .3: b = loft(-y, x, z, [(-.05, .086, .098, 0, -.018), (.03, .090, .092, 0, -.022), (.09, .088, .080, 0, -.028), (.10 + .09 * naga, .078, .062, 0, -.036)], 2.2); b = smax(b, -(ell(x, y, z, (0, -.03, .075), (.066, .12, .075))), .012); d = smin(d, b, .012)
        else: d = smin(d, smax(cap(x, y, z, (0, -.02, -.050), (0, -.085, -.050), .050, .042), z + .028, .01), .015)
        return d + suji
    return f
def kamiiro(P): x, y, z = (P - ME_).T; th = np.arctan2(x, z); return np.repeat((.80 + .20 * nz(th * 30, y * 7, 0, 3) + .12 * nz(th * 70, y * 12, 0, 4))[:, None], 3, 1).clip(.3, 1.6)
def nitto():      # 毛糸の帽子
    def f(X, Y, Z):
        x, y, z = X - ME_[0], Y - ME_[1], Z - ME_[2]; yy = y + z * .16; th = np.arctan2(x, z + .015); d = ell(x, y, z, (0, .046, -.018), (.0895, .0985, .1075)) - .0015 * np.sin(yy * 60 + 3 * nz(th * 2, yy * 12, 0, 9)); d = smax(d, .046 - yy, .006); r = np.sqrt((x / .0925)**2 + ((z + .017) / .1105)**2); c = np.sqrt((np.maximum(np.abs(yy - .057) - .020, 0))**2 + ((r - 1) * .095)**2) - .0068
        c = np.maximum(c, -.2); return smin(d, c, .004) + np.where(yy < .09, .0011, .0011 * sm(.15, .11, yy)) * np.cos(th * 74)
    return f
def nittoiro(P): x, y, z = (P - ME_).T; th = np.arctan2(x, z + .015); return np.repeat((.80 + .22 * np.cos(th * 74) + .10 * np.cos(y * 1500))[:, None], 3, 1).clip(.3, 1.3)
def makimono():      # マフラー：2巻きと、前に垂れる端
    def f(x, y, z):
        th = np.arctan2(x, z + .015); d = 9.
        for i, (y0, R, w, t) in enumerate([(1.452, .080, .034, .024), (1.418, .094, .032, .026)]): yc = y0 + .012 * np.cos(th * 1. + i * .8) * -1 + .010 * np.sin(2 * th + i * 2); rr = np.sqrt(x**2 + ((z + .012) * .93)**2) - (R + .012 * np.exp(-(th / .8)**2)); e = (np.sqrt((rr / t)**2 + ((y - yc) / w)**2) - 1) * t; d = smin(d, e, .008)
        p = z - (.135 + .040 * sm(1.42, 1.28, y)); e = loft(1.44 - y, x - .038 - .02 * (1.44 - y), p, [(0, .040, .018, 0, -.012), (.10, .046, .015, 0, 0), (.34, .050, .012, 0, 0)], 3); d = smin(d, e, .010)
        fold = .0036 * nz(th * 3.2, y * 40 + th * 2.2, z * 6, 11) * (y > 1.36) + .0035 * np.cos((x - .038) * 210 + 2 * nz(0, y * 9, 0, 12)) * (y < 1.38) + .0006 * np.cos(y * 1400) * np.cos(th * 160); return d + fold
    return f
def sukafuiro(P): x, y, z = P.T; e = sm(1.135, 1.12, y); k = .90 + .10 * np.cos(y * 1400) * np.cos(x * 1400); return np.repeat((k * (1 - .35 * e * (np.cos(x * 900) > 0)))[:, None], 3, 1)

# ---------- 服 ----------
def ude_ax(x, y, z): return jiku(np.abs(x), y, z, KANSETU['udeL'], UDE)
def daun():      # ダウンの上着
    DO = [(.80 - 0, .176, .137, 0, .004), (.84, .187, .148, 0, .006), (.95, .190, .152, 0, .010), (1.08, .186, .150, 0, .010), (1.22, .193, .149, 0, .004), (1.31, .184, .136, 0, -.004), (1.385, .138, .112, 0, -.012), (1.43, .094, .092, 0, -.014), (1.485, .088, .088, 0, -.008)]
    def f(x, y, z):
        d = loft(y, x, z, DO, 2.35); s = (y - .84) / .088; p = np.abs(np.sin(np.pi * s)); g = sm(.825, .85, y); th = np.arctan2(x, z); ka = (1 - p)**1.5
        pu = .0090 * p**.5 * (1 + .30 * nz(th * 3, np.floor(s), 0, 21)) - .005 + .0034 * ka * nz(th * 13, s * .9, 0, 22) + .0026 * nz(th * 6, s * 2.0, 0, 23) + .0045 * nz(th * 1.3, s * .5, 0, 27); mae = np.exp(-(x / .010)**2) * (z > 0); d = d - pu * g * (1 - .85 * mae * (y < 1.46)) - (1 - g) * .003 * np.cos(th * 90) * (y < .84)
        t, a, b = ude_ax(x, y, z); e = loft(t, a, b, [(-.045, .050, .066, -.012, 0), (.03, .069, .078, -.004, 0), (.16, .071, .075, 0, 0), (.27, .069, .072, 0, 0), (.40, .064, .066, 0, .002), (.485, .056, .058, 0, .003), (.505, .043, .046, 0, .003), (.535, .042, .045, 0, .003)], 2.1)
        s2 = (t - .02) / .088; p2 = np.abs(np.sin(np.pi * s2)); ph = np.arctan2(a, b); g2 = sm(.505, .49, t); e = e - (.0085 * p2**.5 - .0045 + .0036 * (1 - p2)**1.5 * nz(ph * 5, s2 * .9, 1, 24) + .0030 * nz(ph * 3, s2 * 2, 1, 25) + .0050 * np.exp(-((t - .27) / .07)**2) * (np.abs(np.sin(t * 60 + 1.5 * np.cos(ph))) - .5) * (.6 + .4 * np.cos(ph + 1.5))) * g2 * sm(-.05, .06, t) + .0016 * np.cos(ph * 44) * (1 - g2)
        d = smin(d, e, .030); return d
    return f
def dauniro(P):
    x, y, z = P.T; s = (y - .84) / .088; p = np.abs(np.sin(np.pi * s)); c = .88 + .12 * p**.4 + .03 * nz(x * 40, y * 40, z * 40, 26); zi = (np.abs(x) < .0045) & (z > 0) & (y < 1.47); c = np.where(zi, .42 + .25 * (np.sin(y * 1500) > 0), c); return np.repeat(c[:, None], 3, 1)
def zubon(futosa=1.):
    def f(x, y, z):
        ax = np.abs(x); k = futosa; t = .93 - y; d = loft(y, ax, z, [(.02 + .03, .062 * k, .070 * k, .097, -.012), (.09, .060 * k, .068 * k, .097, -.012), (.30, .064 * k, .070 * k, .095, -.010), (.485, .066 * k, .070 * k, .094, .002), (.66, .078 * k, .086 * k, .092, .002), (.82, .089, .102, .089, -.002), (.90, .092, .110, .086, -.006)], 2.15)
        ko = loft(y, x, z, [(.80, .150, .108, 0, -.006), (.88, .172, .120, 0, -.008), (.96, .165, .116, 0, -.004), (1.02, .150, .108, 0, 0)], 2.4); d = smin(d, ko, .018); d = np.where(ax < .004, d + .0, d); s = np.sign(x) * 3; ph = np.arctan2(ax - .095, z)
        hz = np.exp(-((y - .47) / .10)**2); su = np.exp(-((y - .13) / .075)**2); mt = np.exp(-((y - .80) / .07)**2); w = y * 30 + 1.4 * np.cos(ph + .5) + 1.1 * nz(ph * .8 + s, y * 9, s, 31); ri = 1 - np.abs(np.sin(w))
        d = d - (.0100 * hz * (ri**1.5 - .3) * (.6 + .5 * np.cos(ph + 2.6)) + .0120 * su * ((1 - np.abs(np.sin(y * 52 + 1.6 * np.cos(ph + s) + 1.2 * nz(ph, y * 12, s, 32))))**1.3 - .35) + .0085 * mt * (np.abs(np.sin((y + (ax - .09) * .9) * 40 + nz(ax * 10, y * 10, z * 8, 33))) - .5) + .0062 * nz(ph * 1.1 + s, y * 6 + z * 4, s, 34))
        return d - .0016 * np.exp(-((z + .012) / .003)**2) * (ax > .10)      # 脇の縫い目
    return f
def zuboniro(P): x, y, z = P.T; return np.repeat((.92 + .05 * np.sin((x + y) * 2600) * np.sin((x - y) * 1200) + .05 * nz(x * 25, y * 14, z * 25, 35) + .06 * np.exp(-(((y - .5) / .12)**2)) * (z > 0))[:, None], 3, 1)
def kutu():
    def f(x, y, z):
        ax = np.abs(x) - .099; zz = z - .035; kv = ax - .010 * sm(-.02, .12, zz) + .004; w = .0385 + .009 * sm(-.09, .06, zz) - .012 * sm(.085, .145, zz)
        so = np.maximum(np.sqrt((kv / w)**2 + ((zz - .005) / .142)**4)**1 - 1, 0) * .04; so = smax((np.sqrt(np.abs(kv / w)**2.4 + np.abs((zz - .005) / .142)**4.) - 1) * .036, np.abs(y - .015 - .010 * sm(.09, .15, zz)) - .0155, .006)
        ko = ell(kv, y, zz, (0, .034, .060), (.041, .040, .080)); ka = ell(kv, y, zz, (0, .050, -.062), (.035, .058, .066)); k = smin(ko, ka, .035); k = smin(k, cap(kv, y, zz, (0, .07, -.055), (0, .115, -.058), .040, .042), .03); k = smax(k, .018 - y, .004)
        k = smin(k, smax(cap(kv, y, zz, (0, .058, .062), (0, .100, -.012), .0215, .024) , -.2, .01), .012); hi = np.where((zz > -.02) & (zz < .085), .0030 * np.maximum(np.cos((zz + y * .4) * 420), 0) * (np.abs(kv) < .021), 0); return smin(k - hi - .0008 * nz(x * 60, y * 60, z * 60, 41), so, .004) + .0014 * np.exp(-((zz - .055 + np.abs(kv) * .5) / .003)**2) * (y > .04)
    return f
def kutuiro(P): x, y, z = P.T; s = sm(.034, .031, y - .010 * sm(.09, .15, z - .035)); c = np.ones((len(P), 3)) * .95; h = (np.abs(np.abs(x) - .099) < .018) & (z > .02) & (z < .118) & (y > .05) & (np.cos((z - .035 + y * .4) * 420) > .2); c[h] = 2.2; return c * (1 - s[:, None]) + s[:, None] * 2.6
def te_():      # 手（軽く曲げた指）。親指が前
    T0 = KANSETU['teL']; Y = {}
    def f(x, y, z):
        t, a, b = jiku(np.abs(x), y, z, T0, UDE); a = -a      # a＝手のひら側（体の側）が正、b＝前（親指側）
        d = loft(t, a, b, [(-.05, .021, .027, 0, 0), (0, .020, .0275, 0, 0), (.03, .0175, .036, .001, .002), (.075, .0145, .0405, .004, .001), (.092, .011, .037, .006, 0)], 2.3)
        for i, (bb, L, r) in enumerate([(.029, .066, .0088), (.0095, .075, .0091), (-.010, .070, .0087), (-.0285, .055, .0078)]):
            m = [(.080, .004, bb)]; an = .30 + .09 * i
            for k, l in enumerate((.45, .31, .24)): q = m[-1]; m.append((q[0] + np.cos(an) * L * l, q[1] + np.sin(an) * L * l, q[2] - .002 * (i - 1.2))); an += .42 + .05 * i
            for k in range(3): d = smin(d, cap(t, a, b, m[k], m[k + 1], r * (1 - .10 * k), r * (.92 - .10 * k)), .0055 if k == 0 else .003)
        o = [(.022, .006, .024), (.052, .018, .048), (.080, .024, .055), (.102, .028, .052)]
        for k in range(3): d = smin(d, cap(t, a, b, o[k], o[k + 1], (.0145, .0108, .0098)[k], (.0112, .0098, .0082)[k]), .010 if k == 0 else .003)
        return d
    return f
def teiro(P):
    t, a, b = jiku(np.abs(P[:, 0]), P[:, 1], P[:, 2], KANSETU['teL'], UDE); c = np.ones((len(P), 3)); k = .35 * sm(.13, .16, t) + .25 * np.exp(-((t - .085) / .01)**2) * (a > 0); return c * (1 - k[:, None] * (1 - A([1, .78, .74])))
def rukku():      # リュック
    def f(x, y, z):
        q = lambda c, r, k: np.sqrt(sum(np.maximum(np.abs(v - c_) - r_ + k, 0)**2 for v, c_, r_ in zip((x, y, z), c, r))) - k + np.minimum(np.maximum(np.maximum(np.abs(x - c[0]) - r[0] + k, np.abs(y - c[1]) - r[1] + k), np.abs(z - c[2]) - r[2] + k), 0)
        zo = -.222 - .012 * np.cos((y - 1.15) * 7); d = q((0, 1.155, zo), (.140 - .010 * (y > 1.2) * (y - 1.2) / .1, .215, .072), .055); d = smin(d, q((0, 1.075, zo - .068), (.112, .100, .030), .026), .006); d = d + .0030 * nz(x * 11, y * 9, z * 14, 51) + .0022 * np.exp(-((y - 1.265 - .2 * x * x) / .003)**2) * (z < -.2)
        ax = np.abs(x); th = np.arctan2(y - 1.24, z + .02)      # 肩ひも
        m = [(.075, 1.385, -.150), (.093, 1.435, -.075), (.103, 1.432, .010), (.108, 1.375, .088), (.112, 1.26, .148), (.128, 1.12, .150), (.170, 1.00, .092), (.196, .985, .0), (.150, .99, -.14)]; e = 9.
        for i in range(8): e = np.minimum(e, cap(ax, y, z, m[i], m[i + 1], .012 if i < 5 else .007))
        d = np.minimum(d, e); h = np.abs(np.hypot(x, y - 1.375) - .028) ; return smin(d, np.sqrt(h**2 + (z - zo + .0)**2) - .006, .004)
    return f
def rukkuiro(P): x, y, z = P.T; c = .92 + .05 * np.sin(x * 2400) * np.sin(y * 2400); c = np.where((np.abs(y - 1.265 - .2 * x * x) < .004) & (z < -.2), .45, c); return np.repeat(c[:, None], 3, 1)
def masuku(K):
    g = kao(K)
    def f(X, Y, Z):
        x, y, z = X - ME_[0], Y - ME_[1], Z - ME_[2]; ax = np.abs(x); hu = ell(x, y, z, (0, -.055, .038), (.062, .062, .074)); b = smin(g(X, Y, Z), hu, .012) - .0030; pl = .0011 * np.cos((y + .055) * 330 + .5) * sm(.05, .03, ax); b = b + pl
        cut = np.maximum(np.abs(y + .060 - .010 * sm(.02, .06, ax)) - (.047 - .010 * sm(.02, .065, ax)), np.maximum(ax - .066, .004 - z)); d = smax(b, cut, .004)
        e = np.minimum(cap(ax, y, z, (.062, -.030, .024), (.080, .012, -.012), .0014), cap(ax, y, z, (.062, -.078, .020), (.082, -.030, -.020), .0014)); return np.minimum(d, e)
    return f
def sumaho():      # 右手で持つスマホ（手の座標）
    def f(x, y, z):
        t, a, b = jiku(-x, y, z, KANSETU['teL'], UDE); a = -a; q = lambda v, c, r: np.abs(v - c) - r; T, Aa, B = q(t, .098, .073 - .006), q(a, .0275 + .0, .0042 - .002), q(b, .008, .0355 - .006); return np.sqrt(np.maximum(T, 0)**2 + np.maximum(Aa, 0)**2 + np.maximum(B, 0)**2) + np.minimum(np.maximum(np.maximum(T, Aa), B), 0) - .003
    return f
