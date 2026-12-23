# 店の中の陳列（ちちや・本多）を作り、光を焼き込んで、1店1ファイルにまとめる。何がどこにあるかの元は 店内_実物メモ.md（推定が多い）
# 実行（prototype02/tools で。店＝chichi か honda）：
#   python make_misenaka.py e                        … 絵を描いて misenaka_e/ に置く（手元の書体が要るので Windows で）
#   python make_misenaka.py shape <店> [kan=1] [miru=絵の出力先.jpg]  … 形だけ。光は式で決めた仮の値。miru= で確認の絵を描く
#   python make_misenaka.py bake  <店> [kan=1] [n=128] [th=4] [miru=…]  … 光を Cycles で焼く（bpy 4.5）
#   kan=1＝スマホ用（形と絵を小さく）
# 出力：assets/misenaka/<店>[_s].<組の番号>.bin と、一覧 list.json。1つのファイルに形・絵・光が全部入り、番号は中身から決まるので、古い絵と新しい形は混ざらない
# 入力：この台本、make_misenaka_e.py、misenaka_e/*.webp、make_tsume.py（詰め方）、assets/scene.json（地面の高さ）だけ
# 座標 (s,y,d)：s=正面の左の端から右へ、y=店の床から上へ、d=正面の壁から手前へ（店の中は負）。omise.js の f.p と同じ向き
import os, sys, math, json, io, hashlib, struct, time, gzip, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = os.path.join(HERE, '..', 'assets', 'misenaka'); EDIR = os.path.join(HERE, 'misenaka_e')
for q_ in sys.argv: OUT = q_[5:] if q_.startswith('dasu=') else OUT      # dasu=場所 … 書き出す場所を変える（試すとき、assets に古い組をためない）
MODE = sys.argv[1] if len(sys.argv) > 1 else ''; ARG = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); KAN = ARG.get('kan') == '1'
V = lambda *a: np.array(a, float); nrm = lambda v: v / max(1e-9, np.linalg.norm(v))
if MODE == 'e':
    import make_misenaka_e as ME
    os.makedirs(EDIR, exist_ok=True)
    for k in ME.E: ME.kaku(k).save(f'{EDIR}/{k}.webp', quality=93, method=6)
    print('絵', len(ME.E), '枚', sum(os.path.getsize(f'{EDIR}/{k}.webp') for k in ME.E) // 1024, 'KB'); sys.exit()
PIC = {f[:-5]: Image.open(f'{EDIR}/{f}').convert('RGB') for f in sorted(os.listdir(EDIR)) if f.endswith('.webp')}
MEAN = {k: (np.asarray(i, float) / 255).reshape(-1, 3).mean(0) ** 2.2 for k, i in PIC.items()}

# ==================== ひな形（同じ形は1つだけ持ち、置く場所の表で増やす） ====================
def hako_():      # 箱：上の面＝絵の上3/4（ふた）、横の面＝下1/4。底は無い。x,z は -.5〜.5、y は 0〜1
    p, n, uv, ix = [], [], [], []
    for N, U, W, v0, v1 in ((V(0, 1, 0), V(1, 0, 0), V(0, 0, -1), .265, .995), (V(0, 0, 1), V(1, 0, 0), V(0, 1, 0), .01, .25), (V(1, 0, 0), V(0, 0, -1), V(0, 1, 0), .01, .25), (V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0), .01, .25), (V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0), .01, .25)):
        o = len(p)
        for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)): p.append(V(0, .5, 0) + N * .5 + U * (a - .5) + W * (b - .5)); n.append(N); uv.append((.01 + .98 * a, v0 + (v1 - v0) * b))
        ix += [o, o + 1, o + 2, o, o + 2, o + 3]
    return p, n, uv, ix
def rat(prof, seg, u1=1., v=None, cap=False):      # 回した形。prof=[(半径,高さ)…] 下から上
    p, n, uv, ix = [], [], [], []; m = len(prof)
    for j, (r, y) in enumerate(prof):
        a, b = prof[max(0, j - 1)], prof[min(m - 1, j + 1)]; t = nrm(V(b[1] - a[1], a[0] - b[0]))
        for i in range(seg + 1): q = 2 * math.pi * i / seg; p.append(V(r * math.sin(q), y, r * math.cos(q))); n.append(nrm(V(t[0] * math.sin(q), t[1], t[0] * math.cos(q)))); uv.append((i / seg * u1, (v[j] if v else j / (m - 1))))
    for j in range(m - 1):
        for i in range(seg):
            a = j * (seg + 1) + i; b = a + seg + 1
            if prof[j][0] > 1e-6: ix += [a, a + 1, b + 1]
            if prof[j + 1][0] > 1e-6: ix += [a, b + 1, b]
    return p, n, uv, ix
