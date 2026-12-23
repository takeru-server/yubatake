# make_misenaka.py が読む：明るさを決める（式の仮の値か、Cycles）→ 絵を1枚に詰める → 1ファイルにまとめる
def okuba(T, m):      # 頂点ごとに、明るさを測る点（面の内側へ少し寄せ、表から4mm浮かす）
    p, i = T['p'], T['i'].reshape(-1, 3); g = np.zeros_like(p); c = np.zeros(len(p)); ce = p[i].mean(1)
    for k in range(3): np.add.at(g, i[:, k], ce); np.add.at(c, i[:, k], 1)
    g /= np.maximum(c, 1)[:, None]; return p + (g - p) * .16 + T['n'] * .004
LM = 512 if KAN else 1024; PAD = 2
def narabe(ch, N):      # 大きい面を、明るさの絵の中に並べる
    dens = 64.
    while True:
        sz = [(max(4, round(np.linalg.norm(U) * dens)) + 2 * PAD, max(4, round(np.linalg.norm(Q) * dens)) + 2 * PAD) for _, U, Q in ch]; pos = [None] * len(ch); x = y = r = 0; ok = True
        for k in sorted(range(len(ch)), key=lambda k: -sz[k][1]):
            w, h = sz[k]
            if x + w > N: x = 0; y += r; r = 0
            if y + h > N or w > N: ok = False; break
            pos[k] = (x, y); x += w; r = max(r, h)
        if ok: return np.array(pos), np.array(sz), dens
        dens *= .94
def kari(P, N, m, D, ht):      # 仮の光（式）。形の確認用。焼いた物ではない
    d = P[:, 2]; op = 1 / (1 + np.exp(-(d + .25) * 2.0)); hi = .62 * op * (.45 + .55 * np.clip(N[:, 2] * .7 + N[:, 1] * .3 + .3, 0, 1)); yo = np.zeros(len(P))
    for s, y, z, w in m.lamps: v = V(s, y, z) - P; r = np.linalg.norm(v, axis=1); yo += w * (.25 + .75 * np.clip((v * N).sum(1) / np.maximum(r, .01), 0, 1)) / (r * r + .15)
    return np.clip(hi, 0, 1.1), yo * .10
