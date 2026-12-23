# 人の形（近・中・遠）、絵（色と向き）、動きを作る：python make_hito.py [n=8] [e=2048] [部品だけ作り直す名前,…]   結果 → ../data/
import sys, os, time, json, numpy as np, bpy
import katachi as K; from buhin import BUHIN, OKU, KUMI
from ugoki import zenbu, I
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../data'; TMP = os.environ.get('HITO_TMP', HERE + '/v25'); os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
ARG = dict(a.split('=') for a in sys.argv[1:] if '=' in a); E = int(ARG.get('e', 2048)); NS = int(ARG.get('n', 8)); sm = K.sm; t00 = time.time(); log = lambda *a: print(*a, f'{time.time() - t00:.0f}秒', flush=True)

# ---------- 骨への付き方 ----------
def omomi(kind, P):
    x, y, z = P.T; ax = np.abs(x); L = x > 0; W = np.zeros((len(P), len(I))); add = lambda k, w: W.__setitem__((slice(None), I[k]), W[:, I[k]] + w)
    def lr(k, w): add(k + 'L', w * L); add(k + 'R', w * ~L)
    def ashi(w, hiza=.05):      # 太もも〜足首
        m = sm(.485 + hiza, .485 - hiza, y); f = sm(.13, .075, y); lr('momo', w * (1 - m)); lr('sune', w * m * (1 - f)); lr('asi', w * m * f)
    if kind in ('atama',): n = sm(1.505, 1.445, y) * (z < .055); add('atama', 1 - n); add('kubi', n * sm(1.40, 1.445, y)); add('mune', n * (1 - sm(1.40, 1.445, y)))
    elif kind == 'kami': n = .55 * sm(1.50, 1.40, y); add('atama', 1 - n); add('kubi', n)
    elif kind == 'maki': n = sm(1.40, 1.46, y); add('kubi', n * .75); add('atama', .15 * n); add('mune', 1 - .9 * n)
    elif kind == 'te': lr('te', 1.)
    elif kind == 'teR': add('teR', 1.)
    elif kind == 'kutu': t = sm(.055, .095, z); lr('asi', 1 - t); lr('tuma', t)
    elif kind == 'se': add('mune', sm(1.02, 1.18, y)); add('hara', 1 - sm(1.02, 1.18, y))
    elif kind == 'zubon':
        g = sm(.99, .80, y); s = sm(-.030, .030, x); m = sm(.535, .435, y); f = sm(.13, .07, y) * .7; add('kosi', 1 - g)
        for k, w in (('L', s), ('R', 1 - s)): add('momo' + k, g * w * (1 - m)); add('sune' + k, g * w * m * (1 - f)); add('asi' + k, g * w * m * f)
    else:      # 上着・着物：胴＋腕（＋すそは太ももへ）
        t, a, b = K.ude_ax(x, y, z); wide = kind in ('kimono', 'haori'); sx = .192; ar = sm(-.075, .065, t) * sm(-.125, -.072, a) if not wide else np.maximum(sm(-.075, .065, t) * sm(-.115, -.065, a), sm(.10, .20, t) * sm(sx - .012, sx + .022, ax) * (y > .55))
        fo = sm(.235, .315, t) * (1 - .70 * sm(-.045, -.13, a) if wide else 1); te = sm(.47, .50, t) * (0 if not wide else 0); lr('ude', ar * (1 - fo)); lr('hiji', ar * fo); r = 1 - ar; ka = .75 * sm(.03, .15, ax) * sm(1.27, 1.39, y); lr('kata', r * ka); r = r * (1 - ka)
        mu = sm(1.08, 1.24, y); ha = sm(.94, 1.06, y); ku = .5 * sm(1.42, 1.49, y); add('kubi', r * ku); r = r * (1 - ku); add('mune', r * mu); add('hara', r * ha * (1 - mu)); r = r * (1 - ha); s = sm(-.10, .10, x) if kind != 'daun' else sm(-.06, .06, x)
        g = {'daun': .45 * sm(.95, .80, y), 'koto': .80 * sm(.96, .72, y), 'haori': .92 * sm(.98, .70, y), 'kimono': .92 * sm(.98, .70, y)}[kind]; m = sm(.56, .40, y) * {'kimono': .93, 'haori': .93, 'koto': .55}.get(kind, 0); add('kosi', r * (1 - g))
        for k, w in (('L', s), ('R', 1 - s)): add('momo' + k, r * g * w * (1 - m)); add('sune' + k, r * g * w * m)
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); return i, w / w.sum(1, keepdims=True)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = NS; sc.cycles.device = 'CPU'; act = lambda o: (bpy.ops.object.select_all(action='DESELECT'), o.select_set(True), setattr(bpy.context.view_layer, 'objects.active', o) if 0 else bpy.context.view_layer.objects.__setattr__('active', o))
Z = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); Y = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
def mesh(n, P, F): m = bpy.data.meshes.new(n); m.from_pydata(Z(P), [], F.tolist()); m.polygons.foreach_set('use_smooth', [True] * len(F)); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
def dec(o, n):
    act(o); nt = sum(len(p.vertices) - 2 for p in o.data.polygons); M = o.modifiers.new('d', 'DECIMATE'); M.ratio = min(1, n / nt); M.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
