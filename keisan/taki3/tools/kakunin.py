"""焼いた絵を、画面と同じ読み方で組み立てて確かめる：python kakunin.py 絵のフォルダ 出力.jpg
左から：落ちる湯を正面から見た絵（日陰の光、時刻2つ、逆光）、着水の跳ね3コマ、滝つぼ4コマ。式は目安"""
import sys, json, numpy as np; from PIL import Image; from scipy.ndimage import map_coordinates as mc
D, O = sys.argv[1:3]; J = json.load(open(D + '/ochi.json')); R = lambda n: np.asarray(Image.open(f'{D}/{n}.webp').convert('RGB'), 'f4') / 255; a, b, m = R('ochi_a'), R('ochi_b'), R('ochi_mv')
def ochi(T, hi):
    h, w = 640, 300; t = np.linspace(0, .325, h)[:, None] * np.ones(w); L = (np.linspace(0, 1, w) - .5)[None] * J['w'] * np.ones((h, 1)); s = (t * J['v0'] - T * J['v0']) % J['len']; f = np.clip(t / J['dt'], 0, J['nk'] - 1.001); k = f.astype(int); f = f - k
    def yomu(im, k, y, s): H, W, _ = im.shape; c = W / J['nk']; v = (s / J['len'] * H - .5) % H; u = k * c + np.clip((y / J['w'] + .5) * c - .5, 0, c - 1); return np.stack([mc(im[..., q], (v, u), order=1, mode='grid-wrap') for q in range(3)], -1)
    def dan(im, k, f):      # 段の間は、動きの向きにずらした前後2段を混ぜる
        g = (yomu(m, k, L, s)[..., :2] - .50196) * 2 * J['kmv']; return yomu(im, k, L - g[..., 0] * f, s - g[..., 1] * f) * (1 - f)[..., None] + yomu(im, k + 1, L + g[..., 0] * (1 - f), s + g[..., 1] * (1 - f)) * f[..., None]
    A, B = dan(a, k, f), dan(b, k, f); nx, ny = B[..., 0] * 2 - 1, B[..., 1] * 2 - 1; al = A[..., :1]; G = A[..., 1:2]; U = A[..., 2:]; q = np.clip(t / .06, 0, 1)[..., None]; q = q * q * (3 - 2 * q); base = np.array([.30, .44, .42]) * (1 - q) + np.array([.31, .42, .60]) * q
    c = base * (.25 + .95 * G**1.4) * (1 - .35 * ny[..., None]) + np.array([.42, .52, .60]) * U * (.30 + hi) + hi * np.array([1., .9, .75]) * np.clip(nx * .5 - ny * .7 - .12, 0, 1)[..., None] * G; return np.clip(c * al + np.array([.035, .05, .045]) * (1 - al), 0, 1)
W = [ochi(.3, 0.), ochi(.3 + 1 / 60, 0.), ochi(1.1, .8)]
def koma(im, i, n=8): h, w = im.shape[0] // n, im.shape[1] // n; r, c = divmod(i, n); return im[r * h:r * h + h, c * w:c * w + w]
h_, w_ = R('hane'), R('awa'); V = []
for i in (4, 24, 50): c = koma(h_, i); x = np.array([.40, .52, .66]) * (.35 + .8 * c[..., 1:2]) + .10 * c[..., 2:]; V.append(x * c[..., :1] + np.array([.035, .05, .045]) * (1 - c[..., :1]))
P = []
for i in (0, 8, 32, 63): c = koma(w_, i); q = c[..., 1:2]; x = (np.array([.10, .22, .19]) * (1 - q) + np.array([.46, .57, .68]) * q) * (.25 + .85 * c[..., 2:]**2); P.append(x)
sg = lambda x: Image.fromarray(np.uint8(np.clip(x, 0, 1)**(1 / 2.2) * 255)); o = Image.new('RGB', (900 + 960, 1000)); [o.paste(sg(x), (i * 300, 0)) for i, x in enumerate(W)]; [o.paste(sg(x).resize((300, 225), Image.BICUBIC), (i * 300, 700)) for i, x in enumerate(V)]; [o.paste(sg(x).resize((480, 375), Image.BICUBIC), (900 + i % 2 * 480, i // 2 * 375)) for i, x in enumerate(P)]; o.save(O, quality=90)
