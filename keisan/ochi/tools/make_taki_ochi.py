"""落ちる湯（ochi）と、源泉の湧き出し（waku）の流体計算（Blender の部品 bpy 4.5 の Mantaflow）→ 表示側（ochiru.js）が流す絵を作る。
ochi の考え方：樋を出た湯は約0.33秒、同じ放物線を落ちるだけ。そこで「湯といっしょに落ちる目線」で計算する。この目線では重力が消え、
  厚さ7cmの湯の帯が、樋の中でついた乱れで崩れていく動きだけが残る。落ちる速さ（毎秒5〜7m）を計算しなくてよいので、同じ計算量で細かくできる。
  絵は「横＝樋の幅、縦＝流れの長さ」を、飛び出してからの時間（0〜0.32秒を5段）ごとに並べる。表示側は、絵を流しながら5段を順に移る＝落ちながら崩れる。
waku の考え方：深さ45cmの湯の底から、強さの変わる噴き出し3つで押し上げる。水面の高さと泡を64コマの絵にし、12か所の湧き口で時刻・向き・強さを変えて使い回す。
使い方（要る物：この台本だけ。bpy 4.5.18、numpy、scipy、Pillow）
  python make_taki_ochi.py mikomi                       … マスの数・メモリ・時間の見込みだけ
  python make_taki_ochi.py keisan ko|hon|sai 作業場     … 落ちる湯。ko=試し（2cm・1本） hon=本番（1cm・4本） sai=細かい版（0.7cm・4本。hon の実測を見てから）
  python make_taki_ochi.py keisan wko|wak 作業場        … 湧き出し。wko=試し（4cm・12コマ） wak=本番（1.5cm・114コマ）
  python make_taki_ochi.py matome 作業場 出力先         … ochi.webp・ochi_mv.webp・ochi.json（結果のある本だけで作る）
  python make_taki_ochi.py wmatome 作業場 出力先        … waku.webp・waku.json
  python make_taki_ochi.py mihon 出力先 名前.png        … 絵を画面の並びに近い形へ並べた簡単な見本（ochi と waku のある方）
  python make_taki_ochi.py tameshi 作業場               … 流体計算なしの偽の値で、まとめの処理を試す（できた絵は本番に使わない）
1本ごとに別の python で計算し、終わった本は飛ばすので、途中で止まっても同じ命令で続きから進む（waku は初めから）。
ochi.webp：R=表の面の高さ G=湯の厚み（0=湯が無い） B=泡の白さ。ochi_mv：次の段までの動き（R=横 G=流れの向き）。waku.webp：R=水面の高さ G=泡 B=湧く勢い
作業場には、この台本が作る物だけを置く（計算の一時ファイル kari_* は、終わると台本が消す）。"""
import sys, os, json, glob, math, time, shutil, subprocess
import numpy as np
FPS, NK, STEP = 50, 5, 4                                              # 1秒50コマ。使う段は 0, .08, .16, .24, .32秒
V0, HW, TH = 5.33, .42, .07                                          # 樋の端の速さ（main.js の vEnd）、幅の半分、湯の厚さ（厚さは写真からの推定）
DX, NW, NL, OV, MG = .0075, 160, 320, 32, .20                         # 絵の1画素 7.5mm、横160=1.2m、1本320行=2.4m、つなぎ32行=24cm、両端の捨てる長さ
LEN = (NL + OV) * DX + 2 * MG; LX, LY, LZ = LEN + .30, 1.44, .60      # 湯の帯の長さと、計算の範囲（まわりは飛び散る余地）
HY, KMV, KT = .12, .06, .022                                         # 高さの目盛り ±12cm、動きの目盛り ±6cm、厚みの目盛り（この厚さで約63%）
OSU = .11                                                            # 湧き出しを押す力の強さ（1マス2cmの試しで、水面が10cm前後盛り上がるように合わせた）
URMS = (.30, .22, .30)                                               # 樋の中でついた乱れの速さ m/s（流れ・横・厚み）。樋の速さの約5%。推定なので、写真の崩れ方に合わせて直す所
FRAMES = STEP * (NK - 1) + 2
WS, WD, WT, WF, WWARM, WFR, WOV, WN, WP, WH = 2.0, .45, .30, 24, 36, 64, 14, 8, 96, (-.06, .18)   # 湧き出し：範囲2m角、深さ、上の余地、1秒のコマ、慣らし、使うコマ、重ね、8×8コマ、1コマ96画素、高さの目盛り
SETTEI = dict(ko=(.02, 1), hon=(.01, 4), sai=(.007, 4), wko=(.04, 12), wak=(.015, WWARM + WFR + WOV))   # 1マス(m)、本数（w で始まる物はコマ数）

