# 射的の店の並び（繕・そばきち・SORAN・まんだら堂・ともえや）の絵。全部、計算と手元の書体で描く。写真もロゴも写していない。→ tools/v29/out/mono.webp（1024×1792）
# v29：「ZEN 繕」の看板の絵を直した写し。元は tools/make_shateki_tex.py。引数 hayai なら、今の形のまま差し替えられる絵を tools/v29/out_hayai/mono.webp に書く
# 置き場所は MM（make_shateki.py も読む）。窓 m0〜m3 は goza と同じ並び（y=768 昼、その384下が夜）
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
MM = {'hon': (0, 0, 600, 124), 'soran': (604, 0, 420, 124), 'showa': (0, 128, 560, 156), 'soba': (564, 128, 300, 92), 'te2': (868, 128, 156, 156), 'sma': (0, 288, 160, 160), 'sobat': (164, 288, 96, 420), 'nobS': (264, 288, 116, 420), 'tate': (384, 288, 128, 420), 'nobB': (516, 288, 116, 420), 'zen': (636, 288, 90, 420), 'zenl': (638, 290, 86, 206), 'zenm': (640, 512, 82, 186), 'zenj': (60, 711, 912, 54), 'menu': (730, 288, 200, 120), 'kami': (934, 288, 90, 120), 'ishi': (730, 412, 144, 144), 'yuka': (730, 560, 144, 148), 'jihan': (878, 412, 146, 296), 'sobaj': (564, 224, 300, 60),
      'shiro': (4, 454, 60, 60), 'mado': (70, 454, 60, 60), 'cho': (4, 520, 150, 180), 'renga': (0, 1536, 252, 252), 'kabe': (256, 1536, 252, 252), 'kane': (512, 1536, 252, 252), 'mori': (768, 1536, 252, 252), **{f'm{i}': (i * 256 + 5, 773, 246, 374) for i in range(4)}}
AKA_, SHI_ = (92, 34, 28), (238, 232, 224); F_ = 'C:/Windows/Fonts/'; JI = 'ステーキ重　会席　すき焼き'
def zen_logo(w, h):      # 白い ZEN のロゴと、下の丸い印・「繕」。写真からは写さず、手元の書体と線で、近い配置に描いた物。w×h に、幅0.42m・高さ0.98m の分を描く
    S = 6; W_, H_ = w * S, h * S; im = Image.new('RGB', (W_, H_), AKA_); d = ImageDraw.Draw(im); k = W_ / 100; P = lambda *q: [(x * k, y * H_ / 233) for x, y in q]; L = lambda q, b=5: d.line(P(*q), fill=SHI_, width=int(b * k), joint='curve')
    L([(14, 16), (44, 12), (14, 58), (46, 54)], 5.5)      # Z
    L([(74, 40), (52, 42), (50, 74), (74, 71)], 4.5); L([(51, 57), (70, 55)], 4.5)      # E
    L([(34, 98), (37, 68), (62, 97), (66, 70)], 5)      # N（下に組む）
    L([(56, 30), (64, 22), (78, 22), (84, 14), (90, 18), (86, 28), (86, 36)], 3.4); L([(66, 24), (64, 36)], 3.4); L([(84, 14), (82, 8)], 2.6)      # 四つ足の動物の形（簡単な線）
    d.ellipse([c * k if i % 2 == 0 else c * H_ / 233 for i, c in enumerate((42, 146, 58, 162))], outline=SHI_, width=int(2.6 * k)); fo = ImageFont.truetype(F_ + 'HGRGY.TTC', int(36 * k)); d.text((50 * k, 192 * H_ / 233), '繕', font=fo, fill=SHI_, anchor='mm')
    return im.resize((w, h), Image.LANCZOS)
def zen_ji(w, h, sz, pitch, y0, st=.012):      # 縦1列の小さい字
    S = 4; im = Image.new('RGB', (w * S, h * S), AKA_); d = ImageDraw.Draw(im); fo = ImageFont.truetype(F_ + 'HGRSKP.TTF', int(sz * S))
    for i, ch in enumerate(JI):
        if ch == '　': continue
        q = Image.new('L', (int(sz * S * 1.3),) * 2, 0); ImageDraw.Draw(q).text((q.width / 2, q.height / 2), ch, font=fo, fill=255, anchor='mm', stroke_width=max(1, int(sz * S * st)), stroke_fill=255); q = q.transpose(Image.ROTATE_270).transpose(Image.FLIP_LEFT_RIGHT) if ch == 'ー' else q
        im.paste(SHI_, (int(w * S / 2 - q.width / 2), int((y0 + pitch * (i + .5)) * S - q.height / 2)), q)
    return im.resize((w, h), Image.LANCZOS)