co = lambda m: (lambda a: (m.vertices.foreach_get('co', a), a.reshape(-1, 3))[1])(np.empty(len(m.vertices) * 3))

HI, LO = {}, {}; NA = list(BUHIN)
for pi, n in enumerate(NA):      # 1. 高精細 → 近い用の軽い形 → 絵の割り付け
    f, lo, hi, h, iro, kind, slot, tri, omo = BUHIN[n]; c = f'{TMP}/{n}.npz'; key = repr((h, lo, hi))
    P, F = K.ami(f, lo, hi, h); C = iro(P) if iro else np.ones((len(P), 3)); o = mesh('H_' + n, P, F); a = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.sqrt(np.clip(C / 3, 0, 1)), np.ones(len(P))].astype('f4').ravel()); HI[n] = o
    l = mesh('L_' + n, P, F)
    if n in OKU:      # 見えない所を先に消す
        import bmesh; b = bmesh.new(); b.from_mesh(l.data); bmesh.ops.delete(b, geom=[v for v in b.verts if OKU[n](v.co.x, v.co.z, -v.co.y)], context='VERTS'); b.to_mesh(l.data); b.free()
    if n[:3] == 'kao':      # 顔の前は細かく、後ろと首は粗く
        g = l.vertex_groups.new(name='k'); q = co(l.data); y_, z_ = q[:, 2] - K.ME_[1], -q[:, 1] - K.ME_[2]; w = sm(.03, .06, z_) * sm(-.125, -.10, y_) * sm(.05, .03, y_); [g.add(np.flatnonzero((w >= k / 8) & (w < (k + 1) / 8 + (k == 7))).tolist(), 1 - k / 8 * .93, 'REPLACE') for k in range(8)]
        act(l); M = l.modifiers.new('d', 'DECIMATE'); M.ratio = tri / (2 * len(F)); M.vertex_group = 'k'; M.vertex_group_factor = 1.; M.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    else:
        if n not in OKU or n == 'kami': act(l); M = l.modifiers.new('r', 'REMESH'); M.mode = 'VOXEL'; M.voxel_size = h * 1.4; bpy.ops.object.modifier_apply(modifier='r')      # 重なった辺を無くしてから軽くする
        dec(l, tri)
    act(l); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.002, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); m = l.data
    uv = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2); vi = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', vi); T = co(m)[vi.reshape(-1, 3)]; cr = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
    k = np.sqrt((np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1).sum()) / np.abs(cr(uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0])).sum()) * omo; m.uv_layers[0].data.foreach_set('uv', (uv * k).ravel()); a = m.attributes.new('bu', 'INT', 'FACE'); a.data.foreach_set('value', [pi] * len(m.polygons)); LO[n] = l; log(n, len(F) * 2, '→', len(m.polygons))