def mikomi():
    for k, (h, n) in SETTEI.items():
        w = k[0] == 'w'; c = (WS * WS * (WD + WT) if w else LX * LY * LZ) / h**3; p = (WS * WS * WD if w else LEN * 2 * HW * TH) / h**3 * 8; m = (c * 378 + p * 372) * 1.5 / 1e9; t = c / 1e5 * .8 * 1.5 / 60 * (n if w else FRAMES)
        print(f'{k}: 1マス {h*100:.1f}cm、{c/1e6:.2f}百万マス、湯の粒 {p/1e6:.2f}百万、メモリ 約{m:.1f}GB（ほかに bpy 0.5GB）、' + (f'{n}コマで約{t:.0f}分' if w else f'1本 約{t:.0f}分×{n}本＝約{t*n:.0f}分') + '（式からの見込み。試しの実測で直す）')

def midare(seed):                                                     # 乱れの速さの場。大きいむら（約8cm）と小さいむら（約3cm）を足す。幅の端ほど強い
    from scipy.ndimage import gaussian_filter as gf
    r = np.random.default_rng(100 + seed); d = .03; n = (math.ceil(LEN / d), round(2 * HW / d), 2); U = np.zeros(n + (3,))
    for q in range(3):
        for s, w in ((1.3, .5), (.5, .87)): a = gf(r.standard_normal((n[0], n[1], 6)), (s, s, s))[:, :, 1:5:3]; U[..., q] += w * a / a.std()
        U[..., q] *= URMS[q]
    e = np.abs(np.linspace(-1, 1, n[1])); return U * (1 + .5 * e**6)[None, :, None, None], n, (LEN / n[0], 2 * HW / n[1], TH / n[2])

# ---------- 計算（bpy の中） ----------
def manta_naosu():                                                    # PyPI の Linux 版 bpy では、流体の部品 manta のクラスが親の機能を受け継がないまま用意される（'LevelsetGrid' object has no attribute 'setConst' で落ちる）。import bpy の前に、部品の中の「親の登録」を先に呼んで補う。nm（binutils）が要る
    import ctypes, importlib.util, subprocess
    so = os.path.join(os.path.dirname(importlib.util.find_spec('bpy').origin), '__init__.so'); sym = {}
    for l in subprocess.run(['nm', so], capture_output=True, text=True, check=True).stdout.splitlines():
        q = l.split()
        if len(q) == 3: sym[q[2]] = int(q[0], 16)
    lib = ctypes.CDLL(so); base = ctypes.cast(lib.PyInit_manta_main, ctypes.c_void_p).value - sym['PyInit_manta_main']; c = '_ZN2Pb15WrapperRegistry'
    inst = ctypes.PYFUNCTYPE(ctypes.c_void_p)(base + sym[c + '8instanceEv'])(); ctypes.PYFUNCTYPE(None, ctypes.c_void_p)(base + sym[c + '19registerBaseclassesEv'])(inst)
