"""粒 → 画面で動かす絵。Blender は使わない
  python yaku.py ochi  粒の作業場 出力先 [本数=3]     … 本体 ochi_a.webp・ochi_b.webp・ochi_mv.webp、縁 fuchi.webp
  python yaku.py tubo  滝つぼの作業場 出力先 [終わりのコマ=170]   … 着水の跳ね hane.webp、泡 awa.webp・awa_mv.webp
光の色は焼かない。値は 0〜1 の線形。計算の方法：粒を 5mm ほどのマスの湯の濃さにして、見る向きへ重ね、面の深さ・空の光の届き方（平らな広い面がほぼ1になるように0.65で割る）・裏からの光の抜け方を、向きごとに濃さをたどって出す"""
import sys, os, json, numpy as np; from PIL import Image
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import susumi as SU; FPS, V0 = 50, 5.334
LT, WD, NX, NY, ZL, NZ = 7.2, 1.2, 1536, 256, .54, 90; DT = .064; NK = 6; HYO = (-.12, .12); HON = (0, 2, 3); KT = 190.      # くり返しの長さ・幅、画素、厚みの範囲とマス。KT＝湯が1m重なった時の濃さ（1.2cmで約9割さえぎる）
U8 = lambda a: np.uint8(np.clip(a, 0, 1) * 255 + .5)
def webp(p, a, q): Image.fromarray(U8(a)).save(p, quality=q, method=6, exact=True); b = np.asarray(Image.open(p).convert('RGB'), 'f4') / 255; print(p.split('/')[-1], os.path.getsize(p) // 1024, 'KB 圧縮の誤差（平均）', np.abs(b - U8(a) / 255.).mean((0, 1)).round(4).tolist(), flush=True)
def koma(W, i, t):      # i 本目の、落ち始めから t 秒の所に置く粒（崩れの進みと伸ばしは susumi.py）。速さは「計算の中の1秒」あたり
    ts = float(SU.toki(t)); k = min(int(round(ts * FPS)), 16); f = np.load(f'{W}/p{i}_{k:02d}.npz'); x = f['X'].astype('f4') / 65535 * 5 - 2.5; v = f['V'].astype('f4'); x = x + v * np.float32(ts - k / FPS); x[:, 0] *= SU.NOBI; v[:, 0] *= SU.NOBI; return x, v, float(f['vol']) * SU.NOBI
    k = min(int(round(t * FPS)), 16); f = np.load(f'{W}/p{i}_{k:02d}.npz'); x = f['X'].astype('f4') / 65535 * 5 - 2.5; v = f['V'].astype('f4'); return x + v * (t - k / FPS), v, float(f['vol'])
def ito(x, v, t, r, n=26000, na=10):      # 縁から外へ伸びた糸が玉に切れた物（ichimai.py と同じ考え）。返り値＝位置・速さ・半径
    from ichimai_ito import mabara; m = mabara(x); m /= np.percentile(m, 80); e = np.abs(x[:, 1]) / .42; p = (m < .55) * np.where(e > .85, 1., .16); q = r.choice(len(x), n, p=p / p.sum()); w = r.normal(size=(n, 3)) * (1.5, 1, 1) * .22 * r.lognormal(0, .5, (n, 1)); w[:, 1] += np.sign(x[q, 1]) * .36 * np.abs(r.normal(size=n)) * (e[q] > .85); a = max(t - .03, 0) * r.uniform(.1, .7, n); f = (np.arange(na) + r.random((n, na))) / na
    o = (w * a[:, None])[:, None] * f[..., None] + r.normal(size=(n, na, 3)) * .0012; z = .0019 * r.lognormal(0, .45, (n, na)) * (1.15 - .5 * f); g = r.random((n, na)) < 1 - .45 * f; q = np.repeat(q, na).reshape(n, na); return (x[q] + o)[g].astype('f4'), (v[q] + w[:, None])[g].astype('f4'), z[g]
def tsunagu(W, t, n, r):      # n 本を流れの向きに輪につなぐ。境目は、幅の向きにうねる線で切る（全部の時刻で同じ線）
    q = np.random.default_rng(9); st = LT / n; Y = np.linspace(-.8, .8, 65); C = np.stack([(lambda a: a / a.std() * .035)(gf(q.normal(size=65), 2)) for _ in range(n)])
    for i in range(n):
        x, v, vol = koma(W, HON[i], t); c = lambda j: np.interp(x[:, 1], Y, C[j % n]); g = (x[:, 0] > -st / 2 + c(i)) & (x[:, 0] <= st / 2 + c(i + 1)); x, v = x[g], v[g]; o = np.array([i * st + st / 2, 0, 0], 'f4'); a, b, z = ito(x, v, t, r); yield np.concatenate([x, a]) + o, np.concatenate([v, b]), np.concatenate([np.full(len(x), vol, 'f4'), (4.19 * z**3).astype('f4')])      # 1本ずつ渡す（全部を一度に持つとメモリが足りない）
def koshi(X, W, dx, n, lo, wrap=True):      # 粒 → マスの湯の割合（3方向とも、隣と分け合う）
    D = np.zeros(int(np.prod(n)), 'f4'); W = np.broadcast_to(np.float32(W), len(X))
    for s in range(0, len(X), 1500000):
        q = ((X[s:s + 1500000] - lo) / dx - .5).astype('f4'); i = np.floor(q).astype('i4'); f = q - i; w0 = W[s:s + 1500000]
        for c in range(8):
            b = [(c >> a) & 1 for a in range(3)]; j = [i[:, a] + b[a] for a in range(3)]; w = w0 * np.prod([f[:, a] if b[a] else 1 - f[:, a] for a in range(3)], 0)
            if wrap: j[0] = j[0] % n[0]
            g = np.logical_and.reduce([(j[a] >= 0) & (j[a] < n[a]) for a in range(3)]); np.add.at(D, ((j[0][g].astype('i8') * n[1] + j[1][g]) * n[2] + j[2][g]), w[g])
    return D.reshape(n) / float(np.prod(dx))
def hikari(D, dx, muki, k, wv, wrap):      # 向き muki（z が正＝表から、負＝裏から）から来る光が、見えている所（重み wv）へ届く割合
    n = D.shape; z = D.shape[2]; sg = 1 if muki[2] > 0 else -1; sh = (muki[0] / abs(muki[2]) * dx[2] / dx[0], muki[1] / abs(muki[2]) * dx[2] / dx[1]); ln = dx[2] / abs(muki[2]) * k; T = np.zeros(n[:2], 'f4'); o = np.zeros(n[:2], 'f4'); I, J = np.meshgrid(np.arange(n[0], dtype='f4'), np.arange(n[1], dtype='f4'), indexing='ij'); pad = 0
    for a in (range(z - 1, -1, -1) if sg > 0 else range(z)): o += wv[..., a] * np.exp(-T - .5 * D[..., a] * ln); T = mc(T + D[..., a] * ln, (I + sh[0], J + sh[1]), order=1, mode='grid-wrap' if wrap else 'constant')
    return o
def men(D, dx, wrap=True, k=KT):      # 濃さのマス（行＝流れ、列＝横、奥＝厚みで大きいほど表）→ 濃さ・空の光・裏の光・高さ・傾き
    T = np.cumsum(D[..., ::-1] * dx[2] * k, 2)[..., ::-1]; al = 1 - np.exp(-T[..., 0]); wv = np.exp(-(T - D * dx[2] * k)) * (1 - np.exp(-D * dx[2] * k)); wv /= wv.sum(2, keepdims=True) + 1e-5; r = np.random.default_rng(0)
    def mu(n, lo): c = np.sqrt(lo**2 + (1 - lo**2) * (np.arange(n) + .5) / n); p = np.arange(n) * 2.39996; s = np.sqrt(1 - c * c); return np.stack([s * np.cos(p), s * np.sin(p), c], 1)      # 余弦の重みで、かたよりなく散らした向き
    G = sum(hikari(D, dx, m, k * .8, wv, wrap) for m in mu(22, .28)) / 22 / .65; B = sum(hikari(D, dx, m * (1, 1, -1), k * .13, wv, wrap) for m in mu(10, .5)) / 10
    zc = (np.arange(D.shape[2]) + .5) * dx[2]; H = (wv * zc).sum(2); m = ('wrap', 'nearest') if wrap else 'nearest'; w = np.clip(al, 0, 1) + 1e-3; ev = al > .02; H = np.where(ev, H, 0); far = gf(H * w * ev, 5, mode=m) / (gf(w * ev, 5, mode=m) + 1e-6); Hs = gf(H * w * ev + far * .02, .7, mode=m) / (gf(w * ev + .02, .7, mode=m) + 1e-6)
    d0 = (np.roll(Hs, -1, 0) - np.roll(Hs, 1, 0)) / (2 * dx[0]) if wrap else np.gradient(Hs, dx[0], axis=0); d1 = np.gradient(Hs, dx[1], axis=1); l = np.sqrt(1 + d0**2 + d1**2); return al, G, B, Hs, -d1 / l, -d0 / l, wv
def soto(a, al, s=3):      # 湯の無い所の値を、近くの湯の値で埋める（縮めた絵で縁が黒ずまないように）
    w = al[..., None].astype('f8'); av = (a * w).sum((0, 1)) / w.sum((0, 1)); f = (gf(a * w, (s, s, 0)) + av * 1e-2) / (gf(w, (s, s, 0)) + 1e-2); f = f if s > 3 else gf(f, (4, 4, 0))      # 遠い所は全体の平均へなだらかに（境目があると、圧縮で濃さの絵へにじんで薄い線になる）
    k = np.clip(al * 8, 0, 1)[..., None]; return a * k + f * (1 - k)
def ochi(W, out, n=3):
    from multiprocessing import Pool; os.makedirs(out, exist_ok=True); A = np.zeros((NX, NK * NY, 3)); Bb = np.zeros_like(A); MV = np.zeros((240, 240, 3)) + .5; mvs = []
    with Pool(3) as P: R = P.starmap(dan, [(W, k, n, out) for k in (0, 5, 1, 4, 3, 2)], chunksize=1)
    for k, a, b, m in R: A[:, k * NY:(k + 1) * NY] = a; Bb[:, k * NY:(k + 1) * NY] = b; mvs.append((k, m))
    km = float(np.percentile(np.abs([m for _, m in mvs]), 99.8)); [MV.__setitem__((slice(None), slice(k * 40, k * 40 + 40), slice(0, 2)), np.dstack(m) / km * .5 + .5) for k, m in mvs]
    webp(out + '/ochi_a.webp', A, 80); webp(out + '/ochi_b.webp', Bb, 80); webp(out + '/ochi_mv.webp', MV, 92); kaku(out, ochi=dict(nk=NK, dt=DT, w=WD, len=LT, hy=HYO, kmv=round(km, 5), v0=V0), fuchi=dict(n=4, w=.4, uchi=.12, len=3.2))
def dan(W, k, n, out):      # 1段（1つの時刻）
    t = k * DT; dx = np.array([LT / NX, WD / NY, ZL / NZ]); lo = np.array([0, -WD / 2, -ZL / 2]); D = np.zeros((NX, NY, NZ), 'f4'); q3 = np.zeros((3, 9600)); FX = []; N = 0; dts = float(SU.toki(t + DT) - SU.toki(t))
    for X, V, vol in tsunagu(W, t, n, np.random.default_rng(20)):
        D += koshi(X, vol, dx, np.array([NX, NY, NZ]), lo); i = (np.floor(X[:, 0] / LT * 240) % 240).astype(int); j = np.floor((X[:, 1] / WD + .5) * 40).astype(int); g = (j >= 0) & (j < 40); q = i[g] * 40 + j[g]; w = vol[g]; q3 += [np.bincount(q, w, 9600), np.bincount(q, w * V[g, 1], 9600), np.bincount(q, w * V[g, 0], 9600)]; N += len(X)
        if k == 4: g = np.abs(X[:, 1]) > .18; FX.append((X[g], vol[g]))
    D = gf(D, (.6, .6, .6), mode=('wrap', 'nearest', 'nearest')); al, G, B, H, sy, sx, wv = men(D, dx); H = H - ZL / 2; e = np.clip((np.minimum(np.arange(NY), NY - 1 - np.arange(NY)) - 11.5) / 8, 0, 1); al = al * e; al = np.where(al < .03, 0, al)      # 左右の端の12画素は湯なし
    f_ = lambda a: gf(a.reshape(240, 40), 1, mode=('wrap', 'nearest')); c = f_(q3[0]) + 1e-9; m = [f_(q3[a]) / c * dts * np.clip(c / np.percentile(c, 60) * 20, 0, 1) for a in (1, 2)]
    print(f'{t:.3f}秒 粒 {N} 濃さ {al[:, 90:166].mean():.2f} 空の光 {np.average(G, weights=al):.2f}（1〜99% {np.percentile(G[al > .5], [1, 99]).round(2)}）裏の光 {np.average(B, weights=al):.2f} 高さの幅 {H[al > .5].std()*100:.1f}cm', flush=True)
    if k == 4: fuchi(*map(np.concatenate, zip(*FX)), out)
    return k, np.dstack([al, soto(np.dstack([G, B]), al)]), soto(np.dstack([sy * .5 + .5, sx * .5 + .5, (H - HYO[0]) / (HYO[1] - HYO[0])]), al), m
def kaku(out, **k): p = out + '/ochi.json'; J = json.load(open(p)) if os.path.exists(p) else {}; o = k.pop('ochi', None); J.update(o or {}); J.update(k); json.dump(J, open(p, 'w'))
def fuchi(X, vol, out):      # 縁：左右2つの縁 × 流れの前半・後半 の4種類。0.256秒の時の形。横0＝本体の内側へ0.12m
    L = 3.2; n = np.array([1024, 128, 90]); dx = np.array([L / 1024, .4 / 128, .45 / 90]); O = np.zeros((1024, 512, 3))
    for c in range(4):
        s = (1, -1)[c % 2]; y = X[:, 1] * s; x0 = (c // 2) * 3.6; ov = .3; h = np.linspace(0, 1, 1); x = X[:, 0] - x0; sel = (y > .20) & (x > -.02) & (x < L + ov); x, y, z, w = x[sel], y[sel], X[sel, 2], vol[sel]; ye = .435; y = y - (ye - .12); r = np.random.default_rng(c)
        t = np.clip(x / ov, 0, 1); t2 = np.clip((x - L) / ov, 0, 1); cut = .5 + .35 * np.sin(y * 31 + c); keep = np.where(x < ov, t > cut, np.where(x >= L, t2 <= cut, True)); x, y, z, w = x[keep] % L, y[keep], z[keep], w[keep]      # 終わりの0.3mを初めに重ね、うねる線で切ってつなぐ
        D = koshi(np.stack([x, y, z], 1), w, dx, n, np.array([0, 0, -.225])); D = gf(D, (.35, .35, .5), mode=('wrap', 'nearest', 'nearest')); al, G, B, *_ = men(D, dx, k=KT * 1.6); al = al * np.clip(np.arange(128) / 26, 0, 1) * np.clip((127 - np.arange(128)) / 6, 0, 1); al = np.where(al < .03, 0, al); O[:, c * 128:c * 128 + 128] = np.dstack([al, soto(np.dstack([G, B]), al)])
    webp(out + '/fuchi.webp', O, 82)
if __name__ == '__main__':
    c, q = (sys.argv[1] if len(sys.argv) > 1 else ''), sys.argv[2:]
    if c == 'ochi': ochi(q[0], q[1], int(q[2]) if len(q) > 2 else 3)
    elif c == 'tubo': from yaku_tubo import tubo; tubo(q[0], q[1], int(q[2]) if len(q) > 2 else 170)
    else: print(__doc__)
