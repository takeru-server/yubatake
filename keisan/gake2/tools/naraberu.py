"""見比べの絵。python naraberu.py 作業フォルダ 入力のフォルダ 出力のフォルダ（作業フォルダの mae_*.png＝前、a_*.png＝新。どちらも kaku.py の出力）"""
import sys; from PIL import Image
W, G, O = sys.argv[1:4]
def f(o, r, h=450, w=800):
    K = Image.new('RGB', (w * len(r[0]), h * len(r)))
    for j, l in enumerate(r):
        for i, m in enumerate(l): K.paste(Image.open(m).convert('RGB').resize((w, h), Image.LANCZOS), (i * w, j * h))
    K.save(o, quality=88)
for k in ('10', '13', '15'): f(f'{O}/narabe_{k}.jpg', [[f'{W}/mae_{k}.png', f'{W}/a_{k}.png', f'{G}/1129-{k}.jpg']])
f(O + '/yoko.jpg', [[f'{W}/mae_yokoR.png', f'{W}/a_yokoR.png'], [f'{W}/mae_yokoL.png', f'{W}/a_yokoL.png']], 562, 1000)