def ue(q):      # 絵を上から当てる（まんじゅう）
    p, n, uv, ix = q; r = max(max(abs(a[0]), abs(a[2])) for a in p); return p, n, [(.5 + a[0] / r * .47, .5 - a[2] / r * .47) for a in p], ix
def makura(nu, nv):      # 枕の形の袋：立てて置く。幅1、高さ1、厚さ1（尺度で変える）。表と裏
    p, n, uv, ix = [], [], [], []; F = lambda a, b: .5 * (max(0, math.sin(math.pi * a)) * max(0, math.sin(math.pi * b))) ** .55
    for s in (1, -1):
        o = len(p)
        for j in range(nv + 1):
            for i in range(nu + 1):
                a, b = i / nu, j / nv; e = .02; dx = (F(min(1, a + e), b) - F(max(0, a - e), b)) / (2 * e); dy = (F(a, min(1, b + e)) - F(a, max(0, b - e))) / (2 * e); p.append(V(a - .5, b, s * F(a, b))); n.append(nrm(V(-dx * .28, -dy * .2, s))); uv.append((a if s > 0 else 1 - a, b))
        for j in range(nv):
            for i in range(nu): a = o + j * (nu + 1) + i; q = [a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1]; ix += q if s > 0 else [q[k] for k in (0, 2, 1, 3, 5, 4)]
    return p, n, uv, ix
def awase(*L):      # 形をつなぐ。L=(形, 尺度, ずらし, 絵の範囲 or None)
    p, n, uv, ix = [], [], [], []
    for (a, b, c, d), s, t, r in L: o = len(p); p += [q * V(*s) + V(*t) for q in a]; n += [nrm(q / V(*s)) for q in b]; uv += c if r is None else [(r[0] + u * (r[2] - r[0]), r[1] + v * (r[3] - r[1])) for u, v in c]; ix += [o + i for i in d]
    return p, n, uv, ix
def ita_(): return [V(-.5, 0, 0), V(.5, 0, 0), V(.5, 1, 0), V(-.5, 1, 0)], [V(0, 0, 1)] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], [0, 1, 2, 0, 2, 3]
def kami_():      # 手さげの紙袋：箱の形と、持ち手2本
    p, n, uv, ix = [], [], [], []
    for N, U in ((V(0, 0, 1), V(1, 0, 0)), (V(1, 0, 0), V(0, 0, -1)), (V(0, 0, -1), V(-1, 0, 0)), (V(-1, 0, 0), V(0, 0, 1))):
        o = len(p); f = abs(N[2]) > .5
        for a, b in ((0, 0), (1, 0), (1, .78), (0, .78)): p.append(N * .5 + U * (a - .5) + V(0, b, 0)); n.append(N); uv.append((a if f else .02 + a * .1, b / .78 if f else .1 + b * .9))
        ix += [o, o + 1, o + 2, o, o + 2, o + 3]
    for z in (.3, -.3):
        P = [(-.22, .76), (-.17, .93), (0, 1.), (.17, .93), (.22, .76)]; o = len(p)
        for x, y in P: p += [V(x, y, z), V(x * .8, y - .035, z)]; n += [V(0, .3, 1)] * 2; uv += [(.05, .5)] * 2
        for i in range(4): a = o + i * 2; ix += [a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3]
    return p, n, uv, ix
