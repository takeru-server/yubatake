"""写真 1129-10・15 と同じ向きのカメラを、崖の模型の滝の位置から解く（13 は樋から解いた前の値）→ muki.json。画素は 2400×1350"""
import json, sys, os, numpy as np; from scipy.optimize import least_squares; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kamera0 as K
P = np.fromfile(sys.argv[1], '<f4').reshape(241, 401, 3)
def pt(x, y): q = P[10:135].reshape(-1, 3); d = np.hypot((q[:, 0] - x), (q[:, 1] - y)); g = d < .12; return q[g][np.argmax(q[g][:, 2])]      # その x・高さの、いちばん手前の面
B = K.B; TEN = {'10': [((0, 3.5), (605, 615)), ((.05, .6), (585, 1050)), ((3., 3.5), (1351, 560)), ((3., .6), (1335, 1071)), ((5.5, 3.5), (1826, 600)), ((5.4, .6), (1826, 1080))],
 '15': [((0, 3.5), (975, 625)), ((.05, .6), (840, 960)), ((3., 3.5), (1528, 600)), ((3., .6), (1262, 1300)), ((5.3, 3.4), (2290, 700)), ((-1.6, .6), (690, 835))]}
o = {'13': [3.5810770288943945, 3.227717097822539, 34.40274313738014, -2.8710160225314305, -0.0024644541898777815, 0.013706763619618109, 1647.3926589234914]}
for k, T in TEN.items():
    X = np.array([pt(*t[0]) for t in T]); U = np.array([t[1] for t in T], float); b = None; print(X.round(2).tolist())
    LB, UB = np.array([-6, 1.5, 24, -7, -.6, -.08, 1400]), np.array([14, 7, 40, 7, .6, .08, 1900.])
    if k == '15': LB[1], UB[0] = 4.2, 6.6      # 模型の右の壁（x 7 より外）に隠れない所から
    for c in [(x, y, z) for x in (1, 4, 8, 11) for y in (2, 4) for z in (26, 30, 34)]:
        f = np.array([2, 2, 24.5]) - c; q0 = np.clip([*c, np.arctan2(f[0], f[2]), 0, 0, 1650], LB, UB)
        r = least_squares(lambda q: np.r_[(K.ut(q, X) - U).ravel(), (q[6] - 1650) / 10, q[5] * 300], q0, bounds=(LB, UB), loss='soft_l1', f_scale=20, max_nfev=300)
        if b is None or r.cost < b.cost: b = r
    print(k, b.x.round(2).tolist(), np.linalg.norm(K.ut(b.x, X) - U, axis=1).round()); o[k] = b.x.tolist()
for k, e, t in (('yokoR', (4.3, 2.2, 25.9), (1.3, 1.9, 25.0)), ('yokoL', (-3.6, 2.2, 29.6), (-1.0, 1.9, 27.6))):      # 横から（目の高さ＝湯面のそばの地面＋1.6m、約3m）
    f = np.array(t) - e; o[k] = [*e, float(np.arctan2(f[0], f[2])), float(np.arctan2(f[1], np.hypot(f[0], f[2]))), 0, 1650]
json.dump(o, open(sys.argv[2], 'w'))
