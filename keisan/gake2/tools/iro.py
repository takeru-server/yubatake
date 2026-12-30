"""写真を崖へ貼り直す（1回目の make_gake.py の考え方のまま、貼り方を「面に沿った長さ」だけにして、渦と縞の伸びを無くす）→ w/iro.npz
使い方：python iro.py 入力のフォルダ 作業フォルダ"""
import sys, numpy as np, cv2; from PIL import Image
G, O = sys.argv[1:3]; W, H, VM = 3072, 1024, .56      # 仕上げの2倍で作る
P = np.fromfile(G + '/katachi_pos.bin', '<f4').reshape(241, 401, 3); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); bl = lambda a, q: cv2.GaussianBlur(a, (0, 0), q)
LUM = np.array([.2126, .7152, .0722], np.float32); lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype(np.float32)
def men(f, x0, y0, x1, y1):
    m = 200; a = np.asarray(Image.open(G + '/1129-%s.jpg' % f).convert('RGB'), np.float32) / 255; h, w = a.shape[:2]; X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(w, x1 + m), min(h, y1 + m); a = lin(a[Y0:Y1, X0:X1])
    k = cv2.erode(a, np.ones((45, 45))); a = np.clip(a - bl(k, 60) * .80, .0015, None); l = np.log(a @ LUM); d = l - bl(l, 170); s = np.sqrt(bl(d * d, 200)); d2 = d / s * .62
    r = a / (a @ LUM)[..., None]; r = np.stack([cv2.bilateralFilter(np.ascontiguousarray(r[..., c]), 9, .5, 4) for c in range(3)], -1); r = r / bl(r, 400) ** .35; r = r / (r @ LUM)[..., None]
    c = slice(y0 - Y0, y1 - Y0), slice(x0 - X0, x1 - X0); return r[c], d2[c]
KT = [[-6, 92, '10', 0, 950, 600, 1880], [92, 174, '13', 1420, 1240, 2070, 2070], [174, 222, '10', 1180, 880, 1860, 2030], [222, 273, '15', 1545, 1130, 2180, 1990], [273, 330, '10', 2360, 950, 2910, 1650], [330, 406, '15', 2520, 1250, 3280, 2130]]
j = np.linspace(0, 240 * VM, H)[::-1]; i = np.linspace(0, 400, W); I, J = np.meshgrid(i.astype('f4'), j.astype('f4')); rm = lambda a: cv2.remap(a.astype('f4'), I, J, cv2.INTER_CUBIC)
B = np.stack([cv2.GaussianBlur(P[..., c], (0, 0), 4) for c in range(3)], -1); dv = np.linalg.norm(np.gradient(B, axis=0), axis=-1); du = np.linalg.norm(np.gradient(B, axis=1), axis=-1); du = cv2.GaussianBlur(np.maximum(du, .012), (0, 0), 5); dv = cv2.GaussianBlur(np.maximum(dv, .012), (0, 0), 5)
AU, T = np.cumsum(du, 1), np.cumsum(dv, 0); sm = lambda a: np.convolve(np.pad(a, 20, 'edge'), np.hanning(43)[1:-1] / np.hanning(43).sum(), 'valid')      # AU＝横、AV＝縦の、面に沿った長さ（m）
s0 = sm(np.array([T[np.argmax(B[:, c, 1] > .5), c] for c in range(401)])); top = sm(np.array([T[np.argmax(B[:, c, 1] > min(3.72, B[:, c, 1].max() - .02)), c] for c in range(401)])); AV = T - s0; V = AV / (top - s0)
au, av, v = rm(AU), rm(AV), rm(V); y = rm(B[..., 1])
C = np.zeros((H, W, 3), np.float32); D = np.zeros((H, W), np.float32); Sw = np.zeros((H, W), np.float32); rng = np.random.default_rng(5); no = cv2.resize(rng.standard_normal((40, 120)).astype('f4'), (W, H), interpolation=cv2.INTER_CUBIC) * .12
def ret(c): return rm(np.repeat(AU[:, [c]], 401, 1)) if 0 <= c <= 400 else (rm(np.repeat(AU[:, [0 if c < 0 else 400]], 401, 1)) + (-.3 if c < 0 else .3))
for a, b, f, x0, y0, x1, y1 in KT:
    r, d = men(f, x0, y0, x1, y1); ua, ub = ret(a), ret(b); fu = (au - ua) / (ub - ua); mx = (np.clip(fu, -.15, 1.15) * (x1 - x0 - 1)).astype('f4'); my = (np.clip(1 - v, -.6, 1.6) * (y1 - y0 - 1)).astype('f4')
    e = .17; w = ss(-e, e, au - ua + no) * ss(-e, e, ub - au + no) + 1e-6; q = lambda A: cv2.remap(cv2.GaussianBlur(A, (0, 0), .7), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101); C += q(r) * w[..., None]; D += q(d) * w; Sw += w
    print(f, a, b, '横 %.0f px/m 縦 %.0f px/m' % ((x1 - x0) / np.median((ub - ua)[300:800]), (y1 - y0) / (top - s0)[max(0, a):b].mean()))
C /= Sw[..., None]; D /= Sw; D = D / np.sqrt(bl(D * D, 80)) * .60; D = np.where(D > .55, .55 + (D - .55) * .35, D)
np.savez(O + '/iro.npz', C=C, D=D, au=au, av=av, v=v, y=y); m = lambda a: (np.clip(a, 0, 1) * 255).astype('u1'); cv2.imwrite(O + '/D.png', m(.5 + D * .5)); L = np.clip(C * np.exp(D)[..., None] * .22, 0, 1) ** (1 / 2.2); cv2.imwrite(O + '/C.jpg', cv2.resize(m(L)[..., ::-1], (2400, 800), interpolation=cv2.INTER_AREA))