sg = 8 if KAN else 12; TAMA = rat([(math.sin(math.pi * i / (4 if KAN else 6)), -math.cos(math.pi * i / (4 if KAN else 6))) for i in range(5 if KAN else 7)], sg + 2)
MJ = ue(rat([(.47, 0), (.5, .3), (.40, .74), (0, .98)] if KAN else [(.45, 0), (.5, .22), (.485, .46), (.40, .76), (.22, .94), (0, 1.)], 9 if KAN else 14))
PROTO = {'hako': hako_(), 'mj': MJ, 'fk': makura(4, 4) if KAN else makura(6, 6), 'ita': ita_(), 'tb': kami_(), 'tsutsu': awase((rat([(.5, 0), (.5, 1)], sg), (1, 1, 1), (0, 0, 0), None), (ue(rat([(.5, 0), (0, .001)], sg)), (1, 1, 1), (0, 1, 0), None)), 'tama': TAMA,
         'fuda': awase((ita_(), (1, 1, 1), (0, 0, 0), None), ((lambda q: (q[0], [-a for a in q[1]], [(.03, .5)] * 4, [0, 2, 1, 0, 3, 2]))(ita_()), (1, 1, 1), (0, 0, -.001), None))}
def kuma(hi):      # ぬいぐるみ：胴・頭・耳・手足・鼻先・目
    t = rat([(math.sin(math.pi * i / hi), -math.cos(math.pi * i / hi)) for i in range(hi + 1)], hi * 2); c = rat([(0, -1), (.95, 0), (0, 1)], 4) if hi < 6 else rat([(math.sin(math.pi * i / 4), -math.cos(math.pi * i / 4)) for i in range(5)], 6); K = (.2, .2, .98, .98); Q = (.02, .02, .10, .10)
    return awase((t, (.34, .36, .30), (0, .34, 0), K), (t, (.30, .27, .27), (0, .84, .05), K), *[(c, (.10, .10, .06), (x, 1.07, .03), K) for x in (-.21, .21)], *[(c, (.10, .15, .10), (x, .48, .16), K) for x in (-.32, .32)], *[(c, (.12, .10, .17), (x, .10, .24), K) for x in (-.19, .19)], (c, (.13, .10, .09), (0, .77, .29), K), *[(c, (.03, .035, .02), (x, .90, .30), Q) for x in (-.11, .11)], (c, (.04, .03, .02), (0, .81, .385), Q))
PROTO['neko'] = kuma(4 if KAN else 6); PROTO['kuma'] = kuma(8 if KAN else 10)
PK = list(PROTO); PROTO = {k: (np.array(p, float), np.array([nrm(a) for a in n]), np.array(uv, float), np.array(ix, int)) for k, (p, n, uv, ix) in PROTO.items()}

