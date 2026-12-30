"""角ばった塊と割れ目を彫る → gake2.bin・gake2_n・gake2_ao の元。使い方：python horu.py 入力のフォルダ 作業フォルダ
考え方：写真の暗い筋を境にして面を塊に分け、塊ごとに「平らな面を何枚かで削った石」の形にする。境は割れ目として掘る。細かい所は同じ面から焼く"""
import sys, numpy as np, cv2; from scipy import ndimage as ND; from skimage.segmentation import watershed
G, O = sys.argv[1:3]; W, H, VM = 3072, 1024, .56; P = np.fromfile(G + '/katachi_pos.bin', '<f4').reshape(241, 401, 3).astype('f8')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); bl = lambda a, q: cv2.GaussianBlur(a.astype('f4'), (0, 0), q); uni = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
z = np.load(O + '/iro.npz'); D, au, av = z['D'], z['au'], z['av']; rng = np.random.default_rng(11)
j = np.linspace(0, 240 * VM, H)[::-1]; i = np.linspace(0, 400, W); I, J = [a.astype('f4') for a in np.meshgrid(i, j)]; rm = lambda a, x=I, y=J, f=cv2.INTER_CUBIC: cv2.remap(a.astype('f4'), x, y, f, borderMode=cv2.BORDER_REPLICATE)
g3 = lambda a, s: np.stack([cv2.GaussianBlur(a[..., c], (0, 0), s, borderType=cv2.BORDER_REPLICATE) for c in range(3)], -1)
B = g3(P, 2.2); Bb = g3(P, 6); N = uni(np.cross(np.gradient(Bb, axis=1), np.gradient(Bb, axis=0)))      # B＝1点おきのギザギザをならした面、N＝外の向き
# 動かしてよい度合い：縁（y3.7より上）と、その後ろ、湯面より下、左右の端は0
ys = B[..., 1]; ue = np.cumsum(P[..., 1] > 3.7, 0) > 0; ue2 = ND.distance_transform_edt(~ue); sita = P[..., 1] < .55; m = np.clip(ue2 / 6, 0, 1) * ss(.50, .72, ys); cc = np.arange(401); m = m * ss(6, 16, cc) * ss(388, 378, cc); m = np.minimum(m, bl(m, 1.5)); m[ue | sita] = 0; m[:, :7] = 0; m[:, 388:] = 0; m[150:] = 0
yu = np.zeros((241, 401))
for a, b in ((4.7, 6.2), (2.8, 3.2), (-.3, .4)): yu = np.maximum(yu, ss(a - .14, a - .02, B[..., 0]) * ss(b + .14, b + .02, B[..., 0]))      # 湯が伝う所
# --- 塊に分ける
k = lambda n: cv2.morphologyEx(bl(D, 1.6), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))) - bl(D, 1.6); E = np.clip(k(15) * .8 + k(41) * .7 - .10, 0, 1.6); E = bl(E, 2.2); E = E / np.percentile(E, 95)
wx = (au + bl(rng.standard_normal((H, W)) * 1, 26) * 1.3); wy = av + bl(rng.standard_normal((H, W)) * 1, 26) * 1.3      # 境が直線だけにならないように
pts = []; F = bl(E, 5)      # 種：暗い筋から離れた所を先に、場所ごとに違う間隔（0.22〜0.55m）で置く
kk = rng.permutation(H * W)[:60000]; kk = kk[np.argsort(F.ravel()[kk] + rng.random(60000) * .5)]; ko = bl(rng.standard_normal((H, W)), 90); ko = ko / ko.std(); sp = np.clip(.52 + .17 * ko - .14 * bl(E, 50), .26, .85); XA = np.empty((0, 2)); 
for q in kk:
    p = np.array([au.flat[q], av.flat[q]])
    if len(XA) == 0 or (((XA - p) * (1, .92))**2).sum(1).min() > sp.flat[q]**2: XA = np.vstack([XA, p]); pts.append(q)
mk = np.zeros((H, W), int); mk.ravel()[pts] = np.arange(1, len(pts) + 1)
def ryoiki(mk, E, c):      # 筋の強さ＋種からの近さ
    return watershed(cv2.resize(E, (W, H)), mk, compactness=c)
