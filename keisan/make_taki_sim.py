"""滝つぼ（急な樋の湯が水面に当たる所）の流体計算 → 画面で流す 64 コマの画像と、しぶきの粒の表を作る。
使い方（Linux 用。bpy 4.5.18・numpy・scipy・pillow を入れた Python 3.11 で、リポジトリの一番上から動かす。Blender の部品 bpy は中で別に起動する。途中のファイルは環境変数 TAKI_TMP の場所、無ければ keisan/v23）
  python keisan/make_taki_sim.py mikomi [細かさ]            … メモリ・容量・時間の見込みだけを出す（Blender は動かない）
  python keisan/make_taki_sim.py keisan 細かさ [コマ数]     … 計算（Blender）。見張り付き。細かさ＝長い辺のマスの数。32=動作確認 64・96・128=本番の候補
  python keisan/make_taki_sim.py matome 細かさ [出力先]     … 計算の結果を画像と表にまとめる（Blender は動かない）
  python keisan/make_taki_sim.py tameshi 出力先             … 作り物の値で matome を試す（Blender は動かない）
出力：nami.webp（8×8コマ。R=水面の高さ G=泡の量 B=くぼみの陰）、nami_mv.webp（次のコマまでの動きの向き RG）、shibuki.bin（粒の表）、taki.json（目盛り）
座標：a=湯が飛ぶ向き b=横 y=高さ（水面が0）。原点は main.js の HIT（樋から飛んだ湯が水面に当たる点）。単位 m
途中の保存は「コマごとの集計（npz）」。計算の続きからは再開できない。止まった所までのコマが足りていれば matome はできる。"""
import sys, os, time, json, glob, shutil, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.environ.get('TAKI_TMP') or os.path.join(HERE, 'v23'); BPY = sys.executable; CPU = os.cpu_count() or 4
A0, A1, B0, B1, Y0, Y1 = -1.10, 2.10, -1.25, 1.25, -.80, 1.05         # 計算の範囲
FPS, WARM, FR, OV, N, P = 24, 60, 64, 14, 8, 128                      # 慣らし60コマ、使う64コマ、前後を重ねる14コマ、画像は8×8、1コマ128画素
VA, VY, G, HW = 4.63, -5.87, 9.8, .42                                 # 当たるときの速さ（main.js の CH・jv から計算）、樋の幅の半分
MEM = os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES') / 2**30
MIN_START, MIN_RUN, MAX_TMP, MIN_DISK, MAX_T = MEM * .4, MEM * .2, 4000, 10, 5400   # 空きメモリ GB（始める／続ける＝8割を使ったら止める）、一時ファイル MB、ディスクの空き GB、1回の上限の秒
VS = 2.5 * (A1 - A0)                                                  # Blender が返す粒の速さは「m/秒 ÷（長い辺×2.5）」。塊を飛ばして実測で確かめた（長い辺3.2mで8倍、1.6mで4倍。細かさとfpsには依らない）
HY = (-.25, .55); KMV = .10; FUKU = .20; KOSA = .16                                          # 高さの目盛り、動きの目盛り（1コマで動く量。1コマの絵の幅が1）
kobe = lambda res: os.path.join(V, f'koma{res}'); kari = lambda res: os.path.join(V, f'kari{res}')

def nokori():                                                         # 空きメモリ(GB)、同じ値、ディスクの空き(GB)
    m = {l.split(':')[0]: int(l.split()[1]) / 2**20 for l in open('/proc/meminfo')}; return m['MemAvailable'], m['MemAvailable'], shutil.disk_usage(V).free / 2**30
def ookisa(d): return sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(d) for f in fs if os.path.exists(os.path.join(r, f))) / 1e6 if os.path.isdir(d) else 0

