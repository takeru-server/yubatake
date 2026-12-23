# 大東舘（手前の棟・つなぎの棟・奥の高い棟・黒い平屋・玄関まわり）を作り、光を焼き込む。形の元は 大東舘_実物メモ.md
# 実行：python make_daitokan.py e                               … 絵（assets/daitokan/mono.webp）だけを描く。看板の筆文字に日本語の書体が要るので Windows で動かす
#       python make_daitokan.py shape [kan=1]                   … 形だけ（bpy は要らない）。焼き込みの絵は仮の一様な明るさ
#       python make_daitokan.py bake [lm=1024] [n=64] [th=4] [kan=1]  … 焼き込む（Linux は PyPI の bpy 4.5）
#       kan=1 はスマホ用の簡単な形 → assets/daitokan_s/。スマホ用は lm=512 で焼く
# 入力：この台本、make_goza.py、make_goza_bake.py、assets/scene.json、assets/goza/ki.webp、assets/daitokan/mono.webp だけ
# 座標は世界と同じ（x, z）。高さ y は「測った高さ」で書き、最後に DY（-0.7m）を足す（前の daito.js・town.js と同じ約束）
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read(); G_ = rd('make_goza.py'); BK = rd('make_goza_bake.py')
KAN = 'kan=1' in sys.argv[1:]; NA = 'daitokan_s' if KAN else 'daitokan'
def kae(s, *p):
    for a, b in p: assert a in s, '見つからない: ' + a; s = s.replace(a, b)
    return s
exec(kae(G_[:G_.index('# ========== 形 ==========')], ("'assets', 'goza')", f"'assets', '{NA}')"), ('A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4])', 'A0 = np.zeros(3); E_ = np.array([1., 0, 0])'), ('(k, 3)), 0, 2)', '(k, 3)), 0, 3.2)')))
os.makedirs(OUT, exist_ok=True); up = V(0, 1, 0); DY = -.7; L2 = math.dist
# ---------- 絵の中の場所。大きさだけ決めて、棚に並べる ----------
JI = '大東舘縁日村', '湯畑源泉草津遊'
OK_ = {'kabe': (960, 960), **{'j' + c: (208, 208) for c in JI[0]}, **{'j' + c: (112, 112) for c in JI[1]}, 'slat': (256, 256), 'itab': (320, 256), 'isi': (320, 256), 'conc': (256, 256), 'door': (360, 240), 'gl': (300, 240), 'en2': (512, 200),
       **{f'w{i}': (216, 150) for i in range(4)}, **{f'mw{i}': (260, 160) for i in range(3)}, 'frost': (128, 168), 'gmon': (150, 168), 'post': (120, 168), 'sabi': (512, 128), 'toha': (256, 128), 'kawara': (160, 128), 'en1': (512, 100), 'sus': (360, 100), 'ac': (112, 84), 'ten': (512, 72), 'fas': (512, 64), 'fas2': (512, 64), 'rib0': (320, 60), 'rib1': (320, 60), 'sm0': (60, 64), 'sm1': (60, 64), 'shiro': (24, 24)}
NM = 2048; MM = {}; x = y = r = 0
for k, (w, h) in sorted(OK_.items(), key=lambda q: -q[1][1]):
    if x + w + 8 > NM: x = 0; y += r + 8; r = 0
    MM[k] = (x + 4, y + 4, w, h); x += w + 8; r = max(r, h)
NH = math.ceil((y + r + 8) / 64) * 64
def muv(k, a=0, b=0, c=1, d=1): x, y, w, h = MM[k]; x += 1; y += 1; w -= 2; h -= 2; return [(x + a * w) / NM, 1 - (y + (1 - b) * h) / NH, (x + c * w) / NM, 1 - (y + (1 - d) * h) / NH]

