"""結果の確認用の画像を作る。使い方：python keisan/kakunin.py 結果の場所 出力.png 見出し
上の3段＝水面を斜めの光で照らした、上からの見え方（白いほど泡）。湯は左から右へ流れる。下＝高さ（時間の平均・最大・最小）と泡の、流れる向きの断面。数字は続けて標準出力へ"""
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
d, out = sys.argv[1:3]; J = json.load(open(d + '/taki.json')); N, FR = J['n'], J['fr']; A0, A1, B0, B1 = J['box']
im = np.asarray(Image.open(d + '/nami.webp').convert('RGB'), 'f4') / 255; P = im.shape[0] // N
K = np.stack([im[(i // N) * P:(i // N + 1) * P, (i % N) * P:(i % N + 1) * P] for i in range(FR)])
H = K[..., 0] * (J['hy'][1] - J['hy'][0]) + J['hy'][0]; F = K[..., 1]; W, HH = 300, 234; T = Image.new('RGB', (W * 4, HH * 3 + 210), (20, 24, 28)); D = ImageDraw.Draw(T)
for n in range(12):
    i = n * FR // 12; h = H[i]; gy, gx = np.gradient(h, (B1 - B0) / P, (A1 - A0) / P); s = 1 / np.sqrt(1 + gx**2 + gy**2); li = np.clip((.45 * -gx * -1 + .35 * gy + .82) * s, 0, 1.2); f = F[i][..., None]
    c = np.array([.16, .42, .42]) * (1 - f) + np.array([.90, .97, .99]) * f; q = Image.fromarray(np.uint8(np.clip(c * li[..., None], 0, 1) * 255)).resize((W - 4, HH - 4), Image.BICUBIC); T.paste(q, (n % 4 * W, n // 4 * HH)); D.text((n % 4 * W + 5, n // 4 * HH + 4), f'{i}/{FR}', fill=(255, 200, 60))
y0 = HH * 3 + 130; S = 160; mid = slice(P * 35 // 100, P * 65 // 100); X = np.linspace(20, W * 4 - 20, P); line = lambda v, c: D.line([(x, y0 - q * S) for x, q in zip(X, v)], fill=c, width=2)
for g in (0, .2, .4): D.line([(20, y0 - g * S), (W * 4 - 20, y0 - g * S)], fill=(70, 76, 84)); D.text((2, y0 - g * S - 12), f'{g}m', fill=(150, 150, 150))
for a in np.arange(-1, 2.1, .5): x = 20 + (a - A0) / (A1 - A0) * (W * 4 - 40); D.text((x - 8, y0 + 55), f'{a:.1f}m', fill=(150, 150, 150)); D.line([(x, y0 + 45), (x, y0 + 52)], fill=(150, 150, 150))
h = H[:, mid]; line(np.percentile(h, 98, (0, 1)), (120, 200, 255)); line(h.mean((0, 1)), (255, 255, 255)); line(np.percentile(h, 2, (0, 1)), (60, 110, 200)); line(F[:, mid].mean((0, 1)) * .5, (255, 170, 60))
D.text((300, HH * 3 + 4), 'height: white=mean  light blue=98%  blue=2%   orange=foam (0-1 -> 0-0.5m)', fill=(220, 220, 220)); T.save(out)
if os.path.getsize(out) > 480000: T.convert('P', palette=Image.ADAPTIVE, colors=128).save(out, optimize=True)
a = np.linspace(A0, A1, P); at = lambda v, x: v[np.argmin(abs(a - x))]; fm = F[:, mid].mean((0, 1)); hm = h.mean((0, 1)); hs = h.std(0).mean(0)
for x in (-.6, -.3, 0, .3, .6, .9, 1.2, 1.5, 1.8): print(f'a={x:+.1f}m 高さの平均 {at(hm,x)*100:+.0f}cm ゆれ {at(hs,x)*100:.0f}cm 98% {at(np.percentile(h,98,(0,1)),x)*100:.0f}cm 泡 {at(fm,x):.2f}')
t = F.mean((1, 2)); print('泡の量 はじめ→終わりの16コマずつ', [round(float(t[k:k + 16].mean()), 3) for k in range(0, FR, 16)], '大きさKB', os.path.getsize(out) // 1024)