def mikomi(res, frames=WARM + FR + OV):                                # 1マス・1粒あたりのバイト数は、Blender 4.5 の liquid_script.h の表の数から積み上げた推定。細かさ32の実測で直す
    h = (A1 - A0) / res; n = round((A1 - A0) / h) * round((B1 - B0) / h) * round((Y1 - Y0) / h); wet = -Y0 / (Y1 - Y0) + .06; tubu = n * wet * 8
    masu = 52 + 170 + 80 + 56 + 20                                    # 液体の表52、共通の速さ・障害物・出入り170、圧力を解く途中の表80、しぶきと泡の表56、出入り口の表20
    mem = (n * masu + tubu * (72 + 300)) * 1.5 / 1e6 + 40             # 粒1つ：計算側72、Blenderが画面用に持つ写し300。1.5倍の余裕、しぶきと泡の粒に40MB
    disk = n * (30 + wet * 8 * 28) * .5 / 1e6; sub = min(4, max(1, math.ceil(math.hypot(VA, VY) / FPS / h / 2))); t = n / 1e5 * .8 * sub * frames / 60
    print(f'細かさ{res}: 1マス {h*100:.1f}cm、{n/1000:.0f}千マス・湯の粒 約{tubu/1000:.0f}千、計算のメモリ 約{mem:.0f}MB（ほかに Blender 本体 400〜600MB）、始めるのに要る空きメモリ {max(MIN_START, MIN_RUN + (mem + 500) / 1024):.2f}GB、一時ファイル 1コマ約{disk:.1f}MB×4コマ=約{disk*4:.0f}MB（消せなければ全部で約{disk*frames:.0f}MB）、{frames}コマで約{t:.0f}分（どれも見込み）'); return mem, disk, t

def keisan(res, frames):                                              # 見張り役。Blender を子として起動し、上限を超えたら自分の子だけを止める
    import subprocess
    os.makedirs(kobe(res), exist_ok=True); mem, _, t = mikomi(res, frames); c, p, d = nokori(); need = MIN_RUN + (mem + 500) / 1024
    print(f'今：空きメモリ {c:.2f}GB、ディスクの空き {d:.2f}GB。始めるのに要る空きメモリ {max(MIN_START, need):.2f}GB')
    if c < max(MIN_START, need) or d < MIN_DISK + .5: print('始めない：残りが足りない'); return 2
    for f in glob.glob(kobe(res) + '/k*.npz'): os.remove(f)            # この道具が前に書いた集計だけを消す
    log = open(os.path.join(V, f'log{res}.txt'), 'w', encoding='utf8'); env = dict(os.environ, PYTHONIOENCODING='utf8', OMP_NUM_THREADS=str(CPU))
    q = subprocess.Popen([BPY, os.path.abspath(__file__), '_ko', str(res), str(frames)], stdout=log, stderr=subprocess.STDOUT, env=env)
    t0 = time.time(); lo = c0 = c; why = ''; big = 0; mada = 0; last = 0
    try:
        while q.poll() is None:
            time.sleep(.5); c, p, d = nokori(); lo = min(lo, c); k = int(time.time() - t0)
            if k != last and k % 3 == 0: big = max(big, ookisa(kari(res)))
            last = k; k2 = len(glob.glob(kobe(res) + '/k*.npz'))
            if k2 != mada: mada = k2; t1 = time.time()
            why = f'空きメモリ {c:.2f}GB' if c < MIN_RUN else f'一時ファイル {big:.0f}MB' if big > MAX_TMP else f'ディスクの空き {d:.2f}GB' if d < MIN_DISK else '時間切れ（90分）' if time.time() - t0 > MAX_T else '10分間進まない' if time.time() - (t1 if mada else t0) > 600 else ''
            if why: break
    finally:
        if q.poll() is None: q.kill(); q.wait()
        log.close(); shutil.rmtree(kari(res), ignore_errors=True)      # 一時ファイル（この計算が作った物だけ）を片づける
    s = time.time() - t0; print(('止めた：' + why) if why else f'終了（コード {q.returncode}）', f'{mada}/{frames}コマ、{s:.0f}秒、1コマ {s/max(mada,1):.1f}秒、空きメモリの最少 {lo:.2f}GB（使った量の最大 {c0-lo:.2f}GB）、一時ファイルの最大 {big:.0f}MB'); return 1 if why else q.returncode

