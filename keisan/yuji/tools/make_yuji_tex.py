# 湯路広場の絵（全部、計算と手元の書体で描く。写真は1枚も使っていない）→ assets/yuji/mono.webp（2048×2048）、mono_n.webp（石の凹凸、1024×1024）
# 上 0〜1480：広場の平面図そのもの。石は広場の形に合わせて1枚ずつ描くので、同じ模様はくり返さない（1画素＝約2cm）
# 下 1484〜1994：石積み 2本（どちらも 高さ1.0m×長さ8m、中身は別）。1996〜2048：看板・段の先の黒い石・灰色の石・漆喰・黒い金物・灯のガラス
# 実行：python make_yuji_tex.py。看板の筆文字だけは日本語の書体が要る。書体の無い機械（Linux など）では、前に作った絵の看板を写して使う
# メモリ：96行ずつ計算するので、使うのは約150MB
import os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from yuji_kata import *
MM = {'taka0': (0, 1484, 2048, 254), 'taka1': (0, 1740, 2048, 254), 'kan': (2, 1998, 170, 48), 'kuro': (180, 1998, 500, 48), 'hai': (688, 1998, 500, 48), 'shikkui': (1196, 1998, 240, 48), 'kane': (1444, 1998, 60, 48), 'hi': (1512, 1998, 48, 48), 'dan': (1568, 1998, 476, 48)}
f4 = np.float32
def hsh(i, j, k=0):   # 升目の番号 → 0〜1 の決まった乱数
    a = (np.asarray(i).astype(np.int64) * 374761393 + np.asarray(j).astype(np.int64) * 668265263 + k * 2147483647) & 0xffffffff; a = ((a ^ (a >> 13)) * 1274126177) & 0xffffffff; return ((a ^ (a >> 16)) & 0xffff).astype(f4) / 65535
def nz(x, y, k=0, wx=0):   # なめらかなむら。wx=横にくり返す周期
    i, j = np.floor(x), np.floor(y); a, b = (x - i).astype(f4), (y - j).astype(f4); a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); q = lambda u: u % wx if wx else u
    return (hsh(q(i), j, k) * (1 - a) + hsh(q(i + 1), j, k) * a) * (1 - b) + (hsh(q(i), j + 1, k) * (1 - a) + hsh(q(i + 1), j + 1, k) * a) * b
