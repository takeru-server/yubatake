# make_misenaka.py が読む：店の中の絵（商品の包み・木・札）を計算と手元の書体で描く。写真は使っていない
# 菓子の柄・名前は全部推定。値段は書かない。看板・札の言葉は読める日本語にし（多くは推定）、字のまねはしない。実在の印（ロゴ）は写さない
import os, math, zlib, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
WF = 'C:/Windows/Fonts/'; SS = 2      # 2倍で描いて縮める
def fo(sz, n='HGRGY.TTC'):
    if not os.path.exists(WF + n): raise SystemExit('書体が無い。絵は Windows で描く（python make_misenaka.py e）')
    return ImageFont.truetype(WF + n, int(sz))
POP, GO, MIN = 'HGRPP1.TTC', 'YuGothB.ttc', 'yumindb.ttf'
def mura(R, w, h, s): n = np.uint8(R.random((max(2, h // s + 2), max(2, w // s + 2))) * 255); return np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC), float) / 127.5 - 1
def kami(R, w, h, c, k=.03):      # 紙：わずかなむら
    a = np.ones((h, w, 3)) * np.array(c, float); a *= (1 + mura(R, w, h, 60) * k + R.normal(0, .012, (h, w)))[..., None]; return Image.fromarray(np.uint8(a.clip(0, 255)))
def mokume(R, w, h, c, k=1.):      # 木目：横に流れる
    y = np.arange(h)[:, None] + mura(R, w, h, max(8, h // 2)) * h * .025 + mura(R, w, h, w // 2) * h * .05; t = R.random(4096); f = lambda v: np.interp(v % 4095, np.arange(4096), t)
    g = (f(y * .16) - .5) * .13 + (f(y * .8 + 50) - .5) * .11 + (f(y * 2.6 + 9) - .5) * .09; a = np.ones((h, w, 3)) * np.array(c, float); g = g * k + mura(R, w, h, 90) * .06; return Image.fromarray(np.uint8((a * (1 + g[..., None] * (1, 1.08, 1.2))).clip(0, 255)))
CHIISAI = set('ぁぃぅぇぉっゃゅょァィゥェォッャュョ')
def tate(d, x, y, s, f, q, gap=1.02, fuchi=None, fw=0):      # 縦書き。小さい字は右上へ寄せ、のばす棒は縦にする。fuchi＝字のふちの色
    z = f.size; Y = y
    for hen in ([(fuchi, fw)] if fuchi else []) + [(q, 0)]:      # ふちを先に全部描く
        y = Y
        for t in s:
            if t == 'ー':
                n = int(z * 1.6); m = Image.new('L', (n, n)); ImageDraw.Draw(m).text((n / 2, n / 2), t, font=f, fill=255, anchor='mm', stroke_width=hen[1]); d.bitmap((int(x - n / 2), int(y + z * .47 - n / 2)), m.transpose(Image.TRANSPOSE), fill=hen[0])
            else: k = .11 * z if t in CHIISAI else 0; d.text((x + k, y - k), t, font=f, fill=hen[0], anchor='ma', stroke_width=hen[1], stroke_fill=hen[0])
            y += z * gap
    return y
def sen(R, d, x, y, w, n, dy, q, lw):      # 小さすぎて読めない説明書き：字のまねはせず、まっすぐな線だけ
    for i in range(n): d.line([(x, y + i * dy), (x + w * (1 if i < n - 1 else .62), y + i * dy)], fill=q, width=max(1, int(lw)))
# 箱：上3/4がふた、下1/4が側面
HK = [('#7a2f22', '#f1e6cc', '温泉まんじゅう', '#caa25a'), ('#ece2c8', '#3a2418', '温泉まんじゅう', '#8e2c20'), ('#33402f', '#efe6cc', '茶まんじゅう', '#b98f46'), ('#e9dfc9', '#8e2c20', '栗まんじゅう', '#c08a3a'), ('#40294a', '#f0e6d2', '湯の花豆', '#b79ac0'), ('#d9b25c', '#4a2214', 'かりんとう', '#7a2f22'), ('#dfe4df', '#28465e', '湯けむりサブレ', '#6c93a8'), ('#b8452e', '#fff4dc', 'せんべい', '#f0c14a')]
def hako(i):
    def f(R, w, h):
        bg, fg, na, ac = HK[i]; im = kami(R, w, h, Image.new('RGB', (1, 1), bg).getpixel((0, 0))); d = ImageDraw.Draw(im, 'RGBA'); H = int(h * .74); m = i % 4
        if m == 0:      # 縦の帯に名前
            d.rectangle([w * .34, 0, w * .66, H], fill=fg); d.line([(w * .36, 0), (w * .36, H)], fill=ac, width=3); d.line([(w * .64, 0), (w * .64, H)], fill=ac, width=3); tate(d, w * .5, H * .06, na, fo(H * .88 / len(na)), bg)
            for k in range(26): x, y, r = R.uniform(0, w), R.uniform(0, H), R.uniform(5, 13); (x < w * .29 or x > w * .71) and d.arc([x - r, y - r, x + r, y + r], 180, 360, fill=ac, width=2)
        elif m == 1:      # 湯気の線と、丸
            for k in range(5): d.line([(w * (.12 + .09 * k) + math.sin(t / 9 + k) * w * .02, H * .95 - t * H / 60) for t in range(0, 44)], fill=ac, width=3)
            tate(d, w * .78, H * .08, na, fo(H * .84 / len(na)), fg); d.ellipse([w * .13, H * .1, w * .37, H * .1 + w * .24], outline=ac, width=4); d.text((w * .25, H * .1 + w * .12), '湯', font=fo(w * .15), fill=ac, anchor='mm')
        elif m == 2:      # 市松
            s = w / 8
            for y in range(int(H / s) + 1):
                for x in range(8): (x + y) % 2 and d.rectangle([x * s, y * s, x * s + s, min(H, y * s + s)], fill=(255, 255, 255, 16))
            d.rectangle([w * .1, H * .3, w * .9, H * .68], fill=fg, outline=ac, width=4); d.text((w * .5, H * .49), na, font=fo(w * .74 / len(na)), fill=bg, anchor='mm')
        else:      # 横の帯
            d.rectangle([0, H * .60, w, H * .66], fill=ac); d.rectangle([0, H * .69, w, H * .705], fill=ac); d.text((w * .5, H * .34), na, font=fo(w * .86 / len(na)), fill=fg, anchor='mm'); sen(R, d, w * .25, H * .8, w * .5, 2, H * .07, fg, 3)
        d.rectangle([0, H, w, h], fill=bg); d.rectangle([w * .06, H + (h - H) * .2, w * .60, h - (h - H) * .18], fill=fg); d.text((w * .33, (H + h) / 2), na, font=fo(min(w * .5 / len(na), (h - H) * .5)), fill=bg, anchor='mm'); sen(R, d, w * .66, H + (h - H) * .35, w * .28, 3, (h - H) * .17, fg, 2)
        d.line([(0, H), (w, H)], fill=(0, 0, 0, 70), width=3); d.rectangle([0, 0, w - 1, h - 1], outline=(0, 0, 0, 34), width=3); return im
    return f
# 袋菓子（枕の形の袋）。透明な窓から中身が見える物と、色の袋
FK = [((196, 60, 38), (250, 226, 160), '七味あられ', 0), ((226, 134, 44), (120, 40, 20), 'カレー豆', 0), ((214, 200, 168), (90, 44, 24), 'かりんとう', 1), ((232, 226, 210), (60, 80, 60), '花いんげん', 1), ((250, 246, 236), (150, 60, 50), '一口まんじゅう', 1), ((240, 214, 120), (100, 50, 20), '芋けんぴ', 1), ((120, 74, 40), (244, 226, 190), '黒糖', 0), ((176, 36, 44), (255, 240, 210), 'えびせん', 0)]
NK = {2: (84, 46, 22), 3: (150, 96, 120), 4: (170, 110, 62), 5: (222, 160, 60)}
def fukuro(i):
    def f(R, w, h):
        bg, fg, na, mado = FK[i]; im = kami(R, w, h, bg, .05); d = ImageDraw.Draw(im, 'RGBA')
        if mado:
            for _ in range(150):
                x, y, r = R.uniform(0, w), R.uniform(h * .42, h * .93), R.uniform(w * .05, w * .10); c = np.array(NK[i]) * R.uniform(.7, 1.25); d.ellipse([x - r + 2, y - r * .7 + 3, x + r + 2, y + r * .7 + 3], fill=(30, 14, 6, 90)); d.ellipse([x - r, y - r * .7, x + r, y + r * .7], fill=tuple(int(v) for v in c.clip(0, 255))); d.ellipse([x - r * .5, y - r * .5, x, y - r * .2], fill=(255, 240, 220, 60))
            d.rectangle([w * .12, h * .12, w * .88, h * .50], fill=(248, 242, 226), outline=fg, width=3); d.text((w * .5, h * .27), na, font=fo(w * .70 / len(na)), fill=fg, anchor='mm'); sen(R, d, w * .24, h * .40, w * .5, 2, h * .04, fg, 3)
        else:
            d.ellipse([w * .08, h * .5, w * .92, h * .95], fill=tuple(int(v * .78) for v in bg)); [d.ellipse([w * .5 + a * w * .33 - 12, h * .725 + b * h * .165 - 9, w * .5 + a * w * .33 + 12, h * .725 + b * h * .165 + 9], fill=tuple(int(v) for v in np.array((236, 186, 104)) * R.uniform(.62, 1.08)), outline=(120, 78, 34, 120)) for a, b in ((math.sqrt(p) * math.cos(t), math.sqrt(p) * math.sin(t)) for p, t in zip(R.random(170), R.uniform(0, 6.283, 170)))]; tate(d, w * .5, h * .09, na, fo(h * .40 / len(na)), fg); d.rectangle([w * .06, h * .1, w * .2, h * .46], fill=fg); tate(d, w * .13, h * .12, '草津', fo(h * .09), bg)
        g = np.asarray(im, float); x = np.linspace(0, 1, w); y = np.linspace(0, 1, h)[:, None]; siwa = mura(R, w, h, 34) * mura(R, w, h, 90); g *= (1 + .22 * np.clip(siwa, -.6, .6) + .20 * np.exp(-((x - .26) / .035) ** 2) * (np.abs(y - .5) < .4))[..., None]      # しわと、光の筋
        im = Image.fromarray(np.uint8(g.clip(0, 255))); d = ImageDraw.Draw(im, 'RGBA')
        for a in (0, h - h * .05):
            for k in range(0, w, 6): d.line([(k, a), (k, a + h * .05)], fill=(0, 0, 0, 40), width=2)
        return im
    return f
def tebukuro(i):      # 手さげの紙袋
    def f(R, w, h):
        c, q = [((226, 214, 188), '#7a2f22'), ((92, 34, 28), '#efe2c4')][i]; im = kami(R, w, h, c, .04); d = ImageDraw.Draw(im, 'RGBA'); tate(d, w * .5, h * .2, '温泉まんじゅう', fo(h * .085), q); d.rectangle([0, h * .88, w, h * .91], fill=q); d.line([(w * .02, 0), (w * .02, h)], fill=(0, 0, 0, 50), width=3); d.line([(0, h * .05), (w, h * .055)], fill=(0, 0, 0, 40), width=2); return im
    return f
def manju(c):      # まんじゅうの皮：つやのある上、こまかい気泡
    def f(R, w, h):
        y, x = np.mgrid[0:h, 0:w]; r = np.hypot(x / w - .5, y / h - .5) * 2; a = np.ones((h, w, 3)) * np.array(c, float); a *= (1 + mura(R, w, h, 26) * .06 + mura(R, w, h, 7) * .035 + R.normal(0, .02, (h, w)) - .22 * np.clip(r - .55, 0, 1))[..., None]
        im = Image.fromarray(np.uint8(a.clip(0, 255))); d = ImageDraw.Draw(im, 'RGBA'); [d.ellipse([p - 1.5, q - 1.5, p + 1.5, q + 1.5], fill=(40, 16, 4, 60)) for p, q in R.uniform(0, w, (40, 2))]; return im
    return f
NF = [('温泉まんじゅう', 'できたて'), ('六個入', 'おみやげに'), ('十二個入', '箱入り'), ('栗まんじゅう', 'できたて'), ('ご試食', 'どうぞ'), ('一枚入', 'お一つから'), ('おみやげに', 'どうぞ'), ('詰合せ', 'いろいろ')]
def nefuda(i):      # 値札。値段は書かない（実在の店なので）
    def f(R, w, h):
        im = kami(R, w, h, (246, 240, 224) if i % 3 else (250, 224, 130)); d = ImageDraw.Draw(im, 'RGBA'); s, t = NF[i]; d.text((w * .5, h * .35), s, font=fo(min(h * .48, w * .88 / len(s)), POP if i % 2 else MIN), fill='#2a1a14' if i % 2 else '#a02a1c', anchor='mm'); d.rectangle([w * .10, h * .62, w * .90, h * .65], fill='#b03a28'); d.text((w * .5, h * .81), t, font=fo(h * .25, GO), fill='#3a2a22', anchor='mm'); d.rectangle([0, 0, w - 1, h - 1], outline=(90, 60, 40, 150), width=4); return im
    return f
def ita(c, n, k=1., gap=.35):      # 横に並ぶ板
    def f(R, w, h):
        im = Image.new('RGB', (w, h)); b = h // n
        for i in range(n): im.paste(mokume(R, w, b, np.array(c) * R.uniform(.88, 1.12), k), (0, i * b))
        d = ImageDraw.Draw(im, 'RGBA'); [d.rectangle([0, i * b, w, i * b + 3], fill=(10, 5, 2, int(255 * gap * 1.6))) for i in range(n)]; [d.rectangle([0, i * b + 3, w, i * b + 6], fill=(255, 230, 190, 22)) for i in range(n)]; return im
    return f
def yuka(c, n):      # 四角い床石。目地と、歩いてすれた明るさ
    def f(R, w, h):
        a = np.ones((h, w, 3)) * 60.; b = w // n
        for y in range(n):
            for x in range(n): a[y * b + 3:y * b + b, x * b + 3:x * b + b] = np.array(c) * R.uniform(.90, 1.08)
        a *= (1 + mura(R, w, h, 120) * .10 + mura(R, w, h, 14) * .05 + R.normal(0, .035, (h, w)))[..., None]; return Image.fromarray(np.uint8(a.clip(0, 255)))
    return f
def nuri(c): return lambda R, w, h: kami(R, w, h, c, .06)
def seiro(R, w, h):      # せいろの横：板と、角の組み手、しみ
    im = mokume(R, w, h, (178, 134, 82)); d = ImageDraw.Draw(im, 'RGBA'); d.rectangle([0, h * .06, w, h * .12], fill=(40, 20, 8, 110)); [d.rectangle([x, h * k / 5, x + w * .05, h * (k + 1) / 5], fill=(60, 34, 16, 120 if k % 2 else 0)) for x in (0, w * .95) for k in range(5)]; a = np.asarray(im, float) * (1 - .25 * np.clip(mura(R, w, h, 50), 0, 1))[..., None]; return Image.fromarray(np.uint8(a))
def sudare(R, w, h):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im); [d.rectangle([0, y, w, y + 7], fill=tuple(int(v * R.uniform(.8, 1.1)) for v in (196, 164, 104))) or d.line([(0, y + 7), (w, y + 7)], fill=(60, 40, 20), width=2) for y in range(0, h, 9)]; [d.line([(x, 0), (x, h)], fill=(110, 84, 48), width=3) for x in (w // 5, w * 4 // 5)]; return im
def reji(R, w, h):
    im = Image.new('RGB', (w, h), (18, 22, 28)); d = ImageDraw.Draw(im); d.rectangle([w * .05, h * .07, w * .95, h * .93], fill=(206, 218, 226)); [d.rectangle([w * (.09 + .145 * x), h * (.14 + .19 * y), w * (.215 + .145 * x), h * (.30 + .19 * y)], fill=[(98, 150, 196), (214, 150, 84), (120, 170, 120), (236, 236, 232)][(x * 3 + y) % 4]) for x in range(4) for y in range(4)]; d.rectangle([w * .69, h * .14, w * .92, h * .87], fill=(246, 246, 240)); return im
def fuda(s, bg, fg, n=GO, wd=8, col=None):      # 看板・札。| で行を分ける
    def f(R, w, h):
        im = kami(R, w, h, bg); d = ImageDraw.Draw(im, 'RGBA'); L = s.split('|'); H = h / len(L)
        for i, t in enumerate(L): d.text((w / 2, H * (i + .5)), t, font=fo(min(H * .74, w * .86 / len(t)), n), fill=fg, anchor='mm')
        d.rectangle([0, 0, w - 1, h - 1], outline=col or fg, width=wd); return im
    return f
def manju_e(d, x, y, r, c, ko):      # まんじゅうの絵
    d.ellipse([x - r, y + r * .28, x + r, y + r * .66], fill=(0, 0, 0, 40)); d.chord([x - r, y - r * .72, x + r, y + r * .95], 180, 360, fill=c); d.chord([x - r, y - r * .22, x + r, y + r * .55], 0, 180, fill=c); d.arc([x - r * .7, y - r * .5, x + r * .3, y + r * .5], 195, 265, fill=ko, width=max(2, int(r * .07)))
def aoi(R, w, h):      # 青い立て看板。写真 1128-08：木の枠、青地、白い丸い絵が1つ。字は読めないので、言葉は推定
    im = mokume(R, w, h, (168, 112, 62)); d = ImageDraw.Draw(im, 'RGBA'); m = w * .07; d.rectangle([m, m, w - m, h - m], fill=(38, 66, 112)); W = '#f2eee0'
    d.text((w * .5, h * .125), '草津温泉', font=fo(w * .135, MIN), fill=W, anchor='mm')
    d.ellipse([w * .22, h * .20, w * .78, h * .415], fill=(240, 238, 230)); manju_e(d, w * .41, h * .305, w * .115, (134, 80, 44), (190, 134, 90)); manju_e(d, w * .60, h * .318, w * .115, (222, 206, 172), (250, 244, 228))
    d.text((w * .5, h * .50), 'できたて', font=fo(w * .17, POP), fill='#f6d76a', anchor='mm'); d.text((w * .5, h * .625), '温泉まんじゅう', font=fo(w * .115, POP), fill=W, anchor='mm'); d.line([(w * .16, h * .70), (w * .84, h * .70)], fill=(242, 238, 224, 150), width=3)
    d.text((w * .5, h * .775), 'お一つから', font=fo(w * .115, MIN), fill=W, anchor='mm'); d.text((w * .5, h * .865), 'どうぞ', font=fo(w * .125, MIN), fill=W, anchor='mm'); return im
def kiiro(R, w, h):      # 黄色と白の看板（1128-08、s=0.2〜0.6。左が黄色、右が白、右下に茶色い絵）。字は読めないので、言葉は推定
    im = kami(R, w, h, (246, 240, 222)); d = ImageDraw.Draw(im, 'RGBA'); d.rectangle([w * .06, h * .05, w * .58, h * .95], fill=(226, 184, 82)); tate(d, w * .435, h * .10, '温泉', fo(w * .20, MIN), '#4a2412'); tate(d, w * .20, h * .10, 'まんじゅう', fo(w * .20, MIN), '#4a2412'); tate(d, w * .435, h * .56, 'できたて', fo(w * .11, MIN), '#8e2c20')
    tate(d, w * .77, h * .08, 'おみやげに', fo(w * .145, MIN), '#3a2018', 1.04); manju_e(d, w * .77, h * .82, w * .12, (134, 80, 44), (190, 134, 90)); d.rectangle([0, 0, w - 1, h - 1], outline='#2a1c14', width=int(w * .04)); return im
def kawara(R, w, h):      # 売り台の小さい屋根。だいだい色の丸瓦
    x = np.arange(w) / w * 9 % 1; y = np.arange(h)[:, None] / h * 3 % 1; p = .55 + .55 * np.sqrt(np.clip(1 - ((x - .5) / .5) ** 2, 0, 1)); a = np.ones((h, w, 3)) * (204, 104, 40.) * (p * (1 - .45 * np.exp(-((y) / .07) ** 2)) * (1 + mura(R, w, h, 30) * .1))[..., None]; return Image.fromarray(np.uint8(a.clip(0, 255)))
CORN = [(.045, 0), (.115, .10), (.155, .34), (.165, .40)]      # コーンの形（半径, 高さ）。make_misenaka_mise.py と同じ
def corn(R, w, h):      # ソフトクリームの飾りの、黄色いコーン。写真 1128-08：右に「ソフト」、左に「クリーム」の縦書き。赤茶の字に白いふち
    im = kami(R, w, h, (240, 190, 30)); d = ImageDraw.Draw(im, 'RGBA'); [d.line([(x, 0), (x + s * h * .6, h)], fill=(190, 130, 10, 70), width=4) for x in range(-w, w * 2, w // 14) for s in (-1, 1)]
    pw = int(w * .36); pa = Image.new('RGBA', (pw, h), (255, 255, 255, 0)); q = ImageDraw.Draw(pa); f = fo(h * .165, POP); [tate(q, pw * x, h * y, t, f, (138, 42, 20, 255), .98, (255, 250, 236, 255), 5) for x, y, t in ((.68, .05, 'ソフト'), (.32, .16, 'クリーム'))]
    a = np.asarray(pa); rh, rr = [v[1] for v in CORN], [v[0] for v in CORN]
    for y in range(h):      # コーンは下ほど細い。字が細くつぶれないよう、下の行ほど横に広げておく
        k = CORN[-1][0] / np.interp((1 - (y + .5) / h) * .40, rh, rr); n = min(int(pw * k), w // 2); g = Image.fromarray(a[y:y + 1]).crop((int(pw / 2 - n / k / 2), 0, int(pw / 2 + n / k / 2), 1)).resize((n, 1), Image.BILINEAR); [im.paste(g, (int(w * c - n / 2), y), g) for c in (.25, .75)]
    return im
NC = [(222, 176, 84), (238, 230, 214), (150, 98, 58), (196, 66, 54), (112, 140, 168), (242, 208, 64), (92, 64, 48), (226, 150, 160), (120, 150, 96), (206, 196, 182), (64, 62, 70)]
def nui1(R, r, ku):      # 小さいぬいぐるみ1つ。形（くま・うさぎ・ねこ・丸い根付）、色、大きさ、傾きを変える。ku＝奥の暗さ
    n = int(r * 6); t = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(t); x, y = n / 2, n * .46; c = np.array(NC[int(R.integers(len(NC)))]) * R.uniform(.78, 1.08) * ku + R.normal(0, 6, 3); q = lambda k: tuple(int(v) for v in (c * k).clip(0, 255)) + (255,); e = lambda a, b, u, v, k: d.ellipse([x + (a - u) * r, y + (b - v) * r, x + (a + u) * r, y + (b + v) * r], fill=q(k) if not isinstance(k, tuple) else k); K = int(R.choice([0, 0, 0, 1, 1, 2, 2, 3])); fu = R.uniform(.85, 1.2)
    d.line([(x, 0), (x, y - r * .6)], fill=(int(170 * ku), int(160 * ku), int(140 * ku), 255), width=max(2, int(r * .10)))
    if K == 3:      # 丸い根付（だるま風の玉と、房）
        e(0, 0, .72, .72, .95); e(-.2, -.25, .30, .24, 1.25); e(0, .12, .42, .34, (int(236 * ku), int(226 * ku), int(206 * ku), 255)); d.rectangle([x - r * .12, y + r * .7, x + r * .12, y + r * 1.4], fill=q(.7))
    else:
        for s_ in (-1, 1):
            e(s_ * .52, 1.55, .27, .24, .82); e(s_ * .68 * fu, .92, .20, .34, .84)
            if K == 0: e(s_ * .60, -.62, .30, .30, .84); e(s_ * .60, -.60, .15, .15, 1.15)
            elif K == 1: e(s_ * .32, -1.10, .19, .62, .92); e(s_ * .32, -1.05, .09, .42, 1.2)
            else: d.polygon([(x + s_ * r * .78, y - r * 1.05), (x + s_ * r * .82, y - r * .2), (x + s_ * r * .15, y - r * .62)], fill=q(.85))
        e(0, 1.05, .56 * fu, .66, .82); e(-.04, 1.0, .36 * fu, .46, .98); e(0, 0, .82 * min(fu, 1.08), .74, .93); e(-.12, -.16, .58, .48, 1.08); e(0, .26, .32, .23, 1.22); e(0, .15, .11, .08, (28, 18, 16, 255)); [e(s_ * .33, -.06, .085, .10, (24, 16, 14, 255)) for s_ in (-1, 1)]
        if R.random() < .45: a_ = NC[int(R.integers(len(NC)))]; d.rectangle([x - r * .5, y + r * .60, x + r * .5, y + r * .78], fill=tuple(int(v * ku) for v in a_) + (255,))      # 首のリボン
    return t.rotate(float(R.normal(0, 13)), Image.BICUBIC, center=(x, 0))
def nui(R, w, h):      # 小さいぬいぐるみ・根付がびっしり下がる壁。写真 1128-08 の s=2.0〜2.7。奥・中・手前の3つの重なりで、奥ほど暗い
    im = Image.new('RGB', (w, h), (30, 23, 18))
    for so, (ku, r0, dx, dy) in enumerate(((.50, .034, 2.0, 2.5), (.76, .036, 2.3, 3.0), (1.0, .038, 2.9, 3.7))):
        r1 = w * r0; L = [(i * r1 * dx + R.normal(0, .38) * r1 + (j % 2) * r1 * dx * .5, j * r1 * dy + R.normal(0, .45) * r1 - so * r1 * .8, r1 * R.uniform(.70, 1.32)) for j in range(-1, int(h / r1 / dy) + 2) for i in range(-1, int(w / r1 / dx) + 2) if R.random() > (.05, .10, .16)[so]]
        for x, y, r in sorted(L, key=lambda v: v[1] + R.normal(0, r1)):
            t = nui1(R, r, ku * R.uniform(.86, 1.08)); k = Image.new('RGBA', t.size, (6, 4, 2, 255)); k.putalpha(t.getchannel('A').filter(ImageFilter.GaussianBlur(r * .22)).point(lambda v: int(v * .62))); X, Y = int(x - t.width / 2), int(y - t.height * .3); im.paste(k, (X + int(r * .22), Y + int(r * .32)), k); im.paste(t, (X, Y), t)
    a = np.asarray(im, float) * (1 + R.normal(0, .035, (h, w, 1))) * (1.04 - .20 * np.linspace(0, 1, h)[:, None, None]); return Image.fromarray(np.uint8(a.clip(0, 255)))
HG = [('できたて', '温泉まんじゅう', 'ございます'), ('箱づめ', 'いたします', 'お声がけ', 'ください'), ('お一つから', 'どうぞ')]
def harigami(i):      # 紙の貼り紙。近くで読める大きさなので、短い文にする（言葉は推定）
    def f(R, w, h):
        im = kami(R, w, h, [(244, 242, 236), (250, 246, 226), (244, 242, 236)][i]); d = ImageDraw.Draw(im, 'RGBA'); L = HG[i]; H = h * .84 / len(L); d.rectangle([w * .05, h * .035, w * .95, h * .965], outline=(160, 42, 28, 200), width=3)
        for k, t in enumerate(L): d.text((w * .5, h * .08 + H * (k + .5)), t, font=fo(min(H * .74, w * .82 / len(t)), MIN), fill='#a02a1c' if k == 0 else '#2c2420', anchor='mm')
        return im
    return f
def ke(c):      # ぬいぐるみの毛。左下の角は、目と鼻に使う黒
    def f(R, w, h): im = kami(R, w, h, c, .10); a = np.asarray(im, float) * (1 + R.normal(0, .05, (h, w, 1))); a[int(h * .86):, :int(w * .14)] = (24, 16, 14); return Image.fromarray(np.uint8(a.clip(0, 255)))
    return f
def nuno(c): return lambda R, w, h: Image.fromarray(np.uint8((np.ones((h, w, 3)) * np.array(c, float) * (1 + .16 * np.sin(np.arange(w) / w * 40 + 1.5 * np.sin(np.arange(w) / w * 9))[None, :, None] + R.normal(0, .03, (h, w, 1)) + mura(R, w, h, 80)[..., None] * .06)).clip(0, 255)))
def maku(c):      # 台の前に下げた布。ひだは幅も深さも1本ずつ違い、下へ行くほどゆるく開く。横のたるみ、色あせ、すその縫い目
    def f(R, w, h):
        y = np.linspace(0, 1, h)[:, None]; x = np.linspace(0, 1, w)[None, :]; X = x + mura(R, w, h, h) * .010 * y + mura(R, w, h, h // 3) * .0035 * y; T = np.zeros((h, w)); p = -.02
        while p < 1.02:      # 1本ずつ：真ん中の位置 p、幅 b、深さ k、どこまで下へ続くか
            b, k, e, ka = R.uniform(.007, .024), R.uniform(.35, 1.), R.choice([2.2, 2.2, 1.6, .7]), R.normal(0, .010); q = (X - p - ka * y) / (b * (.75 + .7 * y)); T += k * np.exp(-q * q) * np.clip((e - y) / .5, 0, 1) ** 1.5; p += b * R.uniform(1.5, 3.6)
        g = np.gradient(T, axis=1) * w; g = np.tanh(g / 75)
        L = .80 + .30 * g + .26 * (T - T.mean()).clip(-1, 1) + mura(R, w, h, h) * .05 + R.normal(0, .022, (h, w)); L *= 1 - .30 * np.exp(-(y / .06) ** 2); L *= 1 - .16 * np.clip((y - .80) / .2, 0, 1); a = L[..., None] * np.array(c, float) * 1.18; ase = np.clip(mura(R, w, h, h) * .5 + .3, 0, 1)[..., None] * .10; a = a * (1 - ase) + a.mean(2, keepdims=True) * 1.35 * ase
        n = int(h * .93); a[n:n + 3] *= .62; a[n + 3:n + 6] *= 1.10; a[n:, ::14] *= .9; return Image.fromarray(np.uint8(a.clip(0, 255)))
    return f
def akaki(R, w, h):      # 赤く塗った木の棚。木目がうっすら出て、かどがすれている
    a = np.asarray(mokume(R, w, h, (150, 34, 30), .55), float); return Image.fromarray(np.uint8((a * (1 + mura(R, w, h, 26)[..., None] * .05)).clip(0, 255)))
def denkyu(R, w, h): return Image.new('RGB', (w, h), (255, 238, 206))
def shina(R, w, h):      # 品書きの木札
    im = mokume(R, w, h, (120, 82, 50)); d = ImageDraw.Draw(im, 'RGBA'); n = ['温泉まんじゅう', '栗まんじゅう', '茶まんじゅう', '湯の花豆', 'かりんとう', '箱づめ', 'お茶']; b = w / 7
    for i, s in enumerate(n): d.rectangle([i * b + b * .16, h * .08, i * b + b * .92, h * .94], fill=(20, 10, 4, 110)); d.rectangle([i * b + b * .1, h * .06, i * b + b * .86, h * .92], fill=(228, 208, 166)); tate(d, i * b + b * .48, h * .12, s, fo(min(b * .56, h * .74 / len(s))), '#2a1810')
    return im
E = {**{f'hk{i}': (168, 228, hako(i)) for i in range(8)}, **{f'fk{i}': (132, 184, fukuro(i)) for i in range(8)}, 'tb0': (150, 200, tebukuro(0)), 'tb1': (150, 200, tebukuro(1)), 'mj0': (112, 112, manju((140, 80, 40))), 'mj1': (112, 112, manju((238, 226, 200))), **{f'nf{i}': (150, 92, nefuda(i)) for i in range(8)},
     'kabe': (640, 512, ita((128, 82, 48), 6)), 'kurokabe': (256, 256, ita((52, 36, 26), 6)), 'ten': (320, 320, ita((112, 74, 46), 5)), 'ki': (512, 256, lambda R, w, h: mokume(R, w, h, (176, 128, 80))), 'koi': (512, 160, lambda R, w, h: mokume(R, w, h, (66, 42, 28))), 'yuka': (448, 448, yuka((128, 120, 108), 5)), 'yukaB': (448, 448, yuka((168, 158, 140), 6)), 'nuri': (160, 160, nuri((226, 220, 206))), 'ki_iro': (160, 160, nuri((214, 160, 86))), 'aka': (256, 128, akaki), 'maku': (640, 160, maku((124, 28, 26))), 'kon': (256, 160, nuno((38, 48, 78))), 'gin': (128, 128, nuri((168, 172, 174))), 'kuro': (96, 96, nuri((30, 28, 27))),
     'seiro': (256, 72, seiro), 'sudare': (160, 160, sudare), 'reji': (176, 130, reji), 'aoi': (300, 480, aoi), 'kiiro': (276, 372, kiiro), 'shina': (420, 200, shina), 'denkyu': (32, 32, denkyu), 'shiro': (32, 32, lambda R, w, h: Image.new('RGB', (w, h), (255, 255, 255))), 'hari': (176, 248, harigami(0)), 'hari1': (176, 248, harigami(1)), 'hari2': (176, 248, harigami(2)), **{f'kt{i}': (96, 96, ke(c)) for i, c in enumerate(((236, 186, 52), (232, 222, 204), (156, 104, 62), (190, 74, 62)))},
     'kawara': (256, 110, kawara), 'corn': (512, 212, corn), 'nui': (512, 396, nui), 'sake': (128, 128, fuda('酒', (24, 24, 28), '#f4f2ea', 'HGRGY.TTC', 6)), 'kusa': (448, 60, lambda R, w, h: kiku(R, w, h)), 'pop0': (210, 140, fuda('ご試食|どうぞ', (252, 236, 170), '#a8281a', POP, 6)), 'pop1': (210, 140, fuda('手作り|お菓子', (250, 246, 234), '#3a5a34', POP, 6)), 'pop2': (210, 140, fuda('おみやげに|どうぞ', (244, 208, 204), '#7a2030', POP, 6))}
def kiku(R, w, h):      # 売り台の草色の札。写真：左に紫がかった菓子の絵、右に筆の字（読めないので、言葉は推定）
    im = kami(R, w, h, (186, 194, 136)); d = ImageDraw.Draw(im, 'RGBA'); x, y, r = w * .13, h * .5, h * .30; [d.ellipse([x + math.cos(t) * r * 1.0 - r * .62, y + math.sin(t) * r * .55 - r * .42, x + math.cos(t) * r * 1.0 + r * .62, y + math.sin(t) * r * .55 + r * .42], fill=(162 + int(14 * math.sin(t)), 122, 146)) for t in np.arange(0, 6.2, 1.05)]; d.ellipse([x - r * .5, y - r * .35, x + r * .5, y + r * .35], fill=(222, 196, 130)); d.line([(x + r * 1.5, y + r * .5), (x + r * 2.7, y + r * .25)], fill=(120, 96, 60), width=5)
    f = fo(h * .70, 'HGRGY.TTC'); [d.text((w * (.36 + .125 * i), h * .5), t, font=f, fill='#26241c', anchor='mm') for i, t in enumerate('手作り菓子')]; d.rectangle([0, 0, w - 1, h - 1], outline='#6a5030', width=4); return im
def kaku(k): w, h, f = E[k]; return f(np.random.default_rng(zlib.crc32(k.encode())), w * SS, h * SS).convert('RGB').resize((w, h), Image.LANCZOS)
