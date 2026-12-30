# 見比べの絵を作る：python tools/v105/narabe.py 作業フォルダ（old.jpg・new.jpg は toru.js の ZENBU105 の出力）。段＝写真・昼の前・昼の後・夜の前・夜の後、列＝正面・右の滝・滝の下・滝の上・開始画面の寄り
import sys; from PIL import Image
S = sys.argv[1] + '/'; P = lambda n, b: Image.open('../data/commons_cc0/1129-%s.jpg' % n).convert('RGB').crop(b); o, a = Image.open(S + 'old.jpg'), Image.open(S + 'new.jpg'); K = Image.new('RGB', (1500, 1500))
R = [[P('13', (900, 1100, 2100, 2300 - 32)), P('10', (1000, 700, 2500, 2200)), P('13', (1300, 700, 2868, 2268)), P('15', (1450, 700, 3018, 2268)), P('10', (0, 500, 3500, 2268))]] + [[f.crop((c * 400, r * 400, c * 400 + 400, r * 400 + (400 if c < 5 else 260))) for c in (0, 1, 2, 3, 5)] for r, f in ((0, o), (0, a), (1, o), (1, a))]
for j, r in enumerate(R):
    for i, m in enumerate(r): K.paste(m.resize((300, 300), Image.LANCZOS), (i * 300, j * 300))
K.save('tools/v105/見比べ.jpg', quality=88)
