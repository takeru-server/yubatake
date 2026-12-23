# 中村屋旅館（4階建て・玄関・手前の平屋）、モミの木、わたの湯源泉の足湯を作り、光を焼き込む。形の元は 中村屋_実物メモ.md
# 実行：python make_naka.py e                               … 絵（assets/naka/mono.webp）だけを描く。看板の筆文字に日本語の書体が要るので Windows で動かす
#       python make_naka.py shape [kan=1]                   … 形だけ（bpy は要らない）。焼き込みの絵は仮の一様な明るさ
#       python make_naka.py bake [lm=1024] [n=64] [th=4] [kan=1]  … 焼き込む（Windows は blender_env の Blender 4.5、Linux は PyPI の bpy 4.5）
#       kan=1 はスマホ用の簡単な形 → assets/naka_s/。付けなければ assets/naka/。スマホ用は lm=512 で焼く
# 入力：この台本、make_goza.py、make_goza_bake.py、yuji_kata.py、assets/scene.json、assets/goza/ki.webp、assets/naka/mono.webp だけ
# 座標は世界と同じ（x, y, z）。壁の面は Kao（s＝外から見て左から右、y＝高さ、o＝外へ）
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read(); G_ = rd('make_goza.py'); BK = rd('make_goza_bake.py')
KAN = 'kan=1' in sys.argv[1:]; NA = 'naka_s' if KAN else 'naka'
def kae(s, *p):
    for a, b in p: assert a in s, '見つからない: ' + a; s = s.replace(a, b)
    return s
exec(kae(G_[:G_.index('# ========== 形 ==========')], ("'assets', 'goza')", f"'assets', '{NA}')"), ('A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4])', 'A0 = np.zeros(3); E_ = np.array([1., 0, 0])'), ('(k, 3)), 0, 2)', '(k, 3)), 0, 3.2)')))
import yuji_kata as Q
os.makedirs(OUT, exist_ok=True); NM = 1024; up = V(0, 1, 0)
# 絵の中の場所 (x, y, 幅, 高さ)
MM = {'kabe': (2, 2, 330, 330), 'kabet': (336, 2, 330, 330), 'm0': (670, 2, 176, 120), 'm1': (848, 2, 174, 120), 'm2': (670, 124, 100, 124), 'm3': (772, 124, 100, 124), 'to': (874, 124, 148, 160), 'ita': (2, 336, 664, 64), 'ita2': (2, 402, 664, 64), 'kawara': (670, 286, 200, 200), 'ishi': (874, 286, 148, 148), 'iwa': (2, 468, 300, 120), 'kawa': (304, 468, 120, 120), 'maruta': (426, 468, 240, 120), 'kiri': (670, 488, 100, 100), 'yu': (772, 488, 98, 98), 'muji': (874, 438, 40, 40), 'shiro': (918, 438, 40, 40), 'fuda': (874, 488, 100, 100),
      'eda0': (2, 592, 420, 210), 'eda1': (2, 806, 420, 210), 'ji1': (430, 592, 120, 400), 'ji2': (554, 592, 70, 160), 'kan': (630, 592, 390, 96), 'kan2': (630, 692, 180, 84), 'mado4': (820, 692, 200, 120), 'maku': (630, 780, 150, 110)}
def muv(k, a=0, b=0, c=1, d=1): x, y, w, h = MM[k]; x += 1; y += 1; w -= 2; h -= 2; return [(x + a * w) / NM, 1 - (y + (1 - b) * h) / NM, (x + c * w) / NM, 1 - (y + (1 - d) * h) / NM]

