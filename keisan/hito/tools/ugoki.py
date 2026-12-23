# 動き：骨の向きを式で決め、足は地面に固定してから膝を逆算する（足が滑らない）。1コマ＝骨ごとの 3×4 の行列
import numpy as np
from hone import J, HONE, OYA, UDE, SAGARI, KANSETU
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
AY, HY = KANSETU['asiL'][1], KANSETU['kosi'][1]      # 足首の高さ、腰の高さ
I = {k: i for i, k in enumerate(HONE)}; N = len(HONE); D = np.pi / 180; TAU = 2 * np.pi
def R(ax, a): c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def rx(a): return R('x', a * D)
def ry(a): return R('y', a * D)
def rz(a): return R('z', a * D)
nr = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def awase(a, b, p, q):      # a→p にし、b をできるだけ q へ向ける回転
    f = lambda u, v: np.stack([nr(u), nr(np.cross(u, v)), np.cross(nr(u), nr(np.cross(u, v)))], 1); return f(p, q) @ f(a, b).T
def niku(p, g, l1, l2, pole):      # 2本の骨の逆算 → 中の関節の位置
    v = g - p; L = np.linalg.norm(v); mx = (l1 + l2) * .9995; over = max(0, L - mx); L = min(L, mx); u = nr(v); a = (l1**2 - l2**2 + L * L) / (2 * L); h = np.sqrt(max(l1**2 - a * a, 0)); q = nr(pole - u * (pole @ u)); return p + u * a + q * h, p + u * L, over
class Sugata:      # 1コマの姿勢。世界の軸で回す（親からの相対）
    def __init__(s): s.rot = [np.eye(3)] * N; s.kosi = np.zeros(3); s.G = None; s.over = 0
    def set(s, k, r): s.rot[I[k]] = r
    def fk(s, ov={}):
        G = [None] * N; P = np.zeros((N, 3))
        for i in range(N):
            if i == 0: G[0] = s.rot[0]; P[0] = J[0] + s.kosi; continue
            o = OYA[i]; P[i] = P[o] + G[o] @ (J[i] - J[o]); G[i] = ov.get(i, G[o] @ s.rot[i])
        return G, P
    def owaru(s, asi=None, te=None):      # asi={L:(足首の位置, 足の向き, つま先の向き)}, te={L:(手首の位置, 指の向き, 手のひらの向き, ひじの向き)}
        ov = {}; G, P = s.fk()
        for k, (g, r, t, pole) in (asi or {}).items():
            h = P[I['momo' + k]]; a, b = J[I['sune' + k]] - J[I['momo' + k]], J[I['asi' + k]] - J[I['sune' + k]]; q, e, o = niku(h, g, np.linalg.norm(a), np.linalg.norm(b), pole); s.over = max(s.over, o); x = r[:, 0]
            ov[I['momo' + k]] = awase(a, [1, 0, 0], q - h, x); ov[I['sune' + k]] = awase(b, [1, 0, 0], e - q, x); ov[I['asi' + k]] = r; ov[I['tuma' + k]] = t
        for k, (g, yu, hira, pole) in (te or {}).items():
            sg = 1 if k == 'L' else -1; G, P = s.fk(ov); h = P[I['ude' + k]]; a, b = J[I['hiji' + k]] - J[I['ude' + k]], J[I['te' + k]] - J[I['hiji' + k]]; q, e, o = niku(h, g, np.linalg.norm(a), np.linalg.norm(b), np.asarray(pole, float)); zz = np.cross(nr(q - h), nr(e - q)) if np.linalg.norm(np.cross(nr(q - h), nr(e - q))) > 1e-3 else np.array([1., 0, 0])
            u = UDE * [sg, 1, 1]; n0 = np.array([-np.cos(SAGARI) * sg, -np.sin(SAGARI), 0]); Rh = awase(u, n0, yu, hira); ov[I['ude' + k]] = awase(u, [1, 0, 0], q - h, -zz); f0 = awase(u, [1, 0, 0], e - q, -zz)
            # 前腕は、ひじと手首のねじれの中間にする（袖がねじ切れないように）
            f1 = awase(u, n0, e - q, hira); M = f0 + 1.0 * f1; U, _, Vt = np.linalg.svd(M); m = U @ Vt; ov[I['hiji' + k]] = awase(u, n0, e - q, m @ n0); ov[I['te' + k]] = Rh
        s.G = s.fk(ov); return s
    def gyo(s): G, P = s.G; return np.stack([np.c_[g, p - g @ j] for g, p, j in zip(G, P, J)])