def zen_atarashii(M):      # 新しい形に張る絵：ロゴ（zenl）・無地（zenm）・字の列（zenj。左が上になるよう横倒し）
    d = ImageDraw.Draw(M); d.rectangle((634, 286, 727, 707), fill=AKA_); d.rectangle((0, 709, 1023, 767), fill=AKA_); x, y, w, h = MM['zenl']; M.paste(zen_logo(w, h), (x, y)); x, y, w, h = MM['zenj']; M.paste(zen_ji(h, w, 52, w / len(JI), 0).transpose(Image.ROTATE_90), (x, y))
def zen_hayai():      # 今の形（幅0.55m×高さ2.35m、上端10.70m・下端8.35m の1枚）に張る絵。字は9.0m より上で終わらせる
    im = Image.new('RGB', (90, 420), AKA_); im.paste(zen_logo(62, 175), (1, 78)); im.paste(zen_ji(24, 300, 21, 22.6, 0, .02), (65, 6)); return im
def main():
    O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out_hayai' if 'hayai' in sys.argv else 'out'); os.makedirs(O, exist_ok=True); R = np.random.default_rng(21); F = 'C:/Windows/Fonts/'
    def noise(h, w, gy, gx):
        g = R.random((gy, gx)); y = np.arange(h) / h * gy; x = np.arange(w) / w * gx; i = y.astype(int); j = x.astype(int); a = (y - i)[:, None]; b = (x - j)[None]; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); I = (i + 1) % gy; J = (j + 1) % gx
        return (g[i][:, j] * (1 - b) + g[i][:, J] * b) * (1 - a) + (g[I][:, j] * (1 - b) + g[I][:, J] * b) * a
    fbm = lambda h, w: sum(noise(h, w, 4 << i, 4 << i) * .5 ** i for i in range(5)) / 1.94
    lin = lambda c: (np.array(c, float) / 255) ** 2.2; img = lambda a: Image.fromarray(np.uint8(np.clip(a, 0, 1) ** (1 / 2.2) * 255 + .5))
    M = Image.new('RGB', (1024, 1792), (110, 104, 98)); ki = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'goza', 'ki.webp')).convert('RGB')
    def ji(ch, sz, f='HGRGY.TTC', st=0): s = sz * 3; im = Image.new('L', (s, s), 0); fo = ImageFont.truetype(F + f, int(s * .94)); b = fo.getbbox(ch); ImageDraw.Draw(im).text(((s - b[0] - b[2]) / 2, (s - b[1] - b[3]) / 2), ch, font=fo, fill=255, stroke_width=int(s * st), stroke_fill=255); return im.resize((sz, sz), Image.LANCZOS)
    def yoko(im, t, x, y, sz, c, f='HGRGY.TTC', d=None, st=.01, fu=None):
        d = d or sz
        for i, ch in enumerate(t):
            if fu: im.paste(fu, (int(x + i * d), int(y)), ji(ch, sz, f, st + .055))
            im.paste(c, (int(x + i * d), int(y)), ji(ch, sz, f, st))
    def tate(im, t, x, y, sz, c, f='HGRGY.TTC', d=None, st=.01, fu=None):
        for i, ch in enumerate(t):
            q = ji(ch, sz, f, st); r = ji(ch, sz, f, st + .055)
            if ch == 'ー': q, r = q.transpose(Image.ROTATE_270), r.transpose(Image.ROTATE_270)
            if fu: im.paste(fu, (int(x), int(y + i * (d or sz))), r)
            im.paste(c, (int(x), int(y + i * (d or sz))), q)
    def put(k, im): x, y, w, h = MM[k]; M.paste(im.resize((w, h), Image.LANCZOS) if im.size != (w, h) else im, (x, y))
    def moku(w, h, m, y0=20): a = np.asarray(ki.crop((200, y0, 200 + w, y0 + min(150, h))).resize((w, h), Image.LANCZOS), float) / 255; return Image.fromarray(np.uint8(np.clip(a * np.array(m), 0, 1) * 255))
    def yogo(im, k=.12): a = np.asarray(im, float) / 255; h, w = a.shape[:2]; return Image.fromarray(np.uint8(np.clip(a * (1 - k * fbm(h, w)[..., None] - k * .8 * (noise(h, w, 2, max(8, w // 9)) ** 2)[..., None]), 0, 1) * 255))
    new = lambda k, c: Image.new('RGB', MM[k][2:], c)
    put('kabe', img(lin((206, 194, 172)) * (.80 + .28 * fbm(252, 252) + .06 * noise(252, 252, 120, 120))[..., None]))
    # 射的本舗 まんだら堂：朱赤の横長、下に黒い帯
    im = new('hon', (196, 40, 28)); d = ImageDraw.Draw(im); d.rectangle((0, 100, 600, 124), fill=(20, 18, 18)); d.rectangle((0, 0, 599, 123), outline=(18, 16, 16), width=5)
    for i, ch in enumerate('射的本舗'): im.paste((20, 14, 14), (52 + i * 132, 4), ji(ch, 96, 'HGRGY.TTC', .012))
    yoko(im, 'まんだら堂', 474, 101, 21, (236, 232, 224), 'HGRSKP.TTF', 22); put('hon', yogo(im))
    im = moku(420, 124, (1.65, 1.42, 1.02)); fo = ImageFont.truetype(F + 'HGRGY.TTC', 92); ImageDraw.Draw(im).text((210, 60), 'SORAN', font=fo, fill=(30, 20, 14), anchor='mm', stroke_width=2, stroke_fill=(30, 20, 14)); put('soran', yogo(im, .08))
    im = moku(560, 156, (1.85, 1.75, 1.45)); d = ImageDraw.Draw(im); yoko(im, '草津温泉', 14, 6, 36, (190, 40, 30), 'HGRGE.TTC', 40, .02); yoko(im, '昭和', 12, 48, 68, (24, 20, 20), 'HGRSGU.TTC', 60, .02, (240, 236, 226)); p = [(160 + r * np.sin(a), 82 - r * np.cos(a)) for i in range(10) for r, a in [((24, 10)[i % 2], i * np.pi / 5)]]; d.polygon(p, fill=(232, 164, 30))
    yoko(im, '駄菓子とあそびの広場', 186, 54, 44, (24, 20, 20), 'HGRSGU.TTC', 36, .02, (240, 236, 226)); yoko(im, 'ともえや', 380, 114, 36, (36, 110, 84), 'HGRSGU.TTC', 42, .02, (240, 236, 226)); d.rectangle((0, 0, 559, 155), outline=(120, 74, 36), width=4); put('showa', yogo(im, .06))
    im = M.crop((256, 1536, 508, 1788)).resize((300, 300)).crop((0, 0, 300, 92)); yoko(im, 'そばきち', 30, 12, 66, (38, 40, 62), d=60); put('soba', im); put('sobaj', new('sobaj', (226, 220, 206)))
    im = new('te2', (150, 34, 28)); yoko(im, '射的', 8, 4, 72, (24, 14, 14), d=68, fu=(214, 90, 70)); ImageDraw.Draw(im).rectangle((0, 84, 156, 156), fill=(24, 22, 22)); yoko(im, '２階', 12, 86, 66, (240, 238, 232), 'HGRSGU.TTC', 66, .02); put('te2', yogo(im))
    im = new('sma', (222, 140, 44)); yoko(im, 'スマート', 6, 8, 44, (30, 64, 150), 'HGRSGU.TTC', 37, .02, (244, 238, 220)); yoko(im, 'ボール', 34, 54, 44, (30, 64, 150), 'HGRSGU.TTC', 38, .02, (244, 238, 220)); ImageDraw.Draw(im).rectangle((24, 106, 136, 154), fill=(96, 150, 60)); yoko(im, '３階', 34, 108, 44, (246, 244, 232), 'HGRSGU.TTC', 46, .02); put('sma', yogo(im))
    im = moku(96, 420, (.36, .34, .34)); tate(im, 'そばきち', 10, 6, 76, (236, 234, 228), d=70); tate(im, '湯畑店', 22, 296, 40, (236, 234, 228), d=40); put('sobat', im)
    im = new('nobS', (206, 60, 62)); d = ImageDraw.Draw(im)
    for cx, cy in ((66, 44), (76, 366)):
        for r, c in ((36, (240, 232, 226)), (27, (190, 40, 44)), (18, (240, 232, 226)), (9, (190, 40, 44))): d.ellipse((cx - r, cy - r * .9, cx + r, cy + r * .9), fill=c)
    tate(im, '射的', 6, 86, 104, (244, 190, 60), 'HGRSGU.TTC', 116, .03, (120, 34, 90)); d.line((0, 4, 116, 4), fill=(240, 230, 226), width=3); put('nobS', yogo(im, .08))
    im = new('nobB', (236, 234, 238)); tate(im, '生', 14, 24, 88, (206, 40, 44), 'HGRSGU.TTC', None, .03); tate(im, 'ビール', 16, 118, 84, (70, 60, 150), 'HGRSGU.TTC', 88, .03); ImageDraw.Draw(im).rectangle((0, 384, 116, 420), fill=(222, 160, 60)); put('nobB', yogo(im, .08))
    im = new('tate', (240, 214, 128)); d = ImageDraw.Draw(im); tate(im, 'スマートボール', 68, 10, 44, (196, 44, 66), 'HGRSGU.TTC', 38, .02, (250, 246, 232)); tate(im, '回転射的・駄菓子', 14, 18, 36, (120, 60, 40), 'HGRSGU.TTC', 33, .02, (250, 246, 232)); d.ellipse((8, 300, 120, 412), fill=(206, 50, 60)); d.polygon([(30, 340), (44, 322), (58, 340), (50, 340), (50, 378), (38, 378), (38, 340)], fill=(250, 246, 236)); ImageDraw.Draw(im).text((84, 352), '3F', font=ImageFont.truetype(F + 'meiryob.ttc', 46), fill=(250, 246, 236), anchor='mm'); d.rectangle((0, 0, 127, 419), outline=(160, 110, 50), width=5); put('tate', yogo(im, .05))
    im = new('zen', (92, 34, 28)); Z = yogo(im, .10)      # 乱数の数を元の台本とそろえる（ほかの看板の絵を変えない）
    M.paste(zen_hayai() if 'hayai' in sys.argv else Z, MM['zen'][:2])
    if 'hayai' not in sys.argv: zen_atarashii(M)
    im = new('menu', (232, 228, 218)); d = ImageDraw.Draw(im)      # 品書き：料理の写真は使わず、皿の色と形だけ
    for i, (x, y) in enumerate(((6, 6), (6, 62), (134, 6), (134, 62))): d.rectangle((x, y, x + 60, y + 50), fill=(44, 34, 32)); d.ellipse((x + 8, y + 7, x + 52, y + 43), fill=((206, 196, 180), (150, 60, 40), (84, 60, 50), (190, 150, 80))[i]); d.ellipse((x + 18, y + 14, x + 42, y + 34), fill=((176, 66, 52), (214, 140, 70), (190, 70, 62), (90, 120, 60))[i])
    d.rectangle((74, 6, 126, 112), fill=(104, 38, 32)); d.text((100, 34), 'ZEN', font=ImageFont.truetype(F + 'yumindb.ttf', 22), fill=(240, 234, 226), anchor='mm'); tate(im, '繕', 84, 54, 32, (240, 234, 226)); put('menu', im)
    im = new('kami', (232, 228, 214)); d = ImageDraw.Draw(im); d.rectangle((8, 8, 82, 24), fill=(196, 60, 50))      # 貼り紙：字は読めない線にする
    for y in range(34, 110, 9): d.line((10, y, 10 + int(R.integers(40, 70)), y), fill=(90, 86, 84), width=3)
    put('kami', yogo(im, .06))
    def ishizumi(s, n, c, r0):   # 丸い石を積んだ所
        yy, xx = np.mgrid[0:s, 0:s] / s; P = np.array([[(i + .5 + R.uniform(-.3, .3)) / n, (j + .5 + R.uniform(-.3, .3)) / n] for j in range(n) for i in range(n)]); T = R.uniform(.55, 1.25, len(P)); D_ = np.stack([np.hypot(np.minimum(abs(xx - a), 1 - abs(xx - a)), np.minimum(abs(yy - b), 1 - abs(yy - b))) for a, b in P]); o = np.sort(D_, 0); k = D_.argmin(0); e = np.clip((o[1] - o[0]) * n * 2.6, 0, 1); return img(lin(c) * (T[k] * (.18 + .82 * e) * (.6 + .7 * fbm(s, s)))[..., None])
    put('mori', ishizumi(252, 5, (150, 142, 126), 0)); f = fbm(144, 144); put('ishi', img(lin((112, 110, 106)) * (.6 + .6 * f)[..., None]))
    s = 148; a = np.zeros((s, 144, 3)); t = s // 4      # 通路の床：薄い黄土色のタイル（30cm角）
    for j in range(4):
        for i in range(4): a[j * t:j * t + t, i * 36:i * 36 + 36] = lin((166, 132, 92)) * R.uniform(.75, 1.15); a[j * t:j * t + 2] = lin((92, 78, 62)); a[:, i * 36:i * 36 + 2] = lin((92, 78, 62))
    put('yuka', img(a * (.72 + .5 * fbm(s, 144))[..., None]))
    a = np.zeros((252, 252, 3)); h = 252 // 14      # れんが風タイル：焦げ茶に赤みの差、明るい目地
    for r in range(14):
        for i in range(-1, 7):
            x0 = i * 42 + (21 if r % 2 else 0); x1 = min(252, x0 + 40); x0 = max(0, x0)
            if x1 > x0: q = R.random(); a[r * h:r * h + h, x0:max(0, x1 + 2)] = lin((128, 118, 108)); a[r * h + 1:r * h + h - 1, x0:x1] = (lin((54, 30, 28)) * (1 - q) + lin((118, 52, 40)) * q) * R.uniform(.7, 1.2)
    put('renga', img(a * (.8 + .35 * fbm(252, 252))[..., None])); put('kane', img(lin((62, 56, 56)) * (.72 + .5 * fbm(252, 252) + .2 * noise(252, 252, 6, 126))[..., None]))
    im = new('jihan', (34, 30, 34)); d = ImageDraw.Draw(im); d.rectangle((8, 10, 137, 190), fill=(214, 224, 230)); C_ = [(196, 44, 40), (40, 110, 60), (230, 180, 50), (50, 90, 170), (110, 60, 40), (238, 236, 230)]      # 自動販売機：缶の色だけ。銘柄は書かない
    for r in range(4):
        d.rectangle((8, 50 + r * 44, 137, 54 + r * 44), fill=(120, 126, 132))
        for i in range(8): c = C_[int(R.integers(0, 6))]; x = 13 + i * 15.5; d.rounded_rectangle((x, 18 + r * 44, x + 11, 48 + r * 44), 3, fill=c); d.rectangle((x, 28 + r * 44, x + 11, 34 + r * 44), fill=(236, 234, 228))
    d.rectangle((90, 200, 136, 232), fill=(150, 150, 154)); d.rectangle((16, 246, 130, 280), fill=(14, 14, 16)); put('jihan', im)
    im = new('cho', (232, 228, 220)); d = ImageDraw.Draw(im)      # ちょうちん：赤と白の縦じま
    for i in range(0, 6, 2): d.rectangle((i * 25, 0, i * 25 + 24, 180), fill=(196, 38, 34))
    put('cho', im); put('shiro', new('shiro', (240, 238, 232))); put('mado', new('mado', (128, 128, 128)))
    def naka(kind, yo):   # 窓の中
        w, h = 248, 376; y, x = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
        if kind == 0: c = (np.array([.80, .50, .24]) if yo else lin((150, 150, 142))) * (.6 + .5 * np.exp(-((x - .5) ** 2 * 3 + (y - .35) ** 2 * 4)))[..., None]; k = (y * 30) % 1 < .16; c = np.where(k[..., None], c * .72, c)      # すだれ・ブラインド
        elif kind == 1: c = (np.array([.40, .23, .11]) if yo else np.array([.034, .034, .036])) * (.5 + .8 * np.exp(-((x - .5) ** 2 * 3 + (y - .4) ** 2 * 5)))[..., None]; c = np.where((y > .72)[..., None], c * .45, c); c = np.where(((y > .62) & (y < .72) & ((x * 3) % 1 < .7))[..., None], c * 1.7, c)      # 食堂
        elif kind == 2: c = (np.array([.72, .46, .22]) if yo else lin((126, 134, 134))) * (.7 + .4 * (1 - y))[..., None]      # すりガラス
        else: c = np.array([.030, .024, .022]) * (1.5 if yo else 1) * np.ones((h, w, 1))      # 暗い奥
        if kind == 1:
            for lx in (.25, .75): c = c + np.exp(-(((x - lx) * w) ** 2 + ((y - .2) * h) ** 2) / 130.)[..., None] * (np.array([1.5, 1., .5]) if yo else np.array([.10, .08, .05]))
        return img(c * (.94 + .12 * noise(h, w, 47, 31))[..., None] * np.ones((h, w, 3)))
    for k in range(4):
        for yo in (0, 1): M.paste(naka(k, yo), (k * 256 + 4, 772 + yo * 384))
    for x in range(4):      # くり返す絵の端を外へ少し延ばす
        c = M.crop((x * 256, 1536, x * 256 + 252, 1788)); M.paste(c.crop((0, 0, 4, 252)), (x * 256 + 252, 1536)); M.paste(c.crop((0, 0, 252, 4)), (x * 256, 1788)); M.paste(c.crop((0, 248, 252, 252)), (x * 256, 1532))
    M.save(f'{O}/mono.webp', quality=90, method=6); print('mono', os.path.getsize(f'{O}/mono.webp') // 1024, 'KB')
if __name__ == '__main__': main()
