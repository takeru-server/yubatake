"""滝つぼ：着水の跳ね hane.webp（真横から。右＝湯の流れる向き、下の端＝湯面）と、泡 awa.webp・awa_mv.webp（真上から。横＝流れの向き、縦＝下へ行くほど西（世界の -x））"""
import numpy as np, awa_nagare as AW; from yaku import webp, kaku, gf
FR, OV, N = 64, 14, 8; HB = (-.60, 1.00, 0., .90); AB = (-1.10, 3.70, -1.25, 2.50); HY = (-.12, .24)
sm = lambda x: np.clip(x, 0, 1)**2 * (3 - 2 * np.clip(x, 0, 1))
def tubo(W, out, F1=170):
    import os; os.makedirs(out, exist_ok=True)
    F0 = F1 - FR - OV + 1; r = np.random.default_rng(6); T = lambda k: np.load(f'{W}/t{k:04d}.npz'); M = lambda k: np.load(f'{W}/m{k:04d}.npz')
    def mazeru(i, f):      # くり返しのつなぎ：初めの14コマは、続きのコマから少しずつ入れ替える。f(コマ, 使う割合) を足す
        if i >= OV: return f(F0 + i, 1.)
        t = float(sm((i + .5) / OV)); return f(F0 + i, t) + f(F0 + FR + i, 1 - t)
    # 跳ね
    w, h = 128, 96; px, py = (HB[1] - HB[0]) / w, (HB[3] - HB[2]) / h; A = np.zeros((N * h, N * w, 3)); SS = 3
    def tsubu(k, p):
        f = T(k); x, v = AW.yomu(f, 'SPRAY'), f['SPRAY_v'].astype('f4'); g = (np.abs(x[:, 1]) < .95) & (np.abs(v).max(1) < 9) & (r.random(len(x)) < p) & ~((x[:, 0] < .35) & (v[:, 2] < -1.8) & (x[:, 2] > .02)); x, v = x[g], v[g]; n = 6; x, v = np.repeat(x, n, 0), np.repeat(v, n, 0); u = r.normal(size=x.shape) * .40 * r.lognormal(0, .4, (len(x), 1)); x = x + u * r.random((len(x), 1)) * .14; v = v + u; a = np.minimum(3.14 * (.0024 * r.lognormal(0, .45, len(x)))**2 / (px * py), 1.2)
        y, q = AW.yomu(f, 'FLIP'), f['FLIP_v'].astype('f4'); jet = (y[:, 0] < .35) & (q[:, 2] < -1.8); g = ~jet & (y[:, 2] > .09) & (np.abs(y[:, 1]) < .95) & (y[:, 0] < 1.2) & (r.random(len(y)) < p); y, q = y[g], q[g]; X = np.r_[x, y]; V = np.r_[v, q]; a = np.r_[a, np.full(len(y), 3.14 * .006**2 / (px * py))]; D = np.zeros((h * SS, w * SS))
        for s in (np.arange(6) + .5) / 6: z = X + V * (s - .5) / 60; i = ((HB[3] - z[:, 2]) / py * SS).astype(int); j = ((z[:, 0] - HB[0]) / px * SS).astype(int); g = (i >= 0) & (i < h * SS) & (j >= 0) & (j < w * SS); D += np.bincount(i[g] * w * SS + j[g], a[g] * SS * SS / 6, D.size).reshape(D.shape)
        return D
    for i in range(FR):
        D = gf(mazeru(i, tsubu), .3); D = D * .15; al = (1 - np.exp(-D)); al = al.reshape(h, SS, w, SS).mean((1, 3)); D = D.reshape(h, SS, w, SS).mean((1, 3)); up = np.exp(-gf(np.cumsum(D, 0), (1, 2)) * .10) * .7 + .3 * np.exp(-gf(D, 2) * .5); ura = np.exp(-D * .8)
        jj, ii = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h; al = al * (sm(jj / .12) * sm((1 - jj) / .12))[None] * sm(ii / .12)[:, None] * sm((1 - ii) / .10)[:, None]; al = np.where(al < .03, 0, al); a, b = divmod(i, N); A[a * h:a * h + h, b * w:b * w + w] = np.dstack([al, up, ura])
    webp(out + '/hane.webp', A, 88)
    # 泡
    p = 192; O = np.zeros((N * p, N * p, 3)); MV = np.zeros((N * 48, N * 48, 3)) + .5; ea = AB[0] + (np.arange(p) + .5) / p * (AB[1] - AB[0]); eb = AB[2] + (np.arange(p) + .5) / p * (AB[3] - AB[2]); g = np.meshgrid(eb, ea, indexing='ij'); q = lambda a, G=g: AW.mc(a.astype('f4'), ((G[1] - AW.A0) / AW.C - .5, (G[0] - AW.B0) / AW.C - .5), order=1, mode='nearest')
    fu = (sm((ea + 1.10) / .25) * sm((AB[1] - ea) / .8))[None] * (sm((eb + 1.04) / .20) * sm((AB[3] - eb) / .6))[:, None]; ms = []; hs = []; cell = np.array([(AB[1] - AB[0]) / p, (AB[3] - AB[2]) / p])
    def fd(k, w_): P, L = (M(k)[a] for a in 'PL'); s = r.random(len(P)) < w_; return np.histogram2d(P[s, 1], P[s, 0], bins=(p * 2, p * 2), range=(AB[2:], AB[:2]), weights=np.minimum(L[s] * 1.6, 1))[0]
    def chaku(k, w_):      # 着水のそばの泡：計算の泡の粒をそのまま重ねる（流す粒だけだと、生まれた所が薄い）
        f = T(k); x = np.concatenate([AW.tubu(f, q_) for q_ in ('BUBBLE', 'FOAM', 'SPRAY')]); g_ = (x[:, 0] > -.45) & (x[:, 0] < 1.) & (np.abs(x[:, 1]) < .85) & (r.random(len(x)) < w_); x = x[g_]; e_ = np.exp(-((x[:, 0] - .15) / .45)**2); return np.histogram2d(x[:, 1], x[:, 0], bins=(p * 2, p * 2), range=(AB[2:], AB[:2]), weights=e_)[0]
    med = np.median([np.median(q(M(k)['H'])[:, 60:]) for k in range(F0, F1 + 1, 6)]); E = np.meshgrid((np.arange(48) + .5) / 48 * (AB[3] - AB[2]) + AB[2], (np.arange(48) + .5) / 48 * (AB[1] - AB[0]) + AB[0], indexing='ij')
    for i in range(FR):
        H = mazeru(i, lambda k, w_: np.clip(q(gf(M(k)['H'].astype('f4'), .8)) - med, -.05, .22) * w_) * fu; D = mazeru(i, fd); D = gf(D, .8) * .6 + gf(D, 2.2) * .4 + gf(mazeru(i, chaku), 1.) * 1.2; F = 1 - np.exp(-D * .55); F = F.reshape(p, 2, p, 2).mean((1, 3)) * fu; H = H + .02 * F
        oc = 0      # 陰：まわり16方向の、いちばん高く見える角度から、空の見える割合
        for t in range(16):
            c, s = np.cos(t * np.pi / 8), np.sin(t * np.pi / 8); mx = 0
            for l in (.03, .06, .10, .16, .25): mx = np.maximum(mx, (AW.mc(H, np.broadcast_arrays(np.arange(p)[:, None] + s * l / cell[1], np.arange(p)[None] + c * l / cell[0]), order=1, mode='nearest') - H) / l)
            oc = oc + 1 / (1 + mx * mx) / 16
        a, b = divmod(i, N); S = np.s_[a * p:a * p + p, b * p:b * p + p]; O[S] = np.dstack([(H - HY[0]) / (HY[1] - HY[0]), F, 1 - (1 - np.clip(oc**1.5, 0, 1)) * fu]); hs.append((H, F))
        ms.append(np.stack([mazeru(i, lambda k, w_: q(gf(M(k)[c].astype('f4'), 1.2), E) * w_) / AW.FPS for c in 'UV']))
    ms = np.array(ms); km = float(np.percentile(np.abs(ms), 99.7))
    for i in range(FR): a, b = divmod(i, N); MV[a * 48:a * 48 + 48, b * 48:b * 48 + 48, :2] = ms[i].transpose(1, 2, 0) / km * .5 + .5
    webp(out + '/awa.webp', O, 78); webp(out + '/awa_mv.webp', MV, 90); d = [np.abs(hs[i][1] - hs[(i + 1) % FR][1]).mean() for i in range(FR)]; print(f'泡の平均 {np.mean([f.mean() for _, f in hs]):.2f} 高さ {min(a.min() for a, _ in hs):.2f}〜{max(a.max() for a, _ in hs):.2f}m 継ぎ目の変わり方÷ふだん {d[-1] / np.mean(d[OV:-1]):.2f}（つなぎの間 {np.mean(d[:OV]) / np.mean(d[OV:-1]):.2f}）')
    kaku(out, hane=dict(n=N, fr=FR, fps=AW.FPS, box=HB), awa=dict(n=N, fr=FR, fps=AW.FPS, box=AB, hy=HY, kmv=round(km, 5)))