KAKATO, KYU = np.array([0, -AY, -.050]), np.array([.005, .012 - AY, .118])      # 足首から見た、かかと・指の付け根の接地点

def ude_furi(s, k, mae, hiji, hiraki=11., neji=0):      # 腕を下ろして振る。mae＝前へ(度)
    sg = 1 if k == 'L' else -1; s.set('ude' + k, rx(-mae) @ rz(-sg * (SAGARI / D - hiraki)) @ ry(-sg * neji)); s.set('hiji' + k, rx(-hiji) @ rz(-sg * 7) @ ry(-sg * 14))

def aruku(n=32, hoho=.66, hz=1.9, hazumi=1., tateru=0., furi=22., mata=.080, ago=0., sage=None):      # 1周＝2歩。hoho＝歩幅
    if sage is None:      # 脚が届かないコマは、腰を必要なだけ下げてからもう一度計算する
        from scipy.ndimage import gaussian_filter1d as gf, maximum_filter1d as mf
        sage = np.zeros(n)
        for _ in range(3): m, c = aruku(n, hoho, hz, hazumi, tateru, furi, mata, ago, sage); sage = sage + gf(mf(c['ov'] * 1.25, 3, mode='wrap'), 1.2, mode='wrap')
        m, c = aruku(n, hoho, hz, hazumi, tateru, furi, mata, ago, sage); c.pop('ov'); return m, c
    out = []; over = 0; ST = .62; L = 2 * hoho; OV = np.zeros(n)
    for i in range(n):
        ph = i / n; s = Sugata(); c2 = np.cos(2 * TAU * ph); s1 = np.sin(TAU * ph)      # ph=0：左かかとの接地
        s.kosi = np.array([.017 * np.sin(TAU * (ph - .06)), -.024 - .0165 * hazumi * np.cos(2 * TAU * (ph - .02)) * (hoho / .66) - .06 * (hoho / .66 - 1) - .02 * tateru / 20, .012 * np.cos(2 * TAU * (ph - .1))])
        s.kosi[1] -= sage[i]; yw = 7 * np.cos(TAU * ph) * hoho / .66; s.set('kosi', ry(-yw) @ rz(-2.6 * np.sin(TAU * (ph - .02))) @ rx(3 + tateru * .25)); s.set('hara', ry(yw * .7) @ rz(1.6 * np.sin(TAU * (ph - .02))) @ rx(1 + tateru * .35)); s.set('mune', ry(yw * .95) @ rz(1.2 * np.sin(TAU * (ph - .05))) @ rx(-1 + tateru * .4 + .6 * c2)); s.set('kubi', ry(-yw * .4) @ rx(3 - tateru * .3 + ago * .5)); s.set('atama', ry(-yw * .25) @ rx(-4 - tateru * .35 + ago * .5 - .8 * c2))
        A = {}
        for k, off in (('L', 0.), ('R', .5)):
            p = (ph + off) % 1; sg = 1 if k == 'L' else -1; X = sg * mata; z0 = L * .5 * ST - .03      # 接地したときの足首の前後の位置
            def tatu(p): # 接地中：かかと→全体→指の付け根、と支点を替える
                z = z0 - L * p; to = np.interp(p, [0, .035, .085, .36, .50, .62], [19, 9, 0, 0, -20, -52]) * min(1, hoho / .62) ; r = rx(-to); base = np.array([X, AY, z])
                if to > 0: g = base + KAKATO - r @ KAKATO
                else: g = base + KYU - r @ KYU
                return g, to
            if p < ST: g, to = tatu(p); tu = 0. if to <= 0 else to
            else:
                q = (p - ST) / (1 - ST); (g0, a0), (g1, a1) = tatu(ST), tatu(0.); e = 1e-3; v0 = (tatu(ST)[0] - tatu(ST - e)[0]) / e * (1 - ST); v1 = (tatu(e)[0] - tatu(0)[0]) / e * (1 - ST); h = [2 * q**3 - 3 * q**2 + 1, q**3 - 2 * q**2 + q, -2 * q**3 + 3 * q**2, q**3 - q**2]; g = h[0] * g0 + h[1] * v0 * .55 + h[2] * g1 + h[3] * v1 * .75; g[0] = X + sg * .006 * np.sin(np.pi * q); g[1] = max(g[1], AY + .007) + .012 * np.sin(np.pi * q)**2; to = np.interp(q, [0, .18, .45, .75, 1], [a0, a0 * .92, a0 * .25, 9, a1]); tu = to * (1 - sm(0, .35, q)) * .0 + to
                if to < 0: tu = to * sm(0, .5, q)
            A[k] = (g, ry(sg * 6) @ rx(-to), ry(sg * 6) @ rx(-tu), np.array([sg * .10, 0, 1.]))
            f = -np.cos(TAU * (p + .02)); ude_furi(s, k, 2 + furi * f * .9 + tateru * .3, 17 + 13 * max(0, f + .35), 12.5 + 1.5 * s1 * sg, 6); s.set('kata' + k, ry(-sg * 2.5 * f) @ rz(sg * (-1.5)))
        s.owaru(A); OV[i] = s.over; over = max(over, s.over); out.append(s.gyo())
    return np.stack(out), dict(hz=hz, hoho=hoho, v=hoho * hz, over=over, ov=OV, S=np.array([[mata, L * .5 * ST - .03 - L * ((i / n) % 1), -mata, L * .5 * ST - .03 - L * ((i / n + .5) % 1), float(.06 + .5 <= i / n or i / n < .06)] for i in range(n + 1)]))