class Mise:
    """1店分の形。面(men)＝大きい面で、明るさを絵に焼く。ほかは頂点ごとに明るさを持つ"""
    def __init__(m, seed): m.s = {q: [] for q in ('p', 'n', 'uv', 'r', 'c', 'k', 'ch', 'ab', 'i')}; m.nv = 0; m.charts = []; m.ins = []; m.g = []; m.lamps = []; m.R = np.random.default_rng(seed); m.kagenashi = set(); m.HK, m.S, m.F = 8, 1, []
    def emit(m, p, n, uv, r, c, ix, ch=-1, ab=None, k=0):
        o = len(p); s = m.s; s['p'] += list(p); s['n'] += list(n); s['uv'] += list(uv); s['r'] += [r] * o; s['c'] += [np.ones(3) * c] * o; s['k'] += [k] * o; s['ch'] += [ch] * o; s['ab'] += list(ab if ab is not None else np.zeros((o, 2))); s['i'] += [m.nv + i for i in ix]; m.nv += o
    def men(m, P, U, Q, r, c=1., uv=(0, 0, 1, 1), k=0):      # 四角。U×Q が表
        P, U, Q = V(*P), V(*U), V(*Q); n = nrm(np.cross(U, Q)); a = np.linalg.norm(U), np.linalg.norm(Q); ch = -1
        if max(a) > .62 and min(a) > .05 and not k: ch = len(m.charts); m.charts.append((P, U, Q))
        m.emit([P, P + U, P + U + Q, P + Q], [n] * 4, [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])], r, c, [0, 1, 2, 0, 2, 3], ch, V([0, 0], [1, 0], [1, 1], [0, 1]), k)
    def hari(m, s0, s1, y0, y1, d0, d1, r='ki', c=1., f='xXYZ', k=0):      # 板・柱・台。f＝作る面（小文字は負の側）。木目は長い向きへ流す
        A, B = V(min(s0, s1), min(y0, y1), min(d0, d1)), V(max(s0, s1), max(y0, y1), max(d0, d1)); L = B - A; t = c * m.R.uniform(.92, 1.06)
        for q in f:
            a = 'xyz'.index(q.lower()); sg_ = q.isupper(); u, w = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[a]; P = A.copy(); P[a] = B[a] if sg_ else A[a]; U = np.zeros(3); W = np.zeros(3); U[u] = L[u]; W[w] = L[w]
            if (np.cross(U, W)[a] > 0) != sg_: P = P + U; U = -U
            if np.linalg.norm(W) > np.linalg.norm(U): P, U, W = P + W, -W, U      # 長いほうを横に（向きは変わらない）
            lu, lw = np.linalg.norm(U), np.linalg.norm(W); cu, cw = min(1, lu / 1.6), min(1, lw / .8); u0, w0 = m.R.uniform(0, 1 - cu), m.R.uniform(0, 1 - cw); m.men(P, U, W, r, t * (1 if a != 1 else 1.04), (u0, w0, u0 + cu, w0 + cw), k)
    def oku(m, pr, r, s, y, d, sc, ry=0., rx=0., c=1., k=0, uv=(0, 0, 1, 1)): m.ins.append((pr, r, V(s, y, d), ry, rx, V(*sc), np.ones(3) * c, k, uv))
    # ---- 商品 ----
    def tsumi(m, hk, s, y, d, w, l, h, n, ry=0.):      # 箱を n 個重ねる。1個ずつ少しずれる
        for i in range(n): m.oku('hako', f'hk{hk}', s + m.R.normal(0, .004), y + i * h, d + m.R.normal(0, .004), (w, h * .985, l), ry + m.R.normal(0, .018), c=m.R.uniform(.93, 1.05))
    def tate(m, hk, s, y, d, w, l, h, ry=0.): m.oku('hako', f'hk{hk}', s, y + .005 + h * .5 * math.sin(.25), d, (w, h, l), ry, math.pi / 2 - .25)      # ふたを正面に見せて立てる
    def fukuro(m, fk, s, y, d, w=.13, h=.19, t=.05, ry=0., rx=-.12): m.oku('fk', f'fk{fk}', s, y, d, (w, h, t), ry + m.R.normal(0, .05), rx + m.R.normal(0, .02), c=m.R.uniform(.9, 1.06))
    def fuda(m, nf, s, y, d, w=.10, h=.06, ry=0.): m.oku('fuda', f'nf{nf}' if isinstance(nf, int) else nf, s, y, d, (w, h, 1), ry, -.22)
    def bon(m, s, y, d, w, l, mj, nx, nz, rx=0.):      # まんじゅうの浅い木箱。rx＝手前へ傾ける
        cs, sn = math.cos(rx), math.sin(rx); T = lambda x, u, z: (s + x, y + u * cs - z * sn, d + u * sn + z * cs)
        for x, z, a, b in ((0, l / 2, w, .012), (0, -l / 2, w, .012), (w / 2, 0, .012, l), (-w / 2, 0, .012, l)): m.oku('hako', 'ki', *T(x, 0, z), (a, .035, b), 0, rx, .95)
        m.oku('hako', 'sudare', *T(0, 0, 0), (w, .008, l), 0, rx)
        for i in range(nx):
            for j in range(nz): r = min((w - .03) / nx, (l - .03) / nz) * .90; m.oku('mj', f'mj{mj}', *T((i + .5 - nx / 2) * (w - .03) / nx + m.R.normal(0, .0015), .008, (j + .5 - nz / 2) * (l - .03) / nz + m.R.normal(0, .0015)), (r, r * .60 * m.R.uniform(.94, 1.06), r), m.R.uniform(0, 6.28), rx, m.R.uniform(.90, 1.06))
    def tana(m, s0, s1, d0, d1, Y, top, r='ki', c=.9, pn=None):      # 棚：両わきの板と段。Y＝段の高さ
        for s in (s0, s1 - .025): m.hari(s, s + .025, 0, top, d0, d1, r, c, 'xXYZ')
        for y in Y: m.hari(s0 + .025, s1 - .025, y - .022, y, d0, d1, r, c, 'YZ')
        if pn: m.men((s0, 0, d0 + .004), (s1 - s0, 0, 0), (0, top, 0), pn, .8)
    def den(m, s, y, d, r=.05, w=1.): m.oku('tama', 'denkyu', s, y, d, (r, r, r), k=1); m.lamps.append((s, y - r - .03, d, w))
    def heya(m, a, b, ht, D, *, kabe='kabe', yuka='yuka', ten='ten', kc=1.):      # 部屋の内側：床・天井・奥・左右。絵は約2mごとに貼る
        def hari(P, U, Q, r, lu, lq, c):
            nu, nq = max(1, round(np.linalg.norm(U) / lu)), max(1, round(np.linalg.norm(Q) / lq)); P, U, Q = V(*P), V(*U), V(*Q); ch = len(m.charts); m.charts.append((P, U, Q)); n = nrm(np.cross(U, Q))
            for i in range(nu):
                for j in range(nq):
                    x = V([i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]) / (nu, nq); e = .004; uv = [(e, e), (1 - e, e), (1 - e, 1 - e), (e, 1 - e)]
                    if i % 2: uv = [(1 - u, v) for u, v in uv]
                    m.emit([P + U * q[0] + Q * q[1] for q in x], [n] * 4, uv, r, c, [0, 1, 2, 0, 2, 3], ch, x)
        a += .03; b -= .03; D -= .045; w = b - a; hari((a, .012, .015), (w, 0, 0), (0, 0, -D), yuka, 2.0, 2.0, 1.); hari((a, ht - .02, -D), (w, 0, 0), (0, 0, D - .002), ten, 1.6, 1.6, 1.); hari((a, .012, -D), (w, 0, 0), (0, ht - .03, 0), kabe, 2.4, 2.1, kc); hari((a, .012, 0), (0, 0, -D), (0, ht - .03, 0), kabe, 2.4, 2.1, kc); hari((b, .012, -D), (0, 0, D), (0, ht - .03, 0), kabe, 2.4, 2.1, kc)
    def gara(m, P, U, Q): m.g.append((V(*P), V(*U), V(*Q)))
    # ---- 棚の絵（奥の棚は絵）：同じ商品を並べた棚を正面から描く ----
    def tana_e(m, na, w, h, dan, f): q = Mise(int(hashlib.sha1(na.encode()).hexdigest()[:6], 16)); q.men((-.2, -.2, -.30), (w + .4, 0, 0), (0, h + .4, 0), 'koi', .7); [q.hari(-.02, w + .02, y - .02, y, -.30, 0, 'ki', .8, 'YZ') for y in dan]; q.dan = dan; f(q, dan); PIC[na] = q.shoumen(w, h, 640); MEAN[na] = (np.asarray(PIC[na], float) / 255).reshape(-1, 3).mean(0) ** 2.2
    def shoumen(q, w, h, W):
        T = q.hiraku(); H = round(W * h / w); p = T['p']; k = 1 / (1 - p[:, 2] * .22); X = ((p[:, 0] - w / 2) * k + w / 2) / w * W; Y = H - ((p[:, 1] - h / 2) * k + h / 2) / h * H; dan = sorted({round(float(y), 3) for y in q.dan})
        ue_ = np.array([min([y for y in dan + [h + .05] if y > v + .004] or [h + .05]) - v for v in p[:, 1]]); L = np.clip(.38 + .62 * np.clip(ue_ / .10, 0, 1) * 1., 0, 1) * (.50 + .50 * np.clip((p[:, 2] + .30) / .28, 0, 1)) * (.72 + .28 * T['n'][:, 1].clip(0, 1) + .12 * T['n'][:, 0])
        return kaku_e(np.stack([X, Y, 1 / k], 1), T, L[:, None] * V(1.12, 1.0, .86), W, H)
    # ---- 全部を1つの網に広げる（chikaku.js の hirogeru と同じ計算） ----
    def hiraku(m):
        s = m.s; P, N, U, C, R, K, CH, AB, I = [np.array(s['p']).reshape(-1, 3)], [np.array(s['n']).reshape(-1, 3)], [np.array(s['uv'], float).reshape(-1, 2)], [np.array(s['c']).reshape(-1, 3)], list(s['r']), [np.array(s['k'], float)], [np.array(s['ch'], int)], [np.array(s['ab'], float).reshape(-1, 2)], [np.array(s['i'], int)]; o = m.nv
        for pr, r, t, ry, rx, sc, c, k, uv in m.ins:
            p, n, u, ix = PROTO[pr]; M = mawasu(ry, rx); P.append(p * sc @ M.T + t); q = n / sc; q /= np.linalg.norm(q, axis=1)[:, None]; N.append(q @ M.T); U.append(np.array(uv[:2]) + u * (np.array(uv[2:]) - uv[:2])); C.append(np.tile(c, (len(p), 1))); R += [r] * len(p); K.append(np.full(len(p), k, float)); CH.append(np.full(len(p), -1)); AB.append(np.zeros((len(p), 2))); I.append(ix + o); o += len(p)
        return dict(p=np.concatenate(P), n=np.concatenate(N), uv=np.concatenate(U), c=np.concatenate(C), r=R, k=np.concatenate(K), ch=np.concatenate(CH), ab=np.concatenate(AB), i=np.concatenate(I))