# ==================== 絵（全部、計算と手元の書体で描く。写真は使っていない） ====================
def e():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    R = np.random.default_rng(11); A = Image.new('RGBA', (NM, NM), (46, 60, 34, 0))
    def put(k, im): x, y, w, h = MM[k]; im = im.resize((w, h), Image.LANCZOS).convert('RGBA'); A.paste(im, (x, y))
    def mura(w, h, s, k=1):      # なめらかなむら（−1〜1）
        n = np.uint8(R.random((max(2, h // s + 2), max(2, w // s + 2))) * 255); return (np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC), float) / 127.5 - 1) * k
    def iro(c, w, h, *m):
        a = np.ones((h, w, 3)) * np.array(c, float)
        for q in m: a *= (1 + q)[..., None]
        return Image.fromarray(np.uint8(a.clip(0, 255)))
    def fo(sz, *n):
        for q in (*n, 'HGRGY.TTC', 'yumindb.ttf'):
            if os.path.exists('C:/Windows/Fonts/' + q): return ImageFont.truetype('C:/Windows/Fonts/' + q, sz)
        sys.exit('筆文字の書体が無い。Windows で python make_naka.py e を動かして、mono.webp を渡す')
    w = h = 330      # 塗り壁：黄みのベージュ。細かいざらつきと、うすい雨のあと
    for k in ('kabe', 'kabet'):
        im = iro((214, 184, 134), w, h, mura(w, h, 60, .025), mura(w, h, 14, .02), R.normal(0, .022, (h, w)), mura(w, h, 7, .015))
        if k == 'kabet':
            d = ImageDraw.Draw(im)
            for i in range(5): d.line((33 + i * 66, 0, 33 + i * 66, h), fill=(176, 148, 104), width=2)
        put(k, im)
    def mado(k, w, h, n, siro, waku=5):      # 窓：暗いガラス、白いカーテン・障子の戸、細い枠
        w, h = w * 2, h * 2; a = np.ones((h, w, 3)) * np.array((38, 44, 50.)); a += np.linspace(34, 0, h)[:, None, None] * np.array((.8, 1, 1.15)); im = Image.fromarray(np.uint8(a.clip(0, 255))); d = ImageDraw.Draw(im); q = w / n
        for i in siro:
            d.rectangle((i * q, 0, (i + 1) * q, h), fill=(206, 204, 194))
            for j in range(9): x = i * q + (j + .5) * q / 9; d.line((x, 0, x, h), fill=(188, 186, 176), width=3)
            d.rectangle((i * q, h * .80, (i + 1) * q, h), fill=(150, 150, 146))
        for i in range(n + 1): d.rectangle((i * q - waku, 0, i * q + waku, h), fill=(48, 38, 32))
        for y in (0, h * .18, h): d.rectangle((0, y - waku, w, y + waku), fill=(48, 38, 32))
        put(k, im)
    mado('m0', 176, 120, 2, (1,)); mado('m1', 174, 120, 4, (0, 2)); mado('m2', 100, 124, 2, ()); mado('m3', 100, 124, 2, (0,)); mado('mado4', 200, 120, 4, (1, 2))
    w, h = MM['to'][2] * 2, MM['to'][3] * 2; im = Image.new('RGB', (w, h), (118, 92, 60)); d = ImageDraw.Draw(im)      # 玄関の格子戸（奥は明るいすりガラス）
    for i in range(22): x = i * w / 21; d.rectangle((x - 4, 0, x + 4, h), fill=(44, 32, 26))
    for y in (0, .30, .62, 1): d.rectangle((0, y * h - 8, w, y * h + 8), fill=(40, 29, 24))
    for x in (0, .5, 1): d.rectangle((x * w - 10, 0, x * w + 10, h), fill=(38, 28, 23))
    d.rectangle((0, .78 * h, w, h), fill=(42, 31, 26)); put('to', im)
    for k in ('ita', 'ita2'):      # 階の間の帯：風雨で灰色になった縦張りの板。1枚ずつ色が違う
        w, h = 1328, 128; a = np.zeros((h, w, 3)); x = 0
        while x < w:
            b = int(R.uniform(20, 36)); c = np.array([(122, 98, 86), (108, 90, 82), (138, 118, 106), (96, 74, 64), (128, 100, 82)][R.integers(0, 5)], float) * R.uniform(.82, 1.12); g = R.normal(0, .06, (1, min(b, w - x), 1)); a[:, x:x + b] = c * (1 + g); a[:, x:x + 2] *= .5; x += b
        a *= 1 + mura(w, h, 40, .12)[..., None]; a *= np.linspace(1.08, .86, h)[:, None, None]; a[:6] *= .55; a[-6:] *= .6; put(k, Image.fromarray(np.uint8(a.clip(0, 255))))
    w = h = 400; yy, xx = np.mgrid[0:h, 0:w]; u = xx / 400 * 8 % 1; v = yy / 400 * 8 % 1; s = .62 + .5 * np.sin(np.pi * np.clip(u / .8, 0, 1)) * (u < .8) + .25 * (u >= .8); a = np.array((112, 114, 118.)) * (s * (.62 + .45 * np.clip(v * 6, 0, 1)) * (1 + mura(w, h, 50, .12)))[..., None]; put('kawara', Image.fromarray(np.uint8(a.clip(0, 255))))      # いぶし瓦 8列×8段
    w = h = 296; im = iro((132, 130, 124), w, h, mura(w, h, 30, .10), R.normal(0, .05, (h, w))); d = ImageDraw.Draw(im)      # 玄関までの敷石
    for y in (0, 98, 198, 296): d.line((0, y, w, y), fill=(70, 68, 62), width=6)
    for x, y0, y1 in ((150, 0, 98), (90, 98, 198), (210, 98, 198), (170, 198, 296)): d.line((x, y0, x, y1), fill=(70, 68, 62), width=6)
    put('ishi', im); w, h = 300, 120; put('iwa', iro((104, 100, 94), w, h, mura(w, h, 26, .28), mura(w, h, 8, .16), R.normal(0, .07, (h, w))))
    w = h = 120; put('kawa', iro((104, 88, 74), w, h, mura(w, h, 8, .22), np.tile(R.normal(0, .12, (1, w)), (h, 1))))
    w, h = 480, 240; a = np.asarray(iro((172, 158, 138), w, h, np.tile(np.asarray(Image.fromarray(np.uint8(R.random((h, 1)) * 255)).resize((1, h)), float) / 255 * .22 - .11, (1, w)), mura(w, h, 60, .10))); im = Image.fromarray(a); d = ImageDraw.Draw(im)      # 丸太：乾いて白っぽい木と、細い割れ
    for _ in range(26): x, y = R.uniform(0, w), R.uniform(0, h); P = [(x + i * 14, y + R.normal(0, 3)) for i in range(int(R.integers(3, 12)))]; d.line(P, fill=(84, 68, 54), width=int(R.integers(1, 4)))
    put('maruta', im); im = iro((86, 68, 54), 200, 200, mura(200, 200, 40, .2), R.normal(0, .06, (200, 200))); d = ImageDraw.Draw(im)
    for r in range(12, 150, 9): d.ellipse((104 - r, 96 - r, 104 + r, 96 + r), outline=(62, 48, 38), width=2)
    put('kiri', im); put('yu', iro((128, 100, 78), 196, 196, mura(196, 196, 24, .10), mura(196, 196, 70, .10))); put('muji', iro((200, 200, 200), 40, 40)); put('shiro', iro((226, 222, 210), 40, 40))
    # 筆文字。透明な所は描かれない（naka.js の alphaTest）
    def tate(k, s, sz, c, g=0):
        x, y, w, h = MM[k]; im = Image.new('RGBA', (w, h), (*c, 0)); d = ImageDraw.Draw(im); f = fo(sz)
        for i, ch in enumerate(s): d.text((w / 2, h * (i + .5) / len(s)), ch, font=f, fill=(*c, 255), anchor='mm', stroke_width=g, stroke_fill=(*c, 255))
        A.paste(im, (x, y))
    tate('ji1', '中村屋', 114, (34, 30, 26), 1); tate('ji2', '旅館', 64, (34, 30, 26), 1)
    x, y, w, h = MM['kan']; im = iro((168, 128, 80), w, h, np.tile(mura(w, 1, 2, .10) * 0 + 0, (h, 1)), mura(w, h, 40, .08), np.tile(R.normal(0, .05, (h, 1)), (1, w))); d = ImageDraw.Draw(im); d.text((w / 2, h / 2 - 2), '中村屋旅館', font=fo(70), fill=(36, 26, 20), anchor='mm', stroke_width=1, stroke_fill=(36, 26, 20)); d.rectangle((0, 0, w - 1, h - 1), outline=(60, 42, 30), width=4); put('kan', im)
    x, y, w, h = MM['kan2']; im = iro((92, 66, 48), w, h, mura(w, h, 20, .10)); d = ImageDraw.Draw(im); d.text((w / 2, h / 2 - 2), '中村屋', font=fo(54), fill=(228, 220, 204), anchor='mm', stroke_width=1, stroke_fill=(228, 220, 204)); put('kan2', im)
    im = iro((206, 200, 186), 200, 200, mura(200, 200, 30, .06)); d = ImageDraw.Draw(im); f = fo(42, 'yumindb.ttf')      # 家の形の木札。右の行から縦に「わたの湯」「源泉」
    for s, x0, y0, st in (('わたの湯', 138, 34, 44), ('源泉', 62, 56, 62)):
        for i, ch in enumerate(s): d.text((x0, y0 + st * i), ch, font=f, fill=(40, 34, 30), anchor='mm', stroke_width=1, stroke_fill=(40, 34, 30))
    put('fuda', im); im = iro((118, 40, 46), 150, 110, mura(150, 110, 20, .06)); d = ImageDraw.Draw(im); d.rectangle((38, 0, 112, 110), fill=(196, 170, 140)); put('maku', im)      # 平屋の窓の張り紙（色だけ。広告の絵や文字は写していない）
    for k in ('eda0', 'eda1'):      # モミの枝：左が幹の側。中の軸から小枝が前へ出て、細い葉が並ぶ
        x, y, w, h = MM[k]; W2, H2 = w * 2, h * 2; im = Image.new('RGBA', (W2, H2), (58, 76, 42, 0)); d = ImageDraw.Draw(im); cy = H2 / 2
        def ha(p, q, L, c0):      # 軸 p→q の両側に葉
            l = math.dist(p, q); n = max(3, int(l / 4.2)); t = math.atan2(q[1] - p[1], q[0] - p[0]); d.line((p, q), fill=(92, 74, 52, 255), width=4)
            for i in range(n):
                u = i / n; o = (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u); m = L * (1 - .45 * u) * R.uniform(.8, 1.15)
                for sg in (-1, 1): a = t + sg * R.uniform(.75, 1.05); g = c0 * R.uniform(.78, 1.2) * (1 + .35 * u); d.line((o, (o[0] + math.cos(a) * m, o[1] + math.sin(a) * m)), fill=(*[int(min(255, v)) for v in g], 255), width=5)
        c0 = np.array((88, 100, 56.)) if k == 'eda0' else np.array((74, 92, 54.)); n = 11
        for i in range(n):
            u = .04 + .86 * i / n; o = (W2 * u, cy + math.sin(u * 3) * 8)
            for sg in (-1, 1):
                L = H2 * .50 * (1 - u * .78) * min(1, .55 + u * 2.4) * R.uniform(.85, 1.02); a = sg * R.uniform(.80, .98); q = (min(W2 - 14, o[0] + math.cos(a) * L), o[1] + math.sin(a) * L); ha(o, q, 20, c0)
                if L > 90: b = (o[0] + (q[0] - o[0]) * .5, o[1] + (q[1] - o[1]) * .5); ha(b, (min(W2 - 14, b[0] + L * .42), b[1] + sg * L * .08), 17, c0)
        ha((0, cy), (W2 - 16, cy + 6), 22, c0); d.line(((0, cy), (W2 * .6, cy + 6)), fill=(96, 76, 56, 255), width=8); A.paste(im.resize((w, h), Image.LANCZOS), (x, y))
    # 透明な所の色を、となりの葉の色に寄せる（縮めた絵で枝のふちが黒や白に光らないように）
    a = np.asarray(A).copy(); m = a[..., 3] < 8; a[m, :3] = np.where((np.arange(NM)[:, None] > 590)[..., None] & (np.arange(NM)[None, :] < 426)[..., None], (66, 88, 46), (190, 162, 116))[m]; A = Image.fromarray(a); A.save(f'{HERE}/../assets/naka/mono.webp', quality=74, alpha_quality=80, method=6, exact=True); print('mono.webp', os.path.getsize(f'{HERE}/../assets/naka/mono.webp') // 1024, 'KB')
if 'e' in ARG: os.makedirs(f'{HERE}/../assets/naka', exist_ok=True); e(); sys.exit()

# ==================== 形 ====================
L2 = math.dist; KURO = np.array([.27, .43, .62]); CHA = np.array([.52, .74, 1.05]); SIRAKI = np.array([1.5, 2.7, 3.2]); BO = []      # BO＝焼くときに影を作らせない物（葉・切り抜きの文字）の頂点の範囲
H = Hw
PL = [(-48.34, -76.55), (-33.74, -93.04), (-37.36, -96.23), (-38.2, -95.29), (-40.73, -97.51), (-55.39, -80.96), (-52.3, -78.24), (-51.41, -79.25)]      # 建物の輪郭（地図 912422973）。K＝広場側の左の角から時計回り
K, KQ, C1, C2, C3, PJ, J, KK = PL
def kao(a, b): return Kao(a, (b[0] - a[0], b[1] - a[1])), L2(a, b)
RT = 27.9; T_ = [26.9 - 3.35 * i for i in range(4)]; YB = 10.6      # 屋上の高さ、各階の窓の上端、壁の下端。階の高さ 3.35m は写真から測った推定
def hari(f, s0, s1, y0, y1, o, key, c, step=2.4, col=1, vh=2.4, glow=0):      # 絵を step ごとに分けて張る
    n = max(1, round((s1 - s0) / step))
    for i in range(n): a, b = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; u = muv(key, 0, 0, 1, min(1, (y1 - y0) / vh)); u = [u[2], u[1], u[0], u[3]] if rng.random() < .5 else u; f.rect('mono', a, b, y0, y1, o, u, c, col=np.ones(3) * col * rng.uniform(.985, 1.015), glow=glow)
def men_kabe(f, L, y0, key='kabe', dens=24, obi=True):      # 1つの壁の面：塗り壁4段と、階の間の板の帯
    c = f.men(0, L, y0, RT, 0, dens); ys = [y0] + [t - 2.95 for t in T_[2::-1]] + [RT]
    for a, b in zip(ys, ys[1:]):
        m = max(1, math.ceil((b - a) / 3.4))
        for j in range(m): hari(f, 0, L, a + (b - a) * j / m, a + (b - a) * (j + 1) / m, 0, key, c, 2.6, vh=3.4)
    if obi:
        for t in T_[:3]:
            b0, b1 = t - 2.93, t - 2.28; n = max(1, round(L / 5.5))
            for i in range(n): a, b = L * i / n, L * (i + 1) / n; q = min(1, (b - a) / 6.6); u = rng.random() * (1 - q); f.rect('mono', a, b, b0, b1, .035, muv(('ita', 'ita2')[i % 2], u, 0, u + q, 1), c)
            for y, w_ in ((b0, -up), (b1, up)): quad('mono', f.P(0, y, 0), f.e * L, f.n * .035, w_, muv('ita', 0, .4, 1, .6), c, col=.6)
    return c
def mado(f, s0, s1, t, key, h=1.95, kawara=False, glow=1.0, rail=True, hs=.42):
    """窓：壁から 16cm 出た黒い木の枠、手すり、板のひさし。ガラスは壁のすぐ外に置く（焼く面が枠の中に埋もれないように）"""
    y0, y1 = t - h, t - .12; D_ = .16; w = .07; c = f.men(s0, s1, y0, y1, .02, 20); f.rect('mono', s0, s1, y0, y1, .05, muv(key), c, glow=glow * rng.uniform(.75, 1.1) if rng.random() < .72 else .12, gloss=1)
    for a, b, d_, e_ in ((s0 - w, s0, y0 - w, y1 + w), (s1, s1 + w, y0 - w, y1 + w), (s0, s1, y0 - w, y0), (s0, s1, y1, y1 + w)): f.box('ki', a, b, d_, e_, 0, D_, faces='xXyYZ' if b - a < .1 else 'yYZ', dens=10, col=KURO)
    if rail:
        cr = f.men(s0 - .05, s1 + .05, y0 - .02, y0 + .52, D_ + .05, 12); n = max(3, round((s1 - s0) / (.30 if KAN else .15)))
        for y in (y0 + .04, y0 + .50): f.box('ki', s0 - .06, s1 + .06, y - .03, y + .03, D_ + .02, D_ + .08, faces='yYZ' if KAN else 'xXyYZ', c=cr, col=KURO)
        for i in range(n + 1): s = s0 + (s1 - s0) * i / n; f.box('ki', s - .016, s + .016, y0 + .06, y0 + .48, D_ + .03, D_ + .06, faces='Z' if KAN else 'xXZ', c=cr, col=KURO)
    a, b = s0 - .16, s1 + .16; yt, ye = t + .22, t + .04; X = f.n * hs - up * (yt - ye); cu = None      # ひさし：手前へ下がる板（表3枚目の段は瓦）
    quad('mono' if kawara else 'ki', f.P(a, yt, 0), f.e * (b - a), X, up, muv('kawara', 0, 0, min(1, (b - a) / 2.4), .25) if kawara else hari_uv(b - a, hs), cu, 12, .9 if kawara else KURO * 1.15); quad('ki', f.P(a, yt - .06, 0), f.e * (b - a), X, -up, hari_uv(b - a, hs), cu, 8, KURO)
    P0 = f.P(a, yt - .06, 0) + X; quad('ki', P0, f.e * (b - a), up * .06, f.n, hari_uv(b - a, .06), None, 10, KURO * 1.1)
    for s, g in ((a, -1), (b, 1)): quad('ki', f.P(s, yt - .06, 0), X, up * .06, f.e * g, hari_uv(hs, .06), None, 8, KURO)
# ---------- 広場側の長い面（約22m） ----------
F, L = kao(K, KQ); men_kabe(F, L, YB, dens=22); SK = 5.2
for i, t in enumerate(T_):
    if i < 3:
        mado(F, 1.0, 2.45, t, 'm3', glow=.9); s0, s1 = ((6.35, 9.2), (6.25, 9.15), (6.1, 9.05))[i]; mado(F, s0, s1, t, 'm1'); s0, s1 = ((12.3, 14.7), (12.1, 14.55), (11.35, 14.4))[i]; mado(F, s0, s1, t, 'm0' if i < 2 else 'mado4'); mado(F, 17.65, 19.0, t, 'm2', glow=.5)
    else:
        for s0, s1, k in ((.9, 2.1, 'm3'), (6.05, 8.25, 'm1'), (9.7, 11.4, 'm0'), (12.7, 14.1, 'm3'), (15.2, 17.15, 'm0')): mado(F, s0, s1, t, k, h=1.75, rail=False)
f = F; ch = f.men(3.2, 5.1, 20.6, 24.2, .0, 14); BO0 = NV['mono']; f.rect('mono', 3.36, 4.16, 21.29, 23.95, .02, muv('ji1'), ch); f.rect('mono', 4.33, 4.80, 22.75, 23.82, .02, muv('ji2'), ch); BO.append((BO0, NV['mono']))      # 壁の筆文字（板の帯 20.62〜21.27 と 23.97〜 の間に収める。前は「屋」の下が帯に隠れた）：左に「中村屋」、右に小さく「旅館」
f.box('ki', SK - .06, SK + .06, YB, RT - .4, .0, .12, faces='xXZ', dens=8, col=CHA)      # たてどい
# ---------- 玄関側（坂の上）の2つの面と、間の段 ----------
F2, l2 = kao(KK, K); men_kabe(F2, l2, YB + 1, 'kabet')
F3, l3 = kao(PJ, J); men_kabe(F3, l3, YB + 1.5, 'kabet')
for i, t in enumerate(T_): mado(F2, .30, 3.12, t, 'm1' if i % 2 else 'm0', kawara=i > 1, h=1.95 if i < 3 else 1.75, hs=.5)
for i, t in enumerate(T_[:3]): mado(F3, .88, 3.22, t, 'm0' if i % 2 else 'm1', kawara=i == 2, hs=.5)
for a, b, y in ((J, KK, YB + 1.5), (KQ, C1, YB), (C1, C2, YB), (C2, C3, YB), (C3, PJ, YB + 1.5)): f, l = kao(a, b); men_kabe(f, l, y, dens=7, obi=(a, b) != (C1, C2))      # 横と裏は写真で見えないので、窓の無い壁【推定】
# ---------- 屋上：平らな屋根と、茶色の鼻隠し ----------
def poly_yane(P, y, key, col):      # 凹みのある多角形を、耳を切って三角形に分ける
    I = list(range(len(P))); cr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); ar = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in I); I = I if ar > 0 else I[::-1]; T = []
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(a, b, c) > 1e-7 and not any(cr(a, b, q) >= 0 and cr(b, c, q) >= 0 and cr(c, a, q) >= 0 for q in I if q not in (a, b, c)): T.append((a, b, c)); I.pop(k); break
        else: raise SystemExit('屋根を分けられない')
    T.append(tuple(I)); p = np.array([[x, y, z] for x, z in P]); lo, hi_ = p.min(0), p.max(0); c = chart(lo + V(0, 0, hi_[2] - lo[2]), V(hi_[0] - lo[0], 0, 0), V(0, 0, lo[2] - hi_[2]), 6); u = muv(key); uv = np.array([[u[0] + (q[0] - lo[0]) / (hi_[0] - lo[0]) * (u[2] - u[0]), u[1] + (q[2] - lo[2]) / (hi_[2] - lo[2]) * (u[3] - u[1])] for q in p]); emit('mono', p, np.tile(up, (len(p), 1)), uv, c, on(c, p), np.ones(3) * col, [i for t in T for i in (t[0], t[2], t[1])])
poly_yane(PL, RT, 'muji', np.array([.30, .28, .27]))
for s0, s1, y, o in ((-.12, SK, RT - .50, .30), (SK, L + .12, RT - .38, .36)): F.box('ki', s0, s1, y, y + .46, 0, o, faces='xXyYZ', dens=8, col=CHA * .9)      # 広場側だけ、左から5.2m の所で段がつく
for a, b in ((PJ, J), (J, KK), (KK, K), (KQ, C1), (C1, C2), (C2, C3), (C3, PJ)): f, l = kao(a, b); f.box('ki', 0, l, RT - .16, RT + .06, 0, .07, faces='xXyYZ', dens=8, col=CHA * .8)
# ---------- 玄関：瓦のひさし、柱、格子戸、木の看板 ----------
PS = F3.P(2.35, 0, 1.0); FL = max(H(*F3.P(s, 0, o)[[0, 2]]) for s in (1.0, 3.8) for o in (.2, 1.6)) + .10; CY = 17.25      # FL＝玄関の床（標高データの地面の少し上）
D0, D1 = 1.05, 3.80; ct = F3.men(D0, D1, FL, FL + 2.45, .02, 24); F3.rect('mono', D0, D1, FL, FL + 2.45, .05, muv('to'), ct, glow=1.1, gloss=.3); F3.rect('mono', D0, D1, FL + 2.45, CY + .1, .05, muv('muji'), ct, col=np.array([.035, .03, .028]))
for s in (D0 - .16, D1): F3.box('ki', s, s + .16, FL, CY + .1, 0, .16, faces='xXZ', dens=14, col=KURO)
for s in (.55, 4.02): F3.box('ki', s - .09, s + .09, FL - .4, CY, 1.12, 1.30, faces='xXzZ', dens=14, col=KURO); F3.box('ki', s - .06, s + .06, CY - .26, CY - .08, 0, 1.15, faces='xXy', dens=10, col=KURO)
F3.box('ki', -.30, 4.65, CY - .20, CY, 1.10, 1.32, faces='xXyYzZ', dens=12, col=KURO)
yt, ye, o1 = CY + .62, CY + .02, 1.62; X = F3.n * o1 - up * (yt - ye); WY = 5.15
for i in range(2): quad('mono', F3.P(-.45 + WY * i / 2, yt, 0), F3.e * WY / 2, X, up, muv('kawara', 0, 0, 1, .72), None, 14, 1)
quad('ki', F3.P(-.45, yt - .12, 0), F3.e * WY, X, -up, hari_uv(WY, .85), None, 10, KURO * 1.2); quad('mono', F3.P(-.45, yt - .12, 0) + X, F3.e * WY, up * .12, F3.n, muv('kawara', 0, 0, 1, .06), None, 10, .85)
for s, g in ((-.45, -1), (-.45 + WY, 1)): quad('ki', F3.P(s, yt - .12, 0), X, up * .12, F3.e * g, hari_uv(1.7, .12), None, 8, KURO)
F3.box('ki', 1.18, 3.42, CY - .66, CY - .16, .92, .96, faces='xXyYz', dens=10, col=KURO); F3.rect('mono', 1.18, 3.42, CY - .66, CY - .16, .965, muv('kan'), None, dens=22, glow=.10)      # 看板「中村屋旅館」
AK = [tuple(F3.P(s, CY - .42, 1.02)) for s in (.92, 3.68)]      # 玄関の軒下の、つり下げた灯 2つ（写真に小さく写る。明るさは推定）
for q in AK: box3('mono', V(*q) - V(.08, .13, .08), (.16, 0, 0), (0, .26, 0), (0, 0, .16), 'xXyYzZ', None, 10, 1.1, 'shiro'); b = B['mono']['k']; b[-6:] = [np.tile([1.8, 0], (4, 1))] * 6
F3.box('mono', -.35, 4.55, FL - .7, FL, 0, 1.55, faces='xXYZ', dens=10, key='muji', col=.45); F3.rect('ki', -.40, .50, FL, FL + 2.0, 1.2, hari_uv(.9, .8), None, dens=12, col=KURO * 1.1); quad('ki', F3.P(-.40, FL, 1.18), F3.e * .9, up * 2.0, -F3.n, hari_uv(.9, .8), None, 8, KURO)      # 床、左の板の目隠し
quad('mono', F3.P(1.0, FL + .006, .1), F3.e * 2.85, F3.n * 1.4, up, muv('muji'), None, 8, np.array([.22, .46, .40]))      # 緑の敷物
# 玄関から坂の道までの敷石と、両脇の石
a0, a1 = F3.P(2.4, 0, 1.5)[[0, 2]], np.array([-60.0, -73.4]); lp = L2(a0, a1); ep = (a1 - a0) / lp; np_ = np.array([-ep[1], ep[0]]); n = 5 if KAN else 8; yp = lambda t: (FL - .12) * (1 - t) ** 2 + (H(*(a0 + (a1 - a0) * t)) + .06) * (1 - (1 - t) ** 2); PT = lambda t, d: (lambda q: V(q[0], max(yp(t), H(*q) + .04), q[1]))(a0 + (a1 - a0) * t + np_ * d); MI = []
for i in range(n):
    t0, t1 = i / n, (i + 1) / n; A_, B_, C_, D_ = PT(t0, -.95), PT(t0, .95), PT(t1, .95), PT(t1, -.95); y0, y1 = max(A_[1], B_[1]), max(C_[1], D_[1]); A_[1] = B_[1] = y0; C_[1] = D_[1] = y1; quad('mono', A_, B_ - A_, D_ - A_, up, muv('ishi'), None, 10, rng.uniform(.92, 1.06)); MI.append((A_, B_, C_, D_))
    for P_, U_, w_ in ((A_, D_ - A_, V(-np_[0], 0, -np_[1])), (B_, C_ - B_, V(np_[0], 0, np_[1]))): quad('mono', P_ - up * .5, U_, up * .5, w_, muv('iwa', 0, 0, .6, .6), None, 6, .8)
def iwa(x, y, z, r, key='iwa', hh=1.0, dens=10):      # いびつな石（下は埋める）
    n = 5 if KAN else 6; a0 = rng.random() * 6; j = rng.uniform(.78, 1.2, (3, n)); o = V(x, y, z); P = [[o + V(math.sin(a0 + i / n * 6.283) * q * r * j[t, i], h * r * hh * j[t, 0], math.cos(a0 + i / n * 6.283) * q * r * j[t, i]) for i in range(n)] for t, (q, h) in enumerate(((1.0, -.35), (.98, .30), (.55, .72)))]; X = np.array([p for q in P for p in q] + [o + up * r * hh * .82]); c = chart(o + V(-r, r * hh * 1.0, r), (2 * r, 0, 0), (0, 0, -2 * r), dens); nn = np.array([nrm((p - o) * V(1, 1.1, 1) + up * r * .15) for p in X]); u0, v0 = rng.random(2) * .6; a, b, c1, d1 = muv(key, u0, v0, u0 + .4, v0 + .4); uv = np.array([[a + (c1 - a) * (p[0] - x + r) / (2.4 * r), b + (d1 - b) * (p[2] - z + (p[1] - y) + r) / (3.4 * r)] for p in X]); uv = np.clip(uv, [a, b], [c1, d1])
    I = [t for q in range(2) for i in range(n) for t in (q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, q * n + i, (q + 1) * n + (i + 1) % n, (q + 1) * n + i)] + [t for i in range(n) for t in (2 * n + i, 2 * n + (i + 1) % n, 3 * n)]; emit('mono', X, nn, uv, c, on(c, X), np.ones(3) * rng.uniform(.72, 1.1), I)
for i in range(8 if KAN else 16): t = .06 + .86 * (i // 2) / (3.5 if KAN else 7.5); d = (1.45 if i % 2 else -1.45) + rng.uniform(-.12, .12); q = a0 + (a1 - a0) * t + np_ * d; iwa(q[0], H(*q), q[1], rng.uniform(.38, .62), hh=.95)
q = a0 + (a1 - a0) * .80 + np_ * (-1.5 if (a0 + np_ * -1.5)[0] > a0[0] else 1.5); f = Kao(q, (np_[0], np_[1]) if np.cross(V(np_[0], 0, np_[1]), up) @ V(ep[0], 0, ep[1]) > 0 else (-np_[0], -np_[1])); g = H(*q) + .55      # 庭の小さな木札「中村屋」
f.box('ki', -.36, .36, g, g + .34, -.03, 0, faces='xXyYz', dens=10, col=KURO); f.rect('mono', -.36, .36, g, g + .34, .003, muv('kan2'), None, dens=20)
for s in (-.28, .28): f.box('ki', s - .025, s + .025, g - .7, g + .42, -.07, -.02, faces='xXzZ', dens=8, col=KURO)
# ---------- 手前の平屋（瓦屋根、黒い板壁）と、庭の板塀 ----------
N_P = [(-51.16, -78.0), (-53.79, -75.02), (-52.08, -73.52), (-49.46, -76.5)]; g0 = min(H(*p) for p in N_P) - .3; gy = max(H(*p) for p in N_P); ye = gy + 2.15; yr = ye + 1.0
for i in range(4):
    a, b = N_P[i], N_P[(i + 1) % 4]; f, l = kao(a, b)
    if f.n @ (V(a[0], 0, a[1]) - V(-51.62, 0, -75.76)) < 0: f, l = kao(b, a)
    c = f.men(0, l, g0, ye, 0, 14); f.rect('mono', 0, l, g0, gy + .75, 0, muv('kabe', 0, 0, 1, .4), c, col=1.02)      # 腰から下は塗り壁
    f.rect('ki', -.02, l + .02, gy + .75, ye - .04, .02, hari_uv(l, .85), c, col=np.array([.36, .42, .66])); n = max(1, round(l / .9))
    for j in range(n + 1): s = .03 + (l - .06) * j / n; f.box('ki', s - .04, s + .04, gy + .7, ye - .10, .02, .06, faces='xXZ', c=c, col=KURO)
    f.box('ki', 0, l, gy + .70, gy + .78, .0, .08, faces='yYZ', c=c, col=KURO)
    if l > 3: f.rect('mono', 1.0, 2.5, gy + .90, gy + 1.75, .045, muv('maku'), c)
    else:
        mt = f.P(l / 2, yr - .06, 0); men_poly('ki', [f.P(0, ye, 0), f.P(l, ye, 0), mt], f.n, None, chart(f.P(0, ye, .05), f.e * l, up * (yr - ye), 8), KURO)
m0, m1 = [(np.array(N_P[i]) + np.array(N_P[j])) / 2 for i, j in ((0, 3), (1, 2))]; ex = nrm(V(m1[0] - m0[0], 0, m1[1] - m0[1])); n3 = V(-ex[2], 0, ex[0]); l = L2(m0, m1) + .7
for sg in (1, -1):
    Pq = V(m0[0], yr, m0[1]) - ex * .35; Xq = n3 * sg * 1.65 - up * (yr - ye) * 1.65 / 1.14
    for i in range(2): quad('mono', Pq + ex * l * i / 2, ex * l / 2, Xq, up, muv('kawara', 0, 0, 1, .8), None, 12, 1)
    quad('ki', Pq - up * .1, ex * l, Xq, -up, hari_uv(l, .8), None, 7, KURO * 1.2); quad('mono', Pq - up * .1 + Xq, ex * l, up * .1, n3 * sg, muv('kawara', 0, 0, 1, .06), None, 8, .8)
    for q, g in ((Pq, -1), (Pq + ex * l, 1)): quad('ki', q - up * .1, Xq, up * .1, ex * g, hari_uv(1.9, .1), None, 7, KURO)
box3('mono', V(m0[0], yr - .02, m0[1]) - ex * .37 - n3 * .11, ex * (l + .04), up * .14, n3 * .22, 'xXYzZ', None, 8, .8, 'kawara')
fa, fb = F.P(-1.3, 0, 1.55), F.P(3.6, 0, 1.55); f, l = kao(fa[[0, 2]], fb[[0, 2]]); g = min(H(*fa[[0, 2]]), H(*fb[[0, 2]])) - .2; ht = max(H(*fa[[0, 2]]), H(*fb[[0, 2]])) + 1.55; c = f.men(0, l, g, ht, .0, 12); cu = chart(f.P(l, g, -.09), -f.e * l, up * (ht - g), 6)
for i in range(6):
    a, b = g + (ht - g) * i / 6 + .02, g + (ht - g) * (i + 1) / 6 - .02; f.rect('ki', 0, l, a, b, .02, hari_uv(l, b - a), c, col=np.array([.34, .33, .36])); quad('ki', f.P(0, a, -.02), f.e * l, up * (b - a), -f.n, hari_uv(l, b - a), cu, 8, np.array([.34, .33, .36])); quad('ki', f.P(0, b, -.02), f.e * l, f.n * .04, up, hari_uv(l, .04), c, 8, .3)
for i in range(4): s = .04 + (l - .08) * i / 3; f.box('ki', s - .04, s + .04, g, ht + .04, -.05, .05, faces='xXYzZ', dens=8, col=KURO * .8)
# ---------- モミの木 ----------
TREE = []; TOP_ = [Q.SOTO_N[i] for i in range(1, 5)] + [Q.UCHI_N[i] for i in range(4, 0, -1)]
def naka_(P, x, z):
    r = False
    for i in range(len(P)):
        a, b = P[i], P[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: r = not r
    return r
def momi(x, z, y, h, r, y0, dan, eda, muki=(.75, .66), mae=.15):
    """x,z,y＝根元、h＝高さ、r＝いちばん広い所の半径、y0＝いちばん下の枝の高さ、dan＝枝の段の数、eda＝1段の枝の数。muki＝よく見られる向き（光を借りる面を置く側）、mae＝その面を葉の先からどれだけ前に置くか"""
    o = V(x, y, z); n = 5 if KAN else 7; rt = h * .016 + .02; m = V(muki[0], 0, muki[1]); sd = V(m[2], 0, -m[0]); TREE.append((x, y, z, h, r, y0)); ck = chart(o - sd * .3 + m * (r * .45 + .12) + up * .02, sd * .6, up * h * .5, 6)
    for i in range(n):      # 幹
        a, b = i / n * 6.283, (i + 1) / n * 6.283; da, db = V(math.sin(a), 0, math.cos(a)), V(math.sin(b), 0, math.cos(b)); P = np.array([o + da * rt - up * .1, o + db * rt - up * .1, o + db * rt * .15 + up * h * .96, o + da * rt * .15 + up * h * .96]); u = muv('kawa', 0, 0, .5, 1); emit('mono', P, np.array([da, db, db, da]), np.array([[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]), ck, on(ck, P), np.ones(3) * .8, [0, 1, 2, 0, 2, 3])
    cf = chart(o - sd * r + m * (r + mae) + up * y0, sd * 2 * r, up * (h - y0), 5); s_ = NV['mono']
    for j in range(dan):
        t = j / (dan - 1); yy = y0 + (h * .965 - y0) * t ** .92; R_ = r * (1 - t) ** .82 * (.80 + .20 * min(1, t * 5)) + .10; ne = max(3, round(eda * (1 - .45 * t))); a0 = j * 2.4 + rng.random()
        for i in range(ne):
            a = a0 + i / ne * 6.283 + rng.uniform(-.22, .22); q = R_ * rng.uniform(.58, 1.18); d = V(math.sin(a), 0, math.cos(a)); s = V(d[2], 0, -d[0]); el = rng.uniform(-.16, .14) + .55 * t ** 1.5; b = o + up * yy; k = b + d * q * .55 + up * q * .55 * (el - .10); e_ = b + d * q + up * q * (el + .02)
            if naka_(TOP_, e_[0], e_[2]) and e_[1] < 15.0: continue      # 通路の屋根に刺さる枝は省く
            w = q * .52; key = ('eda0', 'eda1')[int(rng.integers(0, 2))]; ro = rng.uniform(-.35, .35)
            for c_, wk in ((0, 1.0), (1, .8)):
                g = ro + c_ * 1.35; sv = s * math.cos(g) + up * math.sin(g); X = np.array([p + sv * w * wk * sg for p in (b, k, e_) for sg in (-1, 1)]); u = muv(key); uv = np.array([[u[0] + (u[2] - u[0]) * f_, (u[1], u[3])[sg]] for f_ in (0, .55, 1) for sg in (0, 1)]); nn = np.array([nrm(d * (.35 + .5 * f_) + up * .75) for f_ in (0, .55, 1) for _ in (0, 1)]); sh = (.50 + .32 * t); col = np.array([[c] * 3 for c in (sh * .62, sh * .62, sh, sh, sh * 1.28, sh * 1.28)]); emit('mono', X, nn, uv, cf, on(cf, X), col, [0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3])
    for a in (0, 1.571):      # てっぺんの芯
        s = V(math.sin(a), 0, math.cos(a)); q = h * .07 + .08; b = o + up * (h - q); X = np.array([b - s * q * .28, b + s * q * .28, b + s * q * .28 + up * q, b - s * q * .28 + up * q]); u = muv('eda0'); emit('mono', X, np.tile(up, (4, 1)), np.array([[u[0], u[1]], [u[0], u[3]], [u[2], u[3]], [u[2], u[1]]]), cf, on(cf, X), np.ones(3) * .95, [0, 1, 2, 0, 2, 3])
    BO.append((s_, NV['mono']))
mx, mz, _ = Q.KI_WA[1]; momi(mx, mz, Q.Y['F4'], 6.0, 1.75, .95, 12 if KAN else 13, 6 if KAN else 7)      # 4段目のモミ。高さ 6m は写真から（根元の石の輪は yuji にある）
momi(-48.15, -74.15, H(-48.15, -74.15), 8.8, 2.1, 1.9, 14 if KAN else 16, 6 if KAN else 7, (-.45, .89))      # 通路の上の端のモミ
for s, h in ((1.7, 4.6), (7.1, 4.0), (9.4, 4.4), (12.2, 4.7), (14.5, 4.5), (17.3, 5.0), (20.2, 5.3)):      # 旅館と通路の間に並ぶ若い木
    p = F.P(s, 0, 1.45); momi(p[0], p[2], H(p[0], p[2]), h + .45, 1.1, 1.6 if h > 4.2 else 1.3, 7 if KAN else 8, 4 if KAN else 5, mae=-.2)
# ---------- わたの湯源泉の足湯：丸太を彫った湯舟、木の樋、腰かけの板、家の形の木札、片側の石 ----------
WX, WZ, WY0 = -10.15, -85.72, Q.Y['F1']; WL, WR_ = 2.35, .37; y0, yw = WY0 - .06, WY0 + .56; n = 7 if KAN else 11; f = Kao((WX - WL / 2, WZ), (1, 0)); PF = [(-math.cos(a) * WR_, yw - math.sin(a) * (yw - y0)) for a in np.linspace(0, math.pi, n + 1)]      # 断面：上が平らな丸太。f は湯舟の線（外＝広場側 +z）
for i in range(n):
    (z0_, ya), (z1_, yb) = PF[i], PF[i + 1]; A_, B_ = V(WX - WL / 2, ya, WZ + z0_), V(WX - WL / 2, yb, WZ + z1_); nn = V(0, -(z1_ - z0_), 0) + V(0, 0, (yb - ya)); quad('mono', A_, (WL, 0, 0), B_ - A_, V(0, (ya + yb) / 2 - yw + .12, (z0_ + z1_) / 2) if abs(z0_ + z1_) > .02 else -up, muv('maruta', 0, i / n, 1, (i + 1) / n), None, 14, .95)
for sx in (-1, 1): X = [V(WX + sx * WL / 2, y, WZ + z) for z, y in PF]; men_poly('mono', X, (sx, 0, 0), 'kiri', chart(V(WX + sx * (WL / 2 + .01), y0, WZ + WR_ * sx), (0, 0, -2 * WR_ * sx), up * (yw - y0), 12), 1)
i0, i1, j0, j1 = WX - WL / 2 + .20, WX + WL / 2 - .42, WZ - .18, WZ + .18; x0_, x1_ = WX - WL / 2, WX + WL / 2; ct = chart(V(x0_, yw, WZ + WR_), (WL, 0, 0), (0, 0, -2 * WR_), 16); tb = yw - .40
for a, b, c_, d in ((x0_, x1_, j1, WZ + WR_), (x0_, x1_, WZ - WR_, j0), (x0_, i0, j0, j1), (i1, x1_, j0, j1)): quad('mono', V(a, yw, d), (b - a, 0, 0), (0, 0, c_ - d), up, muv('maruta', (a - x0_) / WL, (c_ - WZ + WR_) / .8, (b - x0_) / WL, (d - WZ + WR_) / .8), ct, 16, 1.12)
for P_, U_, w_ in ((V(i0, tb, j0), V(i1 - i0, 0, 0), (0, 0, 1)), (V(i0, tb, j1), V(i1 - i0, 0, 0), (0, 0, -1)), (V(i0, tb, j0), V(0, 0, j1 - j0), (1, 0, 0)), (V(i1, tb, j0), V(0, 0, j1 - j0), (-1, 0, 0))): quad('mono', P_, U_, up * .40, w_, muv('maruta', 0, .2, 1, .6), None, 12, .8)
quad('mono', V(i0, yw - .10, j1), (i1 - i0, 0, 0), (0, 0, j0 - j1), up, muv('yu'), None, 14, 1.0, gloss=.9)      # 湯。底の赤茶が透けて見える色
box3('mono', V(x0_ + .25, yw - .03, WZ - WR_ - .25), (WL - .1, 0, 0), up * .05, (0, 0, .24), 'xXyYzZ', None, 12, 1.05, 'maruta')      # 腰かけの板（店の側）
for x in (x0_ + .5, x1_ - .5): box3('ki', V(x, WY0 - .1, WZ - WR_ - .20), (.08, 0, 0), up * (yw - WY0 + .07), (0, 0, .12), 'xXzZ', None, 8, SIRAKI * .8)
box3('ki', V(x0_ - .26, WY0 - .1, WZ - .05), (.10, 0, 0), up * .98, (0, 0, .10), 'xXYzZ', None, 12, SIRAKI); a = V(x0_ - .22, yw + .23, WZ - .07); box3('ki', a, V(.62, -.10, 0), up * .13, (0, 0, .14), 'xXyYzZ', None, 12, SIRAKI * 1.05)      # 柱と樋
quad('mono', a + V(.60, -.30, .03), (.02, 0, .08), up * .22, (1, 0, 0), muv('yu'), None, 12, 1.4, gloss=1); quad('mono', a + V(.62, -.30, .11), (-.02, 0, -.08), up * .22, (-1, 0, 0), muv('yu'), None, 12, 1.4, gloss=1)      # 落ちる湯
fx, fy = x0_ - .42, WY0 + 1.02; box3('ki', V(fx - .02, WY0 - .1, WZ - .16), (.05, 0, 0), up * 1.2, (0, 0, .05), 'xXzZ', None, 10, SIRAKI); f = Kao((fx - .19, WZ - .10), (1, 0)); f.rect('mono', 0, .40, fy, fy + .40, .0, muv('fuda'), None, dens=24); quad('mono', f.P(0, fy, -.03), f.e * .40, up * .40, -f.n, muv('shiro'), None, 10, .8)
men_poly('mono', [f.P(0, fy + .40, 0), f.P(.40, fy + .40, 0), f.P(.20, fy + .56, 0)], f.n, 'shiro', chart(f.P(0, fy + .4, .01), f.e * .4, up * .16, 14), .9)
for sg in (-1, 1): p = f.P(.20, fy + .58, -.07); q = f.P(.20 + sg * .27, fy + .37, -.07); quad('ki', p, q - p, f.n * .12, up + f.e * sg, hari_uv(.35, .12), None, 14, SIRAKI); quad('ki', p - up * .025, q - p, f.n * .12, -up - f.e * sg, hari_uv(.35, .12), None, 8, SIRAKI * .8); quad('ki', p - up * .025 + f.n * .12, q - p, up * .025, f.n, hari_uv(.35, .03), None, 10, SIRAKI)
NI = (7, 2) if KAN else (13, 3)
for i in range(NI[0] * NI[1]): u = (i % NI[0] + rng.uniform(.2, .8)) / NI[0]; d = (i // NI[0] + rng.uniform(.2, .8)) / NI[1]; iwa(WX - WL / 2 - .5 + u * 3.3, WY0 - .02 + .14 * (1 - abs(d - .5) * 1.6), WZ + .56 + d * .75, rng.uniform(.13, .20) * (1.25 if KAN else 1), hh=.9, dens=9)      # 湯舟の広場側に積んだ丸い石

# ==================== まとめ（make_goza.py の後半。焼き込みは下で行う） ====================
del B['yane'], NV['yane']; TOU = []; DEN = []; jc = -1; T9 = G_[G_.index('# ---------- まとめ：焼き込み面の並べ方'):]
def shukka_s():      # スマホ用：PC用の新しい絵を縮めて置く。焼く前に必ず呼ぶ（後だと、前の回の古い絵の色で焼いてしまう）
    if KAN: from PIL import Image; Image.open(f'{OUT}/../naka/mono.webp').resize((768, 768), Image.LANCZOS).save(f'{OUT}/mono.webp', quality=68, alpha_quality=70, method=6, exact=True)
if not os.path.exists(f'{HERE}/../assets/naka/mono.webp'): sys.exit('assets/naka/mono.webp が無い。先に python make_naka.py e（Windows）')
shukka_s()
exec(kae(T9, ('goza.bin', f'{NA}.bin'), ('goza.json', f'{NA}.json'), ('col=1.6,', 'col=3.2,'), ("d['col'] / 1.6", "d['col'] / 3.2"), ("exec(open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read())", '')))

# ==================== 焼き込み：make_goza_bake.py を、材質の色・まわりの建物・灯りだけ替えて使う ====================
ix = lambda s: BK.index(s); i0 = ix("mk = flat('ki'"); i3 = ix('w = bpy.data.worlds'); i4 = ix('for i, (s, y, d_) in enumerate(DEN)'); i5 = ix("sc.render.engine = 'CYCLES'"); i6 = ix('ID = np.full'); i7 = ix('Yo = yogore(); ') + len('Yo = yogore(); ')
GX, GZ, GS_ = -66., -104., .5; GR = np.array([[H(GX + i * GS_, GZ + j * GS_) for i in range(130)] for j in range(90)])      # 足元の汚れを付けるための、地面の高さの表
exec(kae(BK[i6:i7], ('h = y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_)', 'h = y - GR[np.clip(((p[..., 2] - GZ) / GS_).astype(int), 0, 89), np.clip(((p[..., 0] - GX) / GS_).astype(int), 0, 129)]; h = np.where(h < 0, .5, h)'))); Yo = Yo.astype('f4'); del AB
import gc; gc.collect(); exec(BK[:i0])
mj = flat('ji', lin((140, 137, 132))); ms = flat('shiro', lin((205, 202, 194))); mc = flat('cha', lin((150, 110, 74))); mh = flat('ha', lin((58, 78, 44)))
def heikin(p): a = Image.open(p).convert('RGB'); return np.asarray(a.resize((512, 512), Image.BOX), 'f4') / 255
IMG = heikin(f'{OUT}/mono.webp'); KK_ = heikin(f'{OUT}/../goza/ki.webp').mean((0, 1)) ** 2.2
for k in D:
    d = D[k]; t = d['i'].reshape(-1, 3); g = d['k'][t[:, 0], 0]; c = np.clip(d['col'][t[:, 0]], 0, 3.2); hai = np.zeros(len(t), bool)
    if k == 'mono':
        for a, b in BO: hai |= (t[:, 0] >= a) & (t[:, 0] < b)      # 葉と切り抜きの文字は、四角い板のまま影を落とすと黒くなるので入れない
        q = d['uv'][t].mean(1); a = IMG[np.clip(((1 - q[:, 1]) * 512).astype(int), 0, 511), np.clip((q[:, 0] * 512).astype(int), 0, 511)] ** 2.2 * c
    else: a = np.tile(KK_, (len(t), 1)) * c
    a = np.clip(a, .01, .85); key = np.round(np.sqrt(a) * 6).astype(int)
    for u_ in np.unique(key[~hai], axis=0): m_ = ~hai & (key == u_).all(1); mkobj(k, d['p'], t[m_], flat(k, tuple(a[m_].mean(0))))
for x, y, z, h, r, y0 in TREE:      # モミは、葉の代わりに細い円すいで陰を作る（葉のすき間から光が抜ける分だけ、半径を4割5分にする。推定）
    n = 8; p = [(x + math.sin(i / n * 6.283) * r * .45, y + y0, z + math.cos(i / n * 6.283) * r * .45) for i in range(n)] + [(x, y + h, z)]; mkobj('momi', p, [q for i in range(n) for q in (i, (i + 1) % n, n)], mh)
def hiku(x, z):      # 焼くときだけの仮の地面は、床・敷石・広場の床より必ず下げる（床の上に出ると黒い丸になる）
    y = H(x, z) - .05
    for dx in (-1.1, 0, 1.1):
        for dz in (-1.1, 0, 1.1):
            for k_, P_ in Q.YUKA.items():
                if naka_(P_, x + dx, z + dz): y = min(y, Q.Y[k_[:2]] - .15)
    if np.hypot(*(np.array([x, z]) - a0 - ep * np.clip((np.array([x, z]) - a0) @ ep, -1.8, lp))) < 2.4: y -= .55
    return y
gx, gz = np.arange(-74., -1.), np.arange(-108., -56.); nx = len(gx); p = np.array([[x, hiku(x, z), z] for z in gz for x in gx]); mkobj('ground', p, [t_ for j in range(len(gz) - 1) for i in range(nx - 1) for t_ in (j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1)], mj)
exec(BK[ix('def hako(P'):ix('hako([loc(*q)')])
YU_ = Q.Y['K'] + 2.62
for a, b, c_, d in zip(Q.SOTO_N[1:], Q.SOTO_N[2:], Q.UCHI_N[2:], Q.UCHI_N[1:]): hako([a, b, c_, d], YU_, YU_ + .45, mc)      # 通路の屋根（窓の下の壁に陰を作る）
for ids, y0, y1, m_ in ((912422957, 13, 25, ms), (954910749, 10, 19, ms), (954629645, 10, 17, mc)): hako([b for b in S['bld'] if b['id'] == ids][0]['p'], y0, y1, m_)      # まわりの建物。高さは推定
hako([(-12.6, -86.95), (-3.7, -86.95), (-3.7, -92), (-12.6, -92)], 8, 18, mc)      # 源泉閣（画面にある1階の壁の位置に合わせる）
exec(BK[i3:i4])
for q in AK: lamp((q[0], q[1] - .16, q[2]), 9, (1, .72, .42), .06)      # 玄関の灯（強さは推定）
for i in range(1, 4):      # 通路の天井の灯。旅館の1階の壁と若い木を下から弱く照らす（強さは yuji と同じ）
    m0, m1 = Q.mid(Q.SOTO_N[i], Q.UCHI_N[i]), Q.mid(Q.SOTO_N[i + 1], Q.UCHI_N[i + 1]); n = max(1, round(L2(m0, m1) / 2.7))
    for j in range(n): q = Q.mid(m0, m1, (j + .5) / n); lamp((q[0], Q.Y['K'] + 2.35, q[1]), 9, (1, .70, .40), .08)
exec(kae(BK[i5:i6] + BK[i7:], ("mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 if yoru else 0", 'pass')))
