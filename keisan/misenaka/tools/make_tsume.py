# 形のデータ（.bin）を、gzip で小さくなる並びに直す。形は変えない（岩だけは16ビットに丸める。誤差は最大0.12mm）
# 使い方：prototype02 で  python tools/make_tsume.py
#   assets/goza/goza.bin → goza.t.bin、assets/shateki/shateki.bin → shateki.t.bin（.json に tz を書き足す。読む側は tz が無ければ元の .bin を読む）
#   assets/cliff/cliff.bin → cliff.t.bin と cliff.t.json、assets/rocks/rocks.bin → そのまま（もともと36KB）
#   assets/shops/shops.bin → ura.bin / ura.json / ura_day.webp / ura_night.webp（今の画面に出ている、店の裏側の面だけを抜き出す）
#   水・湯気などの png → 可逆の webp（全部の画素が同じことを確かめてから書く）
# make_goza.py・make_shateki.py などで形を作り直したら、この道具も動かす
# 直し方：となりの値との差にする（lag を順に引く）→ 小さい正の数に直す（ジグザグ）→ 上の桁と下の桁を分けて並べる。戻すのは yomi.js の hodoku
import os, json, gzip, io, numpy as np
from PIL import Image, ImageDraw, ImageFilter
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = {1: np.uint8, 2: np.uint16, 4: np.uint32}; S = {1: np.int8, 2: np.int16, 4: np.int32}
gz = lambda b: len(gzip.compress(bytes(b), 6))
def tsume(a, b, lags):
    a = a.astype(np.uint8 if b == 1 else a.dtype).copy()
    for l in lags: a[l:] = a[l:] - a[:-l].copy()
    s = a.view(S[b]); z = ((s << 1) ^ (s >> (b * 8 - 1))).view(D[b]); return z.view(np.uint8).reshape(-1, b).T.tobytes()
def modosu(raw, b, lags):
    z = np.frombuffer(raw, np.uint8).reshape(b, -1).T.copy().view(D[b]).ravel(); a = (z >> D[b](1)) ^ (D[b](0) - (z & D[b](1)))
    for l in reversed(lags):
        for k in range(l): a[k::l] = np.cumsum(a[k::l], dtype=D[b])
    return a
def erabu(a, b, c, w=0):
    cand = [[], [c], [c, c]] + ([[1]] if c > 1 else []) + ([[c, c * w], [c * w]] if w else [])
    best = min(((gz(tsume(a, b, l)), i, l) for i, l in enumerate(cand)))[2]; r = tsume(a, b, best); assert (modosu(r, b, best) == a).all(); return r, best
def kata(na):   # 御座之湯・射的の店（goza.js の yomu が読む形）
    p = f'assets/{na}/{na}'; J = json.load(open(p + '.json', encoding='utf8')); B = open(p + '.bin', 'rb').read(); out = bytearray(B); tz = []
    for m in J['m']:
        n = m['n']
        for k, cnt, b, c in (('pos', n * 3, 2, 3), ('nor', n * 3, 1, 3), ('uv', n * 2, 4, 2), ('uv2', n * 2, 2, 2), ('col', n * 4, 1, 4), ('gl', n, 1, 1), ('idx', m['t'], 4 if m['big'] else 2, 1)):
            a = np.frombuffer(B, D[b], cnt, m[k]); r, l = erabu(a, b, c); out[m[k]:m[k] + len(r)] = r; tz.append([m[k], cnt, b, l])
    open(p + '.t.bin', 'wb').write(out); J['tz'] = tz; json.dump(J, open(p + '.json', 'w', encoding='utf8')); print(na, gz(B), '→', gz(out))