def yaku(m, T, SP, pos, sz, ht, D):      # Cycles：大きい面と、頂点ごとの小さい四角を、1枚の絵に焼く
    import bpy
    if os.name == 'nt': import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; tb = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); n = int(ARG.get('n', 128)); a, b = WAKU[m.namae][3][:2]
    def mat(c, na): q = bpy.data.materials.new(na); q.use_nodes = True; s = q.node_tree.nodes['Principled BSDF']; s.inputs['Roughness'].default_value = 1; s.inputs['Specular IOR Level'].default_value = 0; s.inputs['Base Color'].default_value = (*(c if c is not None else (1, 1, 1)), 1); return q
    def obj(na, p, i, q): me = bpy.data.meshes.new(na); me.from_pydata(tb(np.asarray(p, float)).tolist(), [], np.asarray(i).reshape(-1, 3).tolist()); me.materials.append(q); o = bpy.data.objects.new(na, me); sc.collection.objects.link(o); return o
    mm = mat(None, 'mono'); col = np.array([MEAN[r] for r in T['r']]) * T['c']; o = obj('mono', T['p'], T['i'][~((T['k'] > 0) | np.isin(np.arange(len(T['k'])), list(m.kagenashi)))[T['i'].reshape(-1, 3)[:, 0]].repeat(3)], mm); at = o.data.color_attributes.new('iro', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[col.clip(0, .9), np.ones(len(col))].astype('f4').ravel()); nd = mm.node_tree.nodes.new('ShaderNodeVertexColor'); nd.layer_name = 'iro'; mm.node_tree.links.new(nd.outputs[0], mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    def hako(s0, s1, y0, y1, d0, d1, q): p = [(s, y, d) for s in (s0, s1) for y in (y0, y1) for d in (d0, d1)]; obj('h', p, [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3], q)
    wd = mat((.09, .05, .03), 'ki'); wh = mat((.6, .58, .52), 'shiro'); ji = mat((.24, .23, .22), 'ji')
    hako(a - 2.5, b + 2.5, ht + .02, 7, -D - .3, 0, wh); hako(a - 2.5, a - .03, -1.5, ht + .02, -D - .3, 0, wd); hako(b + .03, b + 2.5, -1.5, ht + .02, -D - .3, 0, wd); hako(a - .03, b + .03, -.2, ht + .02, -D - .3, -D - .02, wd); hako(a - .03, b + .03, -1.5, -.02, -D - .3, .06, ji); hako(a - .3, b + .3, ht + .04, ht + .14, 0, m.hisashi, wd)
    for s0, s1, y0, y1, d in m.noren: hako(s0, s1, y0, y1, d - .004, d + .004, mat((.012, .012, .016), 'no'))
    g = min(jimen(m.namae, s, .5) for s in np.linspace(a, b, 7)); obj('ji', [(a - 30, g, .06), (b + 30, g, .06), (b + 30, g, 45), (a - 30, g, 45)], [0, 2, 1, 0, 3, 2], ji); hako(a - 40, b + 40, g, g + 9, 45, 46, wh)      # 向かいの建物の高さは、だいたいの値（推定）
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; hi = []
    for s, y, d, e in m.lamps: l = bpy.data.lights.new('l', 'POINT'); l.energy = 8 * e; l.shadow_soft_size = .05; o = bpy.data.objects.new('l', l); o.location = tb(V([s, y, d]))[0]; sc.collection.objects.link(o); hi.append(o)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(ARG.get('th', 4)); sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 4; sc.cycles.use_denoising = False; sc.cycles.sample_clamp_indirect = 4
    nv = len(SP); K = 3; per = 2048 // K; BH = LM + K * math.ceil(nv / per); BW = 2048; vp, vu, vi = [], [], []; h = .5
    for k, (P, U, Q) in enumerate(m.charts):
        n_ = nrm(np.cross(U, Q)); o = len(vp); x, y = pos[k]; w_, h_ = sz[k]
        for s, t in ((0, 0), (1, 0), (1, 1), (0, 1)): vp.append(P + U * s + Q * t + n_ * .006); vu.append(((x + PAD + (w_ - 2 * PAD) * s) / BW, (y + PAD + (h_ - 2 * PAD) * t) / BH))
        vi += [o, o + 1, o + 2, o, o + 2, o + 3]
    N = T['n']; t1 = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, V([0, 1, 0]), V([1, 0, 0]))); t1 /= np.linalg.norm(t1, axis=1)[:, None]; t2 = np.cross(N, t1); o = len(vp); q = .0015; x = np.arange(nv) % per * K; y = LM + np.arange(nv) // per * K
    vp = np.concatenate([np.array(vp).reshape(-1, 3), np.stack([SP - t1 * q - t2 * q, SP + t1 * q - t2 * q, SP + t1 * q + t2 * q, SP - t1 * q + t2 * q], 1).reshape(-1, 3)]); vu = np.concatenate([np.array(vu).reshape(-1, 2), np.stack([np.stack([(x + s) / BW, (y + t) / BH], 1) for s, t in ((0, 0), (K, 0), (K, K), (0, K))], 1).reshape(-1, 2)]); vi = np.concatenate([np.array(vi, int), (o + np.arange(nv)[:, None] * 4 + V([0, 1, 2, 0, 2, 3]).astype(int)).ravel()])
    wm = mat(None, 'w'); img = bpy.data.images.new('lm', BW, BH, float_buffer=True, alpha=False); it = wm.node_tree.nodes.new('ShaderNodeTexImage'); it.image = img; wm.node_tree.nodes.active = it; ob = obj('bake', vp, vi, wm); l = ob.data.uv_layers.new(name='uv'); q = np.empty(len(ob.data.loops), 'i4'); ob.data.loops.foreach_get('vertex_index', q); l.data.foreach_set('uv', vu[q].astype('f4').ravel())
    ob.visible_diffuse = ob.visible_glossy = ob.visible_shadow = ob.visible_transmission = ob.visible_camera = False; bpy.context.view_layer.objects.active = ob; ob.select_set(True); R = []
    for yoru in (0, 1):
        bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0 if yoru else 1
        for o in hi: o.hide_render = not yoru
        sc.cycles.samples = n; t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='uv', margin=0); a_ = np.empty(BW * BH * 4, 'f4'); img.pixels.foreach_get(a_); a_ = a_.reshape(BH, BW, 4)[..., :3].mean(2); v = a_[LM:][: BH - LM]; v = v.reshape(-1, K, BW)[:, :, :per * K].reshape(-1, K, per, K).mean((1, 3)).ravel()[:nv]; R.append((a_[:LM, :LM].copy(), v)); print('焼き', '灯り' if yoru else '空', round(time.time() - t0), '秒', flush=True)
    return R