def kaku(L, n, w):      # 境を直線に近づける：塊を同じ向き・大きさのだ円とみなして分け直す
    s = 4; l = L[::s, ::s].ravel(); X = np.stack([au[::s, ::s].ravel(), av[::s, ::s].ravel()], 1).astype('f8'); c = np.bincount(l, minlength=n).clip(1); M = np.stack([np.bincount(l, X[:, k], n) / c for k in (0, 1)], 1); d = X - M[l]
    a, b, e_ = [np.bincount(l, q, n) / c for q in (d[:, 0]**2, d[:, 0] * d[:, 1], d[:, 1]**2)]; C = np.stack([a + 4e-4, b, b, e_ + 4e-4], 1).reshape(-1, 2, 2); r2 = np.sqrt(np.linalg.det(C)); iC = np.linalg.inv(C * .75 + np.eye(2) * (r2 * .25)[:, None, None]); lg = np.log(r2) * w; best = np.full(len(X), 1e9); o = np.zeros(len(X), int)
    for k in np.where(np.bincount(l, minlength=n) > 5)[0]:
        q = X - M[k]; g = np.abs(q).max(1) < 1.6; q = q[g]; v = iC[k][0, 0] * q[:, 0]**2 + 2 * iC[k][0, 1] * q[:, 0] * q[:, 1] + iC[k][1, 1] * q[:, 1]**2 + lg[k]; b_ = v < best[g]; ix = np.where(g)[0][b_]; best[ix] = v[b_]; o[ix] = k
    o = cv2.resize(o.reshape(H // s, W // s).astype('f4'), (W, H), interpolation=cv2.INTER_NEAREST).astype('u2'); x_ = bl(rng.standard_normal((H, W)), 9) * 40; y_ = bl(rng.standard_normal((H, W)), 9) * 40; o = cv2.remap(cv2.medianBlur(o, 5).astype('f4'), (np.arange(W)[None] + x_).astype('f4'), (np.arange(H)[:, None] + y_).astype('f4'), cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE).astype(int); return o
Lb = ryoiki(mk, bl(E, 3), .0008); n = Lb.max() + 1; Lb = kaku(Lb, n, .8); print('塊の数', n - 1, '大きさ m', np.percentile(np.sqrt(np.bincount(Lb.ravel())[1:] * .0060 * .0065) * 1, [5, 50, 95]).round(2))
hen = lambda L: (L != np.roll(L, 1, 1)) | (L != np.roll(L, 1, 0)); du = np.maximum(np.gradient(au, axis=1), .001); dv = np.maximum(-np.gradient(av, axis=0), .001); px = bl(np.sqrt(np.maximum(du, .002) * np.maximum(dv, .002)), 12)
def kezuru(Lb, n, saki, kata, tei, men, r_, fuka):      # 塊ごとに、上の面1枚＋斜めの面 men 枚の、いちばん低い所
    ar = np.bincount(Lb.ravel(), (du * dv).ravel(), n) + 1e-6; cx, cy = np.bincount(Lb.ravel(), (au * du * dv).ravel(), n) / ar, np.bincount(Lb.ravel(), (av * du * dv).ravel(), n) / ar; R = np.sqrt(ar / np.pi); x, y = au - cx[Lb], av - cy[Lb]; r = R[Lb]
    h = tei[Lb] + kata[0][Lb] * x + kata[1][Lb] * y; t0 = rng.random(n) * 6.28; kd = np.where(rng.random(n) < .45, .35, 0)
    for a in range(men):
        t = t0 + (a + rng.uniform(-.32, .32, n)) * 6.28 / men; s = rng.uniform(*saki, n); c = rng.uniform(*r_, n) + kd; h = np.minimum(h, tei[Lb] - s[Lb] * (np.cos(t)[Lb] * x + np.sin(t)[Lb] * y - c[Lb] * r))
    return np.maximum(h, tei[Lb] - fuka), R
Lm = np.bincount(Lb.ravel(), bl(D, 6).ravel(), n) / np.bincount(Lb.ravel(), minlength=n).clip(1); Lm = np.clip(Lm / .35, -1.6, 1.6)      # 明るい塊は手前で上向き、暗い塊は奥
cn = np.bincount(Lb.ravel(), minlength=n).clip(1); ku = lambda s, a: (lambda f: a * (np.bincount(Lb.ravel(), (f / f.std()).ravel(), n) / cn))(bl(rng.standard_normal((H, W)), s))      # 隣どうしでそろう値＝何個かで大きな一枚になる
tei = .045 + .035 * Lm + ku(110, .035) + rng.normal(0, .020, n); kata = (ku(120, .16) + rng.normal(0, .13, n), -.05 - .08 * Lm + ku(120, .16) + rng.normal(0, .13, n)); h1, R = kezuru(Lb, n, (.7, 2.6), kata, tei, 4, (.60, 1.10), .16)
# 元の丸みを、塊ごとの平らな面へ寄せる
Bf = rm(((B - Bb) * N).sum(-1)); mean = np.bincount(Lb.ravel(), Bf.ravel(), n) / np.bincount(Lb.ravel(), minlength=n).clip(1); taira = np.clip(mean[Lb] - Bf, -.12, .12) * .95
e = ND.distance_transform_edt(~hen(Lb)) * px; G1 = np.clip(cv2.dilate(E, np.ones((9, 9))), 0, 1.3); G1 = bl(G1, 5); tsu = bl(rng.standard_normal((H, W)), 45); tsu = ss(-.9, .9, tsu / tsu.std()); G2 = ss(.35, 1.1, G1) * (.35 + .65 * tsu); ware = (.004 + .010 * tsu + .24 * G2) * np.exp(-(e / (.014 + .022 * G2))**1.1)
H1 = h1 + taira - ware
# --- 2段目：8〜20cmの欠け
kk = rng.permutation(H * W)[:200000]; X2 = []; cell = {}; mk2 = np.zeros((H, W), int); c = 0
for q in kk[np.argsort(F.ravel()[kk] + rng.random(len(kk)))]:
    p = (au.flat[q], av.flat[q]); g = (int(p[0] / .11), int(p[1] / .11 + 100)); nb = [cell[(g[0] + a, g[1] + b)] for a in (-1, 0, 1) for b in (-1, 0, 1) if (g[0] + a, g[1] + b) in cell]
    if all((p[0] - r[0])**2 + (p[1] - r[1])**2 > .105**2 for r in nb): cell[g] = p; c += 1; mk2.flat[q] = c
L2 = ryoiki(mk2, bl(E, 1) + .02 * rng.random((H, W)), .0012); n2 = L2.max() + 1; h2, _ = kezuru(L2, n2, (.25, .9), (rng.normal(0, .26, n2), rng.normal(0, .26, n2)), rng.normal(0, .009, n2), 4, (.3, .9), .03); e2 = ND.distance_transform_edt(~hen(L2)) * px; h2 = np.clip(h2, -.05, .03) - .014 * tsu * np.exp(-(e2 / .009)**1.2)
# --- 1cm前後：写真の明暗、小さな穴、ざらつき
hz = np.clip(bl(D, 1.0) - bl(D, 7), -.8, .8) * .015 + np.clip(bl(D, 4) - bl(D, 24), -.8, .8) * .034; nz = sum(bl(rng.standard_normal((H, W)), s) * s * a for s, a in ((1.5, .0032), (3, .0042), (6, .006))); ana = bl((rng.random((H, W)) < .0016) * 1., 2.2); ana = np.clip(ana / .012, 0, 1) * (bl(rng.standard_normal((H, W)), 60) * 60 > -.1); h3 = hz + nz - ana * .012
Y = rm(yu); Hh = H1 + h2 * (1 - .4 * Y) + h3; Hh = Hh - .03 * Y; Hh = np.where(Y > .01, Hh * (1 - Y) + Y * np.minimum(Hh * .7, -.012), Hh); lim = lambda h: np.where(h > .07, .07 + .045 * np.tanh((h - .07) / .045), np.where(h < -.22, -.22 - .11 * np.tanh(-(h + .22) / .11), h)); Hh = lim(Hh)
# --- 格子の点を、割れ目の底と塊の角へ少し寄せる（粗い格子でも角が立つように）
Hs = bl(Hh, 2.5); ka = -cv2.Laplacian(bl(Hh, 4), cv2.CV_32F); sal = np.exp(-(e / .02)**2) * 1.2 + np.clip(np.abs(ka) / np.percentile(np.abs(ka), 90), 0, 1) * .5; sal = bl(sal, 3)
jj, ii = np.mgrid[0:241, 0:401].astype('f8'); sx, sy = (W - 1) / 400, -(H - 1) / (240 * VM); Ux, Uy = ii * sx, (H - 1) + jj * sy; best = np.full((241, 401), -9.); Wx, Wy = np.zeros((241, 401)), np.zeros((241, 401)); 
for a in np.linspace(-.36, .36, 7):
    for b in np.linspace(-.36, .36, 7):
        s = cv2.remap(sal.astype('f4'), (Ux + a * sx).astype('f4'), (Uy + b * sy).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - .9 * (a * a + b * b); g = s > best; best[g] = s[g]; Wx[g] = a; Wy[g] = b
Wx, Wy = Wx * (m > .3), Wy * (m > .3); SX, SY = (ii + Wx).astype('f4'), (jj + Wy).astype('f4'); s3 = lambda a: np.stack([cv2.remap(a[..., c].astype('f4'), SX, SY, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for c in range(3)], -1).astype('f8'); BS, NS = s3(B), uni(s3(N))
hv = cv2.remap(bl(Hh, 1.2 * 2), (Ux + Wx * sx).astype('f4'), (Uy + Wy * sy).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
f_ = m > 0; a = m[..., None]; Pn = lambda k: P + ((BS + NS * (hv * k)[..., None]) - P) * a
def ura(Q):      # 裏返り：ならした面と逆を向く三角
    a, b, c, d = Q[:-1, :-1], Q[:-1, 1:], Q[1:, 1:], Q[1:, :-1]; q = N[:-1, :-1]; return [(np.cross(uni(b - a + 1e-12), uni(c - a + 1e-12)) * q).sum(-1) < .04, (np.cross(uni(c - a + 1e-12), uni(d - a + 1e-12)) * q).sum(-1) < .04]
K = np.ones((241, 401)); mg = (m[:-1, :-1] > 0) & (m[1:, 1:] > 0) & (m[1:, :-1] > 0) & (m[:-1, 1:] > 0)
for t in range(200):      # 裏返った所だけ、彫りと寄せを弱める
    Q = Pn(K); u = np.any(ura(Q), 0) & mg
    if t % 50 == 0: print('裏返り', t, int(u.sum()), '元', int((np.any(ura(P), 0) & mg).sum()))
    if not u.any(): break
    b = np.zeros((241, 401), 'u1'); b[:-1, :-1] |= u; b[1:, 1:] |= u; b[1:, :-1] |= u; b[:-1, 1:] |= u; w = np.clip(bl(b, .8) * 1.2, 0, 1) * .35; K *= 1 - w; g = w[..., None]; Bs2 = g3(BS, 1.2 + t * .02); BS = BS * (1 - g) + Bs2 * g; hv = hv * (1 - w) + bl(hv, 1.2) * w
print('残り', int(u.sum()), 'うち動かせる所', int((u & (m[:-1, :-1] > .5)).sum()))
t_ = ((Q - B) * N).sum(-1); lm = np.clip(t_, -.34, np.where(yu > .5, -.0, .118)); lm = np.where(m > 0, lm - t_, 0); Q = Q + N * (lm * np.clip(m * 3, 0, 1))[..., None]
for t in range(400):      # まだ裏返っている所は、まわりとならす（動かせる点だけ）
    u = np.any(ura(Q), 0) & mg
    if not u.any(): break
    b = np.zeros((241, 401), 'u1'); b[:-1, :-1] |= u; b[1:, 1:] |= u; b[1:, :-1] |= u; b[:-1, 1:] |= u; b = cv2.dilate(b, np.ones((3, 3), 'u1')); w = np.where(f_, bl(b, .8), 0)[..., None]; Q = Q * (1 - w * .6) + g3(Q, 1.0) * w * .6
for t in range(30):      # 出入りの上限（外 0.12m、内 0.35m、湯が伝う所は外へ出さない）
    t_ = ((Q - B) * N).sum(-1); lo, up = -.345, np.where(yu > .02, -.04 * yu, .118); o_ = np.where(f_, np.clip(t_, lo, up) - t_, 0)
    if np.abs(o_).max() < 1e-4: break
    Q = Q + N * o_[..., None]
print('ならした後の裏返り', int((np.any(ura(Q), 0) & mg).sum())); t_ = ((Q - P) * N).sum(-1); print('湯が伝う所：ならした面から外へ 最大', ((Q - B) * N).sum(-1)[(yu > .02) & f_].max().round(3), '元の点から外へ 95%・最大', np.percentile(t_[(yu > .5) & f_], [95, 100]).round(3)); print('元の点から、外の向き 1・99%', np.percentile(t_[f_], [1, 99]).round(3))
np.savez(O + '/horu.npz', Pn=Q, B=B, N=N, m=m, K=K, Wx=Wx, Wy=Wy, Hh=Hh.astype('f4'), Lb=Lb.astype('i4'), e=e.astype('f4'), E=E.astype('f4'), G1=G1.astype('f4'), yu=yu, hv=hv, h23=(h2 + h3).astype('f4')); Q.astype('<f4').tofile(O + '/new.bin')
s = ((Q - B) * N).sum(-1)[f_]; print('ならした面からの出入り m', np.percentile(s, [0, 1, 50, 99, 100]).round(3), '元の点から', np.percentile(np.linalg.norm(Q - P, axis=-1)[f_], [50, 99, 100]).round(3)); v = cv2.applyColorMap((np.clip((Hh + .33) / .45, 0, 1) * 255).astype('u1'), cv2.COLORMAP_BONE); cv2.imwrite(O + '/H.jpg', cv2.resize(v, (2400, 800), interpolation=cv2.INTER_AREA))
