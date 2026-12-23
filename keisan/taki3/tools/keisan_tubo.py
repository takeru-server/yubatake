"""滝つぼを広く細かく計算し、湯の粒と泡の粒を全部のコマで残す：python keisan_tubo.py 作業場 [マス(m)=.025] [コマ数=150]
座標 a=湯の飛ぶ向き b=横（＋が西＝世界の -x の側） y=高さ（湯面が0）。原点＝湯が当たる点。東の約1mに岩の列、西と先は、低い堰（湯面の8cm下）を越えて流れ落ち、外で消える（壁にすると湯がたまって泡を押し戻した）"""
import sys, os, math, glob, time, shutil, importlib.util, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('ochi', H + '/../../ochi/tools/make_taki_ochi.py'); O = importlib.util.module_from_spec(sp); sp.loader.exec_module(O)
W = os.path.abspath(sys.argv[1]); h = float(sys.argv[2]) if len(sys.argv) > 2 else .025; NF = int(sys.argv[3]) if len(sys.argv) > 3 else 150
A0, A1, B0, B1, Y0, Y1 = -1.10, 4.05, -1.25, 2.85, -.60, .90; FPS, G, HW = 24, 9.8, .42; VA, VY = 4.63, -5.87; res = round((A1 - A0) / h); VS = 2.5 * (A1 - A0); os.makedirs(W, exist_ok=True)
O.manta_naosu(); import bpy
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start, sc.frame_end = 1, NF; sc.gravity = (0, 0, -G); sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; r = np.random.default_rng(4)
def hako(n, lo, hi): x, y, z = zip(lo, hi); me = bpy.data.meshes.new(n); me.from_pydata([(a, b, c) for c in z for b in y for a in x], [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
def nagare(o, beh, v=None):
    m = o.modifiers.new('f', 'FLUID'); m.fluid_type = 'FLOW'; s = m.flow_settings; s.flow_type = 'LIQUID'; s.flow_behavior = beh; s.surface_distance = 0
    if v: s.use_initial_velocity = True; s.velocity_coord = v
    return s
dom = hako('dom', (A0, B0, Y0), (A1, B1, Y1)); m = dom.modifiers.new('f', 'FLUID'); m.fluid_type = 'DOMAIN'; D = m.domain_settings; D.domain_type = 'LIQUID'; D.resolution_max = res; D.cache_directory = W + '/kari'; D.cache_type = 'REPLAY'; D.cache_frame_start, D.cache_frame_end = 1, NF; D.use_mesh = False; D.use_adaptive_domain = False
for k, v in dict(cache_data_format='OPENVDB', openvdb_cache_compress_type='BLOSC', openvdb_data_depth='16').items(): setattr(D, k, v)
for k in ('use_flip_particles', 'use_spray_particles', 'use_foam_particles', 'use_bubble_particles'):
    if not getattr(D, k): setattr(D, k, True)
D.use_adaptive_timesteps = True; D.cfl_condition = 2; D.timesteps_min = 1; D.timesteps_max = 10; D.flip_ratio = .97; D.particle_number = 2; D.particle_radius = 1.; D.particle_band_width = 3; D.sndparticle_combined_export = 'OFF'; D.sndparticle_life_min = 12; D.sndparticle_life_max = 45; D.sndparticle_sampling_wavecrest = 14; D.sndparticle_sampling_trappedair = 8; D.sndparticle_bubble_buoyancy = 2; D.sndparticle_boundary = 'DELETE'
SA, SB, t_ = A1 - .35, B1 - .35, 2.5 * h      # 堰の外側
nagare(hako('ike', (A0 - .2, B0 - .2, Y0 - .2), (SA - t_ / 2, SB - t_ / 2, 0)), 'GEOMETRY')
def kabe(n, lo, hi): m = hako(n, lo, hi).modifiers.new('f', 'FLUID'); m.fluid_type = 'EFFECTOR'; m.effector_settings.surface_distance = 0
kabe('seki0', (SA - t_, B0 - .2, Y0 - .2), (SA, SB, -.08)); kabe('seki1', (A0 - .2, SB - t_, Y0 - .2), (SA, SB, -.08))
for i, (lo, hi) in enumerate([((SA + .02, B0 - .1, Y0 - .1), (A1 + .1, B1 + .1, .6)), ((A0 - .1, SB + .02, Y0 - .1), (A1 + .1, B1 + .1, .6))]): nagare(hako(f'nuki{i}', lo, hi), 'OUTFLOW')
def iwa(c, R):      # 岩：でこぼこの球
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=c); o = bpy.context.object; p = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', p); p = p.reshape(-1, 3); p *= (1 + .18 * np.sin(p @ r.normal(size=(3, 3)) * 2.4 + r.uniform(0, 6, 3)).sum(1) / 1.7)[:, None] * R; o.data.vertices.foreach_set('co', p.ravel()); m = o.modifiers.new('f', 'FLUID'); m.fluid_type = 'EFFECTOR'; m.effector_settings.surface_distance = 0
IWA = [((a, -1.18 + r.uniform(-.05, .07), -.08 + r.uniform(-.06, .06)), (r.uniform(.26, .34), r.uniform(.20, .28), r.uniform(.28, .40))) for a in np.arange(-1.1, 3.6, .46)] + [((-1.12, b, -.05), (.30, .32, .42)) for b in np.arange(-.8, 2.4, .5)]      # 東の岩の列と、樋の下の岩
[iwa(*q) for q in IWA]
ys = Y1 - .16; vy = -math.sqrt(VY * VY - 2 * G * ys); a0 = -VA * (-VY + vy) / G; n = 14; w = 2 * HW / n; th = max(.05, 2 * h)
for i in range(n):      # 落ちてくる湯：幅を14に分け、塊ごとに押し出す（薄い所・切れる所がある）。向きも少しずつ変える
    o = hako(f'yu{i}', (a0 - th / 2, -HW + i * w, ys - th / 2), (a0 + th / 2, -HW + (i + 1) * w, ys + th / 2)); s = nagare(o, 'INFLOW', (VA, 0, vy)); on = True; j = r.uniform(0, 9)
    for f in range(1, NF + 1):
        q = r.random() < (.72 if on else .40)
        if f == 1 or q != on: on = q; s.use_inflow = on; s.keyframe_insert('use_inflow', frame=f)
        s.velocity_coord = (VA + r.normal() * .35, r.normal() * .45, vy + r.normal() * .35); s.keyframe_insert('velocity_coord', frame=f)
    for fc in o.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
bpy.context.view_layer.update(); t0 = time.time(); LO, SP = np.array([A0, B0, Y0]) - .1, 5.4; u16 = lambda x: np.uint16(np.clip((x - LO) / SP * 65535, 0, 65535).round())      # 位置＝値/65535*5.4+LO
for f in range(1, NF + 1):
    sc.frame_set(f); e = dom.evaluated_get(bpy.context.evaluated_depsgraph_get()); S = {}
    for ps in e.particle_systems:
        c = len(ps.particles); x = np.empty(c * 3, 'f4'); v = np.empty(c * 3, 'f4'); ps.particles.foreach_get('location', x); ps.particles.foreach_get('velocity', v); x, v = x.reshape(-1, 3), v.reshape(-1, 3) * VS; g = x[:, 2] > -.25 if ps.settings.type == 'FLIP' else np.isfinite(x[:, 0]) & (np.abs(x[:, 0]) < 9); S[ps.settings.type] = (x[g], v[g])
    np.savez(f'{W}/t{f:04d}.npz', **{k: u16(x) for k, (x, v) in S.items()}, **{k + '_v': v.astype('f2') for k, (x, v) in S.items()})
    if f < 4 or f % 10 == 0: print(f, {k: len(v[0]) for k, v in S.items()}, f'{time.time()-t0:.0f}秒', flush=True)
    for q in glob.glob(W + '/kari/**/*_[0-9][0-9][0-9][0-9].*', recursive=True):
        if int(os.path.basename(q).rsplit('.', 1)[0][-4:]) < f - 3: os.remove(q)
shutil.rmtree(W + '/kari', ignore_errors=True); print('できた', flush=True); os._exit(0)