def iwa():
    J = json.load(open('assets/cliff/cliff.json')); B = open('assets/cliff/cliff.bin', 'rb').read(); f = np.frombuffer(B, np.float32); n = J['w'] * J['h'] * 3; m = J['gx'][2] * J['gy'][2]; out = b''; J['tsume'] = []; J['q'] = []; er = 0
    for a, c, w in ((f[:n], 3, J['w']), (f[n:n + m], 1, J['gx'][2]), (f[n + m:], 1, J['gx'][2])):
        a = a.reshape(-1, c).astype(np.float64); lo = a.min(0); sc = np.maximum((a.max(0) - lo) / 65535, 1e-9); q = np.round((a - lo) / sc).astype(np.uint16); er = max(er, np.abs(q * sc + lo - a).max()); r, l = erabu(q.ravel(), 2, c, w); J['tsume'].append([len(out), q.size, 2, l]); J['q'].append([lo.tolist(), sc.tolist()]); out += r
    open('assets/cliff/cliff.t.bin', 'wb').write(out); json.dump(J, open('assets/cliff/cliff.t.json', 'w')); print('cliff', gz(B), '→', gz(out), '誤差の最大 mm', er * 1000)
def ura():
    J = json.load(open('assets/shops/shops.json', encoding='utf8')); B = open('assets/shops/shops.bin', 'rb').read(); ms = [m for m in J['meshes'] if m['building'] not in ('twin', 'manju')]; N = 2048; mask = Image.new('L', (N, N)); d = ImageDraw.Draw(mask); out = b''; R = []
    for m in ms:
        u = np.frombuffer(B, 'f4', m['vcount'] * 2, m['off']['uv2']).reshape(-1, 2) * N; i = np.frombuffer(B, 'u4', m['icount'], m['off']['idx']).reshape(-1, 3)
        for t in i: d.polygon([(u[k][0], N - u[k][1]) for k in t], fill=255, outline=255)
    mask = mask.filter(ImageFilter.MaxFilter(33)); x0, y0, x1, y1 = mask.getbbox(); x0, y0 = x0 // 16 * 16, y0 // 16 * 16; x1, y1 = min(N, -(-x1 // 16) * 16), min(N, -(-y1 // 16) * 16); w, h = x1 - x0, y1 - y0
    for m in ms:
        off = {}
        for k, c, t in (('pos', 3, 'f4'), ('nor', 3, 'f4'), ('uv', 2, 'f4'), ('uv2', 2, 'f4'), ('col', 3, 'f4'), ('idx', 1, 'u4')):
            a = np.frombuffer(B, t, (m['icount'] if k == 'idx' else m['vcount'] * c), m['off'][k])
            if k == 'uv2': a = a.reshape(-1, 2) * N; a = np.stack([(a[:, 0] - x0) / w, (a[:, 1] - (N - y1)) / h], 1).astype('f4').ravel()
            off[k] = len(out); out += a.tobytes()
        R.append({**m, 'off': off})
    for k in ('day', 'night'):
        a = np.asarray(Image.open(f'assets/shops/lm_{k}.png').convert('RGB')) * (np.asarray(mask) > 0)[..., None]; im = Image.fromarray(a[y0:y1, x0:x1].astype(np.uint8)); b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, quality=100, method=6); assert (np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGB')) == np.asarray(im)).all(); open(f'assets/shops/ura_{k}.webp', 'wb').write(b.getvalue()); print('ura', k, im.size, len(b.getvalue()))
    use = {m['mat'] for m in ms}; J.update(bin='ura.bin', meshes=R, mats={k: v for k, v in J['mats'].items() if k in use}, triangles=sum(m['icount'] for m in ms) // 3); J['lm'].update(day='ura_day.webp', night='ura_night.webp')
    open('assets/shops/ura.bin', 'wb').write(out); json.dump(J, open('assets/shops/ura.json', 'w')); print('ura.bin', gz(out))
def png(p):
    im = Image.open(f'assets/{p}.png'); b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, quality=100, method=6, exact=True); assert (np.asarray(Image.open(io.BytesIO(b.getvalue())).convert(im.mode)) == np.asarray(im)).all(); open(f'assets/{p}.webp', 'wb').write(b.getvalue()); print(p, os.path.getsize(f'assets/{p}.png'), '→', len(b.getvalue()))
if __name__ == '__main__':
    kata('goza'); kata('shateki'); kata('yuji'); kata('yuji_s'); kata('daitokan'); kata('daitokan_s'); kata('naka'); kata('naka_s'); iwa(); ura()
    for p in ('water', 'steam', 'steam_mv', 'ichii/glass', 'daito/b_dai'): png(p)