def junbi(kind, seed, W, h, size, zc, frames, fps, g):                 # 計算の箱。戻り値：bpy・場面・箱・箱を作る道具・湯を出す道具・粒を読む道具
    if sys.platform.startswith('linux'): manta_naosu()
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; print('流体計算の部品', bpy.app.build_options.fluid, bpy.app.version_string, flush=True)
    if not bpy.app.build_options.fluid: sys.exit('この bpy には流体計算の部品が無い')
    sc.render.fps = fps; sc.render.fps_base = 1; sc.frame_start = 1; sc.frame_end = frames; sc.gravity = (0, 0, -g); sc.render.threads_mode = 'FIXED'; sc.render.threads = os.cpu_count() or 4
    def hako(n, L):                                                   # 箱（いくつでも）を1つの物にする
        v, f = [], []
        for lo, hi in L:
            b = len(v); v += [(x, y, z) for z in (lo[2], hi[2]) for y in (lo[1], hi[1]) for x in (lo[0], hi[0])]; f += [tuple(b + i for i in q) for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]
        me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    def nagare(o, beh, v=None):
        m = o.modifiers.new('f', 'FLUID'); m.fluid_type = 'FLOW'; s = m.flow_settings; s.flow_type = 'LIQUID'; s.flow_behavior = beh; s.surface_distance = 0
        if v is not None: s.use_initial_velocity = True; s.velocity_factor = 0; s.velocity_coord = tuple(float(q) for q in v)
        return s
    a, b, c = size; dom = hako('dom', [((-a / 2, -b / 2, zc - c / 2), (a / 2, b / 2, zc + c / 2))]); m = dom.modifiers.new('f', 'FLUID'); m.fluid_type = 'DOMAIN'; D = m.domain_settings
    D.domain_type = 'LIQUID'; D.resolution_max = round(max(size) / h); D.cache_directory = os.path.join(W, f'kari_{kind}{seed}'); D.cache_type = 'REPLAY'; D.cache_frame_start = 1; D.cache_frame_end = frames; D.use_mesh = False; D.use_adaptive_domain = False
    for k, v in dict(cache_data_format='OPENVDB', openvdb_cache_compress_type='BLOSC', openvdb_data_depth='16').items():
        try: setattr(D, k, v)
        except TypeError as e: print('設定できない', k, e)
    D.use_adaptive_timesteps = True; D.cfl_condition = 2; D.timesteps_min = 1; D.timesteps_max = 4; D.flip_ratio = .98; D.particle_number = 2; D.particle_radius = 1.0; D.particle_band_width = 8; D.use_flip_particles or setattr(D, 'use_flip_particles', True); t0 = time.time()
    def yomu(f):                                                      # f コマ目へ進め、湯の粒の位置と速さを読む
        sc.frame_set(f); e = dom.evaluated_get(bpy.context.evaluated_depsgraph_get()); X = V = np.zeros((0, 3), 'f4')
        for ps in e.particle_systems:
            if ps.settings.type == 'FLIP': n = len(ps.particles); X = np.empty(n * 3, 'f4'); V = np.empty(n * 3, 'f4'); ps.particles.foreach_get('location', X); ps.particles.foreach_get('velocity', V); X = X.reshape(-1, 3); V = V.reshape(-1, 3) * max(size) * 2.5   # 粒の速さは「m/秒 ÷（範囲の長辺×2.5）」で返るので戻す（滝つぼの計算での実測）
        if f < 5 or f % 5 == 0: print(f, len(X), '範囲', X.min(0).round(2) if len(X) else '-', X.max(0).round(2) if len(X) else '-', '速さのばらつき', V.std(0).round(2) if len(V) else '-', f'{time.time()-t0:.0f}秒', flush=True)
        if f > 2 and not len(X): sys.exit('湯の粒が読めない（粒の設定か、部品の登録を疑う）')
        fs = glob.glob(D.cache_directory + '/**/*_[0-9][0-9][0-9][0-9].*', recursive=True)                                   # 4コマより前の一時ファイルを消す
        for q in fs:
            if int(os.path.basename(q).rsplit('.', 1)[0][-4:]) < f - 3:
                try: os.remove(q)
                except OSError: pass
        return X, V
    return bpy, sc, hako, nagare, yomu

def ko(kind, seed, W):
    h, nf = SETTEI[kind]
    if kind[0] == 'w': return ko_waku(kind, h, nf, W)
    bpy, sc, hako, nagare, yomu = junbi(kind, seed, W, h, (LX, LY, LZ), 0, FRAMES, FPS, 0)
    U, n, d = midare(seed); u = U.reshape(-1, 3); r = np.random.default_rng(seed); C = u[r.choice(len(u), 96, replace=False)]    # 速さは96とおりに丸め、同じ速さの箱を1つの物にまとめる（箱ごとに物を作ると数千個になって遅い）
    for _ in range(12): g = ((u[:, None] - C[None])**2).sum(2).argmin(1); C = np.stack([u[g == i].mean(0) if (g == i).any() else C[i] for i in range(96)])
    ix = np.stack(np.unravel_index(np.arange(len(u)), n), 1); lo = ix * d + np.array([-LEN / 2, -HW, -TH / 2]); hi = lo + d
    for i in range(96):
        q = np.flatnonzero(g == i)
        if len(q): nagare(hako(f'yu{i}', [(tuple(lo[j]), tuple(hi[j])) for j in q]), 'GEOMETRY', C[i])
    bpy.context.view_layer.update()
    for f in range(1, FRAMES + 1):
        X, V = yomu(f)
        if f == 3 and float(V.std()) < .05: sys.exit('はじめの速さが湯に入っていない（velocity_coord が効いていない）')
        if f >= 2 and (f - 2) % STEP == 0 and (f - 2) // STEP < NK: hozon(W, seed, (f - 2) // STEP, X, V, LEN * 2 * HW * TH / max(len(X), 1))   # 2コマ目を0秒とみなす