def _tatu(s, om, hi=.5, haba=.095, dx=0., kosi_y=0.):      # 立つ。om＝重心(-1 右足〜1 左足)。両足は地面に固定
    s.kosi = np.array([.030 * om + dx, -.010 - .005 * abs(om) + kosi_y, -.006]); s.set('kosi', rz(2.6 * om) @ ry(-2.5 * om) @ rx(1)); s.set('hara', rz(-1.8 * om) @ rx(0)); s.set('mune', rz(-1.6 * om) @ ry(1.5 * om) @ rx(1)); A = {}
    for k, sg in (('L', 1), ('R', -1)): r = ry(sg * (11 + 3 * hi)); A[k] = (np.array([sg * haba, AY, -.022 + (.020 if k == 'L' else -.015)]), r, r, np.array([sg * .22, 0, 1.]))
    return A
yura = lambda t, n, s: sum(np.sin(TAU * t * f + p) * a for f, p, a in zip((1, 2, 3), np.random.default_rng(s).uniform(0, TAU, 3), (.55, .3, .15)))      # くり返しても継ぎ目の出ない揺れ
def dan(t, ks):      # (時刻, 値) をなめらかにつなぐ（1周で戻る）
    T, V = zip(*ks); T = np.array([*T, T[0] + 1]); V = np.array([*V, V[0]], float); t = (t - T[0]) % 1 + T[0]; i = np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(T) - 2); u = (t - T[i]) / (T[i + 1] - T[i]); return V[i] + (V[i + 1] - V[i]) * sm(0, 1, u)