bpy.ops.object.select_all(action='DESELECT'); cp = []
for n in NA: LO[n].select_set(True)
bpy.context.view_layer.objects.active = LO[NA[0]]; bpy.ops.object.join(); J0 = LO[NA[0]]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0016, shape_method='AABB' if 0 else 'CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
def toru(o):      # 三角形ごとの頂点・uv・部品
    m = o.data; vi = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', vi); uv = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); b = np.empty(len(m.polygons), int); m.attributes['bu'].data.foreach_get('value', b); return Y(co(m)), vi.reshape(-1, 3), uv.reshape(-1, 3, 2), b
P0, F0, U0, B0 = toru(J0); log('並べた', len(F0), 'uv の範囲', U0.min().round(3), U0.max().round(3))
def bun(P, F, U, B, n, nm):      # 1部品だけの物を作り直す
    k = B == NA.index(n); v, inv = np.unique(F[k], return_inverse=True); o = mesh(nm, P[v], inv.reshape(-1, 3)); o.data.uv_layers.new(name='u').data.foreach_set('uv', U[k].ravel()); a = o.data.attributes.new('bu', 'INT', 'FACE'); a.data.foreach_set('value', [NA.index(n)] * int(k.sum())); return o
LO = {n: bun(P0, F0, U0, B0, n, 'l_' + n) for n in NA}; J0.hide_render = True; J0.hide_set(True)

# 2. 焼く：色・向き（部品の座標のまま）・くぼみの陰
MA = bpy.data.materials.new('h'); MA.use_nodes = True; T = MA.node_tree; T.nodes.clear(); v = T.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; em = T.nodes.new('ShaderNodeEmission'); ou = T.nodes.new('ShaderNodeOutputMaterial'); T.links.new(v.outputs[0], em.inputs[0]); T.links.new(em.outputs[0], ou.inputs[0])
for o in HI.values(): o.data.materials.append(MA)
ML = bpy.data.materials.new('l'); ML.use_nodes = True; img = ML.node_tree.nodes.new('ShaderNodeTexImage'); ML.node_tree.nodes.active = img
for o in LO.values(): o.data.materials.append(ML)
AT = {k: np.zeros((E, E, 3), 'f4') for k in ('c', 'n', 'a')}; mask = np.zeros((E, E), bool); w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .12; SAT = {'kao': ('kami',), 'kaoF': ('kamiL',)}
for n in NA:
    for o in [*HI.values(), *LO.values()]: o.hide_render = True
    HI[n].hide_render = LO[n].hide_render = False; act(LO[n]); HI[n].select_set(True); got = {}
    for k, ty in (('c', 'EMIT'), ('n', 'NORMAL'), ('a', 'AO')):
        im = bpy.data.images.new('b', E, E, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); img.image = im; sc.cycles.samples = NS * 4 if k == 'a' else 1 if k == 'n' else NS
        bpy.ops.object.bake(type=ty, use_selected_to_active=True, cage_extrusion={'sumaho': .004, 'koto': .024}.get(n, .012), max_ray_distance=.03 if n != 'koto' else .05, margin=0, use_clear=True, **({'normal_space': 'OBJECT', 'normal_r': 'POS_X', 'normal_g': 'POS_Z', 'normal_b': 'NEG_Y'} if k == 'n' else {})); a = np.empty(E * E * 4, 'f4'); im.pixels.foreach_get(a); got[k] = a.reshape(E, E, 4); bpy.data.images.remove(im)
    q = (got['c'][..., 3] > .5) & (np.abs(got['n'][..., :3]).sum(-1) > 0) & (got['c'][..., :3].sum(-1) > 0); mask |= q
    for k in AT: AT[k][q] = got[k][q][:, :3]
    log('焼いた', n)
