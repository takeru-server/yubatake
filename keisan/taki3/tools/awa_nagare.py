"""滝つぼの計算（keisan_tubo.py）の粒 → コマごとの湯面の高さ・動き・泡の粒：python awa_nagare.py 作業場 [初めのコマ=1] [終わり=150]
泡は、湯が当たって空気を巻き込んだ所（計算の BUBBLE・FOAM の粒が多い所）で生まれ、湯面の動きに流されて、数秒で消える。広がる所に黒いすき間、集まる所に筋ができる"""
import sys, os, glob, numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, median_filter as mf, distance_transform_edt as edt
A0, A1, B0, B1, Y0, Y1 = -1.10, 4.05, -1.25, 2.85, -.60, .90; LO, SP = np.array([A0, B0, Y0]) - .1, 5.4; C = .025; NA, NB = round((A1 - A0) / C), round((B1 - B0) / C); FPS = 24
yomu = lambda f, k: f[k] / 65535 * SP + LO
def mizu(f):      # 落ちてくる湯と、飛んでいる粒を除いた湯面：各マスで上から数えて0.8マス分たまった高さ。粒の無い所（岩）は隣で埋める
    x, v = yomu(f, 'FLIP'), f['FLIP_v'].astype('f4'); jet = (x[:, 0] < .20) & (x[:, 2] > -1.27 * (x[:, 0] - .10)) & (v[:, 2] < -2) ; x, v = x[~jet], v[~jet]; i = np.floor((x[:, 0] - A0) / C).astype(int); j = np.floor((x[:, 1] - B0) / C).astype(int); o = (i >= 0) & (i < NA) & (j >= 0) & (j < NB); x, v, q = x[o], v[o], (i * NB + j)[o]
    s = np.lexsort((-x[:, 2], q)); q, x, v = q[s], x[s], v[s]; st = np.r_[0, np.flatnonzero(np.diff(q)) + 1]; n = np.diff(np.r_[st, len(q)]); rk = np.arange(len(q)) - np.repeat(st, n); H = np.full(NA * NB, np.nan); g = rk == np.minimum(5, np.repeat(n, n) - 1); H[q[g]] = x[g, 2]; g = rk < 10; w = np.bincount(q[g], minlength=NA * NB) + 1e-6; V = [np.bincount(q[g], v[g, a], NA * NB) / w for a in (0, 1)]
    H = H.reshape(NA, NB); bad = np.isnan(H); ix = edt(bad, return_distances=False, return_indices=True); H = H[tuple(ix)]; V = [a.reshape(NA, NB)[tuple(ix)] for a in V]; return gf(mf(H, 3), .6), gf(V[0], .8), gf(V[1], .8)
def tubu(f, k): x = yomu(f, k) if k in f.files else np.zeros((0, 3)); return x
def heikin(a, b):      # 平均の流れ（推定）：着水点から外へ広がりながら遅くなる。計算の箱では湯が底を回って戻り、湯面が逆向き（約 -0.4m/秒）になったので、平均だけを写真（泡が外へ流れる）に合わせて置き換える
    c = np.clip(a, 0, None); h = .50 + .30 * c; g = np.exp(-(b / h)**2 / 2); u = (.42 + 1.15 * np.exp(-c / 1.1)) * (.25 + .75 * g) * np.clip((a + .35) / .5, 0, 1); return u, u * np.clip(b / (.9 + c), -.8, .8) * .75 + .10 * np.sign(b) * np.clip(np.abs(b) * 2, 0, 1) * np.exp(-c)
if __name__ == '__main__':
    W = sys.argv[1]; f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 1; f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 150; r = np.random.default_rng(1); P = np.zeros((0, 2)); L = np.zeros(0); SUB = 4
    yr = lambda a, p: mc(a, ((p[:, 0] - A0) / C - .5, (p[:, 1] - B0) / C - .5), order=1, mode='nearest')
    ks = range(max(f0, 40), f1 + 1); Um = Vm = 0
    for k in range(f0, f1 + 1): os.path.exists(f'{W}/n{k:04d}.npz') or np.savez(f'{W}/n{k:04d}.npz', q=np.stack(mizu(np.load(f'{W}/t{k:04d}.npz'))).astype('f2'))
    Um, Vm = [gf(np.mean([np.load(f'{W}/n{k:04d}.npz')['q'][c].astype('f4') for k in ks], 0), 3) for c in (1, 2)]; g_ = np.meshgrid(A0 + (np.arange(NA) + .5) * C, B0 + (np.arange(NB) + .5) * C, indexing='ij'); Ud, Vd = heikin(*g_); KY = 1 + .8 * np.clip((g_[0] - .8) / 1.5, 0, 1)
    for k in range(f0, f1 + 1):
        f = np.load(f'{W}/t{k:04d}.npz'); H, U, V = np.load(f'{W}/n{k:04d}.npz')['q'].astype('f4'); lim = lambda a: np.clip(a, -1.3, 1.3); U, V = lim((U - Um) * KY) + Ud, lim((V - Vm) * KY) + Vd; S = np.concatenate([tubu(f, 'BUBBLE'), tubu(f, 'FOAM')]); S = S[(S[:, 0] < 1.25) & (S[:, 0] > -.55) & (np.abs(S[:, 1]) < 1.0)]; n = min(len(S), 9000)      # 生まれるのは着水のまわりだけ
        if n: q = S[r.choice(len(S), n, replace=False), :2]; P = np.concatenate([P, q + r.normal(size=(n, 2)) * .012]); L = np.concatenate([L, r.exponential(1.8, n) + .15])
        for _ in range(SUB):
            t = np.pi * 2 / .16 * P; ph = k * .35; wx = np.sin(t[:, 1] + ph) * np.cos(t[:, 0] * .7 + 1.3 * ph); wy = np.sin(t[:, 0] + 1.7 * ph) * np.cos(t[:, 1] * .8 - ph)      # 計算のマスより細かい渦（推定）
            u, v = yr(U, P), yr(V, P); s = .16 * np.minimum(np.hypot(u, v), 1.2); P = P + np.stack([u + s * wx, v + s * wy], 1) / FPS / SUB + r.normal(size=P.shape) * .0035
        L -= 1 / FPS; g = (L > 0) & (P[:, 0] > A0) & (P[:, 0] < A1) & (P[:, 1] > B0) & (P[:, 1] < B1); P, L = P[g], L[g]; np.savez(f'{W}/m{k:04d}.npz', H=H.astype('f2'), U=U.astype('f2'), V=V.astype('f2'), P=P.astype('f4'), L=L.astype('f4'))
        if k % 20 == 0: print(k, len(P), '高さ', H.min().round(2), H.max().round(2), '速さ', np.hypot(U, V).max().round(1), flush=True)
