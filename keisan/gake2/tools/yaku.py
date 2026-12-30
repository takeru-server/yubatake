"""細かい形の面の向き・すき間の暗さ・色を焼く。使い方：python yaku.py 入力のフォルダ 作業フォルダ 出力のフォルダ"""
import bpy, sys, os, numpy as np, cv2; from PIL import Image; from mathutils.bvhtree import BVHTree
G, O, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True); W, H, VM = 3072, 1024, .56; P = np.fromfile(G + '/katachi_pos.bin', '<f4').reshape(241, 401, 3).astype('f8'); q = np.load(O + '/horu.npz'); Q = q['Pn']; m, K = q['m'], q['K']; Hh, h23 = q['Hh'], q['h23']
Q = np.fromfile(O + '/new.bin', '<f4').reshape(241, 401, 3).astype('f8'); uni = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True).clip(1e-9); bl = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
j = np.linspace(0, 240 * VM, H)[::-1]; i = np.linspace(0, 400, W); I, J = [a.astype('f4') for a in np.meshgrid(i, j)]; R = lambda a, f=cv2.INTER_LINEAR: cv2.remap(a.astype('f4'), I, J, f, borderMode=cv2.BORDER_REPLICATE).astype('f8'); R3 = lambda a: np.stack([R(a[..., c]) for c in range(3)], -1)
def ten_n(Q):
    a, b, c, d = Q[:-1, :-1], Q[:-1, 1:], Q[1:, 1:], Q[1:, :-1]; n = np.zeros_like(Q); t1, t2 = np.cross(b - a, c - a), np.cross(c - a, d - a); n[:-1, :-1] += t1 + t2; n[:-1, 1:] += t1; n[1:, 1:] += t1 + t2; n[1:, :-1] += t2; return uni(n)
