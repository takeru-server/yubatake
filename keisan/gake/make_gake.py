# 滝の崖の絵（assets/v105/gake.webp・gake_n.webp）を、CC0写真 1129-10・13・15（撮影 Aspere）から作る
# 使い方：prototype02 で python tools/v105/make_gake.py 作業フォルダ [--soto]
# 考え方：細かい切れ端を縫わず、写真の岩の大きな塊を、3Dの同じ場所の塊へそのまま貼る（くり返しもつなぎ目も出ない）。境は滝の溝と塊の角に置く
# katachi_pos.bin＝崖の点の世界の位置（画面から書き出した物）
import sys, numpy as np, cv2
from PIL import Image
OUT = sys.argv[1]; SOTO = '--soto' in sys.argv; W, H, VM = 1536, 512, .56
P = np.fromfile('tools/v105/katachi_pos.bin', 'f4').reshape(241, 401, 3)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); bl = lambda a, q: cv2.GaussianBlur(a, (0, 0), q)
LUM = np.array([.2126, .7152, .0722], np.float32); lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype(np.float32); srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - .055)
def men(f, x0, y0, x1, y1):   # 湯気の白さを引き、大きな日なたと日陰をならし、明暗の幅をそろえる
    m = 200; a = np.asarray(Image.open('../data/commons_cc0/1129-%s.jpg' % f).convert('RGB'), np.float32) / 255; h, w = a.shape[:2]; X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(w, x1 + m), min(h, y1 + m); a = lin(a[Y0:Y1, X0:X1])
    k = cv2.erode(a, np.ones((45, 45))); a = np.clip(a - bl(k, 60) * .80, .0015, None)
    l = np.log(a @ LUM); d = l - bl(l, 170); s = np.sqrt(bl(d * d, 200)); d2 = d / s * .62   # .62＝明暗の幅（対数）。塊の大きさの明暗は残す
    r = a / (a @ LUM)[..., None]; r = np.stack([cv2.bilateralFilter(np.ascontiguousarray(r[..., c]), 9, .5, 4) for c in range(3)], -1); r = r / bl(r, 400) ** .35; r = r / (r @ LUM)[..., None]
    c = slice(y0 - Y0, y1 - Y0), slice(x0 - X0, x1 - X0); return r[c], d2[c]