def matu(n=128, sec=9.):      # 待つ：重心の移し替え、周りを見る、息
    out = []
    for i in range(n):
        t = i / n; s = Sugata(); om = dan(t, [(0, .8), (.36, .8), (.45, -.75), (.86, -.75), (.96, .8)]) + .08 * yura(t, 0, 1); A = _tatu(s, om); iki = np.sin(TAU * t * 3); s.rot[2] = s.rot[2] @ rx(-.8 * iki); mi = dan(t, [(0, 0), (.12, 0), (.19, 34), (.33, 30), (.42, -6), (.60, -8), (.67, -42), (.78, -36), (.88, 2)]); si = dan(t, [(0, 3), (.2, -2), (.45, 9), (.7, 0), (.9, 5)])
        s.rot[2] = s.rot[2] @ ry(mi * .14); s.set('kubi', ry(mi * .36) @ rx(si * .4 + 2) @ rz(-1.2 * om)); s.set('atama', ry(mi * .50) @ rx(si * .6 - 2) @ rz(-mi * .05))
        for k, sg in (('L', 1), ('R', -1)): s.set('kata' + k, rz(sg * (.6 * iki))); ude_furi(s, k, 1 + 2.5 * yura(t, 0, 3 + sg) - (3 if sg * om > 0 else 0), 15 + 4 * yura(t, 0, 5 + sg), 11.5 - 1.2 * om * sg, 8)
        s.owaru(A); out.append(s.gyo())
    return np.stack(out), dict(sec=sec)
def _mune(s, p): G, P = s.fk(); return P[2] + G[2] @ np.asarray(p, float), G[2]
def sumaho(n=96, sec=7.):      # 右手のスマホを胸の前で見る。親指でなぞる程度の手の揺れ
    out = []
    for i in range(n):
        t = i / n; s = Sugata(); A = _tatu(s, dan(t, [(0, -.7), (.55, -.7), (.68, .5), (.92, .5)])); up = dan(t, [(0, 0), (.70, 0), (.76, 1), (.86, 1), (.93, 0)]); s.rot[2] = s.rot[2] @ rx(3 - .8 * np.sin(TAU * t * 2)); s.set('kubi', rx(17 - 11 * up) @ ry(-4 + 16 * up)); s.set('atama', rx(17 - 14 * up) @ ry(-3 + 14 * up) @ rz(2)); s.set('kataL', rz(0)); s.set('kataR', rz(-3) @ ry(6))
        g, M = _mune(s, (-.085 + .003 * yura(t, 0, 8), .005 + .006 * yura(t, 0, 9), .300)); T = {'R': (g, M @ nr([.42, .70, .42]), M @ nr([.05, .55, -.80]), M @ nr([-.55, -1, -.25]))}; ude_furi(s, 'L', 3 + 2 * yura(t, 0, 11), 16, 11.5, 8); s.owaru(A, T); out.append(s.gyo())
    return np.stack(out), dict(sec=sec)
def satuei(n=96, sec=6.):      # 両手でスマホを顔の前に構えて撮る→下ろして見る
    out = []
    for i in range(n):
        t = i / n; s = Sugata(); A = _tatu(s, .3 + .3 * yura(t, 0, 2)); k = dan(t, [(0, 1), (.62, 1), (.74, 0), (.90, 0)]); s.rot[2] = s.rot[2] @ rx(-1 + 4 * (1 - k)) @ ry(3 * yura(t, 0, 4) * k); s.set('kubi', rx(16 * (1 - k) + 1)); s.set('atama', rx(14 * (1 - k) - 1) @ rz(-3 * k)); s.set('kataL', rz(4 * k) @ ry(-8)); s.set('kataR', rz(-4 * k) @ ry(8)); y = -.02 + .285 * k; z = .30 + .07 * k
        g, M = _mune(s, (-.085, y, z)); h, _ = _mune(s, (.075, y - .005, z)); T = {'R': (g, M @ nr([.46, .72, .30 - .1 * k]), M @ nr([.10, .30, -.92]), M @ nr([-.6, -1, -.1])), 'L': (h, M @ nr([-.42, .80, .25]), M @ nr([-.55, .10, -.70]), M @ nr([.6, -1, -.1]))}; s.owaru(A, T); out.append(s.gyo())
    return np.stack(out), dict(sec=sec)