def ko_waku(kind, h, nf, W):
    bpy, sc, hako, nagare, yomu = junbi(kind, 0, W, h, (WS, WS, WD + WT), (WT - WD) / 2, nf, WF, 9.8); e = WS / 2; r = np.random.default_rng(3)
    nagare(hako('ike', [((-e - .1, -e - .1, -WD - .1), (e + .1, e + .1, 0))]), 'GEOMETRY'); t = 2.2 * h
    nagare(hako('nuki', [((-e, -e, .005), (-e + t, e, .2)), ((e - t, -e, .005), (e, e, .2)), ((-e, -e, .005), (e, -e + t, .2)), ((-e, e - t, .005), (e, e, .2))]), 'OUTFLOW')   # 増えた湯は縁の水面から抜く
    for i, (x, y, w, v0) in enumerate([(0, 0, .11, 1.9), (.13, .09, .08, 1.6), (-.10, .14, .07, 1.5)]):   # 底の噴き出し（位置・太さ・速さは推定。水面で10cm前後の盛り上がりになる強さをねらう）
        o = bpy.data.objects.new(f'waki{i}', None); sc.collection.objects.link(o); o.location = (x, y, -WD + h); bpy.context.view_layer.objects.active = o; bpy.ops.object.forcefield_toggle(); q = o.field; ph = r.uniform(0, 6.3, 3)      # 湯で満ちた所への INFLOW は湯の量が増えず、底で勢いが消えて水面が動かなかった。円柱の中の湯を上へ押す力に替えた
        q.type = 'WIND'; q.falloff_type = 'TUBE'; q.z_direction = 'POSITIVE'; q.falloff_power = 0; q.use_max_distance = True; q.distance_max = WD - .10; q.radial_falloff = 0; q.use_radial_max = True; q.radial_max = w * .6; q.flow = 0; q.noise = 0
        for f in range(1, nf + 1, 2): k = .62 + .30 * math.sin(f * .33 + ph[0]) + .25 * math.sin(f * .71 + ph[1]) + .12 * r.standard_normal(); q.strength = float(OSU * v0 ** 2 * max(k, .05)); q.keyframe_insert('strength', frame=f)
    bpy.context.view_layer.update()
    for f in range(1, nf + 1): X, V = yomu(f); np.savez_compressed(os.path.join(W, f'w{f:04d}.npz'), M=syukei_w(X, V, h).astype('f2'))

def hozon(W, seed, k, X, V, vol): np.savez_compressed(os.path.join(W, f'r{seed}_{k}.npz'), M=syukei(X, V, vol).astype('f2'))

def syukei(X, V, vol):                                                # 粒 → 高さ・厚み・泡・動き（行＝流れの長さ、列＝幅）
    from scipy.ndimage import gaussian_filter as gf
    R = NL + OV; i = np.floor(X[:, 0] / DX + R / 2).astype(int); j = np.floor(X[:, 1] / DX + NW / 2).astype(int); o = (i >= 0) & (i < R) & (j >= 0) & (j < NW); q = i[o] * NW + j[o]; X, V = X[o], V[o]
    B = lambda w=None: np.bincount(q, w, R * NW).reshape(R, NW).astype('f8'); c = B(); T = gf(c, .85) * vol / DX**2; b = 130.; z = X[:, 2].astype('f8')
    cs = gf(c, .85) + 1e-4; up = np.log(gf(B(np.exp(b * z)), .85) / cs + 1e-9) / b; dn = -np.log(gf(B(np.exp(-b * z)), .85) / cs + 1e-9) / b
    w = np.clip(T / .008, 0, 1); f = lambda a, s: gf(a * w, s) / (gf(w, s) + 1e-3); H = up * w + f(up, 4) * (1 - w)                                   # 湯の無い所は、近くの高さでなめらかに埋める
    gap = np.clip(1 - T / (np.maximum(up - dn, 0) + .03), 0, 1); ara = np.abs(H - gf(H, 3)) / .012; A = np.clip(.75 * gap + .30 * ara, 0, 1)         # 泡：すき間が多い所と、面が荒れた所
    cw = gf(c, 2.) + 1e-3; m = [gf(B(V[:, a].astype('f8')), 2.) / cw for a in (1, 0)]; return np.stack([H, T, gf(A, .6), *m], -1)