def manta_naosu():                                                    # PyPI の Linux 版 bpy では、流体の部品 manta のクラスが親の機能を受け継がないまま用意される（'LevelsetGrid' object has no attribute 'setConst' で落ちる）。import bpy の前に、部品の中の「親の登録」を先に呼んで補う。nm（binutils）が要る
    import ctypes, importlib.util, subprocess
    so = os.path.join(os.path.dirname(importlib.util.find_spec('bpy').origin), '__init__.so'); sym = {}
    for l in subprocess.run(['nm', so], capture_output=True, text=True, check=True).stdout.splitlines():
        q = l.split()
        if len(q) == 3: sym[q[2]] = int(q[0], 16)
    lib = ctypes.CDLL(so); base = ctypes.cast(lib.PyInit_manta_main, ctypes.c_void_p).value - sym['PyInit_manta_main']; c = '_ZN2Pb15WrapperRegistry'
    inst = ctypes.PYFUNCTYPE(ctypes.c_void_p)(base + sym[c + '8instanceEv'])(); ctypes.PYFUNCTYPE(None, ctypes.c_void_p)(base + sym[c + '19registerBaseclassesEv'])(inst)
def kagi(o):                                                          # キーの線。4.x は action.fcurves、5.x は層の中
    a = o.animation_data.action
    return a.fcurves if hasattr(a, 'fcurves') else [f for l in a.layers for t in l.strips for g in t.channelbags for f in g.fcurves]