def mawasu(ry, rx): a, b, c, d = math.cos(ry), math.sin(ry), math.cos(rx), math.sin(rx); return V([a, 0, b], [0, 1, 0], [-b, 0, a]) @ V([1, 0, 0], [0, c, -d], [0, d, c])
def kaku_e(S, T, L, W, H, bg=(20, 16, 14), lm=None):      # 確認と棚の絵のための、小さい描画（三角形を1枚ずつ塗る）。S=(x,y,奥行き)、L=頂点の明るさ
    Z = np.full((H, W), 1e9); im = np.ones((H, W, 3)) * (np.array(bg) / 255.) ** 2.2; tex = {k: (np.asarray(v, float) / 255) ** 2.2 for k, v in PIC.items()}; iz = 1 / np.maximum(S[:, 2], 1e-3)
    for t in T['i'].reshape(-1, 3):
        a, b, c = S[t]
        if min(a[2], b[2], c[2]) < .02: continue
        A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if A >= -1e-9: continue      # 裏向き
        x0, x1 = max(0, int(min(a[0], b[0], c[0]))), min(W - 1, int(max(a[0], b[0], c[0])) + 1); y0, y1 = max(0, int(min(a[1], b[1], c[1]))), min(H - 1, int(max(a[1], b[1], c[1])) + 1)
        if x0 > x1 or y0 > y1: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / A; w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / A; w0 = 1 - w1 - w2; q = w0 * iz[t[0]] + w1 * iz[t[1]] + w2 * iz[t[2]]; z = 1 / np.maximum(q, 1e-9); m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6) & (z < Z[y0:y1 + 1, x0:x1 + 1])
        if not m.any(): continue
        G = lambda v: ((w0[m] * iz[t[0]])[:, None] * v[t[0]] + (w1[m] * iz[t[1]])[:, None] * v[t[1]] + (w2[m] * iz[t[2]])[:, None] * v[t[2]]) * z[m][:, None]
        u = G(T['uv']); g = tex[T['r'][t[0]]]; h_, w_ = g.shape[:2]; col = g[((1 - u[:, 1]) * h_).astype(int).clip(0, h_ - 1), (u[:, 0] * w_).astype(int).clip(0, w_ - 1)]; ll = G(L)
        if lm and lm[1][t[0]]: v = G(lm[0]); v = (v * LM - .5).clip(0, LM - 1.001); j = v.astype(int); r = v - j; x, y = j[:, 0], j[:, 1]; a_, b_ = r[:, :1], r[:, 1:]; ll = (lm[2][y, x] * (1 - a_) + lm[2][y, x + 1] * a_) * (1 - b_) + (lm[2][y + 1, x] * (1 - a_) + lm[2][y + 1, x + 1] * a_) * b_      # 大きい面は、画素ごとに明るさの絵を読む（画面と同じく、となりとなめらかにつなぐ）
        col = col * G(T['c']) * ll; Z[y0:y1 + 1, x0:x1 + 1][m] = z[m]; im[y0:y1 + 1, x0:x1 + 1][m] = col
    return Image.fromarray(np.uint8(np.clip(im, 0, 1) ** (1 / 2.2) * 255))
exec(open(os.path.join(HERE, 'make_misenaka_mise.py'), encoding='utf-8').read())      # 2軒の並べ方
exec(open(os.path.join(HERE, 'make_misenaka_yaku.py'), encoding='utf-8').read())      # 光とまとめ