def syukei_w(X, V, h):                                                # 粒 → 水面の高さ・水面近くの動き（横2つと上向き）。マスの細かさのまま
    n = round(WS / h); m = round((WD + WT) / h); i, j = (np.clip(((X[:, a] / WS + .5) * n).astype(int), 0, n - 1) for a in (0, 1)); k = np.clip(((X[:, 2] + WD) / h).astype(int), 0, m - 1)
    c = np.bincount((i * n + j) * m + k, minlength=n * n * m).reshape(n, n, m); fill = np.minimum(c / 8, 1); cum = np.cumsum(fill[:, :, ::-1], 2)[:, :, ::-1]; ok = cum >= .8; top = np.where(ok.any(2), m - 1 - np.argmax(ok[:, :, ::-1], 2), 0)
    H = -WD + (top + np.clip(np.take_along_axis(cum, top[..., None], 2)[..., 0], 0, 1.4)) * h; s = X[:, 2] > H[i, j] - 3 * h; g = i[s] * n + j[s]; w = np.bincount(g, None, n * n) + 1e-3
    return np.stack([H, *((np.bincount(g, V[s, a], n * n) / w).reshape(n, n) for a in range(3))], -1)

def keisan(kind, W):
    os.makedirs(W, exist_ok=True); mikomi(); w = kind[0] == 'w'
    for s in range(1 if w else SETTEI[kind][1]):
        if not w and all(os.path.exists(os.path.join(W, f'r{s}_{k}.npz')) for k in range(NK)): print(s, '本目は済み'); continue
        t = time.time(); r = subprocess.run([sys.executable, os.path.abspath(__file__), '_ko', kind, str(s), W]).returncode; shutil.rmtree(os.path.join(W, f'kari_{kind}{s}'), ignore_errors=True)
        print(s, '本目', 'できた' if not r else f'失敗（コード {r}）', f'{time.time()-t:.0f}秒', flush=True)
        if r: return r
    return 0