def tumeru(n=36, sec=1.5, d=.60):      # 列で前へ詰める：左足、右足の順に踏み出して止まる。体の移動も焼き込む（止まった所を次の原点にする）
    out = []; SS = []
    for i in range(n):
        t = i / (n - 1); s = Sugata(); SS.append([.095, d * sm(.12, .48, t), -.095, d * sm(.52, .90, t), float(t < .5)]); z = d * sm(.02, .92, t); om = dan(t * .999, [(0, .8), (.14, -.9), (.45, -.7), (.62, .9), (.86, .8)]) ; A = _tatu(s, om, kosi_y=-.018 * np.sin(np.pi * t)); s.kosi[2] += z; s.rot[1] = s.rot[1] @ rx(2.5 * np.sin(np.pi * t))
        for k, a, b in (('L', .12, .48), ('R', .52, .90)): q = np.clip((t - a) / (b - a), 0, 1); g, r, tu, pl = A[k]; to = np.interp(q, [0, .25, .7, .9, 1], [0, -24, 10, 7, 0]); g = g + np.array([0, .045 * np.sin(np.pi * q)**1.2 + .02 * (q > 0) * (q < 1) * np.sin(np.pi * min(1, q * 2.2)), d * sm(0, 1, q)]); A[k] = (g, r @ rx(-to), r @ rx(-to * .4), pl)
        w = np.sin(np.pi * t); s.set('kubi', rx(4)); s.set('atama', rx(-1)); [ude_furi(s, k, 1 + sg * 7 * np.sin(TAU * t) * w, 15 + 4 * w, 11.5 - 1.2 * om * sg, 8) for k, sg in (('L', -1), ('R', 1))]; s.owaru(A); out.append(s.gyo())
    return np.stack(out), dict(sec=sec, d=d, S=np.array(SS + SS[-1:]))
def _watasu(kyaku, n=64, sec=4.):      # 店の人が両手で差し出す／客が受け取る。0→1 で伸ばし、戻す
    out = []
    for i in range(n):
        t = i / n; s = Sugata(); A = _tatu(s, .15 * yura(t, 0, 3)); k = dan(t, [(0, 0), (.10, 0), (.32, 1), (.50, 1), (.72, 0)]) if not kyaku else dan(t, [(0, 0), (.20, 0), (.36, 1), (.52, 1), (.74, 0)]); o = dan(t, [(0, 0), (.52, 0), (.64, 1), (.76, 1), (.90, 0)]); s.rot[1] = s.rot[1] @ rx(5 * k + 5 * o); s.rot[2] = s.rot[2] @ rx(5 * k + 6 * o); s.set('kubi', rx(5 + 5 * k + 4 * o)); s.set('atama', rx(4 + 6 * k + 5 * o)); T = {}; z = .27 + .20 * k; y = -.10 + .08 * k
        for kk, sg in (('L', 1), ('R', -1)): g, M = _mune(s, (sg * .095, y, z)); T[kk] = (g, M @ nr([-.30 * sg, .10, .9]), M @ nr([-.75 * sg, .65, 0]), M @ nr([.55 * sg, -1, -.35]))
        s.owaru(A, T); out.append(s.gyo())
    return np.stack(out), dict(sec=sec)