def ko(res, frames):                                                  # Blender の中で動く側
    manta_naosu(); import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; print('流体計算の部品', bpy.app.build_options.fluid, bpy.app.version_string, flush=True)
    sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = frames; sc.gravity = (0, 0, -G); sc.render.threads_mode = 'FIXED'; sc.render.threads = CPU; h = (A1 - A0) / res; rng = np.random.default_rng(5)
    def hako(n, lo, hi):
        x, y, z = zip(lo, hi); v = [(a, b, c) for c in z for b in y for a in x]; me = bpy.data.meshes.new(n); me.from_pydata(v, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    def nagare(o, beh, v=None):
        m = o.modifiers.new('f', 'FLUID'); m.fluid_type = 'FLOW'; s = m.flow_settings; s.flow_type = 'LIQUID'; s.flow_behavior = beh; s.surface_distance = 0
        if v: s.use_initial_velocity = True; s.velocity_coord = v
        return s
    dom = hako('dom', (A0, B0, Y0), (A1, B1, Y1)); m = dom.modifiers.new('f', 'FLUID'); m.fluid_type = 'DOMAIN'; D = m.domain_settings; D.domain_type = 'LIQUID'; D.resolution_max = res
    D.cache_directory = kari(res); D.cache_type = 'REPLAY'; D.cache_frame_start = 1; D.cache_frame_end = frames; D.use_mesh = False; D.use_adaptive_domain = False
    for k, v in dict(cache_data_format='OPENVDB', openvdb_cache_compress_type='BLOSC', openvdb_data_depth='16').items():
        try: setattr(D, k, v)
        except TypeError as e: print('設定できない', k, e)
    for k in ('use_flip_particles', 'use_spray_particles', 'use_foam_particles', 'use_bubble_particles'):
        if not getattr(D, k): setattr(D, k, True)                     # 入っている物にもう一度 True を入れると、逆に切れる（湯の粒が消える）
    D.use_adaptive_timesteps = True; D.cfl_condition = 2; D.timesteps_min = 1; D.timesteps_max = max(4, math.ceil(res / 16)); D.flip_ratio = .97; D.particle_number = 2; D.particle_radius = 1.0; D.particle_band_width = 3
    D.sndparticle_combined_export = 'OFF'; D.sndparticle_life_min = 8; D.sndparticle_life_max = 20; sm = min(1, (64 / res)**3); D.sndparticle_sampling_wavecrest = max(2, round(60 * sm)); D.sndparticle_sampling_trappedair = max(1, round(30 * sm));   # 細かいほどマスが多いので、泡の粒の総数が64と同じくらいになるように減らす
    D.sndparticle_bubble_buoyancy = 2; D.sndparticle_boundary = 'DELETE'
    nagare(hako('ike', (A0 - .2, B0 - .2, Y0 - .2), (A1 + .2, B1 + .2, 0)), 'GEOMETRY')
    for i, (lo, hi) in enumerate([((A1 - 2.2 * h, B0, .02), (A1 + .1, B1, .5)), ((A0, B0, .02), (A1, B0 + 2.2 * h, .5)), ((A0, B1 - 2.2 * h, .02), (A1, B1, .5))]): nagare(hako(f'nuki{i}', lo, hi), 'OUTFLOW')   # 増えた湯は縁の水面から抜く
    ys = Y1 - .22; vy = -math.sqrt(VY * VY - 2 * G * ys); a0 = -VA * (-VY + vy) / G; n = 6; w = 2 * HW / n; th = max(.05, 2 * h)          # 湯が入る所：飛ぶ道すじを逆にたどった高さ ys の点
    for i in range(n):                                            # 樋の幅を6つに分け、ばらばらに出したり止めたりする（本物の湯は薄いが、粗いマスでは薄い膜を作れないため、量を減らす代わりに塊で落とす）
        b = -HW + (i % n) * w; o = hako(f'yu{i}', (a0 - th / 2 + (i // n) * th * .8, b, ys - th / 2), (a0 + th / 2 + (i // n) * th * .8, b + max(w, 1.6 * h), ys + th / 2)); s = nagare(o, 'INFLOW', (VA, rng.uniform(-.25, .25), vy)); on = True
        for f in range(1, frames + 1):
            v = rng.random() < (.62 if on else .28)
            if f == 1 or v != on: on = v; s.use_inflow = on; s.keyframe_insert('use_inflow', frame=f)
        for fc in kagi(o):
            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
    bpy.context.view_layer.update(); t0 = time.time(); HA, HB = (A1 - A0) / P, (B1 - B0) / P; nb = [math.ceil((A1 - A0) / h), math.ceil((B1 - B0) / h), math.ceil((Y1 - Y0) / h)]
    for f in range(1, frames + 1):
        sc.frame_set(f); e = dom.evaluated_get(bpy.context.evaluated_depsgraph_get()); S = {}
        for ps in e.particle_systems:
            k = ps.settings.type; c = len(ps.particles); x = np.empty(c * 3, 'f4'); v = np.empty(c * 3, 'f4'); al = np.ones(c, bool)
            if c:
                ps.particles.foreach_get('location', x); ps.particles.foreach_get('velocity', v); st = np.array([q.alive_state == 'ALIVE' for q in ps.particles]) if k != 'FLIP' and c < 60000 else al
                al = st if st.any() else al
            S[k] = (x.reshape(-1, 3)[al], v.reshape(-1, 3)[al] * VS)
        z3 = (np.zeros((0, 3), 'f4'),) * 2; X, W = S.get('FLIP', z3)
        if f in (1, 2, 5) or f % 10 == 0: print(f, {k: len(v[0]) for k, v in S.items()}, '範囲', X.min(0).round(2) if len(X) else '-', X.max(0).round(2) if len(X) else '-', '速さ最大', round(float(np.linalg.norm(W, axis=1).max()), 1) if len(W) else '-', f'{time.time()-t0:.0f}秒', flush=True)
        if f % 10 == 0 and len(X):
            j = (W[:, 2] < -2.5) & (X[:, 0] < .35); q = j & (X[:, 2] > .05) & (X[:, 2] < .30); o = X[:, 0] > 1.3; print(f'   落ちる湯 {j.sum()}粒、水面近くの速さ {np.linalg.norm(W[q], axis=1).mean() if q.any() else 0:.1f}m/秒、当たる所 a={X[q, 0].mean() if q.any() else 0:.2f}、先の水面 {np.percentile(X[o, 2], 95) if o.any() else 0:.2f}m', flush=True)
        if f > 3 and not len(X): print('湯の粒が読めない'); sys.exit(3)
        syukei(f, res, h, nb, S, z3)
        fs = sorted(glob.glob(kari(res) + '/**/*_[0-9][0-9][0-9][0-9].*', recursive=True))                                   # 4コマより前の一時ファイルを消す
        for q in fs:
            if int(os.path.basename(q).rsplit('.', 1)[0][-4:]) < f - 3:
                try: os.remove(q)
                except OSError: pass

def to_i(x, lo, hi, n): return np.clip(((x - lo) / (hi - lo) * n).astype(int), 0, n - 1)
def syukei(f, res, h, nb, S, z3):                                     # 1コマ分の粒 → 高さ・泡・動き・しぶきの候補（小さい表）
    X, W = S.get('FLIP', z3); jet = (X[:, 2] > .06) & (W[:, 2] < -2.5) & (X[:, 0] < .35); X, W = X[~jet], W[~jet]           # 落ちてくる湯そのものは水面に数えない
    i, j, k = to_i(X[:, 0], A0, A1, nb[0]), to_i(X[:, 1], B0, B1, nb[1]), to_i(X[:, 2], Y0, Y1, nb[2]); c = np.bincount((i * nb[1] + j) * nb[2] + k, minlength=nb[0] * nb[1] * nb[2]).reshape(nb)
    fill = np.minimum(c / 8, 1); cum = np.cumsum(fill[:, :, ::-1], 2)[:, :, ::-1]; ok = cum >= .8; top = np.where(ok.any(2), nb[2] - 1 - np.argmax(ok[:, :, ::-1], 2), 0); over = np.take_along_axis(cum, np.minimum(top + 1, nb[2] - 1)[..., None], 2)[..., 0]
    H = Y0 + (top + np.clip(over + np.take_along_axis(fill, top[..., None], 2)[..., 0], 0, 1.4)) * h                            # 上から数えて0.8マス分の湯がたまった高さ。細いしぶきでは盛り上がらない
    near = X[:, 2] > H[i, j] - 1.5 * h; w2 = np.stack([np.bincount(i[near] * nb[1] + j[near], W[near, q] if q < 2 else None, nb[0] * nb[1]).reshape(nb[:2]) for q in range(3)])                                          # 水面近くの横の動き
    foam = np.zeros((P, P)); air = np.zeros((P, P)); drops = []
    for key, g in (('FOAM', 1.), ('BUBBLE', .55), ('SPRAY', .5)):
        x, v = S.get(key, z3)
        if not len(x): continue
        s = (x[:, 2] > -.22) & (x[:, 2] < .7); foam += g * np.bincount(to_i(x[s, 0], A0, A1, P) * P + to_i(x[s, 1], B0, B1, P), np.exp(np.minimum(x[s, 2], 0) / .10), P * P).reshape(P, P)
        if key != 'SPRAY': air += np.bincount(to_i(x[:, 0], A0, A1, P) * P + to_i(x[:, 1], B0, B1, P), minlength=P * P).reshape(P, P)          # 水に混じった空気の量（湯をふくらませる分）
        if key == 'SPRAY':
            hh = H[to_i(x[:, 0], A0, A1, nb[0]), to_i(x[:, 1], B0, B1, nb[1])]; s = np.flatnonzero((x[:, 2] > hh + .05) & (np.abs(v).max(1) < 9)); s = s[np.random.default_rng(f).permutation(len(s))[:1500]]; drops = np.concatenate([x[s], v[s], hh[s, None]], 1)
    np.savez_compressed(os.path.join(kobe(res), f'k{f:04d}.npz'), H=H.astype('f2'), w=w2.astype('f4'), foam=foam.astype('f4'), air=air.astype('f4'), drops=np.asarray(drops, 'f4').reshape(-1, 7))

def naosu(q, na):                                                     # 泡の粒は計算の間ずっと増え続けるので、全体の増え方（直線）で割って、くり返しの初めと終わりの濃さをそろえる
    t = q.mean((1, 2)); x = np.arange(len(t)); g = np.maximum(np.polyval(np.polyfit(x, t, 1), x), t.mean() * .2); print(f'{na}の増え方：初め→終わりで {g[-1]/g[0]:.2f}倍（直線で割って直した）'); return q * (t.mean() / g)[:, None, None]
def matome(res, out, src=None):
    from scipy.ndimage import gaussian_filter as gf, zoom, median_filter; from PIL import Image
    fs = sorted(glob.glob((src or kobe(res)) + '/k*.npz')); 
    if len(fs) < WARM + FR + OV: print(f'コマが足りない：{len(fs)}/{WARM+FR+OV}'); return 1
    os.makedirs(out, exist_ok=True); K = [np.load(f) for f in fs[WARM:WARM + FR + OV]]; up = lambda q: zoom(q, (P / q.shape[0], P / q.shape[1]), order=1, grid_mode=True, mode='nearest')
    H = np.stack([gf(up(median_filter(k['H'].astype('f4'), 3)), 1.2) for k in K]); H -= np.median(H)
    if 'air' in K[0]: AR = naosu(np.stack([gf(k['air'], 3.) for k in K]), '空気'); AR = AR / (np.percentile(AR, 95) + 1e-6); dH = FUKU * (1 - np.exp(-1.6 * AR)); print(f'空気のふくらみ：平均 {dH.mean()*100:.0f}cm 最大 {dH.max()*100:.0f}cm（計算の水面のゆれ {H.std()*100:.0f}cm に足す）'); H = H + dH   # この計算は空気の体積を持たず、泡で湯がふくらまない。気泡の多い所を最大 FUKU だけ持ち上げて補う
    FO = np.stack([gf(k['foam'], 1.1) for k in K]); FO = FO * .75 + gf(FO, (1.5, 0, 0)) * .25   # 泡は少しだけ前後のコマをまたいで残す
    FO = naosu(FO, '泡'); s = np.percentile(FO, 97); FO = 1 - np.exp(-(FO / (s * KOSA + 1e-6))**.8); mv = []
    for k in K: w = np.stack([gf(q, 1.) for q in k['w']]); mv.append(np.stack([gf(up(w[0] / (w[2] + .3)), 2) / FPS / (A1 - A0), gf(up(w[1] / (w[2] + .3)), 2) / FPS / (B1 - B0)], -1))
    mv = np.stack(mv); F = np.concatenate([H[..., None], FO[..., None], mv], -1); L = F[:FR].copy()
    for i in range(OV): t = i / OV; t = t * t * (3 - 2 * t); L[i] = F[FR + i] * (1 - t) + F[i] * t                                # 最後と最初を重ねて継ぎ目を消す
    e = (np.arange(P) + .5) / P; sm = lambda x: np.clip(x, 0, 1)**2 * (3 - 2 * np.clip(x, 0, 1)); win = (sm(e / .30) * sm((1 - e) / .30))[:, None] * (sm(e / .20) * sm((1 - e) / .20))[None]   # 縁では高さも泡も0。まわりの水面へつながる
    Hw = L[..., 0] * win; Fw = L[..., 1] * win; sh = np.clip(.5 + (Hw - gf(Hw, (0, 5, 5))) * 5.0, 0, 1); at = np.zeros((N * P, N * P, 3)); am = np.zeros((N * P, N * P, 2))
    for i in range(FR): r, c = divmod(i, N); sl = np.s_[r * P:(r + 1) * P, c * P:(c + 1) * P]; at[sl] = np.stack([(Hw[i] - HY[0]) / (HY[1] - HY[0]), Fw[i], sh[i]], -1).transpose(1, 0, 2); am[sl] = (L[i, ..., 2:] * win[..., None]).transpose(1, 0, 2) / KMV * .5 + .5   # 画像の横=a 縦=b
    q = Image.fromarray(np.uint8(np.clip(at, 0, 1) * 255 + .5)); q.save(out + '/nami.webp', quality=88, method=6); back = np.asarray(Image.open(out + '/nami.webp').convert('RGB'), 'f4') / 255
    m = np.dstack([np.clip(am, 0, 1), np.full(am.shape[:2], .5)]); Image.fromarray(np.uint8(m * 255 + .5)).resize((512, 512), Image.BOX).save(out + '/nami_mv.webp', quality=92, method=6)
    D = []                                                            # しぶき：1つの粒の位置と速さから、飛び出した時刻と落ちる時刻を放物線で逆算する
    for i, k in enumerate(K[:FR]):
        d = k['drops']; y0 = d[:, 2] - d[:, 6]; v = d[:, 5]; r = np.sqrt(np.maximum(v * v + 2 * G * np.maximum(y0, 0), 0)); t1 = np.maximum((v - r) / G, -.45); t2 = (v + r) / G; ln = t2 - t1; o = (ln > .06) & (ln < 1.4) & (np.hypot(d[:, 0], d[:, 1]) < 2.6)
        D.append(np.stack([d[:, 0] + d[:, 3] * t1, d[:, 1] + d[:, 4] * t1, d[:, 6] + y0 + v * t1 - .5 * G * t1 * t1, d[:, 3], d[:, 4], v - G * t1, (i / FPS + t1) % (FR / FPS), ln], 1)[o])
    D = np.concatenate(D); rng = np.random.default_rng(2); M = min(1600, len(D)); sc = [3., 3., 3., 8., 8., 8., FR / FPS, 1.5]
    if M: w = 1 / D[:, 7]; D = D[rng.choice(len(D), M, replace=False, p=w / w.sum())]; D = D[rng.permutation(M)]                      # 長く飛ぶ粒ほど何度も数えられるので、その分を割り引いて選ぶ
    np.int16(np.clip(D / np.array(sc), -1, 1) * 32767).tofile(out + '/shibuki.bin') if M else open(out + '/shibuki.bin', 'wb').close()
    json.dump(dict(n=N, fr=FR, fps=FPS, box=[A0, A1, B0, B1], hy=HY, kmv=KMV, drops=M, sc=sc, res=res), open(out + '/taki.json', 'w'))
    d1 = np.abs(np.diff(Hw, axis=0)).mean(); print(f'盛り上がり：最大 {Hw.max()*100:.0f}cm、99% {np.percentile(Hw,99)*100:.0f}cm／泡の平均 {Fw.mean():.2f}／くり返しの継ぎ目の動き÷ふだんの動き {np.abs(Hw[0]-Hw[-1]).mean()/max(d1,1e-9):.2f}（1に近いほど目立たない）／動きの最大 {np.abs(L[...,2:]).max():.3f}（目盛り {KMV}）')
    print(f'圧縮の誤差：高さ {np.abs(back[...,0]-at[...,0]).mean()*(HY[1]-HY[0])*1000:.1f}mm、泡 {np.abs(back[...,1]-at[...,1]).mean():.3f}'); 
    if M: print(f'しぶき {M}粒：飛ぶ高さの中央 {np.median(D[:,5]**2/2/G)*100:.0f}cm、90% {np.percentile(D[:,5]**2/2/G,90)*100:.0f}cm、時間の中央 {np.median(D[:,7]):.2f}秒')
    b = {f: os.path.getsize(os.path.join(out, f)) // 1024 for f in ('nami.webp', 'nami_mv.webp', 'shibuki.bin', 'taki.json')}; print('大きさ KB', b, '合計', sum(b.values())); return 0

def tameshi(out):                                                     # 作り物の値（流れていくむら）で、まとめの処理だけを確かめる
    from scipy.ndimage import gaussian_filter as gf
    d = os.path.join(out, 'koma'); os.makedirs(d, exist_ok=True); rng = np.random.default_rng(1); T = WARM + FR + OV; ns = gf(rng.standard_normal((T, 72, 54)), (3, 2, 2)); ns /= ns.std(); nf = gf(rng.standard_normal((T, P, P)), (2, 1.5, 1.5)); nf /= nf.std()
    a = np.linspace(A0, A1, 72)[:, None]; b = np.linspace(B0, B1, 54)[None]; bl = np.exp(-(a / .6)**2 - (b / .6)**2); aa = np.linspace(A0, A1, P)[:, None]; bb = np.linspace(B0, B1, P)[None]; B = np.exp(-((aa - .4) / 1.)**2 - (bb / .8)**2)
    for f in range(T):
        n = 200; x = np.stack([rng.uniform(-.3, .3, n), rng.uniform(-.4, .4, n), rng.uniform(.1, .4, n), rng.normal(1, 1, n), rng.normal(0, 1, n), rng.normal(.5, 1.2, n), np.zeros(n)], 1)
        np.savez_compressed(f'{d}/k{f+1:04d}.npz', H=(bl * (.10 + .07 * ns[f])).astype('f2'), w=np.stack([bl * 1.5, bl * .2, np.ones_like(bl)]).astype('f4'), foam=np.maximum(B * (6 + 5 * nf[f]), 0).astype('f4'), drops=x.astype('f4'))
    return matome(0, os.path.join(out, 'taki'), d)

if __name__ == '__main__':
    c = sys.argv[1] if len(sys.argv) > 1 else ''; q = sys.argv[2:]; os.makedirs(V, exist_ok=True)
    if c == 'mikomi': [mikomi(int(r)) for r in (q or (32, 48, 64, 72, 96, 128))]; print('今の空きメモリ2つ・ディスクの空き (GB)', [round(x, 2) for x in nokori()])
    elif c == 'keisan': sys.exit(keisan(int(q[0]), int(q[1]) if len(q) > 1 else WARM + FR + OV))
    elif c == '_ko': ko(int(q[0]), int(q[1])); sys.stdout.flush(); os._exit(0)       # 普通に終えると、manta の片づけで落ちるため
    elif c == 'matome': sys.exit(matome(int(q[0]), q[1] if len(q) > 1 else os.path.join(V, f'taki{q[0]}')))
    elif c == 'tameshi': sys.exit(tameshi(q[0]))
    else: print(__doc__)