# ==================== 絵（全部、計算と手元の書体で描く。写真は使っていない） ====================
def e():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    R = np.random.default_rng(23); A = np.zeros((NH, NM, 4), 'u1'); A[..., :3] = 206
    def put(k, im):      # 絵の外へ4画素のばして置く（縮めたとき、となりの色が混ざらないように）
        x, y, w, h = MM[k]; a = np.asarray(im.convert('RGBA').resize((w, h), Image.LANCZOS)); A[y - 4:y + h + 4, x - 4:x + w + 4] = np.pad(a, ((4, 4), (4, 4), (0, 0)), 'edge')
    def mura(w, h, s, k=1): n = np.uint8(R.random((max(2, h // s + 2), max(2, w // s + 2))) * 255); return (np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC), float) / 127.5 - 1) * k
    def wa(n, sx, sy):      # つなぎ目の無いむら（標準偏差1）
        f = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]; q = np.fft.irfft2(np.fft.rfft2(R.normal(size=(n, n))) * np.exp(-2 * (np.pi * f[0] * sy) ** 2 - 2 * (np.pi * f[1] * sx) ** 2), (n, n)); return q / q.std()
    def iro(c, w, h, *m):
        a = np.ones((h, w, 3)) * np.array(c, float)
        for q in m: a *= (1 + q)[..., None]
        return Image.fromarray(np.uint8(a.clip(0, 255)))
    def fo(sz, *n):
        for q in (*n, 'HGRGY.TTC'):
            if os.path.exists('C:/Windows/Fonts/' + q): return ImageFont.truetype('C:/Windows/Fonts/' + q, sz)
        sys.exit('筆文字の書体が無い。Windows で python make_daitokan.py e を動かして、mono.webp を渡す')
    # 吹きつけの白壁 8m×8m。細かい粒、手のひら大のむら、うすい雨だれ、細いひび
    n = 960; g = wa(n, 1.0, 1.0) * .018 + wa(n, 5, 5) * .012 + wa(n, 40, 55) * .006; s = np.clip(wa(n, 2.2, 90) - .9, 0, 3) * -.030; t = np.clip(wa(n, 26, 60) - .8, 0, 2) * -.007; a = np.ones((n, n, 3)) * (222, 218, 207); d_ = (s + t)[..., None] * (1., 1.12, 1.4); a *= 1 + g[..., None] + d_; im = Image.fromarray(np.uint8(a.clip(0, 255))); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(9):
        p = [(R.uniform(60, 900), R.uniform(60, 900))]; q = R.uniform(0, 6.28)
        for _ in range(int(R.integers(6, 22))): q += R.normal(0, .5); p.append((p[-1][0] + math.cos(q) * 9, p[-1][1] + math.sin(q) * 9))
        d.line([(min(955, max(4, u)), min(955, max(4, v))) for u, v in p], fill=(120, 112, 100, 70), width=1)
    put('kabe', im)
    for c in JI[0] + JI[1]:      # 筆文字。白で描き、色は置く所ごとに掛ける。字は枠の8割に入れ、はみ出さないことを確かめる
        w = MM['j' + c][2] * 2; f = fo(int(w * .84)); im = Image.new('L', (w, w), 0); ImageDraw.Draw(im).text((w / 2, w / 2), c, font=f, fill=255, anchor='mm', stroke_width=max(1, w // 90)); b = im.getbbox(); q = Image.new('L', (w, w), 0); q.paste(im.crop(b), ((w - b[2] + b[0]) // 2, (w - b[3] + b[1]) // 2)); assert min(b[0], b[1], w - b[2], w - b[3]) > 6, f'字が枠からはみ出す {c} {b}'
        al = np.asarray(q); o = np.full((w, w, 4), 255, 'u1'); o[..., 3] = al; put('j' + c, Image.fromarray(o))
    w = h = 256; xx = np.arange(w) / w * 22 % 1; pr = np.where(xx < .55, .95 + .5 * np.exp(-((xx - .10) / .07) ** 2), .34 + .25 * (xx - .55)); put('slat', iro((47, 49, 55), w, h, np.tile(pr - 1, (h, 1)), mura(w, h, 50, .14), mura(w, h, 5, .07), np.tile(R.normal(0, .05, (1, w)), (h, 1))))      # 黒い波板。山22本＝2m
    w, h = 640, 512; a = np.zeros((h, w, 3)); x = 0
    while x < w: b = int(R.uniform(13, 20)); c = np.array((92, 56, 38.)) * R.uniform(.62, 1.22); m = min(b, w - x); a[:, x:x + m] = c * (1 + R.normal(0, .07, (1, m, 1))); a[:, x:x + 3] *= .35; x += b
    a *= 1 + mura(w, h, 90, .18)[..., None]; a *= np.linspace(.92, 1.05, h)[:, None, None]; put('itab', Image.fromarray(np.uint8(a.clip(0, 255))))      # 玄関わきの細い縦板の壁
    w, h = 640, 512; im = Image.new('RGB', (w, h), (44, 42, 39)); d = ImageDraw.Draw(im); P = [(R.uniform(0, w), R.uniform(0, h)) for _ in range(90)]      # 台の下の、黒っぽい自然石の石垣
    yy, xx = np.mgrid[0:h, 0:w]; D2 = np.stack([(xx - p[0]) ** 2 + ((yy - p[1]) * 1.25) ** 2 for p in P]).astype('f4'); i = D2.argmin(0); q = np.sqrt(np.partition(D2, 1, 0)[:2]); del D2; m = np.clip((q[1] - q[0]) / 9, 0, 1); a = np.array((96, 90, 83.)) * (R.uniform(.62, 1.15, 90)[i] * (.30 + .70 * m) * (1 + mura(w, h, 14, .22)) * (1 + mura(w, h, 5, .12)))[..., None]; put('isi', Image.fromarray(np.uint8(a.clip(0, 255))))
    w = h = 256; im = iro((142, 138, 129), w, h, mura(w, h, 60, .12), mura(w, h, 12, .10), R.normal(0, .05, (h, w))); put('conc', im)
    def mado(k, w, h, nn, tr, sash, cur, dark=(34, 42, 50)):      # 窓：暗いガラス、空の映り込み、カーテン、桟。nn=戸の枚数、tr=上の小窓の割合、cur=カーテンの種類
        w, h = w * 2, h * 2; a = np.ones((h, w, 3)) * dark; a += np.linspace(1, 0, h)[:, None, None] ** 1.6 * np.array((58, 72, 84)); a *= 1 + mura(w, h, 90, .20)[..., None]; im = Image.fromarray(np.uint8(a.clip(0, 255))); d = ImageDraw.Draw(im); y0 = int(h * tr)
        def maku(x0, x1, c):
            for x in range(int(x0), int(x1), 2): v = .80 + .20 * math.sin(x * .33 + math.sin(x * .07) * 2); d.line((x, y0, x, h), fill=tuple(int(q * v) for q in c), width=2)
        if cur == 1: maku(0, w * .26, (196, 188, 170)); maku(w * .80, w, (196, 188, 170))
        if cur == 2: maku(0, w * .52, (208, 204, 194))
        if cur == 3: d.rectangle((0, y0, w, y0 + (h - y0) * .55), fill=(190, 184, 168)); [d.line((0, q, w, q), fill=(168, 162, 148), width=2) for q in range(y0, int(y0 + (h - y0) * .55), 12)]
        s = max(4, w // 80)
        for i in range(nn + 1): x = i * w / nn; d.rectangle((x - s, y0, x + s, h), fill=sash)
        if tr:
            for i in (0, .36, .72, 1): d.rectangle((i * w - s, 0, i * w + s, y0), fill=sash)
        for y in (0, y0, h): d.rectangle((0, y - s, w, y + s), fill=sash)
        put(k, im)
    for i, (nn, cu) in enumerate(((2, 1), (3, 2), (2, 0), (3, 3))): mado(f'w{i}', 216, 150, nn, 0, (78, 78, 78), cu)
    for i, cu in enumerate((1, 0, 2)): mado(f'mw{i}', 260, 160, 3, .26, (142, 140, 130), cu, (44, 48, 48))
    for i in (0, 1): mado(f'rib{i}', 320, 60, 5, 0, (66, 68, 70), (0, 2)[i]); mado(f'sm{i}', 60, 64, 1 + i, 0, (120, 120, 114), 0, (92, 104, 100))
    mado('ten', 512, 72, 9, 0, (70, 72, 74), 0, (52, 66, 80)); mado('gl', 300, 240, 4, .16, (150, 146, 136), 0, (78, 54, 38))
    im = iro((126, 146, 138), 256, 336, mura(256, 336, 90, .10), mura(256, 336, 20, .03)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 255, 335), outline=(30, 31, 33), width=9); put('frost', im)
    w, h = 720, 480; im = iro((62, 46, 36), w, h, mura(w, h, 120, .3)); d = ImageDraw.Draw(im)      # 玄関：奥のくつ箱・受付の明かり（奥は2019年の夜の写真を見て、形だけ簡単に描いた）、ガラスの自動ドア
    d.rectangle((0, 0, w, 90), fill=(96, 82, 64)); d.rectangle((40, 150, 250, 330), fill=(108, 74, 46)); [d.line((40, y, 250, y), fill=(52, 34, 24), width=5) for y in range(150, 331, 36)]; d.rectangle((400, 130, 690, 250), fill=(176, 158, 124)); d.rectangle((400, 250, 690, 320), fill=(120, 48, 44)); d.rectangle((0, 370, w, h), fill=(98, 92, 84))
    for x in range(60, 700, 130): d.ellipse((x - 16, 40, x + 16, 58), fill=(250, 236, 204))
    for x in (0, .25, .5, .75, 1): d.rectangle((x * w - 7, 0, x * w + 7, h), fill=(150, 148, 142))
    for y in (0, 100, h): d.rectangle((0, y - 7, w, y + 7), fill=(140, 138, 132))
    put('door', im); w, h = 1024, 400; im = iro((60, 40, 28), w, h, mura(w, h, 60, .2)); d = ImageDraw.Draw(im)      # 縁日村の1階：上に細い窓の列、下に引き違い窓、腰は板
    for i in range(8): d.rectangle((i * 128 + 10, 14, i * 128 + 118, 84), fill=(70, 80, 84)); d.rectangle((i * 128 + 10, 14, i * 128 + 118, 84), outline=(150, 146, 134), width=5)
    for i in range(6): x = i * 170 + 8; d.rectangle((x, 116, x + 156, 268), fill=(88, 92, 88)); d.rectangle((x + 6, 122, x + 150, 170 + 30 * (i % 3)), fill=(148, 142, 126)); d.rectangle((x, 116, x + 156, 268), outline=(44, 32, 25), width=9); d.line((x + 78, 116, x + 78, 268), fill=(44, 32, 25), width=7)
    for x in range(0, w, 22): d.line((x, 280, x, h), fill=(34, 23, 17), width=3)
    put('en2', im); w, h = 1024, 200; im = iro((62, 46, 37), w, h, mura(w, h, 50, .2)); d = ImageDraw.Draw(im)      # その上の帯：看板を外したあとの、さびた板
    for x, c in ((60, (112, 84, 64)), (400, (120, 88, 66)), (740, (170, 164, 150))): q = iro(c, 250, 140, mura(250, 140, 12, .45), mura(250, 140, 40, .25)); im.paste(q, (x, 34)); d.rectangle((x, 34, x + 250, 174), outline=(40, 30, 25), width=5)
    put('en1', im); w, h = 720, 200; im = iro((206, 104, 40), w, h, mura(w, h, 60, .08)); d = ImageDraw.Draw(im); d.rectangle((14, 14, w - 15, h - 15), outline=(120, 52, 22), width=4); f = fo(92, 'yumindb.ttf'); b = d.textbbox((w / 2, h / 2), 'スパイス湯館', font=f, anchor='mm'); assert b[0] > 40 and b[2] < w - 40, '看板の字が枠に近すぎる'; d.text((w / 2, h / 2), 'スパイス湯館', font=f, fill=(112, 40, 20), anchor='mm', stroke_width=1, stroke_fill=(112, 40, 20)); [d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(90, 44, 24)) for x in (34, w - 34) for y in (34, h - 34)]; put('sus', im)
    w, h = 300, 336; im = iro((20, 18, 18), w, h, mura(w, h, 60, .3)); d = ImageDraw.Draw(im); d.rectangle((30, 40, 110, h), fill=(46, 42, 38)); d.rectangle((185, 120, 225, 180), fill=(170, 164, 156)); d.line((0, 60, 110, 190), fill=(66, 58, 50), width=8); put('gmon', im)
    w, h = 240, 336; im = iro((198, 216, 228), w, h, mura(w, h, 70, .06)); d = ImageDraw.Draw(im)      # 戸の貼り紙。文だけ合わせ、絵は簡単な形に描き直した
    d.text((w / 2, 40), '湯上がり', font=fo(34, 'HGRPP1.TTC'), fill=(214, 160, 20), anchor='mm'); d.text((w / 2, 82), 'レモンソーダ', font=fo(36, 'HGRPP1.TTC'), fill=(214, 160, 20), anchor='mm'); d.rounded_rectangle((50, 180, 104, 280), 10, fill=(214, 78, 52)); d.rounded_rectangle((132, 170, 192, 290), 10, fill=(96, 176, 160)); d.ellipse((146, 184, 178, 216), fill=(240, 214, 90)); put('post', im)
    w, h = 1024, 256; a = np.ones((h, w, 3)) * (214, 208, 194); q = np.clip(np.repeat(mura(w, 1, 9), h, 0) + np.repeat(mura(w, 1, 40), h, 0) * .8 - .25, 0, 1) * np.clip(1.15 - np.linspace(0, 1, h)[:, None] * R.uniform(.7, 2.2, (1, w)), 0, 1); a = a * (1 - q[..., None]) + np.array((150, 86, 42)) * q[..., None]; a *= (1 + mura(w, h, 30, .05))[..., None]; put('sabi', Image.fromarray(np.uint8(a.clip(0, 255))))      # 屋上看板の下の、さびの流れた白い箱
    w, h = 512, 256; a = np.asarray(iro((96, 70, 60), w, h, mura(w, h, 40, .16), mura(w, h, 9, .10))).astype(float); a[:, ::64] *= .5; a[:, 1::64] *= .6; a[:, 2::64] *= 1.4; put('toha', Image.fromarray(np.uint8(a.clip(0, 255))))
    w, h = 320, 256; yy, xx = np.mgrid[0:h, 0:w]; u = xx / 40 % 1; v = yy / 32 % 1; s = .60 + .55 * np.sin(np.pi * np.clip(u / .8, 0, 1)) * (u < .8) + .2 * (u >= .8); put('kawara', Image.fromarray(np.uint8((np.array((108, 110, 115.)) * (s * (.55 + .5 * np.clip(v * 5, 0, 1)) * (1 + mura(w, h, 40, .12)))[..., None]).clip(0, 255))))
    for k, c, th in (('fas', (30, 36, 50), 1.5), ('fas2', (33, 33, 35), 1.05)):      # 軒の黒い帯。塗りがはげて白い下地が出ている（fas2 はひどい所）
        w, h = 1024, 128; q = mura(w, h, 22) * .5 + mura(w, h, 70) * .8 + mura(w, h, 6) * .35 - np.linspace(.25, -.1, h)[:, None]; m = np.clip((q - th) * 9, 0, 1)[..., None]; a = np.array(c, float) * (1 + mura(w, h, 60, .25) + mura(w, h, 6, .10))[..., None]; put(k, Image.fromarray(np.uint8((a * (1 - m) + np.array((176, 170, 158)) * m).clip(0, 255))))
    w, h = 224, 168; im = Image.new('RGB', (w, h), (214, 212, 204)); d = ImageDraw.Draw(im); d.ellipse((20, 22, 148, 150), fill=(120, 120, 118)); [d.ellipse((84 - r, 86 - r, 84 + r, 86 + r), outline=(196, 194, 186), width=2) for r in range(8, 64, 8)]; d.rectangle((0, 0, w - 1, h - 1), outline=(168, 166, 158), width=4); put('ac', im); put('shiro', Image.new('RGB', (8, 8), (206, 206, 206)))
    im = Image.fromarray(A); p = f'{HERE}/../assets/daitokan/mono.webp'; im.save(p, quality=70, alpha_quality=85, method=6, exact=True); print('mono.webp', im.size, os.path.getsize(p) // 1024, 'KB')
if 'e' in ARG: os.makedirs(f'{HERE}/../assets/daitokan', exist_ok=True); e(); sys.exit()

# ==================== 部品 ====================
Kao.P = lambda f, s, y, o=0: f.O + f.e * s + f.u * (y + DY) + f.n * o
KURO = np.array([.27, .43, .62]); CHA = np.array([.50, .66, .84]); BO = []; LP = []      # BO＝影を作らせない切り抜き文字の頂点の範囲、LP＝夜の灯り
SR = lambda r, g, b: (np.array([r, g, b]) / 206.) ** 2.2      # 'shiro'（206の灰色）に掛けると、その色（0〜255）になる値
SHIRO, KON, SUMI, ALU, GIN, NIGHT = SR(208, 206, 198), SR(32, 40, 56), SR(38, 38, 40), SR(84, 84, 84), SR(150, 150, 146), SR(22, 22, 24)
def kao(a, b): return Kao(a, (b[0] - a[0], b[1] - a[1])), L2(a, b)
xz = lambda f, s, d=0: tuple(f.P(s, 0, d)[[0, 2]]); g_ = lambda p: Hw(*p) - DY      # g_＝地面の「測った高さ」
def face(m, P, n, uv, c=None, dens=8, col=1, glow=0, gloss=0):      # 平行四辺形でなくてもよい四角。uv は4隅
    P, uv = np.array(P, float), np.array(uv, float); col = np.broadcast_to(np.asarray(col, float), (4, 3)).copy(); w = np.cross(P[1] - P[0], P[2] - P[0]) + np.cross(P[2] - P[0], P[3] - P[0])
    if w @ n < 0: P, uv, col = P[::-1], uv[::-1], col[::-1]
    n = nrm(V(*n)); c = chart(P[0] + n * .02, P[1] - P[0], P[3] - P[0], dens) if c is None else c; emit(m, P, np.tile(n, (4, 1)), uv, c, on(c, P), col, [0, 1, 2, 0, 2, 3], glow, gloss)
U4 = lambda u: [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]
def kabe(f, s0, s1, y0, y1, ana=(), col=1, dens=14, tsugi=(), ph=(0, 0), yoko=()):
    """塗り壁。ana＝窓の穴 [s0,s1,y0,y1]。穴のふち・絵の継ぎ目（8mごと）・打ち継ぎの線で升目に切り、升目の角をそろえる（角がずれると、すき間から点々が見えるため）。穴の下は雨だれで少し暗い"""
    c = f.men(s0, s1, y0, y1, 0, dens); X = {s0, s1} | {v for a in ana for v in a[:2]} | set(yoko); Y = {y0, y1} | {v for a in ana for v in a[2:]}
    if not KAN: Y |= {v for t in tsugi for v in (t, t + .035)}
    X |= {8 * k - ph[0] for k in range(-9, 12)}; Y |= {8 * k - ph[1] for k in range(-9, 12)}; X = sorted(v for v in X if s0 - 1e-6 <= v <= s1 + 1e-6); Y = sorted(v for v in Y if y0 - 1e-6 <= v <= y1 + 1e-6)
    k_ = lambda V_: [v for i, v in enumerate(V_) if i == 0 or v - V_[i - 1] > .012]; X, Y = k_(X), k_(Y)
    def yo(s, y): q = [a[2] - y for a in ana if a[0] - .01 <= s <= a[1] + .01 and a[2] >= y - .01]; return 1 - .17 * math.exp(-min(q) / .55) if q else 1.
    for a, b in zip(X, X[1:]):
        for c0, d in zip(Y, Y[1:]):
            sm, ym = (a + b) / 2, (c0 + d) / 2
            if any(q[0] < sm < q[1] and q[2] < ym < q[3] for q in ana): continue
            u, v = (a + ph[0]) % 8 / 8, (c0 + ph[1]) % 8 / 8; u = 0 if u > .9995 else u; v = 0 if v > .9995 else v; uv = muv('kabe', u, v, min(1, u + (b - a) / 8), min(1, v + (d - c0) / 8)); k = .74 if any(abs(c0 - t) < .013 and d - c0 < .05 for t in tsugi) and not KAN else 1
            face('mono', [f.P(a, c0), f.P(b, c0), f.P(b, d), f.P(a, d)], f.n, U4(uv), c, col=np.ones((4, 3)) * np.array(col) * k * np.array([[yo(sm, c0)], [yo(sm, c0)], [yo(sm, d)], [yo(sm, d)]]))
    return c
def sweep(path, prof, key, col=1, tl=6., dens=9, ends=(1, 1), m='mono', y=0):
    """断面 prof [(外へ d, 高さ y)] を、上から見た折れ線 path に沿って動かした形。角は斜めに合わせる。断面は、下の外 → 上の外 → 奥 の順に書く"""
    p = [np.array(q, float) for q in path]; E = [(b - a) / np.linalg.norm(b - a) for a, b in zip(p, p[1:])]; Nn = [np.array([-e_[1], e_[0]]) for e_ in E]; M = [Nn[0]] + [(a + b) / (1 + a @ b) for a, b in zip(Nn, Nn[1:])] + [Nn[-1]]
    pt = lambda i, q: V(p[i][0] + M[i][0] * q[0], y + q[1] + DY, p[i][1] + M[i][1] * q[0])
    for i, n in enumerate(Nn):
        l = np.linalg.norm(p[i + 1] - p[i]); k = max(1, math.ceil(l / tl - 1e-6))
        for a, b in zip(prof, prof[1:]):
            dd, dy_ = b[0] - a[0], b[1] - a[1]; nn = V(n[0] * dy_, -dd, n[1] * dy_)
            if np.linalg.norm(nn) < 1e-6: continue
            for j in range(k):
                q = [pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)]; t0, t1 = j / k, (j + 1) / k; q = [q[0] + (q[1] - q[0]) * t0, q[0] + (q[1] - q[0]) * t1, q[3] + (q[2] - q[3]) * t1, q[3] + (q[2] - q[3]) * t0]; w = math.hypot(dd, dy_)
                face(m, q, nn, U4(muv(key, 0, 0, min(1, l / k / tl), 1 if key[:3] == 'fas' or key == 'shiro' else min(1, w / tl))) if m == 'mono' else U4(hari_uv(l / k, min(.8, w))), None, dens, col)
    for i, s, q in ((0, -1, ends[0]), (len(p) - 1, 1, ends[1])):
        if not q or len(prof) < 3: continue
        e_ = E[0] if i == 0 else E[-1]; P = np.array([pt(i, a) for a in prof]); n = V(e_[0] * s, 0, e_[1] * s); w = np.cross(P[1] - P[0], P[2] - P[0]); P = P if w @ n > 0 else P[::-1]; u = muv('shiro'); c = chart(P.min(0), V(P[:, 0].max() - P[:, 0].min(), 0, P[:, 2].max() - P[:, 2].min()) + 1e-3, V(0, np.ptp(P[:, 1]) + 1e-3, 0), 6)
        K = SUMI if key[:3] == 'fas' else KURO if m == 'ki' else SHIRO if key == 'kabe' else np.ones(3) * .3 if key == 'toha' else np.asarray(col) * np.ones(3); emit('mono', P, np.tile(n, (len(P), 1)), np.tile([(u[0] + u[2]) / 2, (u[1] + u[3]) / 2], (len(P), 1)), c, on(c, P), K, np.array([[0, i_, i_ + 1] for i_ in range(1, len(P) - 1)]).ravel())
def poly(P, y, key='conc', col=1, shita=False, dens=5, tl=0):      # 水平な多角形（へこみがあってもよい）。shita＝下から見る面。y は数か、角ごとの高さ
    I = list(range(len(P))); cr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); ar = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in I); I = I if ar > 0 else I[::-1]; T = []
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(a, b, c) > 1e-7 and not any(cr(a, b, q) > 1e-6 and cr(b, c, q) > 1e-6 and cr(c, a, q) > 1e-6 for q in I if q not in (a, b, c)): T.append((a, b, c)); I.pop(k); break
        else: raise SystemExit(f'多角形を分けられない {np.round(P, 2).tolist()} 残り {I}')
    T.append(tuple(I)); Y = y if hasattr(y, '__len__') else [y] * len(P); p = np.array([[a[0], q + DY, a[1]] for a, q in zip(P, Y)]); lo, h = p.min(0), p.max(0); s = -1 if shita else 1; c = chart(lo * V(1, 0, 1) + V(0, p[:, 1].mean() + .03 * s, 0), V(h[0] - lo[0], 0, 0), V(0, 0, h[2] - lo[2]), dens) if shita else chart(V(lo[0], p[:, 1].mean() + .03, h[2]), V(h[0] - lo[0], 0, 0), V(0, 0, lo[2] - h[2]), dens)
    u = muv(key); q = max(h[0] - lo[0], h[2] - lo[2]); uv = np.stack([u[0] + (p[:, 0] - lo[0]) / q * (u[2] - u[0]), u[1] + (p[:, 2] - lo[2]) / q * (u[3] - u[1])], 1); emit('mono', p, np.tile(up * s, (len(p), 1)), uv, c, on(c, p), np.ones(3) * col, [i for t in T for i in (t if shita else (t[0], t[2], t[1]))])
def okumari(f, a, d, col=1, soko=True, dens=8, ten=None):      # 穴の奥行きの面（左右・上・下）
    s0, s1, y0, y1 = a
    for P, U, w in ((f.P(s0, y0, -d), up * (y1 - y0), f.e), (f.P(s1, y0, -d), up * (y1 - y0), -f.e), (f.P(s0, y1, -d), f.e * (s1 - s0), -up)) + (((f.P(s0, y0, -d), f.e * (s1 - s0), up),) if soko else ()):
        kk = 'shiro' if ten is not None and w[1] < -.5 else 'kabe'; quad('mono', P, U, f.n * d, w, muv(kk, .1, .1, .1 + min(.8, np.linalg.norm(U) / 8), .1 + d / 8) if kk == 'kabe' else muv(kk), None, dens, ten if kk == 'shiro' else np.array(col) * (.8 if w[1] > .5 else .97))
bx = lambda f, s0, s1, y0, y1, d0, d1, col, faces='xXyYZ', key='shiro', **k: f.box('mono', s0, s1, y0, y1, d0, d1, faces=faces, col=col, key=key, **{'dens': 6, **k})
def ita_(f, s0, s1, y0, y1, d, key, w=2., h=2., col=1, dens=12, **k):      # 絵を w m ごとに並べる。升目の角はそろう
    c = f.men(s0, s1, y0, y1, d, dens); n = max(1, math.ceil((s1 - s0) / w - 1e-6))
    for i in range(n): a = s0 + (s1 - s0) * i / n; b = s0 + (s1 - s0) * (i + 1) / n; f.rect('mono', a, b, y0, y1, d, muv(key, 0, 0, min(1, (b - a) / w), min(1, (y1 - y0) / h)), c, col=col, **k)
def ji(f, c, s, y, d, w, col, h=None):      # 筆文字1つ。s,y＝字の中心、w＝字の幅（枠はその1.25倍）
    h = h or w; o = NV['mono']; q = 1 / .84 / 2; f.rect('mono', s - w * q, s + w * q, y - h * q, y + h * q, d, muv('j' + c), None, dens=10, col=col); BO.append((o, NV['mono']))
def fuda(f, c, s0, y0, d, w, col):      # 白い板の看板に、字を1つ
    bx(f, s0, s0 + w, y0, y0 + w, d - .08, d, SR(226, 226, 220), dens=12); ji(f, c, s0 + w / 2, y0 + w / 2, d + .018, w * .74, col)
MIDORI, USUAO = SR(24, 118, 92), SR(104, 164, 172); LIT = lambda p: rng.uniform(.75, 1.1) if rng.random() < p else (.10 if rng.random() < .5 else 0)

# ==================== 形 ====================
a0, F0, b1 = (-38.14, 68.69), (-44.17, 60.4), (-45.01, 28.51); A, B_, D_ = (-10.9, 44.6), (-17.47, 34.24), (-25.74, 39.16)
a, aL = kao(a0, F0); b, bL = kao(F0, b1); q, qL = kao((-24.4, 46), F0); f, fL = kao(A, B_); g, gL = kao(B_, D_)
# ---------- 奥の高い棟 ----------
DEP = .62; PT = 2.82; hb, ha = [], []; W_NISHI, W_URA, KITA = (-63.3, 27.7), (-65.7, 55.3), [(-58.3, 66.2), (-46, 75), (-40.7, 72.2)]
def ookii(p, s0, s1, top, h, H, ac):      # 客室の窓：奥まったガラス、下に紺色の板、室外機
    y0 = top - h; H.append((s0, s1, y0, top)); okumari(p, H[-1], DEP, dens=5, ten=SUMI * 1.4); k = int(rng.integers(0, 4)); p.rect('mono', s0, s1, y0 + .45, top, -DEP + .02, muv(f'w{k}', *((0, 0, 1, 1) if rng.random() < .5 else (1, 0, 0, 1))), None, dens=6, glow=LIT(.22), gloss=1)
    p.rect('mono', s0, s1, y0, y0 + .45, -DEP + .02, muv('shiro'), None, dens=5, col=SUMI * 1.4)      # ガラスの下の腰壁。無いと、下から見たとき紺色の板の下に空が透ける
    bx(p, s0 + .01, s1 - .01, y0 + .06, y0 + .74, -.12, -.03, .95, 'YZ', 'fas', dens=8)
    if ac: x_, d = (s0 - .20, .03) if ac > 0 else (s1 - .64, -.42); bx(p, x_, x_ + .72, y0 + .80, y0 + 1.36, d, d + .27, SHIRO * .95, 'xXyY'); p.rect('mono', x_, x_ + .72, y0 + .80, y0 + 1.36, d + .27, muv('ac'), None, dens=8); ac > 0 and not KAN and bx(p, x_ - .06, x_ + .46, y0 + .73, y0 + .78, 0, .34, SUMI, 'xyYZ')
for s0, s1 in ((5.25, 7.1), (10.55, 12.45), (13.3, 15.25), (18.8, 20.7), (21.6, 23.35), (26.5, 28.45)):
    for r in range(6): ookii(b, s0, s1, 27.35 - PT * r, 1.8, hb, 1 if s0 in (10.55, 18.8, 26.5) and rng.random() < .85 else -1 if s0 in (5.25, 13.3, 21.6) and rng.random() < .5 else 0)
    hb.append((s0, s1, 8.5, 10.45)); okumari(b, hb[-1], .3, dens=5); b.rect('mono', s0, s1, 8.5, 10.45, -.28, muv(f'w{int(rng.integers(1, 3))}'), None, dens=6, glow=.55 if s0 > 10 else .1, gloss=1)
def chiisai(p, s0, s1, y, H, h=.95, key='sm', d=.14): H.append((s0, s1, y - h, y)); okumari(p, H[-1], d, soko=False, dens=4); p.rect('mono', s0, s1, y - h, y, -d + .01, muv(key + str(int(rng.integers(0, 2)))), None, dens=5, glow=LIT(.15), gloss=1); None if KAN else bx(p, s0 - .04, s1 + .04, y - h - .05, y - h, -d, .04, SHIRO * .8, 'xXYZ')
for s0, s1 in ((1.33, 1.95), (3.33, 3.85)):
    for r in range(7): chiisai(b, s0, s1, 26.75 - PT * r, hb)
for s0, s1 in ((.85, 3.1), (7.65, 10.)):
    for r in range(3): ookii(a, s0, s1, 27 - PT * r, 1.75, ha, 1 if s0 > 5 else 0)
TK_ = [25.4 - PT * i for i in range(7)]; HAI = np.array([.93, .93, .94]); kabe(b, 0, bL, 4, 27.9, hb, HAI, 15, TK_, yoko=(19.6,)); kabe(a, 0, aL, 4, 27.9, ha, HAI, 12, TK_, (3, 0))
nk, nL = kao(b1, W_NISHI); kabe(nk, 0, nL, 3.5, 29.9, (), HAI, 14, TK_, (5, 2), yoko=(18.0,)); ur, uL = kao(W_NISHI, W_URA)      # 西の端の壁：窓は無い。横の打ち継ぎ線、右の角のたてどい
bx(nk, nL - .55, nL - .43, 4, 29.6, 0, .12, SHIRO * .7, 'xXZ'); bx(nk, .35, .43, 4, 27.4, 0, .08, SHIRO * .85, 'xXZ')
hu = [(s, s + w, 26.9 - PT * r - 1.7, 26.9 - PT * r) for s, w in ((1.6, 2.0), (5.6, 3.6), (11.4, 2.1), (14.6, 2.1), (18.6, 3.4), (23.6, 2.0)) for r in range(7)]; kabe(ur, 0, uL, 3.5, 27.9, (), HAI, 6)      # 裏：窓と室外機のくぼみ（数と位置は推定）
for s0, s1, y0, y1 in hu: ur.rect('mono', s0, s1, y0, y1, .02, muv(f'w{int(rng.integers(0, 4))}'), None, dens=3, glow=LIT(.2), gloss=1); KAN or ur.rect('mono', s0, s1, y0 - .62, y0 - .22, .02, muv('shiro'), None, dens=3, col=SR(70, 84, 62))
for p0, p1 in zip([W_URA] + KITA, KITA + [a0]): o, l = kao(p0, p1); kabe(o, 0, l, 3, 27.9, (), HAI, 5)
NG = [(0, 0), (.10, 0), (.14, .62), (-.30, .62), (-.30, .3)]; sweep([a0, F0, xz(b, 19.6)], NG, 'fas', y=27.48, dens=12, ends=(1, 0))      # 紺色の帯（右の高い所まで）
sweep([xz(b, 19.6), b1], [(0, 0), (.12, 0), (.12, 2.1), (-.3, 2.1), (-.3, 1.5)], 'fas2', y=27.9, tl=5, dens=12); poly([a0, F0, xz(b, 19.6), xz(b, 19.6, -18), W_URA] + KITA, 28.0, col=.55); poly([xz(b, 19.6), b1, W_NISHI, xz(b, 19.6, -18.5)], 29.9, col=.6); o, l = kao(xz(b, 19.6, -18.5), xz(b, 19.6, -.3)); kabe(o, 0, l, 27.9, 29.95, (), HAI, 5); o, l = kao(W_NISHI, xz(b, 19.6, -18.5)); kabe(o, 0, l, 27.9, 29.9, (), HAI, 4)
c = b.men(8.2, 9.2, 13, 26)      # 壁の字「湯畑源泉 大東舘」（青緑）と「草津遊畑 縁日村」（黒、遊だけ赤）
for i, k in enumerate('湯畑源泉'): ji(b, k, 8.66, 24.80 - 1.16 * i, .05, .86, USUAO)
for i, k in enumerate('大東舘'): ji(b, k, 8.72, 19.05 - 2.65 * i, .05, 2.1, USUAO)
for i, k in enumerate('縁日村'): ji(b, k, 16.35, 15.35 - 1.70 * i, .05, 1.28, SR(30, 29, 34))
for i, k in enumerate('草津遊畑'): ji(b, k, 17.62, 16.30 - .77 * i, .05, .60, SR(176, 66, 78) if k == '遊' else SR(34, 32, 36))
bx(b, 21.10, 21.20, 8, 27.5, 0, .10, SHIRO * .75, 'xXZ'); bx(b, 4.36, 4.44, 8, 14, 0, .08, SHIRO * .75, 'xXZ')
# 屋上：右奥の小屋（黒い折れ屋根）、手すり、展望室、看板の台
P4 = [xz(b, s, d) for s, d in ((21.6, -6.2), (bL - .6, -6.2), (bL - .6, -18), (21.6, -18))]
for i in range(4): o, l = kao(P4[i], P4[(i + 1) % 4]); kabe(o, 0, l, 29.85, 31.6, (), HAI, 6)
sweep(P4 + P4[:1], [(0, -.05), (.65, 0), (.65, .25), (-1.1, 1.25)], 'fas', y=31.35, ends=(0, 0)); poly([xz(b, s, d) for s, d in ((22.6, -7.2), (bL - 1.6, -7.2), (bL - 1.6, -17), (22.6, -17))], 32.58, col=.25)
o, l = kao(P4[1], P4[2])
for i in range(3 if KAN else 5): bx(o, 1.6 + i * 1.9, 2.7 + i * 1.9, 30.0, 31.0, .15, .55, SHIRO * .95, 'xXYZ')
for y in (30.4, 30.9): bx(nk, .1, 17.5, y - .025, y + .025, -.12, -.07, GIN, 'yYZ')
for i in range(9 if KAN else 17): bx(nk, .1 + i * 1.08, .15 + i * 1.08, 29.9, 30.9, -.12, -.07, GIN, 'xXZ')
T0 = [xz(a, 3.5, -1.65), xz(a, aL + 1, -1.65), xz(b, 9.0, -1.65)]; sweep(T0, [(0, 0), (0, .56)], 'shiro', HAI, y=27.9); o, l = kao(T0[0], T0[1]); o2, l2 = kao(T0[1], T0[2])      # 展望室：ガラスの帯と、黒い金属の屋根
for r, n in ((o, l), (o2, l2)): ita_(r, .05, n - .05, 28.45, 29.95, .03, 'ten', 8, 1.5, glow=.5, gloss=1)
sweep(T0, [(-.05, 0), (1.05, .02), (1.05, .10), (-1.4, .62), (-3, .62)], 'toha', .42, tl=5, y=29.95, dens=8)
g0, g1, g2, g3 = (-44.05, 65.72), (-49.03, 57.73), (-48.8, 53.35), (-57.2, 52.4); BY, TY = 33.1, 36.4; sweep([(-52, 69), g0, g1, g2, g3, (-58, 60), (-52, 69)], [(0, 0), (0, BY - 27.9)], 'sabi', y=27.9, tl=5.2, dens=6, ends=(0, 0)); poly([g0, g1, g2, g3, (-58, 60), (-52, 69)], BY, col=.6)      # さびた白い箱
for i, (p0, p1) in enumerate(((g0, g1), (g1, g2), (g2, g3))):
    o, l = kao(p0, p1); n = max(2, round(l / (.6 if KAN else .3))); c = o.men(0, l, BY, TY, 0, 4)
    for j in range(n + 1): s = l * j / n; w = .055 if j % 5 == 0 else .025; o.rect('mono', s - w, s + w, BY, TY + (.1 if j % 5 == 0 else 0), -.03, muv('shiro'), c, col=SR(226, 226, 220))
    for y in (BY + .1, BY + 1.15, BY + 2.2, TY - .05): bx(o, 0, l, y - .04, y + .04, -.12, -.05, SR(222, 222, 216), 'yYZ', c=c)
    if i != 1:
        for j, k in enumerate('大東舘'): ji(o, k, (5.2 if i == 0 else 3.9) + (j - 1) * 1.72, 34.9, .08, 1.5, SR(26, 138, 112))      # 屋上の字。骨組みの前に立つ
# ---------- つなぎの低い棟 ----------
hq = []
def rib(s0, s1, y, h=.5): hq.append((s0, s1, y, y + h)); okumari(q, hq[-1], .17, soko=False, dens=4); q.rect('mono', s0, s1, y, y + h, -.16, muv(f'rib{int(rng.integers(0, 2))}', 0, 0, min(1, (s1 - s0) / 3.4), 1), None, dens=6, glow=.5 * LIT(.5), gloss=1); KAN or bx(q, s0 - .03, s1 + .03, y - .05, y, -.1, .06, SHIRO * .85, 'xXYZ')
for y, n in ((15.12, 5), (12.5, 5), (9.85, 3)):
    for s0, s1 in ((5.9, 8.4), (9.15, 12.47), (13.46, 15.6), (16.05, 19.55), (20.03, 21.83))[:n]: rib(s0, s1, y)
rib(10.2, 13.2, 6.4, .55); rib(13.5, 16.4, 6.4, .55)      # いちばん下の窓の列（2019年の夜の写真で確認。門の裏なので道からは見えない）
for s, y in ((10.43, 13.7), (14.1, 13.7), (17.33, 13.75), (21.35, 13.8), (10.43, 11.05), (14.08, 11.08)): chiisai(q, s, s + .48, y + .45, hq, .45, d=.16)
kabe(q, 0, qL, 4, 16.25, hq, 1, 13, (), (1, 4)); Z0, Z1, Z2 = (-20.8, 51.6), (-16.2, 57.1), (-40.7, 72.2)
for y, s1 in ((14.95, qL), (12.33, qL), (9.68, 16)): bx(q, 0, s1, y, y + .06, 0, .07, SHIRO * 1.02, 'xXyYZ', dens=8)
sweep([xz(q, 0), xz(q, qL)], [(0, 0), (.22, .02), (.42, .62), (-.3, .62), (-.3, .3)], 'fas2', y=16.2, dens=11, ends=(1, 0)); poly([xz(q, 0), F0, a0, Z2, Z1, Z0], 16.7, col=.5)
for p0, p1 in ((Z2, Z1), (Z1, Z0)): o, l = kao(p0, p1); kabe(o, 0, l, 1.5, 16.75, (), 1, 5)
# ---------- 湯畑に面した手前の棟 ----------
FP = 2.8; WW = 7.6; df, dg, sa, sb, sc = 1.1, .9, .69, 5.12, 8.84; Z3 = (-14.3, 52.6); tan = lambda P, n, P2, n2: np.linalg.solve(np.array([n, n2]), np.array([np.dot(P, n), np.dot(P2, n2)])); nf, ng = f.n[[0, 2]], g.n[[0, 2]]; IN = tuple(tan(np.array(xz(f, 0, -df)), nf, np.array(xz(g, 0, -dg)), ng)); sI = (np.array(IN) - np.array(A)) @ f.e[[0, 2]]; gI = (np.array(IN) - np.array(B_)) @ g.e[[0, 2]]      # IN＝角のベランダの、奥の壁の角
hf, hg, he = [(sa, sb, 3.6, 7.8)], [], []; NAKA_ = np.array([.86, .86, .87])
def waku(p, s0, s1, y0, y1, d, c=GIN, w=.05): [bx(p, *r, d, d + .05, c, fs) for r, fs in (((s0 - w, s0, y0 - w, y1 + w), 'xXZ'), ((s1, s1 + w, y0 - w, y1 + w), 'xXZ'), ((s0, s1, y1, y1 + w), 'yZ'), ((s0, s1, y0 - w, y0), 'YZ'))]
def mado(p, s0, s1, y0, y1, d, on=.3): p.rect('mono', s0, s1, y0, y1, d + .02, muv(f'mw{int(rng.integers(0, 3))}'), None, dens=9, glow=LIT(on), gloss=1); KAN or waku(p, s0, s1, y0, y1, d)
def naka_kabe(p, s0, s1, y0, y1, d, col=NAKA_, n=1):      # 奥まった所の壁。n=-1 は逆向き
    k = min(1, (s1 - s0) / 8); u = rng.random() * (1 - k); quad('mono', p.P(s0, y0, d), p.e * (s1 - s0), up * (y1 - y0), p.n * n, muv('kabe', u, .2, u + k, .2 + (y1 - y0) / 8), None, 12, col)
for k in range(3):
    top, sill = 16.3 - FP * k, 13.5 - FP * k; t = 15.15 - FP * k; hf += [(sa, sb, sill, top), (sc, fL, sill, top)]; hg.append((0, WW, sill, top))
    for pa, en in (([xz(f, sa - .03), xz(f, sb + .03)], (1, 1)), ([xz(f, sc - .03), B_, xz(g, WW + .03)], (1, 1))):      # 手すりの白い壁、すき間の影、下の白い帯
        sweep(pa, [(-.14, t - .92), (.06, t - .92), (.06, t), (-.14, t), (-.14, t - .92)], 'kabe', 1.02, tl=8, dens=14, ends=en); sweep(pa, [(-.20, t - 1.66), (.012, t - 1.66), (.012, t - 1.0), (-.2, t - 1.0)], 'kabe', .98, tl=8, dens=12, ends=en); sweep(pa, [(-.13, t - 1.02), (-.13, t - .90)], 'shiro', SUMI, tl=8, dens=6, ends=(0, 0))
    RA, RB = [xz(f, sa), xz(f, sb), xz(f, sb, -df), xz(f, sa, -df)], [xz(f, sc), B_, xz(g, WW), xz(g, WW, -dg), IN, xz(f, sc, -df)]
    for R_ in (RA, RB): poly(R_, top - .003, 'shiro', SUMI * 1.25, True, 9); poly(R_, sill + .06, 'conc', .7, dens=5)      # 黒い天井と床
    naka_kabe(f, sa, sb, sill, top, -df); naka_kabe(f, sc, sI, sill, top, -df); naka_kabe(g, gI, WW, sill, top, -dg); e_ = f.e
    for p, s, w in ((f, sa, 1), (f, sb, -1), (f, sc, 1), (g, WW, -1)): d = df if p is f else dg; quad('mono', p.P(s, sill, -d), p.n * d, up * (top - sill), p.e * w, muv('kabe', .3, .3, .3 + d / 8, .65), None, 10, .95)
    for s0, s1 in ((.80, 2.22), (3.02, 4.6)): mado(f, s0, s1, sill + .55, top - .10, -df)
    bx(f, 2.30, 2.95, sill, top, -df, -.78, SHIRO * .98, 'xXZ', dens=9); mado(f, 8.98, 10.9, sill + .75, top - .10, -df); mado(g, 3.72, 6.34, sill + .9, top - .06, -dg); bx(f, sI - .30, sI, sill, top, -df, -.42, SHIRO, 'xXZ', dens=9)      # 角の白い袖壁
    for p, s, d in ((f, 1.5, -.5), (f, 3.6, -.5), (f, 10., -.55), (g, 2.2, -.45), (g, 5.0, -.45), (g, 7.0, -.45)): bx(p, s - .11, s + .11, top - .05, top - .004, d - .11, d + .11, SR(230, 226, 210), 'xXyzZ')
    bx(g, WW - .02, WW + .16, sill - .35, sill + .1, 0, .12, SHIRO * .9, 'xXyZ')
    for s0, s1 in ((5.75, 6.28), (7.67, 8.2)): chiisai(f, s0, s1, 15.85 - FP * k, hf, .58, d=.13)
TF = [13.5 - FP * k - .05 for k in range(3)] + [16.3]; kabe(f, 0, fL, 1.2, 16.9, hf, 1, 17, (), (2, 4)); kabe(g, 0, gL, 3.2, 16.9, hg, 1, 17, (), (6, 4))
for y in (14.2, 11.4, 8.6): bx(g, WW + .3, gL - .3, y, y + .04, -.01, .012, GIN, 'yZ')
bx(g, 9.10, 9.20, 5, 16.6, 0, .10, SHIRO * .85, 'xXZ')
EA, EB = xz(f, 0), Z3; es, eL = kao(Z3, A)      # 東の側面。窓は1129-17 で2段見える。数と位置は推定
for y in (15.85, 13.05, 10.25, 7.45):
    for s in (1.4, 4.0, 6.4): chiisai(es, s, s + .9, y, he, .95, 'w', .13)
kabe(es, 0, eL, .8, 16.9, he, 1, 11, (14.2, 11.4, 8.6), (0, 4)); bx(es, 7.7, 7.8, 1.5, 16.6, 0, .1, SHIRO * .8, 'xXZ'); o, l = kao(D_, Z0); kabe(o, 0, l, 3, 16.9, (), 1, 6); o, l = kao(Z0, Z3); kabe(o, 0, l, 1, 16.9, (), 1, 5)
sweep([Z3, A, B_, D_, Z0], [(0, 0), (.30, 0), (.30, .16), (.50, .84), (.50, .94), (-.8, .94), (-.8, .5)], 'fas2', y=16.42, dens=13); poly([Z3, A, B_, D_, Z0], 17.3, col=.6)      # 張り出した黒い軒
P4 = [xz(f, s, d) for s, d in ((1.36, -3), (6.8, -3), (6.8, -8.3), (1.36, -8.3))]
for i in range(4): o, l = kao(P4[i], P4[(i + 1) % 4]); kabe(o, 0, l, 17.25, 20, (), 1.02, 8, (), (i * 2, 3))
sweep(P4 + P4[:1], [(0, 0), (.06, 0), (.06, .12), (-.3, .12)], 'shiro', SHIRO * .7, y=19.95, ends=(0, 0)); poly(P4, 20.05, col=.8); o, l = kao(P4[0], P4[1]); bx(o, 1.87, 2.64, 17.35, 18.75, 0, .05, SR(96, 66, 48), 'xXYZ')      # 屋上の箱と茶色の戸
for k, y in (('大', 13.7), ('東', 10.95), ('舘', 8.2)): fuda(f, k, 6.52, y, .08, .88, MIDORI)      # 正面の柱の、緑の字。舘は黒い平屋の屋根のかげになり、道からは見えにくい
for k, y in (('大', 13.8), ('東', 11.32), ('舘', 8.95)): fuda(g, k, 9.40, y, .28, .87, USUAO * .9); bx(g, 9.6, 9.66, y + .3, y + .36, 0, .2, SUMI, 'xXyY'); bx(g, 10.0, 10.06, y + .3, y + .36, 0, .2, SUMI, 'xXyY')      # 横の角の、壁から浮いた札
# 1階の奥まった所（左）
okumari(f, hf[0], 1.2, dens=9, ten=SUMI * 1.3); naka_kabe(f, sa, sb, 3.6, 7.8, -1.2, .92); bx(f, .95, 1.95, 4.9, 6.75, -1.2, -1.12, SR(34, 40, 58), 'xXyYZ'); f.rect('mono', 2.97, 4.3, 6.05, 7.35, -1.13, muv('w2'), None, dens=9, glow=.5, gloss=1); waku(f, 2.97, 4.3, 6.05, 7.35, -1.17, SUMI, .07)
for s in (2.38, 2.62): bx(f, s, s + .08, 3.8, 7.1, -1.2, -1.08, GIN, 'xXZ')
for s in (2.2, 2.75, 3.2): bx(f, s, s + .34, 7.15, 7.45, -1.1, -.8, SR(140, 140, 136), 'xXyYZ')
Kx, Ky = (kao((-14.48, 36.79), (-17.25, 32.89)), kao((-17.22, 32.72), (-20.3, 32.28)))
# ---------- 黒い平屋 ----------（正面・大きな窓の面・右の面。閉じた「銀の鈴」の店先は kanban.js の buildGin がこの面に重ねて置く）
YK = 5.62; RE = -.8; (k0, l0), (k1, l1) = Kx, Ky; c3 = (-26.6, 39.1); k2, l2 = kao((-20.3, 32.28), c3); BR = SR(88, 58, 42); AITA = 'mukashi=0' in sys.argv      # 1階の奥まった面は、店先の板の後ろになる
ita_(k0, 0, l0, 7.55, 8.36, .02, 'slat', dens=16); bx(k0, 0, l0, 7.33, 7.55, 0, .07, SR(86, 87, 88), 'xXyYZ', dens=10); bx(k0, 0, .13, YK - .3, 7.36, -.13, 0, NIGHT, 'xXzZ'); bx(k0, l0 - .14, l0, 7.36, 8.36, -.02, .05, SUMI, 'xXyZ')
ita_(k0, 0, 3.8, YK - .2, 7.36, RE + .02, 'slat', dens=12); k0.rect('mono', .75, 2.45, 6.15, 7.30, RE + .05, muv('w2'), None, dens=9, glow=.3, gloss=1); waku(k0, .75, 2.45, 6.15, 7.30, RE + .03, SUMI, .08); k0.rect('mono', 3.82, l0 - .1, YK, 7.36, RE + .04, muv('frost'), None, dens=9, glow=.3, gloss=.6); k0.rect('mono', 3.99, 4.48, 6.1, 7.05, RE + .06, muv('post'), None, dens=9); quad('mono', k0.P(0, 7.34, RE), k0.e * l0, k0.n * -RE, -up, muv('itab', 0, 0, 1, .3), None, 9, .8)
for s, w in ((.145, 1), (l0 - .10, -1)): quad('mono', k0.P(s, YK, RE), k0.n * -RE, up * 1.74, k0.e * w, muv('slat', 0, 0, .4, .87) if w > 0 else muv('frost'), None, 9)      # 奥まった所の左右の面
o, l = kao(xz(k0, l0 - .10, .0), xz(k1, .02, .0)); ita_(o, 0, l, YK - .6, 7.8, 0, 'slat')
ita_(k1, .0, l1, 7.78, 8.80, .02, 'slat', dens=16); bx(k1, 0, l1, 7.42, 7.78, -.05, .06, BR, 'xXyYZ', dens=10)
for i in range(4): s0 = .1 + i * (l1 - .2) / 4; s1 = s0 + (l1 - .2) / 4; k1.rect('mono', s0, s1, YK, 7.42, -.02, muv('frost'), None, dens=9, glow=.3, gloss=.6); bx(k1, s1 - .04, s1 + .04, YK, 7.42, -.03, -.005, SUMI, 'xXZ')
bx(k1, 0, l1, YK - 1.2, YK - .03, -.3, -.01, SR(120, 116, 108), 'xXYZ', key='shiro'); ita_(k2, 0, l2, 3.6, 7.75, .01, 'slat', 2, 2, dens=10)
for s0, s1, y0, y1 in ((5.45, 6, 6.1, 7.2), (7.05, 9.1, 6.55, 7.6)): k2.rect('mono', s0, s1, y0, y1, .05, muv('w2'), None, dens=9, glow=.4, gloss=1); waku(k2, s0, s1, y0, y1, .02, SUMI, .06)
k2.rect('mono', 2.2, 3.25, 4.9, 7.1, .04, muv('itab', 0, 0, .3, .7), None, dens=9); waku(k2, 2.2, 3.25, 4.9, 7.1, .0, NIGHT, .06)
def yane_(p, s0, s1, yf, dF, yb, dB, key='toha', m=1, t=.09, taruki=.45):      # 片流れの屋根。先端の板、裏の板、たる木
    X = p.P(0, yb, dB) - p.P(0, yf, dF); w = np.linalg.norm(X); n = max(1, math.ceil((s1 - s0) / 4)); nn = nrm(np.cross(X, p.e)); nn = nn * (1 if nn[1] > 0 else -1); c = chart(p.P(s0, yf, dF) + nn * .05, p.e * (s1 - s0), X, 12)
    for i in range(n): a_, b_ = s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n; quad('mono', p.P(a_, yf, dF), p.e * (b_ - a_), X, nn, muv(key, 0, 0, min(1, (b_ - a_) / 4), min(1, w / 2)), c, col=m)
    quad('ki', p.P(s0, yf - t, dF), p.e * (s1 - s0), X, -nn, hari_uv(s1 - s0, .8), None, 9, CHA); quad('mono', p.P(s0, yf - t, dF), p.e * (s1 - s0), up * t, p.n, muv('shiro'), None, 10, SR(70, 66, 62))
    for s, e_ in ((s0, -1), (s1, 1)): quad('ki', p.P(s, yf - t, dF), X, up * t, p.e * e_, hari_uv(w, t), None, 8, CHA)
    if not KAN and taruki:
        k = min(1, max(0, dF - .03) / max(.01, dF - dB)); Xo = X * k; c = chart(p.P(s0, yf - t - .06, dF), p.e * (s1 - s0), Xo, 9)
        for i in range(round((s1 - s0) / taruki) + 1): s = s0 + .05 + (s1 - s0 - .1) * i / round((s1 - s0) / taruki); box3('ki', p.P(s - .025, yf - t - .07, dF - .03), p.e * .05, up * .07, Xo, 'xXy', c, col=CHA * .9)
yane_(k0, -.15, l0 - .02, 8.36, .42, 8.80, -1.35, taruki=1.05); kr, kL = kao((-16.75, 32.14), (-20.44, 31.33)); yane_(kr, 0, kL, 8.88, 0, 9.12, -1.35, taruki=0)      # 黒い板の壁の上の屋根
c = None; X = kr.P(0, 9.12, -1.35) - kr.P(0, 8.88, 0)
if not KAN:
    for i in range(12): s = .1 + (kL - .2) * i / 11; box3('ki', kr.P(s - .03, 8.88 - .17, -.02), kr.e * .06, up * .08, X * .62, 'xXyZ', None, 6, CHA)      # 軒の下に見えるたる木と太い梁
bx(kr, 0, kL, 8.78, 8.88, 0, .10, GIN, 'xXyYZ'); kr.box('ki', .1, kL - .1, 8.56, 8.72, -.30, -.14, faces='xXyYzZ', col=CHA, dens=8)
yane_(k2, -.3, 8.95, 7.80, .72, 8.72, -1.60, taruki=.9); KAN or [bx(k2, .2 + i * .55, .3 + i * .55, 7.93 + .92 * .25, 8.02 + .92 * .25, .08, .16, SR(80, 76, 72), 'xXYZ') for i in range(16)]      # 雪止めの金物
HR = [xz(k0, -.05, -.85), xz(k0, l0 - .4, -.85), xz(kr, .4, -1.3), xz(kr, kL - .3, -1.3), xz(k2, .8, -1.55), tuple(tan(np.array(xz(k2, 0, -1.55)), k2.n[[0, 2]], np.array(xz(g, 0, .02)), ng)), xz(g, .0, .02), xz(f, 8.3, .02)]; poly(HR, [8.65, 8.65, 9.08, 9.08, 8.68, 8.68, 8.72, 8.70], 'toha', .55, dens=8)      # 奥の平らな屋根（壁までふさぐ）
o, l = kao(xz(f, 8.3, .0), (-14.48, 36.79)); ita_(o, 0, l, YK - .3, 8.5, 0, 'slat', dens=10); o, l = kao(c3, xz(g, 9.2)); ita_(o, 0, l, 3.6, 8.3, 0, 'slat', dens=8)      # 左と右の側面
for s, r in ((-.10, .10), (.09, .07)): bx(k1, s - r / 2, s + r / 2, YK - .1, 8.8, .06, .06 + r, SR(74, 75, 78), 'xXZ')      # 角のたてどい
def tokou(p, s, y, d):      # 屋根の上の白い投光器（おわん形）
    n = 6 if KAN else 10; o = p.P(s, y, d); ax = nrm(p.n * .75 + up * .55); u = p.e; v = np.cross(ax, u); R0 = [(math.cos(i / n * 6.283), math.sin(i / n * 6.283)) for i in range(n)]; c = chart(o - u * .2 + ax * .14, u * .4, v * .4, 16); P = np.array([o + ax * .16 + (u * x + v * y_) * .23 for x, y_ in R0] + [o - ax * .10 + (u * x + v * y_) * .09 for x, y_ in R0]); w = np.array([nrm(u * x + v * y_ - ax * .5) for x, y_ in R0] * 2); t = muv('shiro'); uv = np.tile([(t[0] + t[2]) / 2, (t[1] + t[3]) / 2], (2 * n, 1)); I = []
    for i in range(n):
        j = (i + 1) % n; q_ = (i, j, n + j, i, n + j, n + i); k = np.cross(P[j] - P[i], P[n + j] - P[i]) @ w[i]; I += q_ if k > 0 else (i, n + j, j, i, n + i, n + j)
    emit('mono', P, w, uv, c, on(c, P), SR(196, 194, 186), I); Q = np.array(P[:n]); k = np.cross(Q[1] - Q[0], Q[2] - Q[0]) @ ax; emit('mono', Q, np.tile(ax, (n, 1)), uv[:n], c, on(c, Q), SR(150, 150, 146), [t_ for i in range(1, n - 1) for t_ in ((0, i, i + 1) if k > 0 else (0, i + 1, i))], .6); bx(p, s - .03, s + .03, y - .3, y, d - .05, d + .01, SUMI, 'xXzZ')
for s in (.5, 1.3, 2.1): tokou(k0, s, 9.02, -.7)
# 平屋の前の台：上はコンクリート、縁に白く塗った低い壁と黒い管、下は黒っぽい石垣
DAI = [(-12.7, 41.2), (-14.05, 36.8), (-15.05, 33.8), (-15.35, 32.4), (-16.3, 31.2), (-21, 30.5), (-21.4, 33.5), xz(f, 9, -.5), xz(f, 3.95, -.02)]; poly(DAI, YK, 'conc', .95, dens=10)
def dote(p0, p1, y0, yt, key, d=0, w=2.5, h=2., col=1):
    o, l = kao(p0, p1); n = max(1, math.ceil((yt - y0) / h))
    for i in range(n): ita_(o, 0, l, y0 + (yt - y0) * i / n, y0 + (yt - y0) * (i + 1) / n, d, key, w, h, col)
dote(DAI[0], DAI[1], 1.4, YK + .01, 'isi', .02); dote(DAI[1], DAI[2], 3.2, YK + .01, 'isi', .02); dote(DAI[2], DAI[3], 4.0, YK, 'conc'); dote(DAI[3], DAI[4], 4.2, YK, 'conc'); dote(DAI[4], DAI[5], 4.2, YK, 'conc'); dote(DAI[5], DAI[6], 4.2, YK, 'conc'); o, l = kao(xz(f, 3.95, -.02), DAI[0]); dote(xz(f, 3.95, -.02), DAI[0], 1.4, YK, 'isi') if l > .1 else None
sweep([DAI[0], DAI[1], (-14.75, 34.7)], [(.05, YK - .35), (.05, YK + .30), (-.20, YK + .30), (-.20, YK - .02)], 'kabe', 1.0, tl=8, dens=14); sweep([DAI[0], DAI[1], (-14.75, 34.7)], [(.0, YK + .30), (.045, YK + .345), (.0, YK + .39), (-.07, YK + .39), (-.115, YK + .345), (-.07, YK + .30)], 'shiro', SR(46, 47, 50), tl=8, dens=8)
for d, y, c, p0, p1 in ((-.55, .07, SR(150, 150, 150), -.1, 4.0), (-.40, .05, SR(52, 53, 56), .3, 5.0)): sweep([xz(k0, p0, d), xz(k0, p1, d)], [(.035 * math.cos(v), YK + y + .035 * math.sin(v)) for v in (-1.57, -.52, .52, 1.57, 2.62, 3.67, 4.71)], 'shiro', c, dens=8)      # 壁ぎわの地面をはう管
# ---------- 玄関まわり ----------
m, mL = kao((-30.75, 48.1), (-33.25, 46.86))      # 黒い門：瓦の小さなひさしと、オレンジ色の札「スパイス湯館」
for o, l in (kao(xz(m, 0, -2.2), xz(m, 0)), (m, mL), kao(xz(m, mL), xz(m, mL, -2.2))): ita_(o, 0, l, 6.9 if o is m else 4, 8.75, 0, 'slat', dens=9)
for s in (0, mL - .35): bx(m, s + (.015 if s == 0 else 0), s + (.35 if s == 0 else .335), 4, 6.95, -.35, .03, NIGHT * 1.4, 'xXzZ')
m.rect('mono', .35, mL - .35, 4, 6.9, -1.9, muv('gmon'), None, dens=6, glow=.3); quad('mono', m.P(0, 6.9, -2.2), m.e * mL, m.n * 2.2, -up, muv('shiro'), None, 5, NIGHT); poly([xz(m, s, d) for s, d in ((-.05, .05), (mL + .05, .05), (mL + .05, -2.25), (-.05, -2.25))], 8.77, 'toha', .5)
yane_(m, -.15, mL + .15, 7.05, .7, 7.58, .02, 'kawara', 1, taruki=.5); m.box('ki', .28, mL - .28, 7.68, 8.62, 0, .07, faces='xXyYZ', col=KURO, dens=8); m.rect('mono', .36, mL - .36, 7.76, 8.54, .08, muv('sus'), None, dens=20)
# 板壁「大東舘」。2地点の向きから、奥の棟と平行ではなく、門のほうへ約34度向いていると分かった
WR = xz(b, 8.9, 3.25); we = V(-.585, 0, -.81); WLp = (WR[0] + .585 * 5.05, WR[1] + .81 * 5.05); w_, wL = kao(WLp, WR); ita_(w_, 0, wL, 4.2, 8.70, 0, 'itab', 4, 4.5, dens=18); o, l = kao(xz(w_, 0, -1.2), WLp); ita_(o, 0, l, 4.2, 8.7, 0, 'itab', 4, 4.5); o, l = kao(WR, xz(b, 8.9, 0)); ita_(o, 0, l, 4.2, 8.7, 0, 'itab', 4, 4.5); poly([WLp, WR, xz(b, 8.9, 0), xz(w_, 0, -1.2)], 8.7, 'toha', .5)
sweep([xz(w_, 0, -.3), WLp, WR], [(0, 0), (.05, 0), (.05, .12), (-.15, .12)], 'shiro', SR(50, 36, 28), y=8.62)
for i, k in enumerate('大東舘'): ji(w_, k, 1.93 + .68 * i, 6.98, .05, .62, SR(84, 176, 190), .62)
for i, k in enumerate('湯畑源泉'): ji(w_, k, 1.55 + .24 * i, 7.50, .04, .20, SR(18, 16, 16))      # 小さい字。2枚の写真とも読めず、壁の字に合わせた推定
bx(w_, 1.3, 3.6, 7.86, 7.93, .10, .17, SR(168, 120, 60), 'xXyYzZ'); [bx(w_, s, s + .04, 7.88, 7.91, 0, .1, SUMI, 'xXyY') for s in (1.6, 3.3)]
GE = 4.95; DH = 5.34      # 玄関の地面（標高データ＋0.7）
def iwa(x, z, y, r, hh=1., col=1.):      # 板壁の足元の石
    n = 5 if KAN else 7; a_ = rng.random() * 6; j = rng.uniform(.8, 1.18, (3, n)); o = V(x, y + DY, z); P = [o + V(math.sin(a_ + i / n * 6.283) * k * r * j[t, i], h * r * hh, math.cos(a_ + i / n * 6.283) * k * r * j[t, i]) for t, (k, h) in enumerate(((1., -.35), (.98, .30), (.6, .68))) for i in range(n)] + [o + up * r * hh * .8]; P = np.array(P); c = chart(o + V(-r, r * hh, r), (2 * r, 0, 0), (0, 0, -2 * r), 9); nn = np.array([nrm((p - o) * V(1, 1.1, 1) + up * r * .15) for p in P]); u0, v0, u1, v1 = muv('conc', .1, .1, .6, .6); uv = np.array([[u0 + (u1 - u0) * (p[0] - x + r * 1.2) / (2.4 * r), v0 + (v1 - v0) * (p[2] - z + r * 1.2) / (2.4 * r)] for p in P])
    I = [t for k in range(2) for i in range(n) for t in (k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, k * n + i, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)] + [t for i in range(n) for t in (2 * n + i, 2 * n + (i + 1) % n, 3 * n)]; emit('mono', P, nn, uv, c, on(c, P), np.ones(3) * col, I)
for i in range(5 if KAN else 9): s = .5 + i * (4.3 / (4 if KAN else 8)); p = xz(w_, s, .45 + .3 * (i % 2)); iwa(*p, GE, rng.uniform(.28, .55), .9, rng.uniform(.45, .8))
# 丸く張り出した庇：地図の輪郭と2019年の夜の写真で、中央が約2m ふくらむ弧と分かった
CV = lambda t: xz(b, 11.9 + 5.2 * t, 3.4 + 2.1 * math.sin(math.pi * t) ** .8 + .9 * t * t); nc = 6 if KAN else 12; CP = [xz(b, 8.9, 3.3), xz(b, 11.9, 3.4)] + [CV(i / nc) for i in range(1, nc)] + [xz(b, 17.1, 4.45)]; E1 = bL - 5
sweep(CP, [(-.4, 0), (0, 0), (0, .98), (-.4, .98)], 'shiro', SR(66, 50, 41), y=7.38, tl=9, dens=12, ends=(1, 1)); poly(CP + [xz(b, 17.1, .02), xz(b, 8.9, .02)], 7.385, 'shiro', SR(120, 106, 90), True, 10); poly(CP + [xz(b, 17.1, .02), xz(b, 8.9, .02)], 8.3, 'conc', .5, dens=6)
b.rect('mono', 9., 11.9, GE - .5, 7.38, 1.9, muv('gl'), None, dens=9, glow=1., gloss=1); o, l = kao(xz(b, 11.9, 1.9), xz(b, 11.9, 1.2)); ita_(o, 0, l, GE - .5, 7.4, 0, 'itab', 4, 4.5); b.rect('mono', 11.9, 16.6, GE - .4, 7.38, 1.2, muv('door'), None, dens=9, glow=1.2, gloss=.7); bx(b, 16.6, 17.2, GE - .6, 7.4, 1.2, 4.42, SR(52, 38, 31), 'xXZ', dens=8)
[bx(b, s - .07, s + .07, 7.35, 7.383, d - .07, d + .07, SR(255, 244, 214), 'xXyzZ') or LP.append((b.P(s, 7.25, d), 14, (1, .80, .55), .06)) for s, d in ((10.4, 2.7), (12.6, 3.9), (14.4, 4.4), (16.1, 4.2))]
o, l = kao(xz(b, 17.1, 0), xz(b, 17.1, 4.75)); ita_(o, 0, l, 7.38, 8.52, .01, 'shiro', 5, 2, SR(58, 44, 36))      # 縁日村の帯の左の横面
# 縁日村の1階：さびた板の帯、裸電球の列、窓、木の床と手すり
ita_(b, 17.1, E1, 7.40, 8.42, 4.6, 'en1', 5, 1.02, dens=12); ita_(b, 17.1, E1, GE - .4, 7.40, 4.5, 'en2', 5, 2.9, dens=12, glow=.7); bx(b, 17.1, E1, 8.42, 8.52, 4.2, 4.75, SR(50, 38, 32), 'xXyYZ'); bx(b, 17.1, E1, 7.34, 7.44, 4.45, 4.72, SR(58, 42, 34), 'xXyYZ'); poly([xz(b, s, d) for s, d in ((17.1, 0), (17.1, 4.5), (E1, 4.5), (E1, 0))], 8.46, 'conc', .55); o, l = kao(xz(b, E1, 4.5), xz(b, E1, 0)); ita_(o, 0, l, 4.2, 8.45, 0, 'itab', 4, 4.5)
for i in range(7): s = 17.8 + i * 1.35; bx(b, s - .05, s + .05, 8.20, 8.32, 4.78, 4.88, SR(250, 240, 214), 'xXyYZ', dens=6); LP.append((b.P(s, 8.15, 5.0), 3, (1, .80, .55), .05))
DK = 6.2; bx(b, 17.6, E1, GE - .5, DH, 4.5, DK, SR(84, 60, 46), 'xXYZ', dens=8)
for y in (DH + .45, DH + .95): b.box('ki', 17.6, E1, y - .04, y + .04, DK - .10, DK - .03, faces='xXyYz' + 'Z', col=CHA, dens=9)
n = 22 if KAN else 44
for i in range(n + 1): s = 17.62 + (E1 - 17.66) * i / n; b.box('ki', s - .025, s + .025 + (.05 if i % 8 == 0 else 0), DH, DH + (1.1 if i % 8 == 0 else .95), DK - .09, DK - .04, faces='xXzZ' if not KAN else 'zZ', col=CHA * .9, dens=5)
LP += [(b.P(8.7, 8.9, 2.2), 150, (.74, 1, .36), .15), (b.P(16.9, 8.9, 2.2), 210, (.86, .93, 1), .15)] + [(w_.P(s, GE + .15, .55), 16, (1, .74, .42), .06) for s in (1.4, 3.6)] + [(w_.P(2.5, 7.8, .30), 7, (1, .80, .45), .05)] + [(k0.P(s, 7.2, -.3), 5, (1, .8, .55), .05) for s in (1.2, 3.4)]      # 壁の字を下から照らす灯（黄緑と白。2019年の夜の写真）、板壁の灯

# ==================== まとめ ====================
del B['yane'], NV['yane']; TOU = []; DEN = []; jc = -1; T9 = G_[G_.index('# ---------- まとめ：焼き込み面の並べ方'):]
if not os.path.exists(f'{HERE}/../assets/daitokan/mono.webp'): sys.exit('assets/daitokan/mono.webp が無い。先に python make_daitokan.py e（Windows）')
if KAN: from PIL import Image; Image.open(f'{OUT}/../daitokan/mono.webp').resize((1024, NH // 2), Image.LANCZOS).save(f'{OUT}/mono.webp', quality=62, alpha_quality=75, method=6, exact=True)
exec(kae(T9, ('goza.bin', f'{NA}.bin'), ('goza.json', f'{NA}.json'), ('col=1.6,', 'col=3.2,'), ("d['col'] / 1.6", "d['col'] / 3.2"), ("exec(open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read())", '')))

# ==================== 焼き込み：make_goza_bake.py を、材質の色・まわりの建物・灯りだけ替えて使う ====================
ix = lambda s: BK.index(s); i0 = ix("mk = flat('ki'"); i3 = ix('w = bpy.data.worlds'); i4 = ix('for i, (s, y, d_) in enumerate(DEN)'); i5 = ix("sc.render.engine = 'CYCLES'"); i6 = ix('ID = np.full'); i7 = ix('Yo = yogore(); ') + len('Yo = yogore(); ')
GX, GZ, GS_ = -72., 18., .5; GR = np.array([[Hw(GX + i * GS_, GZ + j * GS_) for i in range(132)] for j in range(124)])      # 足元の汚れを付けるための、地面の高さの表
exec(kae(BK[i6:i7], ('h = y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_)', 'h = y - GR[np.clip(((p[..., 2] - GZ) / GS_).astype(int), 0, 123), np.clip(((p[..., 0] - GX) / GS_).astype(int), 0, 131)]; h = np.where(h < 0, .5, h)'))); Yo = Yo.astype('f4'); del AB
import gc; gc.collect(); exec(BK[:i0])
mj = flat('ji', lin((122, 119, 114))); ms = flat('shiro', lin((205, 202, 194))); mc = flat('cha', lin((150, 110, 74)))
def heikin(p): a = Image.open(p).convert('RGB'); return np.asarray(a.resize((512, 512), Image.BOX), 'f4') / 255
IMG = heikin(f'{OUT}/mono.webp'); KK_ = heikin(f'{OUT}/../goza/ki.webp').mean((0, 1)) ** 2.2
for k in D:
    d = D[k]; t = d['i'].reshape(-1, 3); c = np.clip(d['col'][t[:, 0]], 0, 3.2); hai = np.zeros(len(t), bool)
    if k == 'mono':
        for a_, b_ in BO: hai |= (t[:, 0] >= a_) & (t[:, 0] < b_)      # 切り抜きの文字は、四角い板のまま影を落とすと黒くなるので入れない
        q_ = d['uv'][t].mean(1); a_ = IMG[np.clip(((1 - q_[:, 1]) * 512).astype(int), 0, 511), np.clip((q_[:, 0] * 512).astype(int), 0, 511)] ** 2.2 * c
    else: a_ = np.tile(KK_, (len(t), 1)) * c
    a_ = np.clip(a_, .01, .85); key = np.round(np.sqrt(a_) * 6).astype(int)
    for u_ in np.unique(key[~hai], axis=0): m_ = ~hai & (key == u_).all(1); mkobj(k, d['p'], t[m_], flat(k, tuple(a_[m_].mean(0))))
gx, gz = np.arange(-72., -4.), np.arange(18., 82.); nx = len(gx); p = np.array([[x, Hw(x, z) - .08, z] for z in gz for x in gx]); mkobj('ground', p, [t_ for j in range(len(gz) - 1) for i in range(nx - 1) for t_ in (j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1)], mj)
exec(BK[ix('def hako(P'):ix('hako([loc(*q)')])
for ids, y0, y1, m_ in ((605309940, 3, 17, mc), (955188999, -1, 11, ms), (948490118, -3, 9, mc)): hako([r for r in S['bld'] if r['id'] == ids][0]['p'], y0, y1, m_)      # まわりの建物：平の家の並び、湯元館、裏の宿。高さは推定
exec(BK[i3:i4])
for p, e_, c, r in LP: lamp(tuple(p), e_, c, r)
exec(kae(BK[i5:i6] + BK[i7:], ("mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 if yoru else 0", 'pass')))