# ---------- まとめ ----------
def matome(W, out):
    from PIL import Image; from scipy.ndimage import gaussian_filter as gf
    n = 0
    while all(os.path.exists(os.path.join(W, f'r{n}_{k}.npz')) for k in range(NK)): n += 1
    if not n: print('計算の結果が無い'); return 1
    os.makedirs(out, exist_ok=True); M = [np.stack([np.load(os.path.join(W, f'r{s}_{k}.npz'))['M'].astype('f4') for k in range(NK)]) for s in range(n)]
    r = np.random.default_rng(7); L = []                              # つなぎ目：まっすぐ混ぜず、でこぼこの境目で切り替える。最後の本は最初の本へつながる
    for s in range(n):
        a, b = M[s][:, :NL].copy(), M[s - 1][:, NL:]; ns = gf(r.standard_normal((OV, NW)), 3); ns /= ns.std(); x = (np.arange(OV) + .5)[:, None] / OV; k = np.clip((x - .5 + .13 * ns * np.minimum(1, 6 * np.minimum(x, 1 - x))) * 7 + .5, 0, 1)
        k = np.where(x < .06, 0, np.where(x > .94, 1, k))[None, ..., None]; a[:, :OV] = b * (1 - k) + a[:, :OV] * k; L.append(a)
    L = np.concatenate(L, 1); H = L.shape[1]; e = (np.arange(NW) + .5) / NW; win = np.clip(np.minimum(e, 1 - e) / .04, 0, 1)[None, None]
    at = np.clip(np.stack([.5 + L[..., 0] / HY / 2, (1 - np.exp(-np.maximum(L[..., 1], 0) / KT)) * win, L[..., 2]], -1), 0, 1); mv = np.clip(.5 + L[..., 3:5] * STEP / FPS / KMV / 2, 0, 1)
    tate = lambda a: np.concatenate(list(a), 1)                       # 5段を横に並べる
    A = np.uint8(tate(at) * 255 + .5); m = tate(mv); m = np.uint8(np.dstack([m, np.full(m.shape[:2], .5)]) * 255 + .5)
    Image.fromarray(A).save(out + '/ochi.webp', quality=86, method=6); Image.fromarray(m).resize((NK * NW // 4, H // 4), Image.BOX).save(out + '/ochi_mv.webp', quality=90, method=6)
    json.dump(dict(nk=NK, dt=STEP / FPS, w=NW * DX, len=H * DX, hy=HY, kmv=KMV, v0=V0), open(out + '/ochi.json', 'w'))
    d = np.abs(np.diff(at[-1, :, 20:-20, 1], axis=0)).mean(1); tn = np.abs(at[-1, 0, 20:-20, 1] - at[-1, -1, 20:-20, 1]).mean(); c = NW // 2; iw = slice(c - 50, c + 50)
    print(f'{n}本、絵 {A.shape[1]}×{A.shape[0]}、流れの長さ {H*DX:.1f}m（{H*DX/V0:.1f}秒でひと回り）、くり返しの端の段差÷ふだんの段差 {tn/d.mean():.2f}（1に近いほど目立たない）')
    for k in range(NK): print(f'  {k*STEP/FPS:.2f}秒：穴（厚み8mm未満）{(L[k,:,iw,1]<.008).mean()*100:.0f}%、面のでこぼこ ±{L[k,:,iw,0].std()*100:.1f}cm、泡 {L[k,:,iw,2].mean():.2f}、広がった幅 {((L[k,...,1]>.004).mean(0)>.3).sum()*DX:.2f}m')
    ookisa(out, 'ochi'); return 0

def ookisa(out, n): b = {os.path.basename(f): os.path.getsize(f) // 1024 for f in sorted(glob.glob(f'{out}/{n}*'))}; print('大きさ KB', b, '合計', sum(b.values()))

def wmatome(W, out):
    from PIL import Image; from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, zoom
    fs = sorted(glob.glob(W + '/w[0-9]*.npz')); need = WWARM + WFR + WOV
    if len(fs) < need: print(f'コマが足りない：{len(fs)}/{need}'); return 1
    os.makedirs(out, exist_ok=True); K = np.stack([np.load(f)['M'].astype('f4') for f in fs[:need]]); n = K.shape[1]; up = lambda a: zoom(a, WP / n, order=1, grid_mode=True, mode='nearest'); g = np.stack(np.meshgrid(np.arange(WP), np.arange(WP), indexing='ij')); F = np.zeros((WP, WP)); T = []; rr = np.hypot(*((g + .5) / WP * 2 - 1)); kabe = np.clip((.85 - rr) / .15, 0, 1)      # kabe＝水槽の壁ぎわの荒れを、泡に数えないための重み
    for M in K:                                                       # 泡：湧く勢いと面の荒れから生まれ、水面の流れに乗って外へ動き、約0.8秒で消える
        H, u, v, w = (gf(up(M[..., a]), 1.) for a in range(4)); s = np.clip((w - .22) / .7, 0, 1) + np.clip((np.abs(H - gf(H, 3)) - .004) / .012, 0, 1); s = s * kabe; p = g - np.stack([u, v]) * WP / WS / WF; F = np.clip(mc(F, p, order=1, mode='constant') * .93 + s * .10, 0, 1.2); T.append(np.stack([H, F, np.clip(w / 1.2, 0, 1)], -1))
    T = np.stack(T)[WWARM:]; T[..., 0] -= np.median(T[:, (rr > .55) & (rr < .75), 0]); L = T[:WFR].copy()
    for i in range(WOV): t = i / WOV; t = t * t * (3 - 2 * t); L[i] = T[WFR + i] * (1 - t) + T[i] * t
    e = (np.arange(WP) + .5) / WP * 2 - 1; r = np.hypot(e[:, None], e[None]); win = np.clip((1 - r) / .35, 0, 1); win = win * win * (3 - 2 * win); L *= win[None, ..., None]; at = np.zeros((WN * WP, WN * WP, 3))   # 丸い窓。縁では高さも泡も0
    for i in range(WFR): a, b = divmod(i, WN); at[a * WP:(a + 1) * WP, b * WP:(b + 1) * WP] = np.stack([(L[i, ..., 0] - WH[0]) / (WH[1] - WH[0]), L[i, ..., 1], L[i, ..., 2]], -1).transpose(1, 0, 2)
    Image.fromarray(np.uint8(np.clip(at, 0, 1) * 255 + .5)).save(out + '/waku.webp', quality=88, method=6); json.dump(dict(n=WN, fr=WFR, fps=WF, size=WS, hy=WH), open(out + '/waku.json', 'w')); h = L[..., 0]
    print(f'盛り上がり：最大 {h.max()*100:.0f}cm、いちばん高い所の平均 {h.max((1,2)).mean()*100:.0f}cm、へこみ {h.min()*100:.0f}cm、泡のある広さ {(L[...,1]>.3).mean()*WS*WS:.2f}平方m、継ぎ目の動き÷ふだんの動き {np.abs(h[0]-h[-1]).mean()/np.abs(np.diff(h,axis=0)).mean():.2f}'); ookisa(out, 'waku'); return 0

# ---------- 見本（画面ではない。色の式は ochiru.js と同じ考え） ----------
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def iro(R, G, B, age, dxy):
    gy, gx = np.gradient(R * 2 * HY); N = np.stack([-gx / dxy * .55, -gy / dxy * .55, np.ones_like(gx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); L = np.array([-.35, -.62, .70]); hi = np.clip(N @ (L / np.linalg.norm(L)), 0, 1)
    w = sm(.0, .06, age + (R - .5) * .22 + (B - .4) * .03); ku = sm(-.045, .02, (R - .5) * 2 * HY)
    siro = (np.array([.50, .60, .72]) * (.62 + .38 * N[..., 2:]) + np.array([.34, .31, .25]) * hi[..., None]) * (.62 + .38 * ku[..., None]) * (.90 + .16 * B[..., None]); mid = np.array([.40, .56, .53]) * (.8 + .3 * hi[..., None])
    return mid * (1 - w[..., None]) + siro * w[..., None], sm(.16, .52, G)

def mihon(d, png):
    from PIL import Image; from scipy.ndimage import map_coordinates as mc
    if os.path.exists(d + '/ochi.json'):                              # 落ちる道のりに沿って開いた絵（左から、時刻を変えた3枚）
        J = json.load(open(d + '/ochi.json')); at = np.asarray(Image.open(d + '/ochi.webp').convert('RGB'), 'f4') / 255; mv = np.asarray(Image.open(d + '/ochi_mv.webp').convert('RGB').resize((at.shape[1], at.shape[0]), 2), 'f4') / 255; K, W, H = J['nk'], at.shape[1] // J['nk'], at.shape[0]
        s = .004; a = np.linspace(0, (K - 1) * J['dt'], 4000); v = np.hypot(4.63, -2.64 - 9.8 * a); l = np.concatenate([[0], np.cumsum(v[1:] * np.diff(a))]); yl = np.arange(0, l[-1], s); ag = np.interp(yl, l, a); x = (np.arange(round(J['w'] / s)) + .5) * s / J['w'] * W; out = []
        X = np.repeat(x[None], len(yl), 0); age = np.repeat(ag[:, None], len(x), 1); yomi = lambda I, k, y, xx, n: np.stack([mc(I[:, k * W:(k + 1) * W, c], [y % H, np.clip(xx, 0, W - 1)], order=1, mode='grid-wrap') for c in range(n)], -1)
        for t in (0., .7, 1.3):
            y = (age - t) * J['v0'] / J['len'] * H; f = np.clip(ag / J['dt'], 0, K - 1.001); k = f.astype(int); C = np.zeros(age.shape + (3,))
            for q in range(K - 1):
                r = np.flatnonzero(k == q); u = (f - k)[r][:, None]; m0, m1 = ((yomi(mv, q + z, y[r], X[r], 2) - .502) * 2 * J['kmv'] / DX for z in (0, 1))
                C[r] = yomi(at, q, y[r] - m0[..., 1] * u, X[r] - m0[..., 0] * u, 3) * (1 - u[..., None]) + yomi(at, q + 1, y[r] + m1[..., 1] * (1 - u), X[r] + m1[..., 0] * (1 - u), 3) * u[..., None]
            c, al = iro(C[..., 0], C[..., 1], C[..., 2], age, s); out += [c * al[..., None] + np.array([.20, .24, .25]) * (1 - al[..., None]), np.full((len(yl), 12, 3), .1)]
        Image.fromarray(np.uint8(np.clip(np.concatenate(out, 1), 0, 1) * 255)).save(png); print(png)
    if os.path.exists(d + '/waku.json'):                              # 柵の外（目の高さ1.5m＋柵の下の段差0.5m、7m先）から見た湧き口。上=高さなし、下=高さと泡あり
        J = json.load(open(d + '/waku.json')); at = np.asarray(Image.open(d + '/waku.webp').convert('RGB'), 'f4') / 255; n = J['n']; P = at.shape[0] // n; eye = np.array([0, 2.0, 7.]); w, h = 900, 260; out = []
        px, py = np.meshgrid((np.arange(w) + .5 - w / 2) / 700, (h / 2 - np.arange(h) - .5) / 700); pi = math.atan2(2, 7); D = np.stack([px, py * math.cos(pi) - math.sin(pi), -py * math.sin(pi) - math.cos(pi)], -1)
        def T(x, z, ch):
            r = np.zeros_like(x)
            for cx, cz, i, k in ((-2.1, .1, 5, .8), (0, 0, 20, 1.), (2.2, -.4, 41, .6)):
                a, b = divmod(i, n); u, v = (x - cx) / J['size'] + .5, (z - cz) / J['size'] + .5; o = (u > 0) & (u < 1) & (v > 0) & (v < 1); q = mc(at[a * P:(a + 1) * P, b * P:(b + 1) * P, ch], [np.clip(v, 0, 1) * P - .5, np.clip(u, 0, 1) * P - .5], order=1, mode='nearest'); r += o * k * (q * (J['hy'][1] - J['hy'][0]) + J['hy'][0] if ch == 0 else q)
            return r
        for on in (0, 1):
            y = 0
            for _ in range(14): t = (y - eye[1]) / D[..., 1]; x, z = eye[0] + D[..., 0] * t, eye[2] + D[..., 2] * t; y = y * .5 + .5 * T(x, z, 0) * on
            e = .02; N = np.stack([-(T(x + e, z, 0) - T(x - e, z, 0)) / 2 / e, np.ones_like(x), -(T(x, z + e, 0) - T(x, z - e, 0)) / 2 / e], -1) * ((1, 1, 1) if on else (.34, 1, .34)); N /= np.linalg.norm(N, axis=-1, keepdims=True); V = -D / np.linalg.norm(D, axis=-1, keepdims=True); c = np.clip((N * V).sum(-1), 0, 1); F = .02 + .98 * (1 - c)**5; R = 2 * c[..., None] * N - V
            s = sm(.05, .75, R[..., 1])[..., None]; sky = np.array([.62, .66, .66]) * (1 - s) + np.array([.42, .60, .86]) * s; s = sm(.10, .22, R[..., 1])[..., None]; sky = np.array([.16, .17, .16]) * (1 - s) + sky * s; col = np.array([.50, .68, .56]) * (.75 + .35 * np.clip(N @ np.array([-.155, .454, -.878]), 0, 1))[..., None]; f = sm(.25, .8, T(x, z, 1))[..., None] * (.9 if on else .25)
            col = col * (1 - np.minimum(F * 1.75, .8))[..., None] + sky * np.minimum(F * 1.75, .8)[..., None]; out += [col * (1 - f) + np.array([.86, .90, .84]) * f, np.zeros((8, w, 3))]
        p = png[:-4] + '_waku.png'; Image.fromarray(np.uint8(np.clip(np.concatenate(out), 0, 1) * 255)).save(p); print(p)

def tameshi(W):                                                       # 偽の値：ochi は圧力を解かず粒を飛ばす。waku はこぶを足し合わせる
    from scipy.ndimage import map_coordinates as mc, gaussian_filter as gf
    os.makedirs(W, exist_ok=True); sp = .0065
    for s in range(4):
        U, n, d = midare(s); r = np.random.default_rng(s); g = [np.arange(-a / 2, a / 2, sp, 'f4') for a in (LEN, 2 * HW, TH)]; X = np.stack(np.meshgrid(*g, indexing='ij'), -1).reshape(-1, 3); X += r.uniform(-.5, .5, X.shape).astype('f4') * sp; q = [(X[:, a] + (LEN / 2, HW, TH / 2)[a]) / d[a] - .5 for a in range(3)]
        V = np.stack([mc(U[..., c].astype('f4'), q, order=1, mode='nearest') for c in range(3)], -1).astype('f4')
        for k in range(NK): hozon(W, s, k, X + V * k * STEP / FPS, V, LEN * 2 * HW * TH / len(X))
        print(s, len(X), flush=True)
    r = np.random.default_rng(4); n = 100; e = (np.arange(n) + .5) / n * WS - WS / 2; x, y = np.meshgrid(e, e, indexing='ij'); ro = np.hypot(x, y) + 1e-3; T = WWARM + WFR + WOV; a = gf(r.standard_normal((T, n, n)), (2, 2.5, 2.5)); a /= a.std(); b = gf(r.standard_normal((T, 3)), (2.5, 0)); b /= b.std()
    for f in range(T): H = sum((.06 + .035 * b[f, i]) * np.exp(-((x - p)**2 + (y - q)**2) / .022) for i, (p, q) in enumerate(((0, 0), (.13, .09), (-.10, .14)))) + .012 * np.sin(ro * 22 - f * .45) * np.exp(-ro * 2.2) + .008 * a[f] * np.exp(-ro * 2); w = np.clip(H * 9, 0, 1.5); u = .55 * np.exp(-((ro - .3) / .3)**2); np.savez_compressed(f'{W}/w{f+1:04d}.npz', M=np.stack([H, u * x / ro, u * y / ro, w], -1).astype('f2'))

if __name__ == '__main__':
    c = sys.argv[1] if len(sys.argv) > 1 else ''; q = sys.argv[2:]
    if c == 'mikomi': mikomi()
    elif c == 'keisan': sys.exit(keisan(q[0], os.path.abspath(q[1])))
    elif c == '_ko': ko(q[0], int(q[1]), q[2]); sys.stdout.flush(); os._exit(0)      # PyPI の Linux 版は、終わるときの後片づけで落ちるので、結果を書いたらすぐ終える
    elif c == 'matome': sys.exit(matome(*q))
    elif c == 'wmatome': sys.exit(wmatome(*q))
    elif c == 'mihon': mihon(*q)
    elif c == 'tameshi': tameshi(q[0])
    else: print(__doc__)
