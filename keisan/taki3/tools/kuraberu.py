"""描いた絵（写真の BAI 倍）を写真と同じ画素数に縮め、写真の切り抜きの横に並べる：python kuraberu.py 13|15 絵.png 出力.jpg [拡大]"""
import sys, os; from PIL import Image
K, P, O = sys.argv[1:4]; E = int(sys.argv[4]) if len(sys.argv) > 4 else 3; W = {'13': (60, 820, 460, 1220), '15': (400, 540, 800, 790)}[K]; w, h = W[2] - W[0], W[3] - W[1]
a = Image.open(P).convert('RGB').resize((w, h), Image.BOX); b = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../1129-{K}.jpg')).convert('RGB').crop(W); o = Image.new('RGB', (w * E * 2 + 12, h * E)); [o.paste(q.resize((w * E, h * E), Image.BICUBIC), (i * (w * E + 12), 0)) for i, q in enumerate((a, b))]; o.save(O, quality=88)
