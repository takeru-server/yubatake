# ホテル一井（客室棟と洋風の低い建物）と、1階の売店の中・自動販売機・外の売り場を作り、光を焼き込む。形の元は 一井_実物メモ.md
# 実行：python make_ichiikan.py e                … 絵（assets/ichiikan/mono.webp と assets/ichiimise/mono.webp）だけを描く。日本語の書体が要るので Windows で動かす
#       python make_ichiikan.py shape [mise=1] [kan=1]                   … 形だけ（bpy は要らない）。明るさは仮の一様な絵
#       python make_ichiikan.py bake [mise=1] [kan=1] [lm=1024] [n=64] [th=4]  … 焼き込む（Linux は PyPI の bpy 4.5）
#       mise=1 は店の中・自動販売機・外の売り場（assets/ichiimise）。付けなければ建物（assets/ichiikan）。kan=1 はスマホ用の簡単な形（名前の後ろに _s。lm=512 で焼く）
# 入力：この台本、make_goza.py、make_goza_bake.py、make_daitokan.py（部品と焼き方を借りる）、assets/scene.json、assets/goza/ki.webp、上の mono.webp 2枚だけ
# 座標は世界と同じ（x, z）。高さ y は「測った高さ」で書き、最後に DY（+0.35m）を足す
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read(); G_ = rd('make_goza.py'); BK = rd('make_goza_bake.py'); DT = rd('make_daitokan.py')
KAN = 'kan=1' in sys.argv[1:]; MISE = 'mise=1' in sys.argv[1:]; N0 = 'ichiimise' if MISE else 'ichiikan'; NA = N0 + '_s' * KAN
def kae(s, *p):
    for a, b in p: assert a in s, '見つからない: ' + a; s = s.replace(a, b)
    return s
exec(kae(G_[:G_.index('# ========== 形 ==========')], ("'assets', 'goza')", f"'assets', '{NA}')"), ('A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4])', 'A0 = np.zeros(3); E_ = np.array([1., 0, 0])'), ('(k, 3)), 0, 2)', '(k, 3)), 0, 3.2)')))
os.makedirs(OUT, exist_ok=True); up = V(0, 1, 0); DY = 0.; L2 = math.dist; NM = 2048
# ---------- 絵の中の場所（建物用と店用の2枚） ----------
def narabe(ok):
    M = {}; x = y = r = 0
    for k, (w, h) in sorted(ok.items(), key=lambda q: -q[1][1]):
        if x + w + 8 > NM: x = 0; y += r + 8; r = 0
        M[k] = (x + 4, y + 4, w, h); x += w + 8; r = max(r, h)
    return M, math.ceil((y + r + 8) / 64) * 64
NH_ = 36      # 箱の絵の種類
ATL = dict(ichiikan=narabe({'kabe': (960, 960), 'mizo': (512, 160), 'mizo2': (512, 160), 'jii': (640, 220), 'gE': (320, 120), 'gI': (320, 120), 'gH': (320, 120), 'waku': (96, 200), 'waku2': (112, 96), 'den': (512, 72), 'yane': (256, 256), 'obi': (256, 48), 'kin': (128, 224), 'hiyoke': (512, 96), 'maru': (128, 128), 'shiro': (24, 24), 'isi': (256, 128), 'to': (400, 260)}),
           ichiimise=narabe({**{f'h{i}': (112, 112) for i in range(NH_)}, **{f't{i}': (640, 300) for i in range(3)}, 'yuka': (320, 320), 'reizo': (420, 300), 'jh0': (260, 440), 'jh1': (260, 440), 'jy': (96, 220), 'kasa0': (256, 128), 'kasa1': (256, 128), 'kago': (160, 96), 'seiro': (160, 160), 'manju': (200, 200), 'bin': (200, 128), 'keyh': (256, 256), 'kabe': (256, 256), 'reji': (128, 96), 'nuno': (256, 128), 'shiro': (24, 24), 'cho': (128, 160), **{f'p{i}': (256, 128) for i in range(6)}, **{f'n{i}': (96, 64) for i in range(6)}, 'tare0': (420, 110), 'tare1': (420, 110), 'tare2': (420, 110), 'yuge': (24, 24)}))
MM, NH = ATL[N0]
def muv(k, a=0, b=0, c=1, d=1): x, y, w, h = MM[k]; x += 1; y += 1; w -= 2; h -= 2; return [(x + a * w) / NM, 1 - (y + (1 - b) * h) / NH, (x + c * w) / NM, 1 - (y + (1 - d) * h) / NH]