def ishi(x, y, k, ju=.44, wx=0, kt=0):
    """ふぞろいな石の並び。戻り＝石の番号2つ、目地からの距離（升の大きさが1）、石のまん中からの向き"""
    i0, j0 = np.floor(x), np.floor(y); d1 = np.full(x.shape, 9, f4); d2 = d1.copy(); I = np.zeros(x.shape, f4); J = I.copy(); vx = I.copy(); vy = I.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            i, j = i0 + a, j0 + b; q = i % wx if wx else i; px = i + .5 + (hsh(q, j, k) - .5) * 2 * ju; py = j + .5 + (hsh(q, j, k + 1) - .5) * 2 * ju; w = (hsh(q, j, k + 2) - .5) * kt; dx, dy = (x - px).astype(f4), (y - py).astype(f4); d = np.sqrt(dx * dx + dy * dy) - w
            m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); I = np.where(m, q, I); J = np.where(m, j, J); vx = np.where(m, dx, vx); vy = np.where(m, dy, vy); d1 = np.where(m, d, d1)
    return I, J, (d2 - d1) * .5, vx, vy
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def main():
    O = os.path.join(HERE, '..', 'assets', 'yuji'); os.makedirs(O, exist_ok=True); mae = f'{O}/mono.webp'
    G = Image.new('L', (PW, PH), 0); d = ImageDraw.Draw(G); E = lambda P: [ez(*p) for p in P]      # 場所の種類：1 乱張り 2 小さな四角い石 3 芝 4 白っぽい道
    d.rectangle((0, 0, PW, PH), fill=2)
    for k, P in YUKA.items():
        if k != 'K': d.polygon(E(P), fill=1)
    d.line(E(MICHI), fill=4, width=int(1.7 * PX), joint='curve'); d.line(E(MICHI2), fill=2, width=int(1.75 * PX), joint='curve')
    for P in SHIBA: d.polygon(E(P), fill=3)
    u = [(T1[i] - T0[i]) / math.dist(T0, T1) for i in (0, 1)]; MON = [[p[0] + o[0], p[1] + o[1]] for p, o in ((SOTO_T[0], (.2, .55)), (SOTO_T[0], (.2 - u[0] * 1.5, .55 - u[1] * 1.5)), (UCHI_T[0], (-u[0] * 1.5, -u[1] * 1.5)), (UCHI_T[0], (0, 0)))]      # 門の前：道の高さへ下げる所も石畳にする
    S_ = Image.new('L', (PW, PH), 0); d = ImageDraw.Draw(S_); w = int(1.0 * PX)      # 使わない所は一色にして、容量を減らす
    for P in list(YUKA.values()) + [SOTO_T + UCHI_T[::-1], MON, [gp(-1.2, GW), gp(-1.2, -GW), gp(9, -GW), gp(9, GW)]]: d.polygon(E(P), fill=255); d.line(E(P + P[:1]), fill=255, width=w)
    S_ = np.asarray(S_) == 0; G = np.asarray(G); D0 = Image.new('L', (PW, PH), 0); d = ImageDraw.Draw(D0)      # 縁の汚れ（石積みの足元・床の端）
    for k, P in YUKA.items(): d.line(E(P + P[:1]), fill=255, width=int(.35 * PX))
    D0 = np.asarray(D0.filter(ImageFilter.GaussianBlur(9))); F = Image.new('L', (PW, PH), 0); d = ImageDraw.Draw(F)      # 人がよく踏む所
    for L, w in ((MICHI, 1.5), (MICHI2, 1.3), ([T0, T1], 1.6), ([[-45.6, -74.3], [-40.8, -79.4], [-33.6, -83.6], [-29.4, -88.8]], 1.3), ([[-26, -73], [-24.5, -78], [-23, -82]], 1.2), ([[-17, -69], [-12, -74], [-8.5, -80]], 1.6)): d.line(E(L), fill=255, width=int(w * PX), joint='curve')
    F = np.asarray(F.filter(ImageFilter.GaussianBlur(26))); T = Image.new('L', (PW, PH), 0); d = ImageDraw.Draw(T); R = np.random.default_rng(8)      # しみ：こぼれた水や物を置いた跡
    for _ in range(150):
        u, v, r = R.uniform(0, PW), R.uniform(0, PH), R.uniform(3, 22) ** 1.15
        for _ in range(4): a, b, q = u + R.normal(0, r * .5), v + R.normal(0, r * .5), r * R.uniform(.4, .9); d.ellipse((a - q, b - q * .8, a + q, b + q * .8), fill=int(R.uniform(60, 190)))
    T = np.asarray(T.filter(ImageFilter.GaussianBlur(2.4))); M = Image.new('RGB', (N, N), (120, 118, 114)); HN = np.full((N // 2, N // 2), .5, f4)
    for y0 in range(0, PH, 96):
        y1 = min(PH, y0 + 96); yy, xx = np.mgrid[y0:y1, 0:PW].astype(f4); X, Z = xx / PX, yy / PX; g = G[y0:y1]; n1 = nz(X * .35, Z * .35, 5); n2 = nz(X * 1.6, Z * 1.6, 6); n3 = nz(X * 7, Z * 7, 7)
        # 乱張り：割った御影石。横に長い、大小のある石
        wX, wZ = X + (nz(X * 1.1, Z * 1.1, 11) - .5) * .35, Z + (nz(X * 1.1, Z * 1.1, 12) - .5) * .35; I, J, e, vx, vy = ishi(wX / .86, wZ / .56, 20, .42, 0, .42); r = hsh(I, J, 31); r2 = hsh(I, J, 32); me = ss(.004, .026, e); kd = ss(.0, .10, e)
        c = np.stack([(150 + 40 * r + 9 * r2), (149 + 40 * r + 2 * r2), (145 + 41 * r - 9 * r2)], -1); c = c * (.93 + .07 * kd + .05 * (n3 - .5))[..., None] * me[..., None] + np.array([112, 110, 104], f4) * (1 - me)[..., None]; h = me * (.75 + .25 * kd) + (r - .5) * .12
        # 小さな四角い石（約12cm）
        q = Z / .118 + (n2 - .5) * .25; ro = np.floor(q); p = X / .124 + hsh(ro, 0, 41) + (nz(X * 2.1, Z * 2.1, 13) - .5) * .3; co = np.floor(p); e2 = .5 - np.maximum(np.abs(p - co - .5), np.abs(q - ro - .5)); r = hsh(co, ro, 42); r2 = hsh(co, ro, 43); m2 = ss(.02, .13, e2); s = np.stack([138 + 52 * r + 10 * r2, 134 + 50 * r + 2 * r2, 129 + 50 * r - 8 * r2], -1); s = s * m2[..., None] + np.array([94, 90, 82], f4) * (1 - m2)[..., None]; k = g == 2; c[k] = s[k]; h[k] = m2[k]
        # 白っぽい道：切った板石を2列、目地をずらして並べる
        q = (Z + .35 * X) / .56; ro = np.floor(q); p = X / .62 + .5 * (ro % 2); co = np.floor(p); e3 = .5 - np.maximum(np.abs(p - co - .5), np.abs(q - ro - .5)); r = hsh(co, ro, 51); m3 = ss(.008, .032, e3); s = (np.array([186, 183, 176], f4) + (r[..., None] - .5) * np.array([30, 30, 32], f4)) * m3[..., None] + np.array([118, 115, 108], f4) * (1 - m3)[..., None]; k = g == 4; c[k] = s[k]; h[k] = m3[k]
        k = g != 3; w = F[y0:y1] / 255.; c = c * (1 - .20 * (D0[y0:y1] / 255.) * (.5 + n2) - .24 * (T[y0:y1] / 255.) - .13 * ss(.5, .85, n1) + .07 * w)[..., None]; c = c * (1 + .09 * (n2 - .5) + .05 * (hsh(xx, yy, 77) - .5))[..., None]; o = ss(.62, .90, n1 * .5 + n2 * .5) * (1 - w) * (1 - me) * .55; c = c * (1 - o)[..., None] + np.array([88, 94, 66], f4) * o[..., None]      # 踏まれない所の目地のこけ
        a, b = nz(X * 9, Z * 9, 61), hsh(xx, yy, 62); s = np.stack([70 + 34 * n2 + 22 * a + 26 * b, 98 + 26 * n2 + 24 * a + 28 * b, 40 + 12 * n2 + 10 * a + 14 * b], -1) * (.86 + .2 * n1)[..., None]; ka = ss(.72, .90, nz(X * .9, Z * .9, 63)) * .5; s = s * (1 - ka)[..., None] + np.array([140, 128, 82], f4) * ka[..., None]; k = g == 3; c[k] = s[k]; h[k] = (.4 + .5 * a * b)[k]      # 芝：刈った草、枯れた所
        c[S_[y0:y1]] = (128, 125, 120); h[S_[y0:y1]] = .6; M.paste(Image.fromarray(np.uint8(np.clip(c, 0, 255))), (0, y0)); HN[y0 // 2:y1 // 2] = (h[::2, ::2] + h[1::2, ::2] + h[::2, 1::2] + h[1::2, 1::2]) / 4
    for t, k in enumerate(('taka0', 'taka1')):   # 石積み：丸みのある川原の石。1個ごとに色・大きさ・丸みが違う
        x, y, w, h_ = MM[k]; yy, xx = np.mgrid[0:h_, 0:w].astype(f4); X, Z = xx / 256, yy / 256; nx, ny = 5.5, 5.4; wX = X + (nz(X * 4, Z * 4, 80 + t, 32) - .5) * .10; I, J, e, vx, vy = ishi(wX * nx, Z * ny + .35 * np.sin(X * 2 * math.pi / 8 * 3), 90 + 10 * t, .40, 44, .55); r, r2, r3 = hsh(I, J, 95 + t), hsh(I, J, 97 + t), hsh(I, J, 99 + t)
        n2 = nz(X * 12, Z * 12, 85, 96); n3 = nz(X * 40, Z * 40, 86, 320); ma = np.clip(e / (.16 + .16 * r3), 0, 1); maru = np.sqrt(1 - (1 - ma) ** 2); base = np.stack([112 + 62 * r + 20 * r2, 108 + 60 * r + 6 * r2, 102 + 58 * r - 8 * r2], -1); base = base * .72 + base.mean(-1, keepdims=True) * .28; base = np.where((r3 > .95)[..., None], base * np.array([1.03, .95, .89], f4), base)      # ときどき赤みの石
        hi = -vy * .10 + .02; c = base * (.60 + .42 * maru + hi)[..., None] * (.86 + .20 * n2 + .12 * n3)[..., None]; g = ss(.0, .07, e); c = c * g[..., None] + np.array([44, 42, 38], f4) * (1 - g)[..., None]; c = c * (1 - .22 * ss(.55, 1., Z))[..., None]; ko = ss(.55, .8, n2) * (1 - g) + ss(.7, .9, nz(X * 1.5, Z * 3, 87, 12)) * .25; c = c * (1 - ko * .5)[..., None] + np.array([84, 92, 62], f4) * (ko * .5)[..., None]
        M.paste(Image.fromarray(np.uint8(np.clip(c, 0, 255))), (x, y)); hh = maru * g + .10 * n2; a, b = y // 2, h_ // 2; HN[a:a + b] = (hh[::2, ::2] + hh[1::2, 1::2]) / 2 * 1.7
    def ko(k, c0, ch, fine=.16, joint=0):
        x, y, w, h_ = MM[k]; yy, xx = np.mgrid[-2:h_ + 2, -2:w + 2].astype(f4); n = nz(xx / 60, yy / 30, 70) * .6 + nz(xx / 9, yy / 9, 71) * .4; c = np.array(c0, f4) + np.array(ch, f4) * (n - .5)[..., None]; c = c * (1 + fine * (hsh(xx, yy, 72) - .5))[..., None]; M.paste(Image.fromarray(np.uint8(np.clip(c, 0, 255))), (x - 2, y - 2))
    ko('kuro', (76, 78, 80), (26, 26, 26), .28); ko('hai', (160, 160, 157), (34, 34, 34), .26); ko('shikkui', (214, 207, 190), (18, 18, 20), .04); ko('kane', (32, 32, 33), (10, 10, 10), .1); ko('hi', (250, 240, 214), (6, 6, 6), 0); ko('dan', (178, 176, 170), (32, 32, 30), .2)
    x, y, w, h_ = MM['kan']; FO = [q for q in ('C:/Windows/Fonts/HGRGY.TTC', 'C:/Windows/Fonts/yumindb.ttf', 'C:/Windows/Fonts/meiryob.ttc', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc') if os.path.exists(q)]
    if FO:
        a = Image.open(f'{O}/../goza/ki.webp').convert('RGB').crop((300, 40, 300 + w * 2, 40 + h_ * 2)); a = Image.fromarray(np.uint8(np.clip(np.asarray(a, f4) * np.array([1.45, 1.5, 1.45], f4), 0, 255))); d = ImageDraw.Draw(a); fo = ImageFont.truetype(FO[0], 74); fs = ImageFont.truetype(FO[0], 17)
        for i, ch in enumerate('湯路広場'): d.text((78 + i * 72, h_), ch, font=fo, fill=(34, 24, 18), anchor='mm', stroke_width=1, stroke_fill=(34, 24, 18))
        for i, ch in enumerate('草津温泉'): d.text((24, 16 + i * 21), ch, font=fs, fill=(34, 24, 18), anchor='mm')
        M.paste(a.resize((w, h_), Image.LANCZOS), (x, y))
    elif os.path.exists(mae): M.paste(Image.open(mae).convert('RGB').crop((x, y, x + w, y + h_)), (x, y)); print('日本語の書体が無いので、看板は前の絵から写した')
    else: sys.exit('日本語の書体も、前に作った mono.webp も無い。看板が描けないので止める')
    q = int(os.environ.get('YUJI_Q', 46)); M.save(mae, quality=q, method=6)
    ax = np.zeros((N // 2, N // 2, 3), np.uint8); dx = (np.roll(HN, -1, 1) - np.roll(HN, 1, 1)) * 1.1; dy = -(np.roll(HN, -1, 0) - np.roll(HN, 1, 0)) * 1.1; dy[[0, PH // 2 - 1, PH // 2, -1]] = 0; l = np.sqrt(dx * dx + dy * dy + 1)
    ax[..., 0] = (-dx / l * .5 + .5) * 255; ax[..., 1] = (-dy / l * .5 + .5) * 255; ax[..., 2] = (1 / l * .5 + .5) * 255; Image.fromarray(ax).save(f'{O}/mono_n.webp', quality=34, method=6)
    for n in ('mono', 'mono_n'): print(n, os.path.getsize(f'{O}/{n}.webp') // 1024, 'KB')
if __name__ == '__main__': main()
