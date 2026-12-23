"""焼き込みの結果（assets/yuji か yuji_s）を読んで、確かめる絵を描く。使い方：python kakunin_yuji.py [kan=1] [w=1280] → kakunin/
画面と同じ「絵の色 × 頂点の色 × 焼いた光」だけを描く（まわりの建物・人・湯気・追加の照明は無い）。明るさの倍率は goza.js に近い値で、画面そのものではない"""
import os, sys, json, math, numpy as np, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); ARG = dict(a.split('=', 1) for a in sys.argv[1:]); NA = 'yuji_s' if ARG.get('kan') == '1' else 'yuji'
M0 = os.path.abspath(f'{HERE}/../assets/{NA}'); D = os.path.abspath(f"{ARG['dir']}/{NA}") if 'dir' in ARG else M0;      # dir=../tsuyosa/1.5 で、強さ違いの焼き絵を見る（石の絵は assets の物）
G = os.path.abspath(f'{HERE}/../assets/goza'); OUT = ARG.get('out') or os.path.abspath(f'{HERE}/../kakunin'); os.makedirs(OUT, exist_ok=True)
J = json.load(open(f'{D}/{NA}.json')); B = open(f'{D}/{NA}.bin', 'rb').read(); fb = lambda t, n, o: np.frombuffer(B, t, n, o)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; mats = []
def mat(k):
    m = bpy.data.materials.new(k); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); N = T.nodes.new; L = T.links.new; out = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); mx = N('ShaderNodeMixShader'); L(N('ShaderNodeNewGeometry').outputs['Backfacing'], mx.inputs[0]); L(e.outputs[0], mx.inputs[1]); L(N('ShaderNodeBsdfTransparent').outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])      # 画面と同じく、裏側の面は描かない
    def img(p, uv, cs):
        q = N('ShaderNodeTexImage'); q.image = bpy.data.images.load(p); q.image.colorspace_settings.name = cs; u = N('ShaderNodeUVMap'); u.uv_map = uv; L(u.outputs[0], q.inputs[0]); return q
    def mul(a, b, op='MULTIPLY'): x = N('ShaderNodeVectorMath'); x.operation = op; L(a, x.inputs[0]); (L(b, x.inputs[1]) if hasattr(b, 'node') else setattr(x.inputs[1], 'default_value', b)); return x.outputs[0]
    c = img(f'{M0}/mono.webp' if k == 'mono' else f'{G}/{k}.webp', 'uv', 'sRGB').outputs[0]; v = N('ShaderNodeVertexColor'); v.layer_name = 'col'; c = mul(c, v.outputs[0]); R = {}
    for nm, g in (('hi', 1.8), ('yo', 2.6)): h = img(f'{D}/{nm}.webp', 'uv2', 'Non-Color').outputs[0]; s = J[nm] * g; R[nm] = mul(mul(mul(h, h), (s, s, s)), c)
    gl = N('ShaderNodeAttribute'); gl.attribute_name = 'glow'; R['yo'] = mul(R['yo'], mul(gl.outputs['Vector'], (1, .8, .56)), 'ADD'); mats.append((T, e, R)); return m
for m in J['m']:      # 表と裏が同じ位置に重なる面（スマホ用の格子）を描き分けるため、向きの方へ0.2mmずらして読む
    n = m['n']; p = fb('<u2', n * 3, m['pos']).reshape(-1, 3) * np.array(J['sc']) + np.array(J['mn']); p = p + fb('i1', n * 3, m['nor']).reshape(-1, 3) / 127 * .0002; i = fb('<u4' if m['big'] else '<u2', m['t'], m['idx']).astype(int); c = fb('u1', n * 4, m['col']).reshape(-1, 4) / 255
    me = bpy.data.meshes.new(m['k']); me.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).tolist(), [], i.reshape(-1, 3).tolist()); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi)
    for nm, u in (('uv', fb('<f4', n * 2, m['uv']).reshape(-1, 2)), ('uv2', fb('<u2', n * 2, m['uv2']).reshape(-1, 2) / 65535)): me.uv_layers.new(name=nm).data.foreach_set('uv', u[vi].astype('f4').ravel())
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([c[:, :3] * J['col'], np.ones((n, 1))]).astype('f4').ravel()); a = me.attributes.new('glow', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.repeat(c[:, 3:4] * J['glow'], 3, 1).astype('f4').ravel())
    me.materials.append(mat(m['k'])); o = bpy.data.objects.new(m['k'], me); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(ARG.get('n', 24)); sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.transparent_max_bounces = 64; sc.view_settings.view_transform = 'Standard'; W = int(ARG.get('w', 1280)); sc.render.resolution_x = W; sc.render.resolution_y = W * 9 // 16; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(ARG.get('th', 4)); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
from mathutils import Vector
sys.path.insert(0, HERE); from yuji_kata import T0, T1, tori_y, mid
b3 = lambda x, y, z: Vector((x, -z, y)); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
q0, q1 = mid(T0, T1, .06), mid(T0, T1, .6); V_ = {'hiroba': ((-9.5, 10.3, -57.5), (-25.5, 10.6, -77.), 62), 'tsuro': ((q0[0], tori_y(*q0) + 1.6, q0[1]), (q1[0], tori_y(*q1) + 1.55, q1[1]), 72), 'ue': ((-6, 27, -56), (-25, 9.5, -78), 62), 'naka': ((-38.3, 13.0, -80.6), (-30.8, 12.7, -86.5), 75)}
if 'mi' in ARG: V_ = {f'mi{i}': eval(v) for i, v in enumerate(ARG['mi'].split(';'))}      # 見る所を足す：mi=((x,y,z),(x,y,z),角度);…
for nm, (a, b, fv) in V_.items():
    cam.location = b3(*a); cam.rotation_euler = (b3(*b) - b3(*a)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(fv); cam.data.clip_start = .05
    for t in ('hi', 'yo'):
        for T, e, R in mats: T.links.new(R[t], e.inputs[0])
        bg.inputs[0].default_value = (.62, .72, .82, 1) if t == 'hi' else (.012, .016, .03, 1); sc.render.filepath = f'{OUT}/{NA}_{nm}_{"hiru" if t == "hi" else "yoru"}.jpg'; bpy.ops.render.render(write_still=True)
sys.stdout.flush(); os._exit(0)