def fumu(yuki, asi, katamuki, sec, n=42, hineri=0., ude=1.):
    """押されて踏み直す。yuki＝体の動き [(時刻, x, z)]、asi＝足の運び [(足, 始め, 終わり, x, z)]（はじめの立ち位置からのずれ）、katamuki＝上半身の傾き [(時刻, 前へ, 左へ)] 度"""
    f = lambda K, t, j: float(np.interp(t, np.linspace(0, 1, 201), __import__('scipy.interpolate', fromlist=['x']).PchipInterpolator(*np.array([(q[0], q[j]) for q in K], float).T)(np.linspace(0, 1, 201)))); out = []; SS = []
    for i in range(n):
        t = i / (n - 1); s = Sugata(); A = _tatu(s, 0); bx, bz = f(yuki, t, 1), f(yuki, t, 2); fa, fb = f(katamuki, t, 1), f(katamuki, t, 2); w = min(1, (abs(fa) + abs(fb)) / 14); s.kosi += [bx, -.045 * w - .012 * np.sin(np.pi * t), bz]
        s.rot[0] = s.rot[0] @ rx(fa * .25) @ rz(-fb * .25); s.rot[1] = s.rot[1] @ rx(fa * .35) @ rz(-fb * .35); s.rot[2] = s.rot[2] @ rx(fa * .35) @ rz(-fb * .35) @ ry(hineri * w); s.set('kubi', rx(-fa * .35 + 3) @ rz(fb * .3)); s.set('atama', rx(-fa * .4) @ rz(fb * .35))
        for k in 'LR':
            g, r, tu, pl = A[k]; X = Z_ = 0.; up = 0.; to = 0.
            for kk, a, b, x, z in asi:
                if kk != k: continue
                q = np.clip((t - a) / (b - a), 0, 1); e = sm(0, 1, q); dz = z - Z_; X, Z_ = X + (x - X) * e, Z_ + dz * e
                if 0 < q < 1: up = np.sin(np.pi * q); to = (np.interp(q, [0, .3, .75, 1], [0, -28, 8, 0]) if dz > 0 else np.interp(q, [0, .3, .8, 1], [0, 8, -22, 0])) * min(1, abs(dz) / .3 + .25)
            SS.append((X, Z_, up)); A[k] = (g + [X, (.045 + .02 * w) * up + .035 * abs(to) / 28 * up, Z_], r @ rx(-to), r @ rx(-to * .4), pl)
        for k, sg in (('L', 1), ('R', -1)): hi = w * ude; ude_furi(s, k, 2 + fa * .9 * ude + sg * 8 * w, 15 + 38 * hi, 11.5 + (20 + 14 * np.clip(fb * sg / 10, -1, 1)) * hi, 8); s.set('kata' + k, rz(sg * 5 * hi))
        s.owaru(A); out.append(s.gyo())
    q = np.array(SS).reshape(n, 2, 3); S = np.c_[.095 + q[:, 0, 0], q[:, 0, 1], -.095 + q[:, 1, 0], q[:, 1, 1], (q[:, 0, 2] > 0).astype(float)]; return np.stack(out), dict(sec=sec, S=np.r_[S, S[-1:]])
def yoromeki():      # 押された向きごとに、小（1歩ぶん）と大（2〜3歩）。左右は鏡写しで増やす
    return dict(
        mae1=fumu([(0, 0, 0), (.22, 0, .20), (.5, 0, .30), (1, 0, .30)], [('R', .05, .28, 0, .34), ('L', .36, .62, 0, .30), ('R', .70, .88, 0, .30)], [(0, 0, 0), (.13, 9, 0), (.4, 4, 0), (.6, -1.5, 0), (1, 0, 0)], 1.35),
        mae2=fumu([(0, 0, 0), (.16, 0, .26), (.40, 0, .72), (.62, 0, .93), (1, 0, .92)], [('R', .03, .19, 0, .48), ('L', .22, .40, 0, .98), ('R', .46, .66, 0, .92), ('L', .76, .90, 0, .92)], [(0, 0, 0), (.12, 19, 0), (.32, 16, 0), (.55, 5, 0), (.72, -3, 0), (1, 0, 0)], 1.75, 50),
        usiro1=fumu([(0, 0, 0), (.22, 0, -.15), (.5, 0, -.25), (1, 0, -.25)], [('R', .05, .28, 0, -.32), ('L', .36, .62, 0, -.25), ('R', .70, .88, 0, -.25)], [(0, 0, 0), (.12, -8, 0), (.34, 5, 0), (.6, 3, 0), (1, 0, 0)], 1.4),
        usiro2=fumu([(0, 0, 0), (.16, 0, -.18), (.42, 0, -.56), (.66, 0, -.76), (1, 0, -.75)], [('R', .03, .19, 0, -.38), ('L', .23, .41, 0, -.80), ('R', .47, .66, 0, -.75), ('L', .76, .90, 0, -.75)], [(0, 0, 0), (.10, -13, 0), (.28, 9, 0), (.50, 10, 0), (.74, 2, 0), (1, 0, 0)], 1.8, 50),
        yoko1=fumu([(0, 0, 0), (.24, .17, 0), (.5, .26, 0), (1, .26, 0)], [('L', .05, .28, .32, .02), ('R', .36, .60, .26, 0), ('L', .70, .86, .26, 0)], [(0, 0, 0), (.13, 2, 9), (.4, 1, -4), (.62, 0, 1), (1, 0, 0)], 1.35, hineri=6),
        yoko2=fumu([(0, 0, 0), (.16, .17, .02), (.42, .52, .04), (.66, .70, .03), (1, .70, 0)], [('L', .03, .19, .40, .03), ('R', .22, .38, .36, .10), ('L', .41, .57, .78, .02), ('R', .62, .78, .70, 0), ('L', .82, .93, .70, 0)], [(0, 0, 0), (.12, 4, 16), (.32, 5, 10), (.52, 3, -7), (.74, 0, 2), (1, 0, 0)], 1.75, 50, hineri=10))
