"""崖だけを描く：python kaku.py 位置.bin 出力の頭 向き(10,13,15,yoko…) [色 向き 陰]。日なた＋空。位置.bin は float32 の 241×401×3"""
import bpy, sys, json, os, numpy as np; from mathutils import Matrix
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import kamera0 as K
pos, out, mu = sys.argv[1], sys.argv[2], sys.argv[3].split(','); tex = sys.argv[4:]; P = np.fromfile(pos, '<f4').reshape(241, 401, 3)
def ax(a): return np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)      # 世界（y上）→ Blender（z上）
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def ami(P, R=241, C=401):
    v = ax(P).reshape(-1, 3); i = np.arange(R * C).reshape(R, C); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    a, b, c, d = v[q[:, 0]], v[q[:, 1]], v[q[:, 2]], v[q[:, 3]]
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])      # 三角の割り方は画面と違うかもしれない
    m = bpy.data.meshes.new('g'); m.from_pydata(v.tolist(), [], t.tolist()); uv = m.uv_layers.new(name='u'); jj, ii = np.divmod(np.arange(R * C), C); U = np.stack([(ii / (C - 1) * 1535 + .5) / 1536, (jj / (R - 1) / .56 * 511 + .5) / 512], -1)
    uv.data.foreach_set('uv', U[t.ravel()].astype('f4').ravel()); m.polygons.foreach_set('use_smooth', [True] * len(t)); m.update(); o = bpy.data.objects.new('g', m); S.collection.objects.link(o); return o
o = ami(P); M = bpy.data.materials.new('m'); M.use_nodes = True; N = M.node_tree; b = N.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75; b.inputs['Base Color'].default_value = (.32, .31, .28, 1); o.data.materials.append(M)
def im(f, c): n = N.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.abspath(f)); n.image.colorspace_settings.name = c; n.extension = 'EXTEND'; return n
if tex:
    col = im(tex[0], 'sRGB') if tex[0] != '-' else None; x = N.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (1, 1, 1, 1); x.inputs[6].default_value = (.32, .31, .28, 1)
    if col: N.links.new(col.outputs[0], x.inputs[6])
    if len(tex) > 2: a = im(tex[2], 'Non-Color'); N.links.new(a.outputs[0], x.inputs[7])
    N.links.new(x.outputs[2], b.inputs['Base Color']); n = im(tex[1], 'Non-Color'); m = N.nodes.new('ShaderNodeNormalMap'); m.uv_map = 'u'; N.links.new(n.outputs[0], m.inputs['Color']); N.links.new(m.outputs[0], b.inputs['Normal'])
w = bpy.data.meshes.new('w'); w.from_pydata([(-30, -60, .55), (30, -60, .55), (30, -10, .55), (-30, -10, .55)], [], [(0, 1, 2, 3)]); wo = bpy.data.objects.new('w', w); S.collection.objects.link(wo); W = bpy.data.materials.new('w'); W.use_nodes = True; W.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .16, .13, 1); W.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .15; w.materials.append(W)
wl = bpy.data.worlds.new('s'); wl.use_nodes = True; wl.node_tree.nodes['Background'].inputs[0].default_value = (.60, .72, .95, 1); wl.node_tree.nodes['Background'].inputs[1].default_value = .7; S.world = wl
L = bpy.data.lights.new('l', 'SUN'); L.energy = 3.0; L.angle = .01; L.color = (1, .93, .82); lo = bpy.data.objects.new('l', L); d = ax(np.array([.62, .62, .48])); from mathutils import Vector; lo.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(lo)
q = json.load(open(H + '/muki.json')); S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = False; S.render.resolution_x, S.render.resolution_y = 1200, 675; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.cycles.max_bounces = 3
for k in mu:
    c = np.array(q[k]); r = K.R(*c[3:6]); a, u, f = [ax(e) for e in r]; cam = bpy.data.cameras.new(k); cam.sensor_width = 36; cam.lens = 36 * c[6] / 2400; cam.clip_start = .05; O = bpy.data.objects.new(k, cam); M4 = np.eye(4); M4[:3, 0], M4[:3, 1], M4[:3, 2], M4[:3, 3] = a, u, -f, ax(c[:3]); O.matrix_world = Matrix(M4.tolist()); S.collection.objects.link(O); S.camera = O; S.render.filepath = os.path.abspath(f'{out}_{k}.png'); bpy.ops.render.render(write_still=True)