from scipy.ndimage import distance_transform_edt as edt; from PIL import Image
ix = edt(~mask, return_distances=False, return_indices=True); c, nn, ao = (AT[k][ix[0], ix[1]] for k in ('c', 'n', 'a')); ao = np.clip(ao[..., :1], 0, 1); al = c**2 * 3 * (.42 + .58 * ao); al = np.sqrt(np.clip(al / 3, 0, 1)); nn = nn * 2 - 1; nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9
from scipy.ndimage import gaussian_filter as gau; ns = np.stack([gau(nn[..., i], 2.2) for i in range(3)], -1); ns /= np.linalg.norm(ns, axis=-1, keepdims=True) + 1e-9; q = K.sm(.80, .45, (nn * ns).sum(-1))[..., None]; nn = nn * (1 - q) + ns * q; nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9      # 溝の奥で向きが乱れた点（光る粒になる）だけを、まわりの向きへならす
sv = lambda a, p, q: Image.fromarray(np.uint8(np.clip(a, 0, 1)[::-1] * 255 + .5)).save(f'{OUT}/{p}', quality=q, method=6); sv(al, 'iro.webp', 80); sv(nn * .5 + .5, 'muki.webp', 82); log('絵', mask.mean().round(3), [os.path.getsize(f'{OUT}/{p}') // 1024 for p in ('iro.webp', 'muki.webp')], 'KB')

# 3. 中・遠の形と書き出し
RG = json.load(open(HERE + '/kumi.json')) if os.path.exists(HERE + '/kumi.json') else None; bufs, info = [], dict(kumi=KUMI, buhin=NA, slot=[BUHIN[n][6] for n in NA], lod=[], e=E); nb = 0
for li, kb in enumerate((1., .27, .065)):
    V = []; IX = []; nv = 0; hani = {}
    for n in NA:
        l = bun(P0, F0, U0, B0, n, 'x'); tri = BUHIN[n][7]
        if li: dec(l, max(24 if li == 2 else 40, tri * kb * (1.5 if n[:3] == 'kao' and li == 2 else 1)))
        P, F, U, B = toru(l); N = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(N, F[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        key = np.c_[F.ravel(), np.round(U.reshape(-1, 2) * 65535).clip(0, 65535).astype(int)]; u, inv = np.unique(key, axis=0, return_inverse=True); p = P[u[:, 0]]; bi, bw = omomi(BUHIN[n][5], p); bw = np.round(bw * 255).astype(int); bw[:, 0] += 255 - bw.sum(1)
        V.append((np.round((p + [1, .2, 1]) / 2.2 * 65535).astype('<u2'), u[:, 1:].astype('<u2'), bi.astype('u1'), bw.astype('u1'), np.full(len(p), NA.index(n), 'u1'))); hani[n] = [sum(map(len, IX)) * 3, len(F) * 3]; IX.append(inv.reshape(-1, 3) + nv); nv += len(p); bpy.data.objects.remove(l)
    pos, uv, bi, bw, bu = (np.concatenate(a) for a in zip(*V)); ix = np.concatenate(IX).astype('<u2'); assert nv < 65536; d = dict(nv=nv, ni=ix.size, hani=hani)
    for k, a in (('pos', np.c_[pos, bu.astype('<u2')]), ('uv', uv), ('bi', bi), ('bw', bw), ('ix', ix.ravel())): b = a.tobytes(); b += bytes(-len(b) % 4); d[k] = nb; bufs.append(b); nb += len(b)
    info['lod'].append(d); log('細かさ', li, '頂点', nv, '三角', ix.size // 3)
F, C = zenbu(); F16 = np.zeros((*F.shape[:2], 3, 4), '<f2'); F16[:] = F; info['ugoki'] = C; info['mat'] = nb; info['mn'] = F.shape[0]; bufs.append(F16.tobytes()); open(OUT + '/hito.bin', 'wb').write(b''.join(bufs)); from hone import HYO; info['hone'] = [h[2] for h in HYO]; info['oya'] = K.OYA; info['kotu'] = K.J.round(4).tolist(); json.dump(info, open(OUT + '/hito.json', 'w'), separators=(',', ':'))
import gzip; print({f: len(gzip.compress(open(f'{OUT}/{f}', 'rb').read(), 9)) for f in sorted(os.listdir(OUT))}); log('できた')
