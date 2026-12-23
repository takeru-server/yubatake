# make_goza.py の続き（bake のときだけ読む）。空の光（昼）と灯り（夜）を Cycles で焼き、雨だれ・足元の汚れを掛けて webp にする
import bpy, ctypes
from PIL import Image
if os.name == 'nt': ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)   # 優先度を下げる
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; toB = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)      # 局所の (s,y,d) → Blender
def flat(n, c, em=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = 0
    return m
def mkobj(n, p, i, m, uv=None):
    me = bpy.data.meshes.new(n); me.from_pydata(toB(np.asarray(p, float)).tolist(), [], np.asarray(i).reshape(-1, 3).tolist()); me.materials.append(m); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o)
    if uv is not None: l = me.uv_layers.new(name='uv'); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', uv[vi].astype('f4').ravel())
    return o
lin = lambda c: tuple((np.array(c) / 255.) ** 2.2)
mk = flat('ki', lin((108, 66, 46))); my = flat('yane', lin((108, 98, 86))); ms = flat('shiro', lin((205, 202, 194))); mi = flat('ishi', lin((95, 95, 92))); mg = flat('glass', (.03, .03, .03), (1, .62, .30)); mj = flat('ji', lin((140, 137, 132)))
mkobj('ki', D['ki']['p'], D['ki']['i'], mk); mkobj('yane', D['yane']['p'], D['yane']['i'], my)
d = D['mono']; t = d['i'].reshape(-1, 3); g = d['k'][t[:, 0], 0] > 0; vv = (1 - d['uv'][t[:, 0], 1]) * 1792; uu = d['uv'][t[:, 0], 0] * 1024; st = (vv > 420) & (vv < 762) & ((uu < 685) & (vv < 1500))
for n, m_, k in (('gl', mg, g), ('st', mi, ~g & st), ('sh', ms, ~g & ~st)): mkobj(n, d['p'], t[k], m_)
xs_ = np.arange(-14, 46, 1.); ds = np.arange(-24, 24, 1.); p = np.array([[s, gnd(s, d_) - .02, d_] for d_ in ds for s in xs_]); nx = len(xs_); mkobj('ground', p, [t_ for j in range(len(ds) - 1) for i in range(nx - 1) for t_ in (j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1)], mj)
def hako(P, y0, y1, m): n = len(P); p = [(s, y0, d_) for s, d_ in P] + [(s, y1, d_) for s, d_ in P]; I = [t_ for i in range(n) for t_ in (i, (i + 1) % n, n + (i + 1) % n, i, n + (i + 1) % n, n + i)] + [t_ for i in range(1, n - 1) for t_ in (n, n + i, n + i + 1)]; mkobj('h', p, I, m)
hako([loc(*q) for q in ((20.2, -73), (36.6, -74.7), (38.4, -66), (20.5, -67.4))], 7, 15.5, ms)      # 向かいの草津館
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
nights = []
def lamp(p, e, c=(1, .66, .34), r=.05): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = toB(np.array([p], float))[0]; sc.collection.objects.link(o); nights.append(o)
for i, (s, y, d_) in enumerate(DEN): lamp((s, y - .04, d_), 9)
for x in (-1.1, 1.1): lamp((X0 + x, 11.6, 1.9), 9)
for u in (-.9, .9): lamp(K_.P(KM + u, 11.45, .62), 10)
for s, d_ in TOU: lamp((s, gnd(s, d_) + 1.22, d_), 5, r=.07); lamp((s, gnd(s, d_) + 1.34, d_ - .16), 5, r=.05)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(ARG.get('th', 4)); sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.use_denoising = False
vp, vi, vu = [], [], []
for k, (P, U, Q, _) in enumerate(charts):
    if k == jc: b = len(vp); vp += (gp + V(0, .0, 0)).tolist(); vu += uv2(D['ji']['c'], D['ji']['ab']).tolist(); vi += [b + i for i in gi]; continue
    n = nrm(np.cross(U, Q)); b = len(vp); e = .5 / (sz[k] - 2 * PAD - 1)
    for a, c in ((0, 0), (1, 0), (1, 1), (0, 1)): sg = np.array([a, c]) * 2 - 1; vp.append(P + a * U + c * Q + n * .008); vu.append(uv2(np.array([k]), np.array([[a, c]], float))[0] + sg * .5 / LM)
    vi += [b, b + 1, b + 2, b, b + 2, b + 3]