# 塊：[左の列, 右の列, 写真, 切り出し x0,y0,x1,y1]。列は崖の格子の番号（0〜400）
KT = [[-6, 92, '10', 0, 1010, 560, 1640], [92, 174, '13', 1420, 1330, 2070, 2000], [174, 222, '10', 1120, 930, 2060, 1960], [222, 273, '15', 1545, 1130, 2180, 1990], [273, 330, '10', 2400, 900, 2900, 1780], [330, 401, '15', 2800, 1180, 3260, 2200]]
XR = {-6: (-5.9, -3.0), 92: (-3.45, -.12)}   # 正面を向く塊は、横の位置も世界の x に合わせる（正面から見て写真と同じ形に見える）
j = np.linspace(0, 240 * VM, H)[::-1]; i = np.linspace(0, 400, W); I, J = np.meshgrid(i.astype('f4'), j.astype('f4')); Q = cv2.remap(P, I, J, cv2.INTER_LINEAR); x, y, z = Q[..., 0], Q[..., 1], Q[..., 2]
B = np.stack([cv2.GaussianBlur(P[..., c], (0, 0), 3) for c in range(3)], -1); dv = np.linalg.norm(np.diff(B, axis=0, prepend=B[:1]), axis=-1); T0 = np.cumsum(dv, 0); s0 = np.array([T0[np.where(B[:, c, 1] > .45)[0][0], c] for c in range(401)]); s0 = np.convolve(np.pad(s0, 8, 'edge'), np.ones(17) / 17, 'valid'); T = T0 - s0; top = np.array([T[np.where(B[:, c, 1] > min(3.75, B[:, c, 1].max() - .02))[0][0], c] for c in range(401)]); top = np.convolve(np.pad(top, 8, 'edge'), np.ones(17) / 17, 'valid'); V = cv2.remap((T / top).astype('f4'), I, J, cv2.INTER_LINEAR); yb = bl(y, 11); V = bl(V, 11); V = V + (.9 * ss(3.35, 2.5, yb)) * ((yb - .45) / 3.3 - V)   # 0＝水ぎわ 1＝縁。面に沿った長さで測るので伸びない
du = np.linalg.norm(np.diff(B[25:80], axis=1, prepend=B[25:80, :1]), axis=-1).mean(0); du = np.maximum(du, .01); U = np.cumsum(du); Ut = np.interp(I, np.arange(401), U)
rng = np.random.default_rng(5); no = cv2.resize(rng.standard_normal((40, 120)).astype('f4'), (W, H), interpolation=cv2.INTER_CUBIC) * .10
C = np.zeros((H, W, 3), np.float32); D = np.zeros((H, W), np.float32); S = np.zeros((H, W), np.float32)
IX = lambda c: int(c / 400 * (W - 1)); Qs = np.stack([bl(Q[..., c], 14) for c in range(3)], -1); AC = bl(np.cumsum(np.linalg.norm(np.gradient(Qs, axis=1), axis=-1), 1).astype('f4'), 8)   # 角を回りこむ塊は、段ごとの面に沿った長さで貼る（横の面で縞に伸びない）
for a, b, f, x0, y0, x1, y1 in KT:
    r, d = men(f, x0, y0, x1, y1); ua, ub = np.interp([a, b], np.arange(401), U); fu, fv = (Ut - ua) / (ub - ua), 1 - V; xx = XR.get(a); fu = (AC - AC[:, [IX(a)]]) / (AC[:, [IX(b)]] - AC[:, [IX(a)]]) if a == 174 else fu;fu = fu if xx is None else fu + .9 * (np.clip((bl(x, 11) - xx[0]) / (xx[1] - xx[0]), -.1, 1.1) - fu); mx = (np.clip(fu, -.15, 1.15) * (x1 - x0 - 1)).astype('f4'); my = (fv * (y1 - y0 - 1)).astype('f4')
    q = max(1, (x1 - x0) / ((b - a) / 401 * W)) * .32; rm = lambda A: cv2.remap(cv2.GaussianBlur(A, (0, 0), q), mx, my, cv2.INTER_AREA if 0 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    e = .16; w = ss(-e, e, Ut - ua + no) * ss(-e, e, ub - Ut + no) + 1e-6; C += rm(r) * w[..., None]; D += rm(d) * w; S += w; print(f, a, b, '横 %.0f px/m' % ((x1 - x0) / (ub - ua)), '縦 %.0f px/m' % ((y1 - y0) / top[max(0, a):b].mean()))
C /= S[..., None]; D /= S
s_ = np.sqrt(bl(D * D, 40)); D = D / s_ * .60; D = np.where(D > .55, .55 + (D - .55) * .35, D); k = cv2.morphologyEx(D, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) - D; ware = ss(.45, 1.5, k - .1)   # 割れ目：まわりより細く暗い所
L = np.exp(D * 1.12) * (1 - .80 * ware); L = L / (1 + L * .16)
C = C * np.array([1.10, 1.0, .82], np.float32); C /= (C @ LUM)[..., None]; g = C @ LUM; C[..., 2] = np.minimum(C[..., 2], .92); C[..., 0] = np.minimum(C[..., 0], 1.45); C = 1 + (C - 1) * .95; k_ = np.clip((C[..., 1] - C[..., 0]) * 2.2, 0, 1) * ss(-.4, .5, D) * .55; C = C * (1 - k_[..., None]) + k_[..., None] * np.array([1.12, .99, .74])   # 明るい面の緑は岩の色へ寄せる
yo = ss(1.7, .6, y); mo = np.clip(ware * .55 + ss(.2, -.9, D) * .30, 0, 1) * (.35 + .65 * yo); C = C * (1 - mo[..., None]) + mo[..., None] * np.array([.80, 1.12, .62])   # 藻は割れ目と下のほうに絞る
A = np.clip(C, 0.05, None) * L[..., None]
old = lin(np.asarray(Image.open('assets/cliff/col.jpg').convert('RGB').resize((W, 1024), Image.BOX), np.float32) / 255); jo = ((1 - np.linspace(0, VM, H)[::-1]) * 1023).astype(int); old = old[jo]; M = (y > .5) & (y < 3.3); m0 = old[M].mean(0); A *= (m0 @ LUM) / (A[M] @ LUM).mean(); print('前の平均色', m0, '今', A[M].mean(0))
fl = ss(4.0, 3.86, y)[..., None]; me = A[M].mean(0); A = me + (A - me) * fl
# 凹凸：暗い所を深いとみなす（推定）。大きさの違う3つを足す
h = (bl(D, .8) * .016 + bl(D, 4) * .026 + bl(D, 12) * .022) * fl[..., 0] - ware * .02 * fl[..., 0]
xu = np.linalg.norm(np.gradient(Q, axis=1), axis=-1) + 1e-4; yv = np.linalg.norm(np.gradient(Q, axis=0), axis=-1) + 1e-4; xu, yv = np.maximum(bl(xu.astype('f4'), 8), .004), np.maximum(bl(yv.astype('f4'), 8), .004)
gx, gy = np.gradient(h, axis=1) / xu, -np.gradient(h, axis=0) / yv; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n[..., :2] = np.clip(n[..., :2], -1.6, 1.6); n /= np.linalg.norm(n, axis=-1, keepdims=True)
c8 = Image.fromarray((np.clip(srgb(A), 0, 1) * 255).astype('u1')); n8 = Image.fromarray(((n * .5 + .5) * 255).astype('u1')); c8.save(OUT + '/gake.png'); n8.save(OUT + '/gake_n.png'); np.save(OUT + '/h.npy', h.astype('f4'))
if SOTO: c8.save('assets/v105/gake.webp', quality=38, method=6); n8.resize((960, 352), Image.LANCZOS).save('assets/v105/gake_n.webp', quality=30, method=6)