# ==================== 絵（全部、計算と手元の書体で描く。写真は使っていない。商品の絵と名前は実在の物を写していない） ====================
def e():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    R = np.random.default_rng(31); A = None; F_ = 'C:/Windows/Fonts/'
    def put(k, im): x, y, w, h = MM[k]; a = np.asarray(im.convert('RGB').resize((w, h), Image.LANCZOS)); A[y - 4:y + h + 4, x - 4:x + w + 4] = np.pad(a, ((4, 4), (4, 4), (0, 0)), 'edge')
    def mura(w, h, s, k=1): n = np.uint8(R.random((max(2, h // s + 2), max(2, w // s + 2))) * 255); return (np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC), float) / 127.5 - 1) * k
    def wa(n, sx, sy): f = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]; q = np.fft.irfft2(np.fft.rfft2(R.normal(size=(n, n))) * np.exp(-2 * (np.pi * f[0] * sy) ** 2 - 2 * (np.pi * f[1] * sx) ** 2), (n, n)); return q / q.std()
    def iro(c, w, h, *m):
        a = np.ones((h, w, 3)) * np.array(c, float)
        for q in m: a *= (1 + q)[..., None]
        return Image.fromarray(np.uint8(a.clip(0, 255)))
    def fo(sz, n='HGRGY.TTC'): return ImageFont.truetype(F_ + n, sz)
    def ji(d, xy, t, n, sz, col, tate=False, w=1e9, h=1e9, **k):      # 字。枠 w×h に入る大きさまで縮める（見切れを出さない）
        while True:
            f = fo(sz, n); b = [d.textbbox((0, 0), c, font=f, anchor='mm') for c in t] if tate else [d.textbbox((0, 0), t, font=f, anchor='mm')]; H = sz * 1.06 * len(t) if tate else b[0][3] - b[0][1]; W_ = max(q[2] - q[0] for q in b)
            if W_ <= w and H <= h or sz < 6: break
            sz -= 1
        if tate: [d.text((xy[0], xy[1] + (i - (len(t) - 1) / 2) * sz * 1.06), c, font=f, fill=col, anchor='mm', **k) for i, c in enumerate(t)]
        else: d.text(xy, t, font=f, fill=col, anchor='mm', **k)
    def hori(base, mask, s=2.6, k=62):      # 浮き出し：左上が明るく、右下が暗い
        m = np.asarray(mask.filter(ImageFilter.GaussianBlur(s)), float) / 255; gy, gx = np.gradient(m); a = np.asarray(base, float) + ((-gx - gy) * -1 * k * s * -1)[..., None] * 1.6; a += (m * 5)[..., None]; return Image.fromarray(np.uint8(a.clip(0, 255)))
    def owari(n): p = f'{HERE}/../assets/{n}/mono.webp'; os.makedirs(os.path.dirname(p), exist_ok=True); im = Image.fromarray(A); im.save(p, quality=dict(ichiikan=88).get(n, 78), method=6); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
    # ---------- 建物 ----------
    global MM, NH; MM, NH = ATL['ichiikan']; A = np.full((NH, NM, 3), 206, 'u1')
    n = 960; g = wa(n, 1.1, 1.1) * .014 + wa(n, 7, 5) * .010 + wa(n, 46, 60) * .010; s = np.clip(wa(n, 2.0, 110) - 1.0, 0, 3) * -.024; t = np.clip(wa(n, 30, 60) - 1.0, 0, 2) * -.012; a = np.ones((n, n, 3)) * (226, 222, 211) * (1 + g[..., None] + (s + t)[..., None] * (1., 1.12, 1.4)); im = Image.fromarray(np.uint8(a.clip(0, 255))); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(7):
        p = [(R.uniform(60, 900), R.uniform(60, 900))]; q = R.uniform(0, 6.28)
        for _ in range(int(R.integers(5, 16))): q += R.normal(0, .5); p.append((p[-1][0] + math.cos(q) * 9, p[-1][1] + math.sin(q) * 9))
        d.line([(min(955, max(4, u)), min(955, max(4, v))) for u, v in p], fill=(120, 112, 100, 46), width=1)
    put('kabe', im); KUR = (222, 215, 200)
    for k, dk in (('mizo', 0), ('mizo2', 1)):      # 縦みぞの帯。みぞ 60本＝3.9m（写真 1130-02 で数えた目安）
        w, h = 1024, 320; x = np.arange(w) / w * 60 % 1; pr = .80 + .24 * np.sin(np.pi * np.clip(x / .72, 0, 1)) * (x < .72) - .16 * (x >= .72); ue = 1 - .10 * np.clip(1 - np.arange(h) / 70, 0, 1)[:, None] * (1 + dk) ; put(k, iro(KUR, w, h, np.tile(pr - 1, (h, 1)), ue - 1, mura(w, h, 60, .05), np.clip(mura(w, 1, 30), 0, 1).repeat(h, 0) * -.07 * np.linspace(1, .2, h)[:, None]))
    w, h = 1280, 440; im = iro((226, 222, 211), w, h, mura(w, h, 90, .02), R.normal(0, .012, (h, w))); d = ImageDraw.Draw(im); C = (104, 99, 91); c_ = 40      # 屋上の「一井」：角を欠いた灰色の線の枠。下の線は庇に隠れて写真では見えない
    Y_ = lambda q: [((a - 1.72) / 4.6 * w, (34.80 - b) / 1.87 * h) for a, b in q]; P = Y_([(1.78, 32.9), (1.78, 34.39), (1.98, 34.50), (2.13, 34.67), (5.79, 34.67), (5.87, 34.50), (6.16, 34.36), (6.16, 32.9)]); d.line(P, fill=C, width=26, joint='curve')
    def fude(P, w0, w1): n = 60; Q = [(P[0][0] * (1 - t) ** 2 + 2 * P[1][0] * t * (1 - t) + P[2][0] * t * t, P[0][1] * (1 - t) ** 2 + 2 * P[1][1] * t * (1 - t) + P[2][1] * t * t, w0 + (w1 - w0) * t + 5 * math.sin(t * 7)) for t in np.linspace(0, 1, n)]; [d.ellipse((x - r, y - r, x + r, y + r), fill=C) for x, y, r in Q]
    for q, a_, b_ in (([(2.24, 33.83), (3.2, 33.70), (3.92, 33.86)], 27, 21), ([(3.97, 33.96), (4.72, 34.20), (5.46, 34.05)], 22, 30), ([(3.96, 33.71), (4.71, 33.60), (5.42, 33.67)], 25, 27), ([(4.45, 34.47), (4.36, 33.98), (4.10, 33.53)], 24, 17), ([(4.74, 34.25), (4.80, 33.86), (4.64, 33.52)], 25, 19)): fude(Y_(q), a_, b_)      # 太い筆の「一」「井」。画の端と曲がりは、写真 1130-02 の中の位置を壁の面の寸法に直した値（v33/hakaru/okujo.py）
    put('jii', im)
    for k in ('gE', 'gI', 'gH'):      # 白い額と浮き出し
        w, h = 960, 360; b = iro((226, 221, 208), w, h, mura(w, h, 80, .02)); m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
        for o, v in ((8, 255), (26, 0)): c = 58 - o * .4; P = [(o + c, o), (w - o - c, o), (w - o - c, o + c * .5), (w - o - c * .5, o + c), (w - o, o + c), (w - o, h - o - c), (w - o - c * .5, h - o - c), (w - o - c, h - o - c * .5), (w - o - c, h - o), (o + c, h - o), (o + c, h - o - c * .5), (o + c * .5, h - o - c), (o, h - o - c), (o, o + c), (o + c * .5, o + c), (o + c, o + c * .5)]; d.polygon(P, fill=v)
        if k == 'gI': ji(d, (330, 190), '一', 'HGRGY.TTC', 250, 255, stroke_width=4, stroke_fill=255); ji(d, (600, 180), '井', 'HGRGY.TTC', 220, 255, stroke_width=4, stroke_fill=255)
        if k == 'gH': ji(d, (w / 2, h / 2), 'HOTEL ICHII', 'HGRME.TTC', 120, 255, w=720, stroke_width=2, stroke_fill=255)
        if k == 'gE':
            for x, y0, y1 in ((-126, -14, 16), (-104, 20, 52), (-88, -52, 34), (-58, -74, 10), (-34, -30, 64), (-8, -86, -8), (8, 6, 88), (32, -78, 40), (60, -46, 74), (86, -60, 10), (104, 8, 34), (126, -20, 12)): d.rounded_rectangle((w / 2 + x - 8, h / 2 + y0, w / 2 + x + 8, h / 2 + y1), 8, fill=255)
        put(k, hori(b, m))
    for k, w, h in (('waku', 288, 600), ('waku2', 336, 288)):      # 柱の飾り枠（角を欠いた縦長）
        b = iro((224, 218, 204), w, h, mura(w, h, 60, .02)); m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
        for o, v in ((34, 255), (54, 0)): c = 46; d.polygon([(o + c, o), (w - o - c, o), (w - o, o + c), (w - o, h - o - c), (w - o - c, h - o), (o + c, h - o), (o, h - o - c), (o, o + c)], fill=v)
        put(k, hori(b, m))
    w, h = 1024, 144; im = iro((214, 207, 193), w, h); d = ImageDraw.Draw(im); [d.rectangle((x, 30, x + 31, 112), fill=(228, 222, 208)) or d.rectangle((x + 32, 30, x + 63, 112), fill=(120, 114, 104)) for x in range(0, w, 64)]; d.rectangle((0, 112, w, h), fill=(150, 144, 132)); put('den', im)      # 歯の形の飾り（スマホ用と遠い面）
    put('yane', iro((128, 126, 120), 512, 512, mura(512, 512, 70, .16), mura(512, 512, 12, .08), R.normal(0, .04, (512, 512)))); put('obi', iro((62, 55, 48), 512, 96, mura(512, 96, 40, .1)))
    w, h = 256, 448; im = iro((36, 30, 24), w, h); d = ImageDraw.Draw(im)      # 右の面の2階の、金色の格子
    for y in range(-32, h + 32, 32):
        for x in range(-32, w + 32, 32): o = 16 if (y // 32) % 2 else 0; q = [(x + o + 15 * math.cos(math.radians(a_)), y + 15 * math.sin(math.radians(a_))) for a_ in range(30, 391, 60)]; d.line(q, fill=(196, 146, 62), width=4); d.line((x + o - 13, y, x + o + 13, y), fill=(160, 116, 46), width=2)
    put('kin', im); w, h = 1024, 192; im = iro((226, 222, 214), w, h); d = ImageDraw.Draw(im); [d.rectangle((x, 0, x + 31, h), fill=(168, 62, 52)) for x in range(0, w, 64)]; put('hiyoke', im)      # 日よけ。しま模様は写真で見える。赤は2019年の投稿画像の記録
    w = h = 256; im = iro((206, 200, 188), w, h); d = ImageDraw.Draw(im); d.ellipse((24, 24, 232, 232), fill=(186, 46, 48)); [d.ellipse((128 + 52 * math.cos(q) - 22, 128 + 52 * math.sin(q) - 22, 128 + 52 * math.cos(q) + 22, 128 + 52 * math.sin(q) + 22), fill=(236, 226, 216)) for q in np.arange(0, 6.28, 1.0472)]; put('maru', im)
    put('shiro', Image.new('RGB', (8, 8), (206,) * 3)); put('isi', iro((74, 74, 76), 512, 256, mura(512, 256, 30, .15), R.normal(0, .07, (256, 512))))
    w, h = 800, 520; im = iro((46, 40, 34), w, h, mura(w, h, 90, .3)); d = ImageDraw.Draw(im); d.rectangle((0, 0, w, 70), fill=(70, 62, 52)); [d.ellipse((x - 9, 40, x + 9, 52), fill=(246, 214, 160)) for x in range(80, w, 160)]; [d.rectangle((i * w / 4 - 8, 0, i * w / 4 + 8, h), fill=(28, 28, 29)) for i in range(5)]; d.rectangle((0, 0, w, 12), fill=(28, 28, 29)); put('to', im); owari('ichiikan')
    # ---------- 店 ----------
    MM, NH = ATL['ichiimise']; A = np.full((NH, NM, 3), 206, 'u1'); PAL = [((168, 38, 40), (250, 240, 220)), ((244, 236, 218), (120, 40, 30)), ((36, 64, 98), (240, 232, 212)), ((74, 104, 62), (246, 240, 220)), ((226, 176, 66), (92, 40, 24)), ((94, 58, 42), (244, 226, 190)), ((236, 222, 226), (140, 50, 80)), ((52, 44, 48), (230, 186, 96)), ((232, 238, 236), (40, 92, 120))]
    NAME = ['温泉まんじゅう', '湯の花', '花豆', '草津', '湯けむり', '銘菓', 'まんじゅう', '山の幸', '漬物', '煎餅', '湯もみ', 'ゆず', 'そば', '味噌', '栗', '上州']; H_ = []
    for i in range(NH_):      # 箱・袋の表。色・模様・字の置き方を変える
        w = h = 224; bg, fg = PAL[int(R.integers(0, 9))]; im = iro(bg, w, h, mura(w, h, 60, .04)); d = ImageDraw.Draw(im); k = i % 6; t = NAME[i % 16]; X = PAL[int(R.integers(0, 9))][0]
        if k == 0: d.rectangle((78, 0, 146, h), fill=fg); ji(d, (112, 112), t, 'HGRGY.TTC', 52, bg, True, 60, 200)
        elif k == 1: d.ellipse((46, 26, 178, 158), fill=fg); ji(d, (112, 92), t[:1], 'HGRGY.TTC', 100, bg); ji(d, (112, 190), t, 'HGRMB.TTC', 34, fg, w=200)
        elif k == 2: [d.arc((x - 60, y - 60, x + 60, y + 60), 180, 360, fill=fg, width=4) for y in range(120, 260, 40) for x in range(0, 260, 80)]; d.rectangle((20, 20, 204, 84), fill=fg); ji(d, (112, 52), t, 'HGRME.TTC', 44, bg, w=170)
        elif k == 3: d.rectangle((0, 150, w, h), fill=X); d.polygon([(0, 150), (70, 70), (120, 130), (170, 60), (224, 150)], fill=tuple(int(v * .7) for v in X)); ji(d, (112, 36), t, 'HGRPP1.TTC', 40, fg, w=200)
        elif k == 4: d.rectangle((12, 12, w - 13, h - 13), outline=fg, width=5); ji(d, (160, 112), t, 'HGRKK.TTC', 46, fg, True, 60, 190); d.ellipse((34, 130, 94, 190), fill=X)
        else: [d.line((x, 0, x - 60, h), fill=tuple(int(v * .88) for v in bg), width=12) for x in range(0, 300, 36)]; d.rounded_rectangle((24, 66, 200, 158), 12, fill=fg); ji(d, (112, 112), t, 'HGRGE.TTC', 50, bg, w=160)
        H_.append(im); put(f'h{i}', im)
    def tana(k, dan, kind):      # 奥の棚の絵：4.4m×2.1m。箱を並べ、棚の上ほど暗い陰を入れる
        w, h = 1280, 600; im = iro((58, 40, 28), w, h, mura(w, h, 50, .12)); d = ImageDraw.Draw(im); sh = h / dan
        for r in range(dan):
            y1 = int((r + 1) * sh) - 16; x = 14; g = Image.fromarray(np.uint8(np.linspace(26, 74, int(sh))[:, None, None] * np.ones((1, w, 1)) * (1, .80, .62))); im.paste(g, (0, int(r * sh)))
            while x < w - 60:
                i = int(R.integers(0, NH_)); bw = int(R.uniform(40, 84)); bh = int(min(sh - 34, bw * R.uniform(.7, 1.25))); m = 1 if R.random() < .5 else int(R.integers(2, 5)); q = H_[i].resize((bw, bh))
                for j in range(m):
                    if x + bw > w - 12: break
                    v = np.asarray(q, float) * R.uniform(.72, 1.0) * np.linspace(.70, 1.05, bh)[:, None, None]; im.paste(Image.fromarray(np.uint8(v.clip(0, 255))), (x, y1 - bh)); d.line((x + bw, y1 - bh, x + bw, y1), fill=(24, 17, 12), width=2); x += bw + 2
                x += int(R.uniform(4, 26))
            d.rectangle((0, y1, w, y1 + 15), fill=(128, 88, 56)); [d.rectangle((q, y1 + 1, q + 34, y1 + 14), fill=(238, 234, 222)) or d.line((q + 5, y1 + 8, q + 28, y1 + 8), fill=(170, 40, 34), width=3) for q in range(20, w - 40, int(R.integers(70, 96)))]
        for x in (0, w // 3, 2 * w // 3, w - 12): d.rectangle((x, 0, x + 12, h), fill=(74, 50, 34))
        put(k, im)
    tana('t0', 5, 0); tana('t1', 5, 1); tana('t2', 4, 2)
    w = h = 640; im = iro((150, 138, 122), w, h, mura(w, h, 120, .06), mura(w, h, 9, .05), R.normal(0, .03, (h, w))); d = ImageDraw.Draw(im); [d.line((x, 0, x, h), fill=(112, 102, 90), width=3) or d.line((0, x, w, x), fill=(112, 102, 90), width=3) for x in range(0, w + 1, 160)]; put('yuka', im); put('kabe', iro((214, 202, 178), 256, 256, mura(256, 256, 60, .04), R.normal(0, .015, (256, 256))))
    w, h = 840, 600; im = iro((206, 214, 214), w, h); d = ImageDraw.Draw(im)      # 冷蔵の棚
    for r in range(4):
        y1 = 70 + (r + 1) * 122; d.rectangle((16, y1 - 116, w - 16, y1), fill=(170 - r * 16, 182 - r * 16, 184 - r * 16)); x = 24
        while x < w - 60: c = PAL[int(R.integers(0, 9))][0]; bw = int(R.uniform(24, 50)); bh = int(R.uniform(60, 96)); n_ = int(R.integers(2, 5)); [d.rounded_rectangle((x + j * (bw + 2), y1 - bh, min(w - 22, x + j * (bw + 2) + bw), y1), 7, fill=c) or d.rectangle((x + j * (bw + 2) + 3, y1 - bh * .6, min(w - 24, x + j * (bw + 2) + bw - 3), y1 - bh * .3), fill=(240, 236, 226)) for j in range(n_) if x + j * (bw + 2) + bw < w - 20]; x += n_ * (bw + 2) + 6
        d.rectangle((16, y1, w - 16, y1 + 9), fill=(240, 240, 236))
    d.rectangle((0, 0, w, 54), fill=(248, 250, 246)); [d.rectangle((x - 5, 54, x + 5, h), fill=(120, 124, 124)) for x in (6, w // 2, w - 6)]; put('reizo', im)
    for k, c0, c1 in (('jh0', (232, 234, 234), (54, 92, 150)), ('jh1', (176, 40, 40), (236, 232, 226))):      # 自動販売機の前。ロゴも実在の缶の柄も入れない
        w, h = 520, 880; im = iro(c0, w, h); d = ImageDraw.Draw(im); d.rectangle((26, 24, w - 26, 470), fill=(238, 244, 246))
        for r in range(3):
            y1 = 158 + r * 148; d.rectangle((34, y1 - 122, w - 34, y1), fill=(222, 232, 236))
            for j in range(9): c = PAL[int(R.integers(0, 9))][0] if R.random() < .7 else (70 + 20 * j % 160, 130, 90); x = 44 + j * 49; big = (j + r) % 3 == 0; y0 = y1 - (112 if big else 84); d.rounded_rectangle((x, y0, x + 36, y1 - 3), 8, fill=c); d.rectangle((x + 8, y0 - 6 if big else y0, x + 28, y0 + 4), fill=(236, 236, 232)); d.rectangle((x + 4, y0 + 34, x + 32, y0 + 54), fill=(244, 240, 230))
            for j in range(9): x = 44 + j * 49; d.rounded_rectangle((x, y1 + 5, x + 36, y1 + 19), 4, fill=(60, 110, 176) if (j + r) % 4 else (200, 56, 46))
        d.rectangle((26, 500, w - 26, 580), fill=c1); ji(d, (190, 540), 'おいしい水・お茶', 'HGRSMP.TTF', 40, c0, w=300); d.rectangle((388, 492, 470, 690), fill=(60, 62, 66)); d.rectangle((404, 508, 454, 530), fill=(120, 200, 140)); d.rounded_rectangle((410, 560, 448, 572), 4, fill=(16, 16, 18)); d.ellipse((416, 600, 442, 626), fill=(150, 152, 156)); d.rectangle((60, 700, w - 60, 812), fill=(44, 46, 50)); d.rectangle((74, 714, w - 74, 798), fill=(20, 21, 24)); d.rectangle((0, 840, w, h), fill=(70, 72, 74)); d.rectangle((0, 0, w - 1, h - 1), outline=tuple(int(v * .7) for v in c0), width=8); put(k, im)
    put('jy', iro((214, 216, 214), 192, 440, mura(192, 440, 60, .03)))
    for k, c in (('kasa0', (226, 214, 190)), ('kasa1', (150, 44, 42))): put(k, iro(c, 512, 256, mura(512, 256, 50, .06), np.tile(np.sin(np.arange(512) / 512 * np.pi) * .10 - .05, (256, 1)), R.normal(0, .02, (256, 512))))
    w, h = 320, 192; im = iro((150, 108, 62), w, h); d = ImageDraw.Draw(im); [d.rectangle((x, y, x + 15, y + 9), fill=(182, 138, 86) if (x // 16 + y // 10) % 2 else (124, 84, 46)) for y in range(0, h, 10) for x in range(0, w, 16)]; put('kago', im)
    w = h = 320; im = iro((176, 134, 84), w, h); d = ImageDraw.Draw(im); [d.line((0, y, w, y), fill=(140, 100, 58), width=3) for y in range(0, h, 22)]; put('seiro', im); w = h = 400; im = iro((198, 160, 108), w, h); d = ImageDraw.Draw(im)
    for r in range(5):
        for j in range(5): x, y = 44 + j * 78, 44 + r * 78; c = (112, 66, 40) if (r + j) % 2 else (228, 214, 190); d.ellipse((x - 34, y - 33, x + 34, y + 35), fill=tuple(int(v * .55) for v in c)); d.ellipse((x - 33, y - 34, x + 33, y + 31), fill=c); d.ellipse((x - 18, y - 24, x + 4, y - 8), fill=tuple(min(255, int(v * 1.18)) for v in c))
    put('manju', im); w, h = 400, 256; im = iro((84, 92, 88), w, h); d = ImageDraw.Draw(im); [d.rounded_rectangle((x + 3, 30, x + 45, h), 10, fill=PAL[(x // 50) % 9][0]) or d.rectangle((x + 12, 0, x + 36, 34), fill=(222, 214, 190)) or d.rectangle((x + 5, 100, x + 43, 190), fill=(242, 236, 220)) for x in range(0, w, 50)]; put('bin', im)
    w = h = 512; im = iro((92, 82, 74), w, h); d = ImageDraw.Draw(im); [d.line((x, y - 22, x, y - 10), fill=(200, 200, 196), width=3) or d.ellipse((x - 15, y - 12, x + 15, y + 20), fill=PAL[int(R.integers(0, 9))][int(R.integers(0, 2))]) for y in range(30, h, 54) for x in range(20, w, 38)]; put('keyh', im)
    w, h = 256, 192; im = iro((38, 40, 44), w, h); d = ImageDraw.Draw(im); d.rectangle((14, 14, w - 14, h - 14), fill=(120, 160, 186)); [d.rectangle((26 + i * 54, 100, 70 + i * 54, 160), fill=((230, 226, 214), (210, 120, 70), (120, 170, 110), (230, 200, 90))[i]) for i in range(4)]; put('reji', im)
    put('nuno', iro((52, 62, 92), 512, 256, np.tile(np.sin(np.arange(512) / 512 * 6.283 * 9) * .16, (256, 1)), mura(512, 256, 30, .05))); put('shiro', Image.new('RGB', (8, 8), (206,) * 3)); put('yuge', Image.new('RGB', (8, 8), (240, 240, 236)))
    w, h = 256, 320; im = iro((250, 226, 178), w, h); d = ImageDraw.Draw(im); d.ellipse((8, 0, w - 8, h), fill=(252, 238, 206)); ji(d, (w / 2, h / 2), '土産', 'HGRGY.TTC', 110, (150, 32, 28), True, 200, 260); put('cho', im)
    for i, (t, c, f) in enumerate((('温泉まんじゅう', (178, 38, 36), (252, 244, 222)), ('湯の花', (250, 244, 226), (40, 70, 110)), ('できたて', (242, 196, 70), (120, 30, 20)), ('お土産', (250, 246, 236), (170, 34, 30)), ('漬物・味噌', (66, 92, 56), (250, 244, 226)), ('試食できます', (250, 246, 236), (60, 40, 30)))): im = iro(c, 512, 256); d = ImageDraw.Draw(im); d.rectangle((8, 8, 503, 247), outline=f, width=5); ji(d, (256, 128), t, 'HGRPP1.TTC' if i in (2, 5) else 'HGRGY.TTC', 130, f, w=440, h=190); put(f'p{i}', im)
    for i, t in enumerate(('600円', '1,080円', '350円', '864円', '1,296円', '450円')): im = iro((250, 248, 238), 192, 128); d = ImageDraw.Draw(im); d.rectangle((0, 0, 191, 26), fill=(196, 40, 34)); ji(d, (96, 78), t, 'HGRPRE.TTC', 56, (176, 30, 26), w=170); put(f'n{i}', im)
    for i, (t, c, f) in enumerate((('銘 菓', (112, 34, 32), (244, 226, 184)), ('湯の花・温泉用品', (38, 58, 78), (240, 234, 214)), ('漬物・地の物', (72, 78, 46), (244, 236, 208)))): im = iro(c, 840, 220, mura(840, 220, 60, .05)); d = ImageDraw.Draw(im); ji(d, (420, 110), t, 'HGRGY.TTC', 130, f, w=740, h=170); put(f'tare{i}', im)
    owari('ichiimise')
if 'e' in ARG: e(); sys.exit()
if not os.path.exists(f'{HERE}/../assets/{N0}/mono.webp'): sys.exit(f'assets/{N0}/mono.webp が無い。先に python make_ichiikan.py e（Windows）')

# ==================== 部品（make_daitokan.py から借りる） ====================
def ougi(P, n):      # 断面の端のふた：へこみのある形でも裏返らない角を選んで、扇の形に分ける
    P = np.asarray(P); m = len(P); best = None
    for a in range(m):
        T = np.array([[a, (a + i) % m, (a + i + 1) % m] for i in range(1, m - 1)]); ng = (np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) @ n < -1e-9).sum()
        if best is None or ng < best[0]: best = ng, T
    return best[1].ravel()
exec(kae(DT[DT.index('# ==================== 部品 ===================='):DT.index('# ==================== 形 ====================')], ('np.array([[0, i_, i_ + 1] for i_ in range(1, len(P) - 1)]).ravel()', 'ougi(P, n)'))); DY = .35      # 写真からは建物全体の上下が決まらない。3Dの地面（店の前の壁ぎわで約6.95m、店の中の床の下で7.1m）に合わせて、測った高さから 0.35m 上げて置く
KUCHI = {'kabe': 8, 'yuka': 4, 'yane': 6}      # くり返して敷く絵の、1枚の長さ(m)
def shiku(f, s0, s1, y0, y1, d, key, tl, c=None, col=1, dens=12, h=None, **k):      # 絵を横に tl m ごとに並べる（縦は1枚ぶん）
    c = f.men(s0, s1, y0, y1, d, dens) if c is None else c; n = max(1, round((s1 - s0) / tl))
    for i in range(n): a = s0 + (s1 - s0) * i / n; f.rect('mono', a, s0 + (s1 - s0) * (i + 1) / n, y0, y1, d, muv(key), c, col=col, **k)
def maru_kado(f, s, y, r, sg, d, col):      # 開口の上の角を丸くする：角と弧の間をうめる。sg=+1 は左の角、-1 は右の角
    n = 2 if KAN else 4; Q = [(s + sg * r * (1 - math.cos(i / n * math.pi / 2)), y - r * (1 - math.sin(i / n * math.pi / 2))) for i in range(n + 1)]; c = f.men(min(s, s + sg * r), max(s, s + sg * r), y - r, y, d, 14)
    for a, b in zip(Q, Q[1:]): men_poly('mono', [f.P(s, y, d), f.P(*a, d), f.P(*b, d)], f.n, 'shiro', c, col)
def tsubo(f, s, y0, y1, d, col):      # つぼ形の手すり子
    pr = [(.075, 0), (.045, .14), (.088, .40), (.048, .76), (.075, 1)] if not KAN else [(.06, 0), (.085, .4), (.05, 1)]; n = 4 if KAN else 6; o = f.P(s, y0, d); h = y1 - y0; P, N, I = [], [], []
    for r, t in pr:
        for i in range(n): a = (i + .5) / n * 6.2832; v = f.e * math.cos(a) + f.n * math.sin(a); P.append(o + v * r + up * h * t); N.append(v)
    for j in range(len(pr) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; I += [a, a + n, b, b, a + n, b + n]
    P = np.array(P); q = np.cross(P[I[1]] - P[I[0]], P[I[2]] - P[I[0]]) @ N[0]; I = I if q > 0 else [I[k + j] for k in range(0, len(I), 3) for j in (0, 2, 1)]; t = muv('shiro'); c = chart(f.P(s - .1, y0, d + .09), f.e * .2, up * h, 10); emit('mono', P, np.array(N), np.tile([(t[0] + t[2]) / 2, (t[1] + t[3]) / 2], (len(P), 1)), c, on(c, P), col, I)
def gururi(p0, p1): return kao(p0, p1)

# ==================== 建物 ====================
# 正面の高い棟 F、その右の側面 S、低い建物の正面 p・右の面 q。どれも、外から見て左の端が s=0
X9, Z9 = 33.02, -17.18; FL_ = 34.16; F, _ = kao((33.547, -51.34), (X9, Z9)); S, SL = kao((X9, Z9), (60.4, Z9)); p, pL = kao((29.77, -51.43), (29.1, -7.19)); q, qL = kao((29.1, -7.19), (59.9, -9.5)); ps = lambda s, d=0: xz(p, s, d)
W_ = 5.04; KEN = [44.24 - 2.58 - W_ * i for i in range(9)]; KQ = [2.65 + W_ * i for i in range(6)]      # 柱の間のまん中（右から）。KEN[3]=26.54 が、縦線の印の額
MISE_ = [KEN[3], KEN[2], KEN[1], KEN[0]]; AW, YT, YY = 3.78, 8.95, 6.78      # 店の間、開口の幅・上の端、店の床
KU = SR(222, 215, 200); KUW = np.array([.985, .965, .93])      # 低い建物の色。KU は 'shiro' に、KUW は 'kabe' に掛ける
TW = 31.41; PIT = 2.87; WC = [4.32, 9.03, 14.60, 19.25, 24.74, 29.46]; WW, WH = 3.09, 1.57; YB, YE = 14.5, 32.7      # 客室の窓
def tatemono():
    n = 5; ana = [(c, c + WW, TW - PIT * r - WH, TW - PIT * r) for c in WC for r in range(n)]; GR_ = np.array([1, .99, .975]); kabe(F, 0, FL_, YB, YE, ana + [(5.68, 6.74, 15.9, 16.47), (10.79, 11.91, 15.9, 16.45)], GR_, 17)
    PR = [(0, -.42), (.24, -.36), (.50, -.19), (.56, -.17), (.56, -.04), (.52, 0), (0, 0)]
    for i, (a, b, y0, y1) in enumerate(ana):
        okumari(F, (a, b, y0, y1), .2, dens=10); sweep([xz(F, a - .42), xz(F, b + .42)], [(.0, -.34), (.55, -.17), (.55, 0), (0, .02)] if KAN else PR, 'shiro', SR(222, 218, 208), y=y0, tl=9, dens=13, ends=(1, 1)); w = b - a
        for x in (0, .345, .69, 1): bx(F, max(a, a + w * x - .035), min(b, a + w * x + .035), y0, y1, -.2, -.13, SR(214, 215, 211), 'xXZ')
        for y in (y0, y1 - .055): bx(F, a, b, y, y + .055, -.2, -.14, SR(214, 215, 211), 'yYZ')
        KAN or bx(F, a + w * .36, a + w * .68, y0 + .17, y0 + .21, -.15, -.10, SR(200, 201, 198), 'yYZ')
    for a, b, y0, y1 in ((5.68, 6.74, 15.9, 16.47), (10.79, 11.91, 15.9, 16.45)): okumari(F, (a, b, y0, y1), .15, dens=6); F.rect('mono', a, b, y0, y1, -.14, muv('to', .02, .5, .26, .9), None, dens=6, gloss=1)
    def ana_kuda(s, y, r=.085):      # 換気の黒い丸い穴と、短い管
        m = 6; P = np.array([F.P(s + r * math.cos(k / m * 6.283), y + r * math.sin(k / m * 6.283), .012) for k in range(m)]); t = muv('shiro'); c = chart(F.P(s - r, y - r, .02), F.e * 2 * r, up * 2 * r, 8); emit('mono', P, np.tile(F.n, (m, 1)), np.tile([(t[0] + t[2]) / 2, (t[1] + t[3]) / 2], (m, 1)), c, on(c, P), NIGHT, [v for k in range(1, m - 1) for v in (0, k, k + 1)])
    for r in range(n):
        y = TW - PIT * r - .06
        for s in (18.15, 18.74, 28.98): ana_kuda(s, y)
        for s, h in ((8.0, .10), (18.10, .72), (18.72, .60), (28.9, .55)) if not KAN else (): bx(F, s - .07, s + .07, y + h, y + h + .14, 0, .16, SR(206, 204, 196), 'xXyYZ')
    for c in (8.08, 28.36):      # 2本1組の雨どいと、留め具
        for o in (-.24, .24): bx(F, c + o - .05, c + o + .05, YB, 32.1, .06, .17, SR(218, 214, 204), 'xXZ', dens=8)
        for k in range(0 if KAN else 11): bx(F, c - .34, c + .34, 15.6 + k * 1.55, 15.66 + k * 1.55, .0, .2, SR(206, 203, 194), 'yYZ')
    nk = [(0, 0), (.52, 0), (.52, .05), (.60, .05), (.60, 0), (1.15, 0), (1.15, .61), (0, .61)] if not KAN else [(0, 0), (1.15, 0), (1.15, .61), (0, .61)]; sweep([xz(F, 2.88), (X9, Z9), xz(S, 5.7)], nk, 'shiro', SR(224, 220, 210), y=32.04, tl=9, dens=12, ends=(1, 1))      # 屋上のすぐ下の庇（位置と厚みは okujo.py の計算値。裏に細いみぞ）。右の角で側面へ回る
    # 屋上：看板の壁、その奥の一段高い箱、立ち上がり
    F.rect('mono', 1.72, 6.32, 32.93, 34.80, .03, muv('jii'), None, dens=18); ka = lambda f, s0, s1, y0, y1, dens=8: kabe(f, s0, s1, y0, y1, (), GR_, dens, ph=(3, 2))
    B4 = lambda P, y0, y1, dens=6: ([ka(*(lambda o, l: (o, 0, l))(*kao(P[i], P[(i + 1) % len(P)])), y0, y1, dens) for i in range(len(P))], poly(P, y1, 'yane', .8, dens=4)); bo = lambda s0, s1, d0, d1: [xz(F, s0, d1), xz(F, s1, d1), xz(F, s1, d0), xz(F, s0, d0)]
    B4(bo(0, 7.98, -6, .0), YE, 35.8, 10); B4(bo(3.02, 7.7, -6.5, -.6), 35.8, 37.4); ka(F, 7.98, FL_, YE, 33.6, 8); B4(bo(12, 27, -19, -7), 33, 36.4); B4(bo(15, 20, -16, -10), 36.4, 38.0, 4)
    for i in range(3 if KAN else 5): B4(bo(29 + (i % 2) * 2.4, 30.8 + (i % 2) * 2.4, -9 - i * 2.4, -7.4 - i * 2.4), 33, 34.4, 4)
    # 側面：細い窓が2列。角から5.8mで、壁が手前へ1.9m出る
    U0, DE = 5.85, 1.9; sa = [(s, s + .45, y - PIT * r - 1.18, y - PIT * r) for s, y in ((3.88, 31.7), (5.28, 32.3)) for r in range(1, 5)]; kabe(S, 0, U0, YB, YE, sa, GR_, 12); ka(S, 0, U0, YE, 33.6)
    for a in sa: okumari(S, a, .18, dens=6); S.rect('mono', a[0], a[1], a[2], a[3], -.17, muv('to', .05, .3, .22, .9), None, dens=6, col=.6, gloss=1, glow=LIT(.2)); bx(S, a[0] - .07, a[1] + .07, a[2] - .06, a[2], 0, .07, SR(214, 210, 200), 'xXyYZ')
    W1, W2, E9 = xz(S, U0), xz(S, U0, DE), (60.3, Z9 + DE); K0, K1 = (61.0, -37.0), (60.2, -50.7)
    for P0, P1, de in ((W1, W2, 10), (W2, E9, 9), (E9, K0, 4), (K0, K1, 4), (K1, xz(F, 0), 6)): o, l = kao(P0, P1); ka(o, 0, l, YB if P0 != K1 and P0 != K0 and P0 != E9 else 5, 33.6, de)
    poly([xz(F, 0), (X9, Z9), W1, W2, E9, K0, K1], 33.0, 'yane', .8, dens=4)
    # 裏と左の面の窓は推定（浅く暗い四角だけ）
    for P0, P1, n_ in ((K0, K1, 3), (K1, xz(F, 0), 5), (E9, K0, 4)):
        o, l = kao(P0, P1)
        for i in range(n_):
            for r in range(5): s = l * (i + .5) / n_; o.rect('mono', s - .8, s + .8, TW - PIT * r - 1.4, TW - PIT * r - .1, .03, muv('to', .02, .3, .5, .95), None, dens=3, gloss=1, glow=LIT(.2))
    # 低い建物の屋上ごしに見える帯窓（こげ茶の枠）
    bx(F, 13.0, FL_ + .02, 16.93, 17.1, 0, .18, SR(66, 58, 50), 'yYZ'); bx(F, 13.0, FL_ + .02, 14.6, 15.5, 0, .10, SR(70, 62, 54), 'YZ'); bx(S, 0, 3.4, 15.5, 17.1, 0, .12, SR(66, 58, 50), 'XYZ')
    for a, b in ((12.9, 13.3), (18.0, 19.05), (23.13, 24.14), (28.32, 29.3), (33.9, 34.16)): bx(F, a, b, 15.5, 16.95, 0, .14, SR(122, 110, 96), 'xXZ')
    for a, b in ((13.3, 18.0), (19.05, 23.13), (24.14, 28.32), (29.3, 33.9)):
        for k in range(0, 8, 2 if KAN else 1): s = a + (b - a) * k / 8; bx(F, s - .035, s + .035, 15.5, 16.93, .03, .12, SR(74, 66, 58), 'xXZ')
    teizou()
def teizou():      # 洋風の低い建物
    for f, L, C, D_ in ((p, pL, KEN, 1), (q, qL, KQ, 0)):
        ed = [c - W_ / 2 for c in C] + [max(C) + W_ / 2]; ed = sorted(min(L - .5, max(.5, e_)) for e_ in ed); ed = [e_ for i, e_ in enumerate(ed) if i == 0 or e_ - ed[i - 1] > 1.2]; ana = []; mise = set(MISE_) if D_ else set()
        ken = [(a, b, min(C, key=lambda c: abs(c - (a + b) / 2))) for a, b in zip(ed, ed[1:])]
        for a, b, c in ken:
            m, h = (a + b) / 2, (b - a) / 2 - .63; chikai = D_ or m < 9
            ana.append((m - h, m + h, 10.67, 12.42))
            if D_: ana.append((m - h, m + h, 6.0, YT))
        kabe(f, 0, L, 5.6, 14.5, ana, KUW, 15 if D_ else 9, ph=(1.5, 3))
        for a, b, c in ken:
            m, h = (a + b) / 2, (b - a) / 2 - .63; chikai = D_ or m < 9; A2 = (m - h, m + h, 10.67, 12.42); okumari(f, A2, .3, KUW, dens=9)      # 2階の窓。ガラスは ichiikan.js
            for k in range(5): s = m - h + 2 * h * k / 4; bx(f, max(m - h, s - .05), min(m + h, s + .05), 10.67, 12.42, -.28, -.18, SR(226, 224, 214) if D_ else SR(52, 46, 40), 'xXZ')
            for y in (10.67, 12.35): bx(f, m - h, m + h, y, y + .07, -.28, -.18, SR(226, 224, 214) if D_ else SR(52, 46, 40), 'yYZ')
            if not D_ and chikai:
                for k in (1, 2): f.rect('mono', m - h + 2 * h * (k + .1) / 4, m - h + 2 * h * (k + .9) / 4, 10.75, 12.35, -.29, muv('kin'), None, dens=8, glow=.8)
            for y0, y1, key in ((12.72, 13.55, 'mizo2'), (9.24, 10.18, 'mizo')): f.rect('mono', m - h - .16, m + h + .16, y0, y1, .012, muv(key), None, dens=16)
            for y0, y1 in ((12.72, 13.55), (9.24, 10.18)):      # 帯のふち
                for t in ((m - h - .22, m + h + .22, y1, y1 + .06), (m - h - .22, m - h - .16, y0, y1), (m + h + .16, m + h + .22, y0, y1)): KAN or bx(f, *t, 0, .05, KU, 'xXyYZ')
            for y, P in ((12.5, [(0, -.06), (.10, 0), (.22, .14), (.22, .22), (0, .22)]), (10.55, [(0, -.12), (.17, -.05), (.17, .06), (0, .06)])): sweep([xz(f, m - h - .24), xz(f, m + h + .24)], P, 'shiro', KU * 1.03, y=y, tl=9, dens=12)
            if D_ and c not in mise:      # 店の無い左の間：暗いガラス（熱乃湯の陰で見えない。推定）
                okumari(f, (m - h, m + h, 6.0, YT), .45, KUW, soko=False, dens=8); f.rect('mono', m - h, m + h, 5.9, YT, -.44, muv('to'), None, dens=9, glow=.35, gloss=1)
            if D_: [maru_kado(f, m + sg * -h, YT, .34, sg, -.02, KU) for sg in (1, -1)]
            if not D_: f.rect('mono', m - h, m + h, 6.3, 8.95, .02, muv('to'), None, dens=8, col=.8, gloss=.8, glow=.25) if chikai else None; bx(f, m - h - .1, m + h + .1, 8.95, 9.03, 0, .6, SR(40, 38, 37), 'xXyYZ')
            for g, k in ((26.54, 'gE'), (31.58, 'gI'), (36.62, 'gH'), (41.66, 'gE')) if D_ else ((2.65, 'gI'),):
                if abs(m - g) < .3: bx(f, m - .765, m + .765, 9.30, 9.86, 0, .07, KU, 'xXyY'); f.rect('mono', m - .765, m + .765, 9.30, 9.86, .07, muv(k), None, dens=22)
        for x in ed:      # 柱。右の角の柱は、正面と右の面で1本に見えるように端までのばす
            a, b = x - .44, x + .44
            if x == ed[-1] and D_: b = L
            if x == ed[0] and not D_: a = 0
            if x > 14 and not D_: a, b = x - .4, x + .4
            m = (a + b) / 2; bx(f, a, b, 5.6, 14.0, 0, .18, KU, 'xXZ', dens=14); bx(f, a - .08, b + .08, 5.6, 6.95, 0, .26, KU * .97, 'xXYZ', dens=12)
            for y, P in ((8.62, [(.18, 0), (.24, .05), (.30, .22), (.30, .33), (.18, .33)]), (10.2, [(.18, 0), (.30, .10), (.30, .30), (.18, .32)]), (13.38, [(.18, 0), (.32, .12), (.32, .24), (.18, .24)])): sweep([xz(f, a - .07), xz(f, b + .07)], P, 'shiro', KU * 1.03, y=y, tl=9, dens=12)
            if D_ or x < 12: f.rect('mono', m - .27, m + .27, 12.12, 13.25, .19, muv('waku'), None, dens=16); f.rect('mono', m - .27, m + .27, 9.18, 10.05, .19, muv('waku', 0, .05, 1, .95), None, dens=16)
            bx(f, a - .06, b + .06, 14.35, 15.22, -.15, .62, KU, 'xXzZ', dens=12); bx(f, a - .15, b + .15, 15.22, 15.34, -.24, .71, KU * 1.04, 'xXyYzZ', dens=10); KAN or not D_ or f.rect('mono', m - .36, m + .36, 14.48, 15.12, .63, muv('waku2'), None, dens=14)
        # 1階と2階の間の見切り、軒の飾り、つぼ形の手すり
        sweep([xz(f, 0), xz(f, L)], [(0, -.05), (.12, .02), (.26, .10), (.26, .20), (0, .20)], 'shiro', KU * 1.04, y=9.0, tl=6, dens=14); sweep([xz(f, 0), xz(f, L)], [(0, -.04), (.10, 0), (.24, .08), (.24, .20), (0, .20)], 'shiro', KU * 1.03, y=10.28, tl=6, dens=12)
        g0 = 0 if D_ else -.0; sweep([xz(f, g0 - (.5 if D_ else 0)), xz(f, L + (0 if D_ else .5))], [(0, -.02), (.22, .05), (.28, .26)], 'shiro', KU, y=13.68, tl=6, dens=13, ends=(1, 1)); shiku(f, 0, L, 13.94, 14.10, .28, 'den', 2.56, dens=14); sweep([xz(f, -.5 if D_ else 0), xz(f, L)], [(.28, 0), (.56, 0), (.56, .16), (.72, .20), (.95, .38), (.95, .52), (0, .52)], 'shiro', KU * 1.02, y=14.10, tl=6, dens=13, ends=(1, 1))
        if not KAN and D_:
            for i in range(int(L / .32)): bx(f, .1 + i * .32, .26 + i * .32, 13.96, 14.09, .28, .42, KU, 'xXZ', dens=5)
        for a, b, c in ken:
            for t in ((0, 1, 2) if D_ or a < 12 else ()): s = a + (b - a) * (t + .5) / 3; bx(f, s - .11, s + .11, 13.80, 14.12, .2, .60, KU, 'xXyZ', dens=7)
        for y0, y1, d0, d1 in ((14.50, 14.60, .22, .60), (15.06, 15.18, .20, .62)): bx(f, 0, L, y0, y1, d0, d1, KU * 1.02, 'yYzZ', dens=10)
        for a, b, c in ken:
            if not D_ and a > 12: f.rect('mono', a, b, 14.6, 15.06, .42, muv('shiro'), None, dens=4, col=KU * .7); continue
            n = 9 if KAN else 13
            for i in range(n): tsubo(f, a + .62 + (b - a - 1.24) * (i + .5) / n, 14.60, 15.06, .41, KU * 1.02)
    for (sg, x) in ((q, 0),): bx(q, -.02, .5, 5.6, 14.0, 0, .18, KU, 'XZ', dens=12)
    TE = [xz(p, 0), xz(p, pL), xz(q, qL), (61.06, -37.07), (60.24, -50.68)]; poly(TE, 14.52, 'yane', .8, dens=5)      # 屋上の床。客室棟の正面との間が約4m あく
    for P0, P1 in zip(TE[2:], TE[3:] + TE[:1]): o, l = kao(P0, P1); kabe(o, 0, l, 5, 15.2, (), KUW, 4); 
    # 日よけ：左寄りの1間。すそが波打つ。色は推定
    c = KEN[4]; m0, m1 = c - 2.0, c + 2.0; n = 6 if KAN else 14
    for i in range(n):
        a, b = m0 + (m1 - m0) * i / n, m0 + (m1 - m0) * (i + 1) / n; u = muv('hiyoke', i / n, 0, (i + 1) / n, 1); ch = p.men(m0, m1, 8.55, 9.2, .8, 10) if i == 0 else ch
        face('mono', [p.P(a, 8.72, 1.05), p.P(b, 8.72, 1.05), p.P(b, 9.2, .02), p.P(a, 9.2, .02)], up + p.n, U4([u[0], u[1] + (u[3] - u[1]) * .3, u[2], u[3]]), ch); face('mono', [p.P(a, 8.72, 1.05), p.P(b, 8.72, 1.05), p.P(b, 9.2, .02), p.P(a, 9.2, .02)][::-1], -up, U4([u[0], u[1] + (u[3] - u[1]) * .3, u[2], u[3]])[::-1], None, 4, .55); men_poly('mono', [p.P(a, 8.72, 1.05), p.P(a + (b - a) * .15, 8.58, 1.06), p.P(a + (b - a) * .5, 8.53, 1.06), p.P(b - (b - a) * .15, 8.58, 1.06), p.P(b, 8.72, 1.05)], p.n, 'shiro', ch, SR(168, 62, 52) if i % 2 else SR(226, 222, 214))
    p.rect('mono', 24.0, 24.55, 8.0, 8.55, .27, muv('maru'), None, dens=16)      # 赤い丸の貼り紙（字は読めないので、形だけ）
    for g in MISE_:      # 店の間：入口の両わきの壁の厚み（0.95m）と天井
        okumari(p, (g - 1.89, g + 1.89, 6.0, YT), .95, KUW, soko=False, dens=12)
    bx(p, 24.0, 43.75, 6.0, YY + .01, -.97, .42, SR(148, 148, 150), 'xXYZ', 'isi', dens=10)      # 入口の黒い石の段（高さは推定）
    # 夜：1階の店の灯りが、床の段と開口のふちへこぼれる
    LP.extend((p.P(g + o, 8.5, -.7), 16, (1, .80, .55), .10) for g in MISE_ for o in (-1, 1)); LP.append((p.P(KEN[4], 8.2, .4), 8, (1, .80, .55), .08))

# ==================== 店の中・自動販売機・外の売り場 ====================
S0, S1, DO = 24.05, 43.72, -6.9; IR = KEN[2]; ER = lambda d: S1 - .62 * (-.95 - d) / 5.95      # ER＝右の壁の位置。建物の右の面が斜めなので、奥ほど左へ寄せて、外へ突き出さないようにする。店の左右の端、奥の壁、入口の間（額「一井」の下）
def hako(f, s, y, d, w, h, dp, i, faces='xXYZ', a=0, dens=9, ch=None):      # 商品の箱。前に絵、ほかの面は絵の地の色
    g = (.03, .03, .09, .97); o = f.P(s, y, d); e = f.e * math.cos(a) + f.n * math.sin(a); n = f.n * math.cos(a) - f.e * math.sin(a); t = rng.uniform(.86, 1.08); ch = ch or chart(o + n * .004, e * w, up * h, dens)
    quad('mono', o, e * w, up * h, n, muv(f'h{i}'), ch, col=t)
    if 'Y' in faces: quad('mono', o + up * h - n * dp, e * w, n * dp, up, muv(f'h{i}', .02, .02, .98, .98), ch, col=t * 1.05)
    if 'x' in faces: quad('mono', o - n * dp, n * dp, up * h, -e, muv(f'h{i}', *g), ch, col=t * .8)
    if 'X' in faces: quad('mono', o + e * w - n * dp, n * dp, up * h, e, muv(f'h{i}', *g), ch, col=t * .8)
def yama(f, s0, s1, y, d, dp=.24, dan=3, mn=.16, mx=.30, bias=0):      # 箱を積んだ山を横に並べる
    s = s0
    while s < s1 - mn:
        w = min(rng.uniform(mn, mx), s1 - s); i = int(rng.integers(0, NH_)); h = rng.uniform(.05, .085); n = int(rng.integers(1, dan + 1)); tate = rng.random() < .30
        if tate: hako(f, s, y, d, w, w * rng.uniform(.75, 1.15), .10, i)
        elif KAN or n == 1: hako(f, s, y, d, w, h * n, dp, i)
        else: ch = chart(f.P(s, y, d + .004), f.e * w, up * h * n, 9); [hako(f, s + rng.uniform(-.008, .008), y + j * h, d - rng.uniform(0, .015), w, h, dp, i, 'xXYZ' if j == n - 1 else 'xXZ', ch=ch) for j in range(n)]
        s += w + rng.uniform(.012, .05)
def nefuda(f, s, y, d, k=None): k = int(rng.integers(0, 6)) if k is None else k; f.rect('mono', s - .06, s + .06, y, y + .08, d, muv(f'n{k}'), None, dens=8)
def kibako(f, s0, s1, y0, y1, d0, d1, faces='xXYZ', col=1., dens=9): f.box('ki', s0, s1, y0, y1, d0, d1, faces=faces, col=CHA * col, dens=dens)
def tsutsu(o, r0, r1, h, key, n=10, col=1, futa=None, u=(0, 1), dens=9):      # 丸い筒（せいろ、つぼ、たる）
    P, N, UV, I = [], [], [], []; m = muv(key, u[0], 0, u[1], 1)
    for i in range(n + 1): a = i / n * 6.2832; v = V(math.cos(a), 0, math.sin(a)); P += [o + v * r0, o + v * r1 + up * h]; N += [v, v]; UV += [[m[2] - (m[2] - m[0]) * i / n, m[1]], [m[2] - (m[2] - m[0]) * i / n, m[3]]]
    for i in range(n): I += [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]
    c = chart(o + V(-r0, 0, r0 + .01), V(2 * r0, 0, 0), up * h, dens); emit('mono', np.array(P), np.array(N), np.array(UV), c, on(c, np.array(P)), np.ones(3) * col, I)
    if futa: Q = np.array([o + V(math.cos(-i / n * 6.2832), 0, math.sin(-i / n * 6.2832)) * r1 + up * (h - .005) for i in range(n)]); x0, y0, x1, y1 = muv(futa); c = chart(o + V(-r1, h + .01, r1), V(2 * r1, 0, 0), V(0, 0, -2 * r1), dens); emit('mono', Q, np.tile(up, (n, 1)), np.array([[x0 + (x1 - x0) * (.5 + .5 * math.cos(i / n * 6.2832)), y0 + (y1 - y0) * (.5 + .5 * math.sin(i / n * 6.2832))] for i in range(n)]), c, on(c, Q), np.ones(3) * col, [t for i in range(1, n - 1) for t in (0, i, i + 1)])
def seiro(f, s, y, d, n=2): [tsutsu(f.P(s, y + .13 * j, d), .24, .24, .12, 'seiro', 8 if KAN else 14, futa='manju' if j == n - 1 else None) for j in range(n)]
def dai(f, s0, s1, d0, d1, h, y=YY):      # 売り台：板の台と、前に垂らした布
    kibako(f, s0, s1, y + h - .04, y + h, d0, d1, 'xXyYzZ'); f.rect('mono', s0 + .02, s1 - .02, y + .05, y + h - .04, d1 - .03, muv('nuno', 0, 0, min(1, (s1 - s0) / 2), 1), None, dens=9, col=rng.choice([.9, 1.6])); bx(f, s0 + .03, s1 - .03, y, y + h - .04, d0 + .05, d1 - .035, SR(70, 52, 40), 'xXz', dens=5)
def mise():
    kabe_ = lambda f, a, b, y0, y1, d, col=1.: shiku(f, a, b, y0, y1, d, 'kabe', 2.6, col=col, dens=8)
    n = 5; m = 2
    c = chart(p.P(S0, YY + .02, -.95), p.e * (S1 - S0), p.n * (DO + .95), 10)
    for i in range(n):
        for j in range(m): d0, d1 = DO + (-.95 - DO) * j / m, DO + (-.95 - DO) * (j + 1) / m; x_ = lambda t, d: S0 + (ER(d) - S0) * t / n; face('mono', [p.P(x_(i, d1), YY, d1), p.P(x_(i + 1, d1), YY, d1), p.P(x_(i + 1, d0), YY, d0), p.P(x_(i, d0), YY, d0)], up, U4(muv('yuka')), c, gloss=.25)
    CE = 9.12; face('mono', [p.P(S0, CE, DO), p.P(ER(DO), CE, DO), p.P(S1, CE, -.95), p.P(S0, CE, -.95)], -up, U4(muv('kabe')), None, 9, 1.05); kabe_(p, S0, ER(DO), YY, CE, DO)
    for (a, b) in ((ps(S0, DO), ps(S0, -.95)), (ps(S1, -.95), ps(ER(DO), DO))): o, l = kao(a, b); kabe_(o, 0, l, YY, CE, 0) if (o.n @ p.e > 0) == (a == ps(S0, DO)) else kabe_(kao(b, a)[0], 0, l, YY, CE, 0)
    for g, h in zip(MISE_, MISE_[1:]): bx(p, g + 1.89, h - 1.89, YY, CE, -1.35, -.95, SR(206, 194, 170), 'xXz', dens=9)      # 柱の店側
    bx(p, S0, MISE_[0] - 1.89, YY, CE, -1.35, -.95, SR(206, 194, 170), 'Xz', dens=6); bx(p, MISE_[-1] + 1.89, S1, YY, CE, -1.35, -.95, SR(206, 194, 170), 'xz', dens=6); bx(p, S0, S1, 8.72, CE, -1.35, -1.0, SR(196, 184, 160), 'yz', dens=6)
    for s in np.arange(S0 + 2.4, S1, 4.9): kibako(p, s - .09, s + .09, CE - .2, CE, DO, -1.35, 'xXy', .8)      # 天井の梁
    # 奥の壁の棚：絵。下に台、上に品名の板
    for i in range(4): a = S0 + .08 + i * 4.73; p.rect('mono', a, a + 4.64, YY + .30, YY + 1.98, DO + .34, muv(f't{(0, 2, 1, 0)[i]}', *((0, 0, 1, 1))), None, dens=18, glow=.10); kibako(p, a, a + 4.64, YY + 1.98, YY + 2.04, DO, DO + .40, 'yYZ'); kibako(p, a, a + 4.64, YY, YY + .30, DO, DO + .52, 'YZ', .7); i == 3 or p.rect('mono', a + 1.2, a + 3.6, YY + 2.05, YY + 2.38, DO + .30, muv(f'tare{i}'), None, dens=14, glow=.15); yama(p, a + .1, a + 4.5, YY + .30, DO + .50, .15, 1 if KAN else 2)
    # 左の壁：冷蔵の棚。右の壁：棚の絵
    o, l = kao(ps(S0, -1.6), ps(S0, DO)); o = o if o.n @ p.e > 0 else kao(ps(S0, DO), ps(S0, -1.6))[0]; bx(o, 1.1, 3.5, YY, YY + 1.95, 0, .72, SR(220, 224, 224), 'xXY', dens=8); o.rect('mono', 1.14, 3.46, YY + .1, YY + 1.9, .70, muv('reizo'), None, dens=16, glow=.9, gloss=.5); bx(o, 1.1, 3.5, YY, YY + .1, 0, .72, SUMI, 'Z')
    o, l = kao(ps(ER(DO), DO), ps(ER(-1.6), -1.6)); o = o if o.n @ p.e < 0 else kao(ps(ER(-1.6), -1.6), ps(ER(DO), DO))[0]; o.rect('mono', .4, l - .4, YY + .25, YY + 2.0, .30, muv('t2'), None, dens=14, glow=.08); kibako(o, .4, l - .4, YY + 2.0, YY + 2.05, 0, .34, 'xXyYZ'); kibako(o, .4, l - .4, YY, YY + .25, 0, .4, 'xXYZ', .7)
    # まん中の島の棚：低い2段の台に、箱の山。入口の間は広くあける
    for s0, s1 in ((24.9, 28.5), (34.4, 38.2)):
        for d1, h in ((-3.55, .52), (-3.85, .84), (-4.15, 1.14)): kibako(p, s0, s1, YY + h - .035, YY + h, d1 - .32, d1, 'xXyYZ'); p.rect('mono', s0, s1, YY + h - .32, YY + h - .035, d1 - .31, muv('shiro'), None, dens=5, col=SR(60, 42, 30)); yama(p, s0 + .04, s1 - .04, YY + h, d1 - .02, .22, 2 if h > 1 else 3); [nefuda(p, s, YY + h - .075, d1 + .012) for s in np.arange(s0 + .25, s1, .9 if KAN else .55)]
        kibako(p, s0, s1, YY, YY + .20, -4.45, -3.6, 'xXZ', .6); [kibako(p, s, s + .05, YY, YY + 1.35, -4.5, -4.44, 'xXzZ', .8) for s in (s0, s1 - .05)]; k = 0 if s0 < 30 else 4; p.rect('mono', s0 + 1.1, s0 + 2.5, YY + 1.45, YY + 1.88, -4.46, muv(f'p{k}'), None, dens=14); [bx(p, s, s + .03, YY + 1.1, YY + 1.88, -4.5, -4.47, SUMI, 'xXZ') for s in (s0 + 1.12, s0 + 2.45)]
    # 入口の正面の細い島：低い段と、上に載せた竹かご
    kibako(p, IR - .95, IR + .95, YY + .66, YY + .70, -4.35, -3.55, 'xXyYzZ'); kibako(p, IR - .85, IR + .85, YY, YY + .66, -4.25, -3.65, 'xXZ', .7); yama(p, IR - .92, IR + .92, YY + .70, -3.58, .24, 3); kibako(p, IR - .80, IR + .80, YY + .70, YY + .92, -4.3, -3.88, 'xXYZ', .8); yama(p, IR - .78, IR + .78, YY + .92, -3.92, .26, 3); [nefuda(p, IR + x, YY + .61, -3.54) for x in (-.7, -.1, .5)]
    for s in (IR - .55, IR + .55): bx(p, s - .01, s + .01, YY + .92, YY + 1.62, -4.2, -4.18, SUMI, 'xXZ'); p.rect('mono', s - .3, s + .3, YY + 1.36, YY + 1.66, -4.17, muv('p2' if s < IR else 'p5'), None, dens=14)
    # 奥の台の上：前へ張り出した箱の列。左の柱の横：手ぬぐいを掛けた棒
    for i in range(3): a = S0 + .3 + i * 4.73; dai(p, a, a + 3.4, DO + .62, DO + 1.25, .72); yama(p, a + .05, a + 3.35, YY + .72, DO + 1.21, .26, 2 if KAN else 3)
    for s0 in (33.75, 38.75): bx(p, s0 - .5, s0 + .5, YY + 1.62, YY + 1.65, -2.02, -1.99, SUMI, 'yYZ'); [bx(p, s0 + x, s0 + x + .03, YY, YY + 1.65, -2.03, -1.99, SUMI, 'xXzZ') for x in (-.5, .47)]; [p.rect('mono', s0 - .46 + i * .23, s0 - .25 + i * .23, YY + .85 - .06 * (i % 2), YY + 1.62, -1.985 + .012 * (i % 2), muv('nuno', .1 * i, 0, .1 * i + .11, 1), None, dens=9, col=[1.2, (3.2, 2.4, 1.2), (3.2, .5, .45), (.5, 1.4, .8)][i % 4]) for i in range(4)]
    # 窓ぎわの台：手前の商品（立体）。入口の間は両わきだけ
    for g in MISE_:
        for s0, s1 in ([(g - 1.8, g - .1), (g + .1, g + 1.8)] if g != IR else [(g - 1.85, g - 1.0), (g + 1.0, g + 1.85)]):
            h = rng.uniform(.60, .70); dai(p, s0, s1, -2.35, -1.45, h); y = YY + h; r = rng.random(); yama(p, s0 + .04, s1 - .04, y, -1.50, .24, 3); kibako(p, s0 + .05, s1 - .05, y, y + .20, -2.32, -1.86, 'xXYZ', .8); yama(p, s0 + .07, s1 - .07, y + .20, -1.90, .26, 3); [nefuda(p, s, y + .005, -1.44) for s in np.arange(s0 + .2, s1, .8 if KAN else .5)]
            if s1 - s0 > 1.2: k = int(rng.integers(0, 6)); sm = (s0 + s1) / 2; bx(p, sm - .012, sm + .012, y, y + .78, -2.12, -2.10, SUMI, 'xXZ'); p.rect('mono', sm - .30, sm + .30, y + .56, y + .86, -2.09, muv(f'p{k}'), None, dens=16)
    tsutsu(p.P(IR - 1.42, YY, -1.05), .20, .24, .30, 'kago', 8, futa=None); seiro(p, IR + 1.42, YY + .92, -1.72, 2)
    for s, r in ((IR - 1.35, .26), (39.4, .28)):      # 回して選ぶ小物かけ
        o = p.P(s, YY + .45, -3.3); tsutsu(o, r, r, 1.15, 'keyh', 6 if KAN else 10, u=(0, 1)); tsutsu(o - up * .45, .2, .03, .45, 'shiro', 6, SUMI); tsutsu(o + up * 1.15, r, .02, .06, 'shiro', 8, SR(150, 60, 50))
    # レジ：右の奥
    kibako(p, 39.55, 42.25, YY, YY + .88, -5.25, -4.65, 'xXZ', .9); bx(p, 39.45, 42.35, YY + .88, YY + .93, -5.35, -4.55, SR(196, 176, 146), 'xXyYzZ', dens=9); bx(p, 40.25, 40.67, YY + .93, YY + 1.03, -5.15, -4.80, SUMI, 'xXYZ'); q_ = p.P(40.27, YY + 1.06, -4.92); quad('mono', q_, p.e * .38, up * .28 - p.n * .08, p.n, muv('reji'), None, 14, glow=.6, gloss=.5); bx(p, 40.43, 40.51, YY + 1.0, YY + 1.1, -5.0, -4.96, SUMI, 'xXZ'); bx(p, 41.25, 41.55, YY + .93, YY + 1.20, -5.0, -4.80, SR(236, 232, 224), 'xXYZ'); yama(p, 39.60, 40.20, YY + .93, -4.70, .2, 3); p.rect('mono', 40.15, 41.65, YY + 1.86, YY + 2.2, -4.6, muv('p3'), None, dens=12, glow=.2); [bx(p, s, s + .02, YY + 2.2, CE, -4.62, -4.6, SUMI, 'xXZ') for s in (40.25, 41.55)]
    # 天井の点の灯り（電球色。昼も点いているのを写真で確認。数と位置は推定）と、提灯
    for d in (-1.9, -3.4, -5.2):
        for s in np.arange(S0 + 1.3, S1 - .5, 2.45 if not KAN else 2.45): bx(p, s - .055, s + .055, CE - .16, CE - .02, d - .055, d + .055, SR(40, 40, 42), 'xXzZ', dens=4); quad('mono', p.P(s - .05, CE - .165, d - .05), p.e * .1, p.n * .1, -up, muv('yuge'), None, 4, 1.4, glow=2.4); LP.append((p.P(s, CE - .30, d), 17, (1, .80, .55), .05))
    for g in (KEN[3], KEN[1]):
        for s in (-1.2, 0, 1.2): o = p.P(g + s, 8.18, -1.15); tsutsu(o, .13, .13, .34, 'cho', 6 if KAN else 10, u=(0, 1)); [tsutsu(o + up * y, .09, .09, .03, 'shiro', 6, SUMI) for y in (-.02, .33)]
    jihan(); SOTO.update({k: sum(len(i) for i in B[k]['i']) for k in B}); soto()
def jihan():      # 自動販売機2台。右の面の、角から2つ目の柱のとなり（置き場所も有無も推定）
    for k, s in (('jh0', 6.15), ('jh1', 7.25)):
        g = min(g_(xz(q, s + t, .9)) for t in (0, 1.0)) + .02; bx(q, s, s + 1.0, g - .25, g + .06, .22, .92, SR(120, 118, 112), 'xXYZ'); bx(q, s, s + 1.0, g + .06, g + 1.89, .22, .92, 1, 'xXY', 'jy', dens=9); q.rect('mono', s, s + 1.0, g + .06, g + 1.89, .925, muv(k), None, dens=20, glow=.85, gloss=.35); LP.append((q.P(s + .5, g + 1.4, 1.5), 7, (.92, .96, 1), .3))
    s = 8.45; g = g_(xz(q, s, .6)); bx(q, s, s + .42, g - .1, g + .85, .3, .72, SR(70, 100, 150), 'xXYZ'); [bx(q, s + x, s + x + .14, g + .60, g + .74, .72, .725, NIGHT, 'Z') for x in (.05, .23)]      # 空き缶入れ
def kasa(f, s, d, r, key, g):      # 日よけ傘：8枚の布。ふちに短い垂れ
    n = 8; o = f.P(s, g, d); y0, y1 = 2.12, 2.72; E = [o + V(math.cos(i / n * 6.2832) * r, y0, math.sin(i / n * 6.2832) * r) for i in range(n + 1)]; M_ = [o + V(math.cos(i / n * 6.2832) * r * .5, y0 + (y1 - y0) * .66, math.sin(i / n * 6.2832) * r * .5) for i in range(n + 1)]; T_ = o + up * y1; tsutsu(o, .024, .024, y1, 'shiro', 6, SR(196, 168, 128)); tsutsu(o, .26, .22, .10, 'shiro', 8, SR(84, 84, 86), futa='shiro')
    ch = chart(o + V(-r, y1 + .02, r), V(2 * r, 0, 0), V(0, 0, -2 * r), 9); cu = chart(o + V(-r, y0 - .02, -r), V(2 * r, 0, 0), V(0, 0, 2 * r), 9)
    for i in range(n):
        k = key if isinstance(key, str) else key[i % 2]; u = muv(k); h = nrm((E[i] + E[i + 1]) / 2 - o - up * y0) + up * 1.6
        for w, c, cl in ((h, ch, 1.), (-h, cu, .80)): face('mono', [E[i], E[i + 1], M_[i + 1], M_[i]], w, [[u[0], u[1]], [u[2], u[1]], [u[0] + (u[2] - u[0]) * .75, u[1] + (u[3] - u[1]) * .55], [u[0] + (u[2] - u[0]) * .25, u[1] + (u[3] - u[1]) * .55]], c, col=cl); men_poly('mono', [M_[i], M_[i + 1], T_], np.cross(M_[i + 1] - M_[i], T_ - M_[i]) * np.sign(np.cross(M_[i + 1] - M_[i], T_ - M_[i]) @ w), k, c, cl)
        for sg in (1, -1): face('mono', [E[i] - up * .15, E[i + 1] - up * .15, E[i + 1], E[i]], h * sg * V(1, 0, 1), U4(muv(k, 0, 0, 1, .2)), ch if sg > 0 else cu, col=.95 if sg > 0 else .75)
        KAN or box3('mono', o + up * (y0 + .02) + (E[i] - o - up * y0) * .04, (E[i] - o - up * y0) * .94, up * .016, np.cross(nrm(E[i] - o - up * y0), up) * .016, 'yzZ', cu, col=SR(180, 150, 110))
def soto():      # 外の売り場（2018年5月に傘が並んでいた記録からの推定。色・数・売る物は推定）。?soto=old で消す
    for i, (s, d, key) in enumerate(((25.4, 2.75, 'kasa1'), (28.2, 2.75, 'kasa0'), (36.0, 2.75, 'kasa1'))):
        g = g_(xz(p, s, d)); yy = max(g_(xz(p, s + a, d + b)) for a in (-.9, .9) for b in (-.4, .4)); kasa(p, s, d - .55, 1.35, key, g); dai(p, s - .85, s + .85, d - .42, d + .38, .72, yy); [kibako(p, s + a - .03, s + a + .03, g - .1, yy + .1, d + b - .03, d + b + .03, 'xXzZ', .7, 5) for a in (-.8, .8) for b in (-.36, .30)]; y = yy + .72
        if i == 0: seiro(p, s - .52, y, d - .05, 3); seiro(p, s + .02, y, d - .05, 2); yama(p, s + .32, s + .82, y, d + .30, .24, 3); p.rect('mono', s - .82, s + .05, yy + .24, yy + .60, d + .37, muv('p0'), None, dens=16); p.rect('mono', s + .15, s + .80, yy + .26, yy + .58, d + .37, muv('p2'), None, dens=16)
        if i == 1: yama(p, s - .82, s + .82, y, d + .30, .24, 4); kibako(p, s - .82, s + .82, y, y + .18, d - .40, d + .0, 'xXYZ', .8); yama(p, s - .80, s + .80, y + .18, d - .04, .26, 4); p.rect('mono', s - .42, s + .42, yy + .22, yy + .62, d + .37, muv('p3'), None, dens=16)
        if i == 2:      # 飲み物を冷やす桶と、びん
            for a in (-.45, .42): bx(p, s + a - .36, s + a + .36, y, y + .20, d - .30, d + .28, 1, 'xXZ', 'kago', dens=9); quad('mono', p.P(s + a - .34, y + .15, d - .28), p.e * .68, p.n * .54, up, muv('shiro'), None, 8, SR(150, 180, 186), gloss=.8); [f_ for f_ in [p.rect('mono', s + a - .32, s + a + .32, y + .12, y + .36, d + b, muv('bin'), None, dens=9) for b in (-.10, .12)]]; [quad('mono', p.P(s + a - .32, y + .12, d + b - .012), p.e * .64, up * .24, -p.n, muv('bin'), None, 6) for b in (-.10, .12)]
            p.rect('mono', s - .42, s + .42, yy + .22, yy + .62, d + .37, muv('p1'), None, dens=16)
        for a in (-.6, -.1, .4): nefuda(p, s + a, y - .05, d + .392)
        LP.append((p.P(s, g + 2.0, d - .3), 6, (1, .80, .55), .05))

# ==================== 組み立て ====================
SOTO = {}; KAKUSHI = []      # KAKUSHI＝焼くときだけ置く、もう一方の形（店を焼くときの建物、建物を焼くときの店）
def okiba(fn, na):      # もう一方の形を作り、三角形だけを取り出して、部品の入れ物を空に戻す
    global MM, NH, rng; a = MM, NH; MM, NH = ATL[na]; rng = np.random.default_rng(5); fn()
    for k in B:
        if NV[k]: KAKUSHI.append((k, np.concatenate(B[k]['p']), np.concatenate(B[k]['i']).reshape(-1, 3)))
        for x in B[k]: B[k][x].clear() if hasattr(B[k][x], 'clear') else None
        NV[k] = 0
    charts.clear(); LP2 = LP[:]; LP.clear(); BO.clear(); SOTO.clear(); MM, NH = a; rng = np.random.default_rng(5); return LP2
if 'bake' in ARG:
    a_ = KAN; KAN = True; LQ = okiba(*((tatemono, 'ichiikan') if MISE else (mise, 'ichiimise'))); KAN = a_
else: LQ = []
(mise if MISE else tatemono)()
if MISE: print('外の売り場の始まり（三角形）', {k: v // 3 for k, v in SOTO.items()})
LP += LQ

# ==================== まとめと焼き込み（make_daitokan.py の後ろ半分を、場所・まわりの建物だけ替えて使う） ====================
TL = DT[DT.index('# ==================== まとめ ===================='):]; TL = TL[TL.index('T9 = G_['):]
for k in list(B):
    if not NV[k]: del B[k], NV[k]
TOU = []; DEN = []; jc = -1; S = json.load(open(os.path.join(HERE, '..', 'assets', 'scene.json'), encoding='utf-8'))      # S は上で側面の名前に使ったので、地図に戻す
if KAN: from PIL import Image; Image.open(f'{HERE}/../assets/{N0}/mono.webp').resize((1024, NH // 2), Image.LANCZOS).save(f'{OUT}/mono.webp', quality=80, method=6)
def okuru():      # もう一方の形を、光をさえぎる物・照り返す物として置く
    for k, P, I in KAKUSHI: mkobj('kakushi', P, I, mc if k == 'ki' else ms)
exec(kae(TL, ('/../assets/daitokan/mono.webp', f'/../assets/{N0}/mono.webp'), ('if KAN: from PIL import Image; Image.open(', 'if 0: from PIL import Image; Image.open('), ("('goza.json', f'{NA}.json'),", "('goza.json', f'{NA}.json'), (\"J['hi'], J['yo'] = SC;\", \"J['hi'], J['yo'] = SC; J['soto'] = SOTO;\"),"),
    ('GX, GZ, GS_ = -72., 18., .5', 'GX, GZ, GS_ = 8., -62., .5'), ('gx, gz = np.arange(-72., -4.), np.arange(18., 82.)', 'gx, gz = np.arange(8., 76.), np.arange(-70., 10.)'),
    ('((605309940, 3, 17, mc), (955188999, -1, 11, ms), (948490118, -3, 9, mc))', '((954629638, 4, 13, mc), (948490088, 4, 15, mc), (954629632, 0, 12, ms), (954786833, 5, 15, ms), (954786836, 5, 13, mc))'), ('exec(BK[i3:i4])', 'okuru(); exec(BK[i3:i4])')))
