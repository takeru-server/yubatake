"""落ちる湯を細かいマスで計算し、湯の粒を全部のコマで残す：python keisan_ochi.py 作業場 番号 [マス(m)=.0065]
計算の中身は keisan/ochi/tools/make_taki_ochi.py（湯といっしょに落ちる目線）を借り、マス・乱れの細かさ・残し方だけを変える"""
import sys, os, math, importlib.util, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('ochi', H + '/../../ochi/tools/make_taki_ochi.py'); O = importlib.util.module_from_spec(sp); sp.loader.exec_module(O)
W, seed = sys.argv[1], int(sys.argv[2]); h = float(sys.argv[3]) if len(sys.argv) > 3 else .0065; L = float(sys.argv[4]) if len(sys.argv) > 4 else 3.04
UR = eval(sys.argv[5]) if len(sys.argv) > 5 else (.17, .12, .13)
O.URMS = UR; O.STEP, O.NK, O.FRAMES = 1, 17, 18; O.LEN = L; O.LX = L + .30; O.SETTEI['fin'] = (h, 1); os.makedirs(W, exist_ok=True)
def midare(seed):      # 乱れ：大（約5cm）・中（約3cm）・小（約2cm）の3つを足し（細かいほうを強く）、流れの向きへ伸ばす。幅の端は横の動きを弱める（強いと大きな舌になる）
    from scipy.ndimage import gaussian_filter as gf
    r = np.random.default_rng(300 + seed); d = .02; n = (math.ceil(O.LEN / d), round(2 * O.HW / d), 3); U = np.zeros(n + (3,))
    for q in range(3):
        for s, w in ((1.35, .35), (.75, .65), (.42, .75)): a = gf(r.standard_normal((n[0], n[1], 9)), (s * 1.8, s, s))[:, :, 1:9:3]; U[..., q] += w * a / a.std()
        U[..., q] *= O.URMS[q]
    e = np.abs(np.linspace(-1, 1, n[1])); return U * np.stack([1 + 0 * e, 1 - .35 * e**6, 1 + 0 * e], -1)[None, :, None], n, (O.LEN / n[0], 2 * O.HW / n[1], O.TH / n[2])
def hozon(W, seed, k, X, V, vol): np.savez(f'{W}/p{seed}_{k:02d}.npz', X=np.uint16(np.clip((X + 2.5) / 5 * 65535, 0, 65535).round()), V=V.astype('f2'), vol=vol); print('残した', k, len(X), flush=True)      # 位置＝値/65535*5-2.5
O.midare, O.hozon = midare, hozon; O.ko('fin', seed, W); print('できた', flush=True); os._exit(0)