MIRA = np.array([I[k[:-1] + {'L': 'R', 'R': 'L'}[k[-1]] if k[-1] in 'LR' else k] for k in HONE])
def kagami(m): S = np.diag([-1., 1, 1]); o = np.empty_like(m); o[..., :3] = S @ m[:, MIRA][..., :3] @ S; o[..., 3] = m[:, MIRA][..., 3] * [-1, 1, 1]; return o      # 左右を入れ替えた動き
def zenbu():
    C = dict(aruku=aruku(), aruku_ko=aruku(hoho=.50, hz=1.80, furi=11, mata=.065, hazumi=.7), aruku_tosi=aruku(hoho=.46, hz=1.62, tateru=15, furi=13, hazumi=.6), matu=matu(), sumaho=sumaho(), satuei=satuei(), tumeru=tumeru(), watasu=_watasu(0), uketoru=_watasu(1), **yoromeki()); m, d = C['tumeru']
    for k in [k for k in C if k[-1] in '12']: S = C[k][1]['S']; C[k + 'k'] = (kagami(C[k][0]), {**C[k][1], 'S': np.c_[-S[:, 2], S[:, 3], -S[:, 0], S[:, 1], 1 - S[:, 4]]})
    K = {}; F = []; o = 0
    for k, (m, d) in C.items():
        lp = 'hz' in d or k in ('matu', 'sumaho', 'satuei'); S = d.get('S', np.tile([.095, 0, -.095, 0, 0.], (len(m) + 1, 1))).copy(); yure = np.zeros((len(m), 3))      # S＝足の接地の表：コマごとに [左の足の x,z、右の足の x,z、支えの足(0左 1右)]。画面側は、混ぜた姿勢でこの点が動かないように体を進めるので、切り替えの間も足が滑らない
        if 'S' in d and not lp:      # 移動の入った動きは、腰の移動を引いて、その場の動きにする
            p = m[:, 0] @ np.r_[J[0], 1]; x, z = p[:, 0], p[:, 2]
            yure[:, 0], yure[:, 2] = x - x[0], z - z[0]; m = m.copy(); m[..., 3] -= yure[:, None]; S[:len(m), [0, 2]] -= yure[:, [0]]; S[:len(m), [1, 3]] -= yure[:, [2]]; S[len(m)] = S[len(m) - 1]
        K[k] = dict(o=o, n=len(m), loop=int(lp), **{a: round(float(b), 4) for a, b in d.items() if a not in ('over', 'd', 'S')}, s=np.round(S, 4).tolist())
        if not lp: K[k]['d'] = [round(float(v), 3) for v in yure[-1][[0, 2]]]
        F.append(m); o += len(m)
    return np.concatenate(F), K
if __name__ == '__main__':
    F, K = zenbu(); [None for _ in ()]; print(F.shape, 'おかしな値', int((~np.isfinite(F)).sum()))
    for k, v in K.items():
        S = np.array(v['s']); f = S[:-1, 4].astype(int); d = -(S[1:].reshape(-1, 5)[np.arange(len(f)), f * 2 + 1] - S[:-1][np.arange(len(f)), f * 2 + 1]); dx = -(S[1:][np.arange(len(f)), f * 2] - S[:-1][np.arange(len(f)), f * 2]); print(k, {a: b for a, b in v.items() if a != 's'}, '足から出した移動 x %.3f z %.3f' % (dx.sum(), d.sum()), '逆戻り mm %.1f' % (max(0, -d.min()) * 1e3))