def fuchi(a, pos, sz):      # 面のふちの外2画素を、ふちの色で埋める。軽くならす
    for (x, y), (w, h) in zip(pos, sz): q = a[y + PAD:y + h - PAD, x + PAD:x + w - PAD]; r = np.pad(q, 1, 'edge'); q = (q * 2 + r[:-2, 1:-1] + r[2:, 1:-1] + r[1:-1, :-2] + r[1:-1, 2:]) / 6; a[y:y + h, x:x + w] = np.pad(q, PAD, 'edge')
    return a
def tsumeru(R, NW):      # 使う絵を1枚に詰める。4画素の余白をふちの色で埋める（縮めたとき、となりの色が混ざらない）
    pos = {}; x = y = r = 0; G = 8
    for k in sorted(R, key=lambda k: (-PIC[k].height, k)):
        w, h = PIC[k].size
        if x + w + G > NW: x = 0; y += r + G; r = 0
        pos[k] = (x + G // 2, y + G // 2, w, h); x += w + G; r = max(r, h)
    NH = math.ceil((y + r + G) / 64) * 64; A = np.zeros((NH, NW, 3), 'u1')
    for k, (x, y, w, h) in pos.items(): g = G // 2; A[y - g:y + h + g, x - g:x + w + g] = np.pad(np.asarray(PIC[k]), ((g, g), (g, g), (0, 0)), 'edge')
    return Image.fromarray(A), pos, NH
def shiage(m):
    import make_tsume as MT; os.chdir(HERE); na = m.namae; A, e, nn, an = frame(na); a, b, y0, y1, D = an; ht = y1 - y0; T = m.hiraku(); nv = len(T['p']); SP = okuba(T, m); pos, sz, dens = narabe(m.charts, LM); print(na, 'スマホ用' if KAN else 'PC用', '三角形', len(T['i']) // 3, '点', nv, '置いた物', len(m.ins), '大きい面', len(m.charts), f'明るさの絵 {dens:.0f}画素/m')
    YAK = MODE == 'bake'
    if YAK: (hc, hv), (yc, yv) = yaku(m, T, SP, pos, sz, ht, D)
    else:
        hv, yv = kari(SP, T['n'], m, D, ht); hc = np.zeros((LM, LM)); yc = np.zeros((LM, LM))
        for k, (P, U, Q) in enumerate(m.charts): w, h = sz[k] - 2 * PAD; x, y = pos[k] + PAD; s, t = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); q = P + s.reshape(-1, 1) * U + t.reshape(-1, 1) * Q; u, v = kari(q, np.tile(nrm(np.cross(U, Q)), (len(q), 1)), m, D, ht); hc[y:y + h, x:x + w] = u.reshape(h, w); yc[y:y + h, x:x + w] = v.reshape(h, w)
    hc, yc = fuchi(hc, pos, sz), fuchi(yc, pos, sz); on = T['ch'] >= 0; sh = 1.1; sy = float(np.percentile(np.r_[yv[~on], yc[yc > 0]], 99.3)); yh = float(yv[~on].mean()); en = lambda v, s: np.sqrt(np.clip(v / s, 0, 1)); print('空の光 平均', hv[~on].mean().round(3), '灯り 平均', yv[~on].mean().round(3), '上限', round(sy, 3))
    lu = np.zeros((nv, 2)); k = T['ch'].clip(0); lu = (pos[k] + PAD + T['ab'] * (sz[k] - 2 * PAD)) / LM; lv = np.stack([en(hv, sh), en(yv, sy)], 1); q = np.arange(nv)[on]
    im, reg, NH = tsumeru(set(T['r']), 2048); RG = {k: ((x + .75) / 2048, 1 - (y + h - .75) / NH, (w - 1.5) / 2048, (h - 1.5) / NH) for k, (x, y, w, h) in reg.items()}
    if ARG.get('miru'): miru(m, T, lu, lv, on, hc, yc, sy, sh, yh, D, ARG['miru'])
    # ---- 書き出し：動かない形／ひな形／置く場所の表／全部の頂点の明るさ ----
    buf = bytearray(); tz = []; H = {}
    def oku(na_, a_, lags=1):
        nonlocal buf; a_ = np.ascontiguousarray(a_).ravel(); bt = a_.dtype.itemsize; u = a_.view({1: 'u1', 2: 'u2', 4: 'u4'}[bt]); r_, l = MT.erabu(u, bt, lags); buf += b'\0' * (-len(buf) % 4); H[na_] = [len(buf), len(a_), {'u1': 'u1', 'i1': 'i1', 'u2': 'u2', 'i2': 'i2', 'f4': 'f4'}[a_.dtype.str[1:]]]; tz.append([len(buf), len(a_), bt, l]); buf += r_
    ns = m.nv; q16 = lambda v: np.uint16(np.round(np.clip(v, 0, 1) * 65535)); q8 = lambda v, s: np.uint8(np.round(np.clip(np.asarray(v) / s, 0, 1) * 255)); i8 = lambda v: np.int8(np.round(np.clip(v, -1, 1) * 127)); mn = T['p'].min(0) - .01; sc = (T['p'].max(0) + .01 - mn) / 65535; rg = lambda r, u: V(RG[r][0] + u[0] * RG[r][2], RG[r][1] + u[1] * RG[r][3]); SV = T['uv'][:ns]; CM = 2.
    oku('p', np.uint16(np.round((T['p'][:ns] - mn) / sc)), 3); oku('n', i8(T['n'][:ns]), 3); oku('uv', q16([rg(r, u) for r, u in zip(T['r'][:ns], SV)]), 2); oku('c', q8(T['c'][:ns], CM), 3); oku('k', q8(T['k'][:ns], 1)); oku('lu', q16(np.where(on[:ns, None], lu[:ns], 0)), 2); oku('on', np.uint8(on[:ns])); oku('i', np.uint16(m.s['i']))
    us = sorted({q[0] for q in m.ins}, key=PK.index); pp, pn, pu, pi, PR = [], [], [], [], []
    for k in us: p, n, u, ix = PROTO[k]; PR.append([sum(map(len, pp)), len(p), sum(map(len, pi)), len(ix)]); pp.append(p); pn.append(n); pu.append(u); pi.append(ix)
    oku('pp', np.concatenate(pp).astype('f4'), 3); oku('pn', i8(np.concatenate(pn)), 3); oku('pu', q16(np.concatenate(pu)), 2); oku('pi', np.uint16(np.concatenate(pi)))
    oku('it', np.uint8([us.index(q[0]) for q in m.ins])); oku('ip', np.array([[*q[2], q[3], q[4], *q[5]] for q in m.ins], 'f4'), 8); oku('ic', q8([[*q[6], q[7] * CM] for q in m.ins], CM), 4); oku('iu', q16([[*rg(q[1], q[8][:2]), *rg(q[1], q[8][2:])] for q in m.ins]), 4); oku('v', np.uint8(np.round(lv * 255)), 2)
    g = np.array([[P, P + U, P + U + Q, P + Q] for P, U, Q in m.g]).reshape(-1, 3); oku('g', g.astype('f4'), 3)
    def pic(na_, i, q_): nonlocal buf; b_ = io.BytesIO(); i.save(b_, 'WEBP', quality=q_, method=6); d = b_.getvalue(); buf += b'\0' * (-len(buf) % 4); H[na_] = [len(buf), len(d), 'webp']; buf += d; return len(d)
    e_ = pic('e', im.resize((1024, NH // 2), Image.LANCZOS) if KAN else im, 80 if KAN else 86); l_ = pic('l', Image.fromarray(np.uint8(np.round(np.concatenate([en(hc, sh), en(yc, sy)], 1)[::-1] * 255))).convert('RGB'), 90)
    base = [round(float(v), 4) for v in (A[0], y0, A[1])]; J = dict(v=1, mise=na, yaki=int(YAK), o=base, e=[round(float(v), 6) for v in e], mn=mn.tolist(), sc=sc.tolist(), cm=CM, hi=sh, yo=sy, yh=yh, PR=PR, H=H, tz=tz, nv=nv, ni=len(T['i']), box=[a, b, -.1, ht, -D, .1], kesu=m.kesu, nokosu=m.nokosu)
    J['kumi'] = hashlib.sha1(bytes(buf) + json.dumps(J, sort_keys=True).encode()).hexdigest()[:8]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); F = b'MSN1' + struct.pack('<II', len(h), len(buf)) + h + bytes(buf); os.makedirs(OUT, exist_ok=True); fn = f"{na}{'_s' if KAN else ''}.{J['kumi']}.bin"; open(f'{OUT}/{fn}', 'wb').write(F)
    lj = f'{OUT}/list.json'; L = json.load(open(lj, encoding='utf-8')) if os.path.exists(lj) else {}; old = L.get(na, {}).get('s' if KAN else 'p'); L.setdefault(na, {}).update({'s' if KAN else 'p': fn, 'o': base, 'e': J['e'], 'box': J['box'], 'kesu': m.kesu, 'nokosu': m.nokosu}); open(lj, 'w', encoding='utf-8').write(json.dumps(L, ensure_ascii=False, separators=(',', ':')))
    print('書いた', fn, len(F) // 1024, 'KB（gzip後', len(gzip.compress(F, 6)) // 1024, f'KB）　絵 {e_ // 1024}KB {im.size}　明るさの絵 {l_ // 1024}KB', '焼いた光' if YAK else '仮の光', f'前の組は {old}（消していない）' if old and old != fn else '')
def miru(m, T, lu, lv, on, hc, yc, sy, sh, yh, D, out):      # 確認の絵：店の前2.6mと1.2mから。昼（空＋灯り）と夜（灯り）
    a, b = WAKU[m.namae][3][:2]; X = (lu * LM - .5).clip(0, LM - 1).round().astype(int); h = np.where(on, hc[X[:, 1], X[:, 0]], lv[:, 0] ** 2 * sh); y = np.where(on, yc[X[:, 1], X[:, 0]], lv[:, 1] ** 2 * sy); gi = np.where(T['k'] > 0, 3., 0)[:, None]; W, Hh_ = 960, 520; I = []
    q = lambda c, t, f, L: (lambda F, r, u: kaku_e(np.stack([W / 2 + ((T['p'] - V(*c)) @ r) / ((T['p'] - V(*c)) @ F).clip(.02) * f, Hh_ / 2 - ((T['p'] - V(*c)) @ u) / ((T['p'] - V(*c)) @ F).clip(.02) * f, (T['p'] - V(*c)) @ F], 1), T, L[0], W, Hh_, lm=(lu, on, L[1])))(*(lambda F: (F, nrm(np.cross(F, V(0, 1, 0))), np.cross(nrm(np.cross(F, V(0, 1, 0))), F)))(nrm(V(*t) - V(*c))))
    yk = .30 / yh; f = lambda h, y, a, b: (h * a)[..., None] * V(.95, .97, 1.) + (y * yk * b)[..., None] * V(1., .82, .58); hiru = (f(h, y, 1.3, .8) + gi, f(hc, yc, 1.3, .8)); yoru = (f(h, y, 0, 1.2) + gi, f(hc, yc, 0, 1.2)); c = (a + b) / 2
    I = [q((c, 1.35, 3.4), (c, .95, -1), 640, hiru), q((c - 1.2, 1.35, 1.1), (c - 1.5, .85, -1), 560, hiru), q((c + 1.2, 1.35, 1.1), (c + 1.5, .85, -1), 560, hiru), q((c, 1.35, 3.4), (c, .95, -1), 640, yoru)]; o = Image.new('RGB', (W * 2, Hh_ * 2)); [o.paste(i, (k % 2 * W, k // 2 * Hh_)) for k, i in enumerate(I)]; o.save(out, quality=88); print('確認の絵', out)
    if 'chika' in ARG:      # chika=絵の出力先.jpg … 札・看板・布・ぬいぐるみの壁を、近くから見た絵。最後の2つは夜。2倍で描いて縮める（ふちのギザギザを消す）
        L = {'chichi': [((2.5, .75, 1.5), (2.5, .30, .3), 620, 0), ((3.0, 1.45, 1.1), (3.1, 1.40, -.3), 560, 0), ((2.2, 1.15, .35), (2.35, .86, -.6), 520, 0), ((-.9, .95, 1.7), (-.8, .42, -.3), 560, 0), ((3.0, 1.45, 1.1), (3.1, 1.40, -.3), 560, 1), ((1.4, 1.2, 2.6), (1.4, .75, 0), 640, 1)],
             'honda': [((1.14, 1.32, 1.35), (1.14, 1.30, .4), 560, 0), ((1.7, 1.40, .75), (1.7, 1.15, -.3), 560, 0), ((2.38, 1.05, .45), (2.38, .96, -.7), 760, 0), ((2.9, 1.5, -.9), (2.9, 1.5, -2.3), 560, 0), ((1.43, 1.25, 1.1), (1.43, .90, -.3), 560, 1), ((4.0, 1.3, 1.6), (4.0, .8, -.3), 560, 1)]}[m.namae]
        W, Hh_ = 1920, 1040; o = Image.new('RGB', (1920, 1560)); [o.paste(q(p, t, F * 2, (hiru, yoru)[y_]).resize((960, 520), Image.LANCZOS), (k % 2 * 960, k // 2 * 520)) for k, (p, t, F, y_) in enumerate(L)]; o.save(ARG['chika'], quality=90)
if MODE in ('shape', 'bake'): shiage({'chichi': chichi, 'honda': honda}[sys.argv[2]]())
