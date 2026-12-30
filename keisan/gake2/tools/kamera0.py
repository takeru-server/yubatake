"""写真 1129-13・1129-15 のカメラを、樋（main.js の CH の寸法）の角の画素から逆算する → kamera.json。座標は世界（x,y,z）、画素は 2400×1350"""
import json, numpy as np; from scipy.optimize import least_squares
A, B = np.array([-3.2, 4.12, 23.6]), np.array([-3.0, 1.95, 27.4]); d = (B - A) / np.linalg.norm(B - A); s = np.cross([0, 1, 0], d); s /= np.linalg.norm(s); u = np.cross(d, s); L = np.linalg.norm(B - A)      # s=+x の側
DH = d * (1, 0, 1) / np.linalg.norm(d * (1, 0, 1)); jv = d * 5.334; tj = (jv[1] + (jv[1]**2 + 19.6 * (B[1] - .55))**.5) / 9.8; HIT = B + jv * tj - np.array([0, 4.9 * tj * tj, 0])      # 着水点（写真では水煙の中。見当の画素）
P = lambda t, a, h: A + d * t + s * a + u * h
TEN = {'13': [(P(L + .1, .54, .36), (377, 882)), (P(L + .1, .54, -.24), (433, 957)), (P(L + .1, -.54, .36), (208, 868)), (P(L + .1, -.54, -.24), (242, 918)), (np.array([-3.2 + .87, 5.23, 23.7]), (822, 410)), (np.array([-3.2 - .87, 5.23, 23.7]), (597, 412)), (P(1.05, .73, .49), (728, 483)), (P(1.05, -.73, .49), (518, 484))],
       '15': [(P(L + .1, .54, .36), (694, 576)), (P(L + .1, .54, -.24), (736, 620)), (HIT, (632, 736)), (HIT + 2.6 * DH, (420, 742)), (np.array([-3.2 + .66, 5.2, 23.6]), (1070, 204)), (np.array([-3.2 - .66, 5.2, 23.6]), (1034, 204)), (A + d * 1.05 + np.array([.64, .42, 0]), (930, 297)), (np.array([-4.1, 4.62, 16.55]), (1440, 205))]}
def R(y, p, r): cy, sy, cp, sp, cr, sr = np.cos(y), np.sin(y), np.cos(p), np.sin(p), np.cos(r), np.sin(r); f = np.array([sy * cp, sp, cy * cp]); a = np.cross(f, [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(a, f); return np.array([a * cr + b * sr, b * cr - a * sr, f])
def ut(q, X): v = (np.atleast_2d(X) - q[:3]) @ R(*q[3:6]).T; return np.c_[1200 + q[6] * v[:, 0] / v[:, 2], 675 - q[6] * v[:, 1] / v[:, 2]]
if __name__ == '__main__':
    o = {}
    for k, T in TEN.items():
        w = np.array([1, 1, 1, .7, .1, .1, .1, .1])[:, None] if k == '15' else 1      # 15 は、柱と枠の位置が画面の模型と写真でくい違うので、樋の口・着水点・湯面を主に使う
        X, U = np.array([t[0] for t in T]), np.array([t[1] for t in T], float); best = None; LB, UB = np.array([-20, 1.7, 20, -7, -.5, -.06, 1500]), np.array([25, 6, 45, 7, .5, .06, 1900.])
        for c in [(x, y, z) for x in ((0, 3, 6) if k == '13' else (3, 7, 11)) for y in (1.6, 2.4, 4) for z in ((31, 35, 39) if k == '13' else (24, 28, 33))]:
            f0 = np.array([-1, 3, 22]) - c if k == '13' else np.array([-3, 3, 22]) - c; q0 = [*c, np.arctan2(f0[0], f0[2]), 0, 0, 1750]
            r = least_squares(lambda q: np.r_[((ut(q, X) - U) * w).ravel(), (q[6] - 1750) / 15, q[5] * 400, (q[1] - 3.5) * 4], np.clip(q0, LB, UB), bounds=(LB, UB), loss='soft_l1', f_scale=12, max_nfev=400)      # 焦点は、スマホの広い側のレンズ（横約69度）に近い値へ軽く寄せる
            if best is None or r.cost < best.cost: best = r
        q = best.x; print(k, q.round(3).tolist(), '画素のずれ', np.linalg.norm(ut(q, X) - U, axis=1).round(1).tolist()); o[k] = q.tolist()
    json.dump(o, open('kamera.json', 'w'))