VN = ten_n(Q); L, LN = R3(Q), uni(R3(VN)); sx, sy = (W - 1) / 400, -(H - 1) / (240 * VM); XX = (I * sx + R(q['Wx']) * sx).astype('f4'); YY = (H - 1 + J * sy + R(q['Wy']) * sy).astype('f4'); wp = lambda a, f=cv2.INTER_LINEAR: cv2.remap(a.astype('f4'), XX, YY, f, borderMode=cv2.BORDER_REPLICATE)
y = L[..., 1]; fl = ss(4.0, 3.86, y); g = R(K * m); hi = wp(Hh) * g - R(q['hv'] * K * m) + wp(h23) * (1 - g) * fl * .8; hi = np.clip(hi, -.16, .10); HP = L + uni(R3(q['N'])) * hi[..., None]
# --- 面の向き：低い格子の接線の向きで表す（R＝右、G＝上、B＝外）
hn = uni(np.cross(np.gradient(HP, axis=1), -np.gradient(HP, axis=0))); T = np.gradient(R3(np.stack([cv2.GaussianBlur(Q[..., c], (0, 0), .8) for c in range(3)], -1)), axis=1); T = uni(T - (T * LN).sum(-1, keepdims=True) * LN); Bt = np.cross(LN, T)
nt = np.stack([(hn * a).sum(-1) for a in (T, Bt, LN)], -1); nt[..., 2] = np.maximum(nt[..., 2], .22); nt = cv2.resize(nt.astype('f4'), (1536, 512), interpolation=cv2.INTER_AREA); nt[..., :2] *= ss(0, 26, np.arange(512))[:, None, None]; nt = uni(nt)
Image.fromarray(((nt * .5 + .5) * 255).round().clip(0, 255).astype('u1')).save(O + '/n.png'); print('面の傾き（平均・度）', np.degrees(np.arccos(nt[60:460, ..., 2])).mean().round(1))
# --- すき間の暗さ：細かい形そのもので、まわりの空がどれだけ見えるか
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; ax = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1); Z = ax(HP[1::2, 1::2]); h, w = Z.shape[:2]; k = np.arange(h * w).reshape(h, w); f = np.stack([k[1:, :-1], k[1:, 1:], k[:-1, 1:], k[:-1, :-1]], -1).reshape(-1, 4)
me = bpy.data.meshes.new('h'); me.vertices.add(h * w); me.vertices.foreach_set('co', Z.astype('f4').ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype('i4')); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype='i4')); me.polygons.foreach_set('loop_total', np.full(len(f), 4, 'i4')); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', [True] * len(f))
u = me.uv_layers.new(name='u'); a, b = np.divmod(f.ravel(), w); u.data.foreach_set('uv', np.stack([(b + .5) / w, 1 - (a + .5) / h], -1).astype('f4').ravel()); o = bpy.data.objects.new('h', me); S.collection.objects.link(o); M = bpy.data.materials.new('m'); M.use_nodes = True; me.materials.append(M); n = M.node_tree.nodes.new('ShaderNodeTexImage'); im = bpy.data.images.new('ao', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; n.image = im; M.node_tree.nodes.active = n
S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = .55; S.render.engine = 'CYCLES'; S.cycles.samples = 96; S.render.bake.margin = 2; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='AO'); x = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(x); ao = x.reshape(h, w, 4)[::-1, :, 0]; ao = cv2.resize(ao, (1536, 512), interpolation=cv2.INTER_AREA) if w != 1536 else ao; tp = ss(4, 30, np.arange(512))[:, None]; ao = 1 - (1 - ao / np.percentile(ao, 88)).clip(0) * tp; ao = np.clip(ao / np.percentile(ao, 88), 0, 1)**.75; ao = bl(ao, 1.1)
Image.fromarray((ao * 255).astype('u1')).save(O + '/ao.png'); print('陰', np.percentile(ao, [1, 10, 50, 90]).round(2))
# --- 色：写真の塊の色。陰と重なる分の暗さは戻し、割れ目の藻と湿りだけ残す
z = np.load(O + '/iro.npz'); d2 = lambda a: cv2.resize(a.astype('f4'), (1536, 512), interpolation=cv2.INTER_AREA); C, D, Y = np.stack([d2(wp(z['C'][..., c])) for c in range(3)], -1), d2(wp(z['D'])), d2(y); LUM = np.array([.2126, .7152, .0722]); lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055)**2.4); srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None)**(1 / 2.4) - .055)
D = D + np.clip(-np.log(np.clip(ao, .15, 1)), 0, 1.2) * .22; D = D + (D - bl(D, 3)) * .5; Lm = np.exp(D * 1.1); Lm = Lm / (1 + Lm * .16); C = C * np.array([1.10, 1.0, .82]); C /= (C @ LUM)[..., None]; C[..., 2] = np.minimum(C[..., 2], .92); C[..., 0] = np.minimum(C[..., 0], 1.45)
kk = np.clip((C[..., 1] - C[..., 0]) * 2.2, 0, 1) * ss(-.4, .5, D) * .5; C = C * (1 - kk[..., None]) + kk[..., None] * np.array([1.12, .99, .74]); wa = ss(.75, .30, ao); mo = np.clip(wa * .45 + ss(.2, -.9, D) * .30, 0, 1) * (.35 + .65 * ss(1.7, .6, Y)); C = C * (1 - mo[..., None]) + mo[..., None] * np.array([.80, 1.12, .62])
A = np.clip(C, .05, None) * Lm[..., None]; g0 = lin(np.asarray(Image.open(G + '/gake.webp').convert('RGB'), 'f4') / 255); MM = (Y > .5) & (Y < 3.3); A *= (g0[MM].mean(0) @ LUM) / ((A @ LUM) * ao**.5)[MM].mean() * .93; me_ = g0[:20, 700:800].mean((0, 1)); F = (ss(4.0, 3.80, Y) * ss(0, 26, np.arange(512))[:, None])[..., None]; A = me_ + (A - me_) * F; Image.fromarray((np.clip(srgb(A), 0, 1) * 255).astype('u1')).save(O + '/c.png')
def kaku(p, mx, md='RGB', q0=80):
    im = Image.open(O + '/' + p[0]).convert(md)
    for q in range(q0, 20, -3):
        im.save(OUT + '/' + p[1], quality=q, method=6)
        if os.path.getsize(OUT + '/' + p[1]) < mx * 1000: break
    print(p[1], '画質', q, os.path.getsize(OUT + '/' + p[1]) // 1000, 'KB')
kaku(('n.png', 'gake2_n.webp'), 205); kaku(('ao.png', 'gake2_ao.webp'), 43, 'L'); kaku(('c.png', 'gake2.webp'), 178)
# --- 差の書き出しと検査
df = np.round((Q - P)[:151] * 1e4).astype('<i2'); df.tofile(OUT + '/gake2.bin'); Q = P.copy(); Q[:151] += df / 1e4
def tri(P): k = np.arange(241 * 401).reshape(241, 401); f = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[1:, :-1]], -1)[:150].reshape(-1, 4); return np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
f = tri(P)
for nm, a in (('元', P), ('新', Q)):
    v = a.reshape(-1, 3); t = BVHTree.FromPolygons(v.tolist(), f.tolist()); ov = np.array(t.overlap(t)); s = (f[ov[:, 0]][:, :, None] == f[ov[:, 1]][:, None]).any((1, 2)); ov = ov[~s & (ov[:, 0] < ov[:, 1])]; nn = np.cross(uni(v[f[:, 1]] - v[f[:, 0]]), uni(v[f[:, 2]] - v[f[:, 0]])); gN = q['N'].reshape(-1, 3)[f[:, 0]]; mv = m.reshape(-1)[f].min(1) > 0; o_ = mv[ov].all(1); print(nm, '突き抜け（組）全体', len(ov), '動かした所どうし', int(o_.sum()), '裏返り 全体', int(((nn * gN).sum(1) < 0).sum()), '動かした所', int((((nn * gN).sum(1) < 0) & mv).sum()))
    if nm == '新' and o_.any(): p = v[f[ov[o_][:, 0]]].mean(1); print('突き抜けの場所', p[::max(1, len(p) // 8)].round(2).tolist())
fix = (P[:151, :, 1] > 3.7) | (P[:151, :, 1] < .55); print('動かさない所の差', np.abs(df[fix]).max(), np.abs(df[:, :7]).max(), np.abs(df[:, 388:]).max())