white = flat('w', (1, 1, 1)); img = bpy.data.images.new('lm', LM, LM, float_buffer=True, alpha=False); it = white.node_tree.nodes.new('ShaderNodeTexImage'); it.image = img; white.node_tree.nodes.active = it
ob = mkobj('bake', np.array(vp), vi, white, np.array(vu)); ob.visible_diffuse = ob.visible_glossy = ob.visible_shadow = ob.visible_transmission = ob.visible_camera = False; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
def bake(yoru):
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0 if yoru else 1; mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 if yoru else 0
    for o in nights: o.hide_render = not yoru
    sc.cycles.samples = int(ARG.get('n', 64)) * (2 if yoru else 1); t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='uv', margin=PAD + 1, margin_type='EXTEND'); a = np.empty(LM * LM * 4, 'f4'); img.pixels.foreach_get(a); print('焼き', '夜' if yoru else '昼', round(time.time() - t0), '秒', flush=True); return a.reshape(LM, LM, 4)[:, :, :3].copy()
ID = np.full((LM, LM), -1); AB = np.zeros((LM, LM, 2))
for k in range(len(charts)): x, y = pos[k]; w_, h_ = sz[k]; ID[y:y + h_, x:x + w_] = k; AB[y:y + h_, x:x + w_, 0] = np.clip((np.arange(w_) - PAD) / max(1, w_ - 2 * PAD - 1), 0, 1)[None]; AB[y:y + h_, x:x + w_, 1] = np.clip((np.arange(h_) - PAD) / max(1, h_ - 2 * PAD - 1), 0, 1)[:, None]
def nameru(a, n):   # 同じ面の中だけでならす
    for _ in range(n):
        s, w_ = a * 2, np.full((LM, LM, 1), 2.)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): b = np.roll(a, (dy, dx), (0, 1)); m_ = (np.roll(ID, (dy, dx), (0, 1)) == ID)[..., None]; s = s + b * m_; w_ = w_ + m_
        a = s / w_
    return a
def yogore():   # 雨だれ・足元の汚れ・色あせ（強さは推定）
    CP = np.array([c[0] for c in charts]); CU = np.array([c[1] for c in charts]); CQ = np.array([c[2] for c in charts]); nn = np.cross(CU, CQ); nn /= np.linalg.norm(nn, axis=1)[:, None]; k = np.maximum(ID, 0); p = CP[k] + AB[..., :1] * CU[k] + AB[..., 1:] * CQ[k]; ny = nn[k][..., 1]; tate = np.abs(ny) < .3; ookii = (np.linalg.norm(CU, axis=1) * np.linalg.norm(CQ, axis=1) > 1.2)[k]
    s = np.where(np.abs(nn[k][..., 2]) > .5, p[..., 0], p[..., 2] + 40); y = p[..., 1]; R = np.random.default_rng(3); T1 = R.random(4096)
    def n1(x): i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f); return T1[i % 4096] * (1 - f) + T1[(i + 1) % 4096] * f
    def n2(x, z): return n1(x + 37.3 * np.floor(z)) * (1 - (z % 1)) + n1(x + 37.3 * (np.floor(z) + 1)) * (z % 1)
    G_ = np.array([gnd(q, .2) for q in np.arange(-5, 42, 1.)]); h = y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_); m = np.ones((LM, LM))
    suji = np.clip(n2(s * 9.1, y * .55) * .55 + n2(s * 21., y * .9 + 7) * .45 - .42, 0, 1) * 1.9; m *= np.where(tate & ookii, 1 - .42 * suji * (.35 + .65 * AB[..., 1]), 1); m *= np.where(tate & ookii, .90 + .20 * n2(s * .9, y * 1.3), 1)
    m *= np.where(tate, 1 - .50 * np.exp(-np.clip(h, 0, 9) / (.16 + .30 * n1(s * 3.1))), 1); m *= np.where(~tate & (ny > 0) & ookii, .84 + .34 * n2(p[..., 0] * .8, p[..., 2] * .9 + 3), 1); m[ID == jc] = 1; return m[..., None]
Yo = yogore(); hiru = nameru(np.clip(bake(False), 0, None), 1); yoru = nameru(np.clip(bake(True), 0, None), 3); SC = []
for a, nm, q in ((hiru, 'hi', 90), (yoru, 'yo', 86)):
    a = a * Yo; sca = 1.1 if nm == 'hi' else float(np.percentile(a[ID >= 0], 99.6)); SC.append(sca); print(nm, '平均', a[ID >= 0].mean().round(3), '上限', round(sca, 3)); Image.fromarray(np.uint8(np.sqrt(np.clip(a / sca, 0, 1))[::-1] * 255 + .5)).save(f'{OUT}/{nm}.webp', quality=q, method=6); print(nm, os.path.getsize(f'{OUT}/{nm}.webp') // 1024, 'KB')
SC = tuple(SC); shukka(); print('DONE')
