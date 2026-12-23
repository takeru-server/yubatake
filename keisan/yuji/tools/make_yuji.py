# 湯路広場の前半（段々の床・石積み・階段・屋根つき通路・足元の灯）を作り、光を焼き込む。平面と高さは yuji_kata.py
# 実行：python make_yuji.py shape [kan=1]                    … 形だけ（bpy は要らない）。焼き込みの絵は仮の一様な明るさ
#       python make_yuji.py bake [lm=1024] [n=64] [th=4] [kan=1]  … 焼き込む（Windows は blender_env の Blender 4.5、Linux は PyPI の bpy）
#       kan=1 はスマホ用の簡単な形 → assets/yuji_s/。付けなければ assets/yuji/
# 入力：この台本、yuji_kata.py、make_goza.py、make_goza_bake.py、make_yuji_tex.py、assets/scene.json、assets/goza/ki.webp、assets/yuji/mono.webp だけ
# 座標は世界と同じ（x, y, z）。部品（箱・壁の面・板・焼き込み面の並べ方）は make_goza.py の前半と後半を読んで使う
import os, sys, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read(); G_ = rd('make_goza.py'); BK = rd('make_goza_bake.py')
KAN = 'kan=1' in sys.argv[1:]; NA = 'yuji_s' if KAN else 'yuji'
def kae(s, *p):
    for a, b in p: assert a in s, '見つからない: ' + a; s = s.replace(a, b)
    return s
exec(kae(G_[:G_.index('# ========== 形 ==========')], ("'assets', 'goza')", f"'assets', '{NA}')"), ('A0 = np.array([9.3, 0, -88.4]); E_ = np.array([31.2 - 9.3, 0, -76.6 + 88.4])', 'A0 = np.zeros(3); E_ = np.array([1., 0, 0])'), ('(k, 3)), 0, 2)', '(k, 3)), 0, 3.2)')))
import yuji_kata as Q; from yuji_kata import *
from make_yuji_tex import MM as MY
os.makedirs(OUT, exist_ok=True)
def muv(k, a=0, b=0, c=1, d=1): x, y, w, h = MY[k]; x += 1.5; y += 1.5; w -= 3; h -= 3; return [(x + a * w) / 2048, 1 - (y + (1 - b) * h) / 2048, (x + c * w) / 2048, 1 - (y + (1 - d) * h) / 2048]
MM = MY
up = V(0, 1, 0); L2 = lambda a, b: math.dist(a, b); lerp = lambda a, b, t: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; v3 = lambda p, y: V(p[0], y, p[1]); HA = np.array([1.0, 1.0, .98])
def uva(k, l, w): x, y, a, b = MY[k]; fu = min(1, l / 2.0); fv = min(1, w / .24); u = rng.random() * (1 - fu); v = rng.random() * (1 - fv); return muv(k, u, v, u + fu, v + fv)
def ishibako(C, X, Y, Z, key, faces='xXYzZ', dens=8, col=1, bev=.0):   # 切った石。上の角を落とす
    C, A = V(*C), [V(*X), V(*Y), V(*Z)]; b = 0 if KAN else bev; t = col * rng.uniform(.92, 1.08); l = [np.linalg.norm(a) for a in A]; e = [a / q for a, q in zip(A, l)]; yb = e[1] * b
    for f, P, U, O in (('x', C, A[2], -e[0]), ('X', C + A[0], A[2], e[0]), ('z', C, A[0], -e[2]), ('Z', C + A[2], A[0], e[2])):
        if f not in faces: continue
        lu = np.linalg.norm(U); quad('mono', P, U, A[1] - yb, O, uva(key, lu, l[1]), None, dens, t)
        if b: quad('mono', P + A[1] - yb, U, yb - O * b, O + up, uva(key, lu, .03), None, dens, t * 1.08)
    i = lambda f: b if f in faces else 0
    if 'Y' in faces: quad('mono', C + A[1] + e[0] * i('x') + e[2] * i('z'), e[0] * (l[0] - i('x') - i('X')), e[2] * (l[2] - i('z') - i('Z')), up, uva(key, l[0], l[2]), None, dens, t)
# ---------- 床 ----------
def mimi(P):   # 多角形を三角形に分ける（耳を切る）
    n = len(P); I = list(range(n)); ar = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); I = I if ar > 0 else I[::-1]; T = []; cr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); g = 0
    while len(I) > 3 and g < 9999:
        g += 1
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(a, b, c) <= 1e-7: continue
            if any(cr(a, b, q) >= -1e-9 and cr(b, c, q) >= -1e-9 and cr(c, a, q) >= -1e-9 for q in I if q not in (a, b, c) and P[q] not in (P[a], P[b], P[c])): continue
            T.append((a, b, c)); I.pop(k); break
        else: I.pop(min(range(len(I)), key=lambda k: abs(cr(I[k - 1], I[k], I[(k + 1) % len(I)]))))
    return T + [tuple(I)]
def yuka(P, y, dens=9, col=1):   # y＝高さか、高さを返す関数
    P = [q for i, q in enumerate(P) if L2(q, P[i - 1]) > 1e-3]; T = mimi(P); H_ = y if callable(y) else lambda x, z: y; p = np.array([[x, H_(x, z), z] for x, z in P]); uv = np.array([[ez(x, z)[0] / N, 1 - ez(x, z)[1] / N] for x, z in P]); a = np.array([[x * EV[0] + z * EV[1], x * EU[0] + z * EU[1]] for x, z in P]); lo, hi = a.min(0), a.max(0)
    q = lambda v, u: (lambda x, z: V(x, H_(x, z), z))(EV[0] * v + EU[0] * u, EV[1] * v + EU[1] * u); O = q(*lo); c = chart(O, q(hi[0], lo[1]) - O, q(lo[0], hi[1]) - O, dens); n = nrm(np.cross(q(hi[0], lo[1]) - O, q(lo[0], hi[1]) - O)); emit('mono', p, np.tile(n, (len(p), 1)), uv, c, on(c, p), np.ones(3) * col, [i for t in T for i in (t[0], t[2], t[1])])
for k, P in YUKA.items(): yuka(P, Y[k[:2]] if k != 'K' else Y['K'])
o_ = nrm(V(SOTO_T[0][0] - UCHI_T[0][0], 0, SOTO_T[0][1] - UCHI_T[0][1])); SO = [[p[0] + o_[0] * .55, p[1] + o_[2] * .55] for p in SOTO_T]; yuka([SO[0], UCHI_T[0], UCHI_T[1], SO[1]], tori_y, 7); yuka([SO[1], UCHI_T[1], SOTO_T[1]], lambda x, z: TY1, 6)      # 通り沿い：石畳の坂
q0, q1 = [V(*T0, 0)[:2] - V(T1[0] - T0[0], T1[1] - T0[1], 0)[:2] / L2(T0, T1) * d for d in (0, 1.3)]; dq = q1 - q0; yuka([SO[0], (V(*SO[0], 0)[:2] + dq).tolist(), (V(*UCHI_T[0], 0)[:2] + dq).tolist(), UCHI_T[0]], lambda x, z: TY0 - .20 * min(1, max(0, ((x - q0[0]) * dq[0] + (z - q0[1]) * dq[1]) / (dq @ dq))), 6)      # 門の前を道の高さへ下げる
for s0, s1, y in ((-.4, 1.5, 9.26), (3.3, 6.2, 10.16)): yuka([gp(s0, -GW), gp(s0, GW), gp(s1, GW), gp(s1, -GW)], y, 8)
# ---------- 石積み ----------
def men4(m, P, n, uv, dens, col=1):   # 四角でもゆがんでいてもよい面。P＝4点、n＝外向き
    P = np.array(P, float); a = np.cross(P[1] - P[0], P[2] - P[0]); a = a if a @ a > 1e-12 else np.cross(P[2] - P[0], P[3] - P[0]); c = chart(P[0], P[1] - P[0], P[3] - P[0], dens) if a @ n > 0 else chart(P[1], P[0] - P[1], P[2] - P[1], dens); x0, y0, x1, y1 = uv; emit(m, P, np.tile(nrm(V(*n)), (4, 1)), np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), c, on(c, P), np.ones(3) * col, [0, 1, 2, 0, 2, 3] if a @ n > 0 else [0, 2, 1, 0, 3, 2])
def kasaishi(p, q, Mp, Mq, n, f, w, t, ha, hb):   # 石垣の上の黒い石。p→q＝石垣の線、Mp・Mq＝両端の外向き、f＝前へ出す、w＝奥行き。となりの石とは、すき間なく並べる
    c = HA * 1.25 * rng.uniform(.92, 1.08); l = np.linalg.norm(q - p); b = 0 if KAN else .012; T = up * t; F, G, B0, B1 = p + Mp * f, q + Mq * f, p - Mp * w, q - Mq * w; men4('mono', [F, G, G + T - up * b, F + T - up * b], n, uva('kuro', l, t), 9, c)
    if b: men4('mono', [F + T - up * b, G + T - up * b, G + T - Mq * b, F + T - Mp * b], n + up, uva('kuro', l, .03), 9, c * 1.08)
    men4('mono', [F + T - Mp * b, G + T - Mq * b, B1 + T, B0 + T], up, uva('kuro', l, w + f), 9, c); e = nrm(q - p)
    if ha: men4('mono', [F, B0, B0 + T, F + T], -e, uva('kuro', w, t), 9, c)
    if hb: men4('mono', [G, B1, B1 + T, G + T], e, uva('kuro', w, t), 9, c)
WR = [0.]
# 焼く面は、石の一番出っ張った所に沿わせて傾ける（o0＝下、o1＝上）。前は壁の線から2cmの所に立てていて、最大11cm出っ張る石の中に埋もれ、黒いにじみができた
def tsumi(L, y0, y1, dens=9, kasa=1, hana=.03, hi=None, w=.34, ran=.035, ura=0):
    """石積み。L＝線（進む向きの左が表）。y0,y1＝下と上（数か、(x,z) の関数）。kasa＝上に黒い石を載せる"""
    f0 = y0 if callable(y0) else lambda x, z: y0; f1 = y1 if callable(y1) else lambda x, z: y1; tk = .06 if kasa else 0; k = f'taka{int(rng.integers(0, 2))}'; WR[0] = rng.random() * 8; st = .9 if KAN else .45
    L = [p for i, p in enumerate(L) if not i or L2(p, L[i - 1]) > .02]; NN = [nrm(V(a[1] - b[1], 0, b[0] - a[0])) for a, b in zip(L, L[1:])]; MI = [NN[0]] + [(a + b) / max(.7, 1 + a @ b) for a, b in zip(NN, NN[1:])] + [NN[-1]]      # MI＝折れ目での、となりの面とそろう外向き（前は面ごとに外へ出していて、折れ目にすき間があった）
    for z_, (a, b) in enumerate(zip(L, L[1:])):
        l = L2(a, b); Ma, Mb = MI[z_], MI[z_ + 1]
        e = nrm(V(b[0] - a[0], 0, b[1] - a[1])); n = V(-e[2], 0, e[0]); m = max(1, round(l / st)); ya, yb = f0(*a) - .12, f0(*b) - .12; ta, tb = f1(*a) - tk, f1(*b) - tk
        if max(ta - ya, tb - yb) < .14: continue
        o0, o1 = .05 + ran + .004, ran * .3 + .012; c = chart(v3(a, min(ya, yb)) + n * o0, e * l, up * (max(ta, tb) - min(ya, yb)) + n * (o1 - o0), dens); q = [0] + [rng.uniform(-ran, ran) for _ in range(m - 1)] + [0]
        for i in range(m):
            s0, s1 = l * i / m, l * (i + 1) / m; u0 = WR[0] % 8 / 8; u1 = u0 + (s1 - s0) / 8
            if u1 > 1: u0 = 0; u1 = (s1 - s0) / 8; WR[0] = 0
            WR[0] += s1 - s0; g = lambda s, i: (v3(a, 0) + e * s, ya + (yb - ya) * s / l, ta + (tb - ta) * s / l, q[i]); (p0, b0, t0, r0), (p1, b1, t1, r1) = g(s0, i), g(s1, i + 1); h = max(t0 - b0, t1 - b1)
            if min(t0 - b0, t1 - b1) < .03: continue
            B_, T_ = max(0, .97 - h), .97
            n0, n1 = Ma if i == 0 else n, Mb if i == m - 1 else n; P = np.array([p0 + up * b0 + n0 * (.05 + r0), p1 + up * b1 + n1 * (.05 + r1), p1 + up * t1 + n1 * r1 * .3, p0 + up * t0 + n0 * r0 * .3]); x0, v0, x1, v1 = muv(k, u0, B_, u1, T_); nn = np.array([nrm(n - e * (r - 0) * 3) for r in (r0, r1, r1, r0)]); emit('mono', P, nn, np.array([[x0, v0], [x1, v0], [x1, v1], [x0, v1]]), c, on(c, P), np.ones(3) * rng.uniform(.94, 1.06), [0, 1, 2, 0, 2, 3] if np.cross(e, up) @ n > 0 else [0, 2, 1, 0, 3, 2])
        if ura: quad('mono', v3(b, yb) - n * .3, -e * l, up * (tb - yb), -n, muv(k, .1, max(0, .97 - (tb - yb)), min(1, .1 + l / 8), .97), None, 5)
        if kasa:      # 段の先の黒い御影石：約1mずつ。角を少し落とす
            m = max(1, round(l / (2.2 if KAN else 1.05)))
            for i in range(m):
                s0, s1 = l * i / m, l * (i + 1) / m; h = lambda s: ta + (tb - ta) * s / l; o = hana + rng.uniform(-.004, .006); kasaishi(v3(a, h(s0)) + e * s0, v3(a, h(s1)) + e * s1, Ma if i == 0 else n, Mb if i == m - 1 else n, n, o, w - hana, tk + .012, z_ == 0 and i == 0, z_ == len(L) - 2 and i == m - 1)
for A_, B_, a, m_, b in ((A2, B2, 'F1', 'M2', 'F2'), (A3, B3, 'F2', 'M3', 'F3'), (A4, B4, 'F3', 'M4', 'F4')):
    for q in 'sl': tsumi(A_[q], Y[a], Y[m_]); tsumi(B_[q], Y[m_], Y[b])
gH = lambda x, z: Hw(x, z) - .12
tsumi(W1['s'], gH, Y['F1'] + .22, 11, 1, .05, w=.42, ran=.06, ura=0); tsumi([[p[0] - .30, p[1] - .34] for p in W1['s']][::-1], Y['F1'], Y['F1'] + .22, 6, 0); tsumi(W1['l'], gH, Y['F1'], 11)
P_ = [lerp(*W1['l'][:2], .12), *W1['l'][1:3], lerp(*W1['l'][2:4], .3)]; n_ = V(.83, 0, .56); BE = [[p[0] + n_[0] * .42, p[1] + n_[2] * .42] for p in P_]; tsumi(BE, gH, lambda x, z: Hw(x, z) + .20, 9, 1, .02, w=.44); tsumi([W1['l'][-1], [-4.45, -77.95]], gH, Y['F1'], 6)      # 前の低い段（腰かけ）
tsumi(MIGI[:-1], gH, Y['F1'], 7, 0)
E4 = B4['s'][0]; tT = lambda x, z: tori_y(x, z)
for a, b, y in ((lerp(*UCHI_T[::-1], .15 / 1.0 * .95), E4, Y['F4']), (E4, A4['s'][0], Y['M4']), (A4['s'][0], B3['s'][0], Y['F3']), (B3['s'][0], A3['s'][0], Y['M3']), (A3['s'][0], B2['s'][0], Y['F2']), (B2['s'][0], A2['s'][0], Y['M2'])): tsumi([b, a][::-1], tT, y, 8)      # 段々の、通り沿いの通路に向く縁
tsumi([lerp(*UCHI_T[::-1], .14), UCHI_T[1]], Y['F4'], tT, 6)
KU = [UCHI_T[1], k0]; tsumi(KU, Y['F4'], Y['K'], 9); tsumi([k1, *UCHI_N[2:], gp(8.6, -GW)], Y['F4'], Y['K'], 9)      # 中村屋側の通路の縁
SN = [[p[0] - .30 * .7, p[1] - .30 * .7] for p in SOTO_N]; tsumi(SN[:5] + [[-31.7, -90.3], [-29.6, -93.5]], Y['K'], Y['K'] + .92, 9, 1, .02, w=.40, ura=1)      # 通路の後ろの石垣
# 源泉閣側の通路の両わき：床の高さが段々とちがう所を石でふさぐ
def g_y(s):
    if s < -.4: return Y['F1']
    for a, b, n, y0, y1 in GD:
        if a <= s <= b: return y0 + (y1 - y0) * min(n, math.floor((s - a) / (b - a) * n) + 1) / n
    return 9.26 if s < 1.5 else 10.16 if s < 6.2 else Y['K']
def naka(P, x, z):
    r = False; j = len(P) - 1
    for i in range(len(P)):
        (a, b), (c, d) = P[i], P[j]; j = i
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: r = not r
    return r
def dan_y(x, z): h = [Y[k[:2]] for k, P in YUKA.items() if naka(P, x, z)]; return max(h) if h else None
WR[0] = 0; n_g = V(-GU[1], 0, GU[0]); e_g = V(GU[0], 0, GU[1])
for sg in (-1, 1):
    s = -.4
    while s < 8.6:
        s1 = min(8.6, s + .30); hk = lambda q: gp(q, sg * (GW + .25)); c_ = hk((s + s1) / 2); d = dan_y(*c_); y = g_y((s + s1) / 2); ta, tb = (d, d) if d is not None else (Hw(*hk(s)) - .05, Hw(*hk(s1)) - .05); t = (ta + tb) / 2; lo, hi = min(t, y), max(t, y); sl = up * (tb - ta) * (t > y)
        if hi - lo > .04 or max(ta, tb) - y > .04: u = WR[0] % 7.6 / 8; q_ = lo - .15 - abs(tb - ta); hh = (ta if t > y else hi) - q_; quad('mono', v3(gp(s, sg * GW), q_), e_g * (s1 - s) + sl, up * hh, n_g * (sg if y > t else -sg), muv('taka1', u, max(0, .97 - hh), u + (s1 - s) / 8, .97), None, 7); WR[0] += .3
        if d is None and max(ta, tb) > y - .1:      # 斜面を切った所の、石垣の上の石。斜面の傾きに沿って、つながった1本の帯にする
            a_, b_ = v3(gp(s, sg * GW), ta), v3(gp(s1, sg * GW), tb); w_ = n_g * sg * .75; h_ = up * .05; k_ = np.array([.9, .9, .9]); men4('mono', [a_ + h_, b_ + h_, b_ + h_ + w_, a_ + h_ + w_], up, uva('hai', .3, .24), 5, k_); men4('mono', [a_, b_, b_ + h_, a_ + h_], -n_g * sg, uva('hai', .3, .05), 5, k_)
        s = s1
# 床の縁のうち、となりが低い所をふさぐ面。石垣の裏に隠れる所が多く、石垣の端と端の間のすき間だけに見える
for k, P in YUKA.items():
    y = Y[k[:2]] if k != 'K' else Y['K']
    for i, p in enumerate(P):
        q = P[(i + 1) % len(P)]; l = L2(p, q)
        if l < .04: continue
        e = nrm(V(q[0] - p[0], 0, q[1] - p[1])); n = V(-e[2], 0, e[0]); c = mid(p, q); n = -n if naka(P, c[0] + n[0] * .03, c[1] + n[2] * .03) else n; m = max(1, round(l / 1.6))
        for j in range(m):
            a, b = lerp(p, q, j / m), lerp(p, q, (j + 1) / m); c = mid(a, b); d = dan_y(c[0] + n[0] * .10, c[1] + n[2] * .10); d = min(Hw(*c), y) - .25 if d is None else d
            if y - d < .04: continue
            h = min(.9, y - d + .12); u0 = rng.random() * .7; quad('mono', v3(a, y - h) - n * .015, v3(b, 0) - v3(a, 0), up * h, n, muv('taka0', u0, max(0, .97 - h), u0 + l / m / 8, .97), None, 5, .9)
# 通り沿いの縁石
for i in range(14 if KAN else 28): t0, t1 = i / (14 if KAN else 28), (i + 1) / (14 if KAN else 28); a, b = lerp(*SO, t0), lerp(*SO, t1); ishibako(v3(a, min(tori_y(*a), Hw(*a) + .16) - .30) - o_ * .02, v3(b, tori_y(*b)) - v3(a, tori_y(*a)), up * (max(tori_y(*a) - Hw(*a), .1) * 0 + tori_y(*a) - (min(tori_y(*a), Hw(*a) + .16) - .30) + .008), o_ * .14, 'hai', 'YZ', 5, .95, .012)
# ---------- 階段 ----------
def dan(a0, a1, b0, b1, n, y0, y1, waki=1):
    r = (y1 - y0) / n; m = nrm(v3(mid(a0, a1), 0) - v3(mid(b0, b1), 0))
    for i in range(n):
        p, q, y = lerp(a0, b0, i / n), lerp(a1, b1, i / n), y0 + r * (i + 1); p2, q2 = lerp(a0, b0, (i + 1) / n), lerp(a1, b1, (i + 1) / n); quad('mono', v3(p, y - r - (.2 if i == 0 else 0)), v3(q, 0) - v3(p, 0), up * (r - .035 + (.2 if i == 0 else 0)), m, uva('dan', L2(p, q), r), None, 12, .86); quad('mono', v3(p, y - .035) + m * .02, v3(q, 0) - v3(p, 0), up * .035, m, uva('dan', L2(p, q), .04), None, 12, 1.05)
        P = np.array([v3(p, y) + m * .02, v3(q, y) + m * .02, v3(q2, y), v3(p2, y)]); x0, w0, x1, w1 = uva('dan', L2(p, q), .3); c = chart(P[1] if np.cross(P[1] - P[0], P[3] - P[0])[1] < 0 else P[0], (P[0] - P[1]) if np.cross(P[1] - P[0], P[3] - P[0])[1] < 0 else P[1] - P[0], P[3] - P[0], 12); emit('mono', P, np.tile(up, (4, 1)), np.array([[x0, w0], [x1, w0], [x1, w1], [x0, w1]]), c, on(c, P), np.ones(3) * rng.uniform(.95, 1.05), [0, 2, 1, 0, 3, 2] if np.cross(P[1] - P[0], P[3] - P[0])[1] < 0 else [0, 1, 2, 0, 2, 3])
    if waki:      # 両わきの灰色の石
        for p, q, o in ((a0, b0, a1), (a1, b1, a0)):
            e = v3(q, 0) - v3(p, 0); s = nrm(v3(p, 0) - v3(o, 0)); s = nrm(s - nrm(e) * (s @ nrm(e))); ishibako(v3(p, y0 - .15) - nrm(e) * .06, e + nrm(e) * .06, up * (y1 - y0 + .17), s * .17, 'hai', 'xYzZ', 9, 1.04, .012)
for i, D_ in enumerate(DAN): dan(*D_, waki=i != 4)
for s0, s1, n, y0, y1 in GD: dan(gp(s0, -GW), gp(s0, GW), gp(s1, -GW), gp(s1, GW), n, y0, y1, 0)
# ---------- 屋根つき通路 ----------
HASI, KOSI = [], []; DEN = []; YC = np.array([1.02, 1.08, 1.12]); KI = np.array([1.78, 2.38, 2.25])      # 木は写真の明るい黄茶色に寄せる
def yaneita(a, b, c, d, dens=7, ura=True):
    """板葺き。a→b＝軒、d→c＝棟（平行でなくてよい）"""
    a, b, c, d = V(*a), V(*b), V(*c), V(*d); n = np.cross(b - a, d - a)
    if n[1] < 0: a, b, c, d = b, a, d, c; n = -n
    n = nrm(n); lu, lq = np.linalg.norm(b - a), np.linalg.norm(d - a); R = max(1, round(lq / (.62 if KAN else .30))); K = max(1, round(lu / (3.2 if KAN else 1.15))); U = b - a; e = nrm(U); q = nrm(np.cross(n, e)); X = np.array([[(p - a) @ e, (p - a) @ q] for p in (a, b, c, d)]); lo, hi = X.min(0), X.max(0); ch = chart(a + e * lo[0] + q * lo[1] + n * .066, e * (hi[0] - lo[0]), q * (hi[1] - lo[1]), dens); ou, ov = rng.random(), int(rng.integers(0, 20)) / 20; F = lambda s, t: a + (b - a) * s * (1 - t) + (c - d) * s * t + (d - a) * t
    for r in range(R):
        t0, t1 = r / R, min(1, (r + 1) / R + .02 / lq); g = np.linspace(0, 1, K + 1); g[1:-1] += rng.uniform(-.25, .25, K - 1) / K
        for k in range(K):
            h = .046 + rng.uniform(-.012, .014); dr = rng.uniform(-.018, .018) / lq if r else 0; P = np.array([F(g[k], t0 + dr) + n * h, F(g[k + 1], t0 + dr) + n * h, F(g[k + 1], t1) + n * .004, F(g[k], t1) + n * .004]); t = YC * rng.uniform(.86, 1.12); uv = np.array([[ou + ((p - a) @ e) / 2, ov + r * .15 + w * (t1 - t0) * lq / 2] for p, w in zip(P, (0, 0, 1, 1))]); emit('yane', P, np.tile(n, (4, 1)), uv, ch, on(ch, P), t, [0, 1, 2, 0, 2, 3])
            quad('yane', P[0] - n * (h + .01), P[1] - P[0], n * (h + .01), -q, [uv[0][0], uv[0][1] + .004, uv[1][0], uv[0][1] + .022], ch, col=t * .62)
    if ura: P = np.array([a, b, c, d]) - n * .10; men_poly('ki', P, -n, None, chart(P[1], P[0] - P[1], P[3] - P[0], dens), KI * .92)
    quad('ki', a - n * .14, b - a, n * .15, -q, hari_uv(lu, .15), None, 8, KI)
    return n
def hashira(f, s, o, yb, yt, w=.105, zb=.40, zh=.24, y0=None):   # 柱と、根元の四角い石
    p = f.P(s, 0, o); HASI.append([round(float(p[0]), 2), round(float(p[2]), 2)]); g = yb if y0 is None else y0; ishibako(f.P(s - zb / 2, g - .25, o - zb / 2), f.e * zb, up * (yb + zh - g + .25), f.n * zb, 'hai', 'xXYzZ', 12, 1.0, .014); box3('ki', f.P(s - w, yb + zh, o - w), f.e * 2 * w, up * (yt - yb - zh), f.n * 2 * w, 'xXzZ', None, 12, KI, bev=0 if KAN else .012)
def koshi(f, s0, s1, y0, y1, o):   # 縦格子の板戸のような囲い
    KOSI.append([[round(float(f.P(s, 0, o)[i]), 2) for i in (0, 2)] for s in (s0, s1)])
    cf = f.men(s0, s1, y0, y1, o, 10); g = Kao(f.P(s1, 0, o)[[0, 2]], (-f.e)[[0, 2]]); cb = g.men(0, s1 - s0, y0, y1, 0, 10); n = max(2, round((s1 - s0) / (.23 if KAN else .135)))
    for i in range(1, n):
        s = s0 + (s1 - s0) * i / n; t = KI * rng.uniform(.9, 1.08); w = .026 if KAN else .021
        if KAN: f.rect('ki', s - w, s + w, y0, y1, o, hari_uv(.05, 1.9), cf, col=t); g.rect('ki', s1 - s - w, s1 - s + w, y0, y1, 0, hari_uv(.05, 1.9), cb, col=t)
        else: f.box('ki', s - w, s + w, y0, y1, o - .02, o + .02, faces='xXZ', c=cf, col=t); g.rect('ki', s1 - s - w, s1 - s + w, y0, y1, .02, hari_uv(.05, 1.9), cb, col=t)
    for y in ((y0 + .10, (y0 + y1) / 2, y1 - .10) if KAN else (y0 + .06, y0 + .20, (y0 + y1) / 2, y1 - .20, y1 - .06)):
        f.box('ki', s0, s1, y - .025, y + .025, o + .02, o + .045, faces='yYZ' if not KAN else 'Z', c=cf, col=KI); g.box('ki', 0, s1 - s0, y - .025, y + .025, .02, .045, faces='yYZ' if not KAN else 'Z', c=cb, col=KI)
def keta(f, s0, s1, o, yl, obi=.36):   # 上から：桁、漆喰の帯、横木（yl＝横木の下）
    f.box('ki', s0, s1, yl, yl + .12, o - .06, o + .06, faces='yYzZ', dens=9, col=KI); f.box('mono', s0, s1, yl + .12, yl + .12 + obi, o - .025, o + .025, faces='zZ', dens=9, key='shikkui', col=.98); f.box('ki', s0 - .25, s1 + .25, yl + .12 + obi, yl + .32 + obi, o - .08, o + .08, faces='xXyzZ', dens=9, col=KI)
def sujikai(f, s0, y0, s1, y1, o, w=.10, d=.05): dv = f.e * (s1 - s0) + up * (y1 - y0); q = nrm(np.cross(f.n, dv)); box3('ki', f.P(s0, y0, o - d) - q * w / 2, dv, q * w, f.n * 2 * d, 'yYzZ', None, 8, KI)
def tani(f, s, w, yb, yt, th=.06):   # 妻の骨組み：横の梁、まん中の束、斜め2本。w＝柱の位置
    g = Kao(f.P(s, 0, 0)[[0, 2]], f.n[[0, 2]]); g.box('ki', -w - .3, w + .3, yb, yb + .18, -th, th, faces='xXyYzZ', dens=9, col=KI); g.box('ki', -.06, .06, yb + .18, yt, -.05, .05, faces='xXzZ', dens=9, col=KI)
    for u in (-1, 1): sujikai(g, u * w, yb - .42, u * (w - .48), yb + .02, 0)
def tou(P0, P1, half, co, yl, rise, yk, cols, pan, obi=.36, ov=.35, hari=2.4):
    """屋根1つぶん。P0→P1＝まん中の線、half＝屋根の幅の半分、co＝柱の位置、yl＝横木の下の高さ、yk(s,o)＝床の高さ、cols＝柱の位置、pan＝格子 [(側, s0, s1)]"""
    f = Kao(P0, (P1[0] - P0[0], P1[1] - P0[1])); L = L2(P0, P1); sl = rise / half; yu = yl + .32 + obi; ye = yu + .13 - sl * (half - co); yr = ye + rise
    for u in (-1, 1):
        yaneita(f.P(-ov, ye, u * half), f.P(L + ov, ye, u * half), f.P(L + ov, yr, 0), f.P(-ov, yr, 0)); keta(f, 0, L, u * co, yl, obi)
        for s in (-ov, L + ov): box3('ki', f.P(s - .03, ye - .17, u * (half + .02)), f.e * .06, up * .21, f.n * -u * (half + .02) + up * rise, 'xXyY', None, 10, KI * .98)
        for s in cols: hashira(f, s, u * co, yk(s, u * co), yl)
        if not KAN:
            m = round((L + 2 * ov) / .46); ch = chart(f.P(-ov, ye - .2, u * half), f.e * (L + 2 * ov), f.n * -u * half + up * rise, 5)
            for i in range(m + 1): s = -ov + .06 + (L + 2 * ov - .12) * i / m; box3('ki', f.P(s - .025, ye - .20, u * (half - .05)), f.e * .05, up * .10, (f.n * -u * half + up * rise) * .97, 'xXy', ch, col=KI * .9)
    f.box('ki', -ov, L + ov, yr - .34, yr - .12, -.07, .07, faces='xXyzZ', dens=8, col=KI); n = max(1, round(L / hari))
    for i in range(n + 1): tani(f, .02 + (L - .04) * i / n, co, yu - .20, yr - .30)
    for i in range(n): DEN.append(tuple(f.P(L * (i + .5) / n, yu + .02, 0)))
    for u, a, b in pan: koshi(f, a + .10, b - .10, max(yk(a, u * co), yk(b, u * co)) + .26, yl - .02, u * co)
    return f, L, yr, ye
TL = L2(T0, T1); Tp = lambda s: lerp(T0, T1, s / TL); LT = TL / 3
for i in range(3):
    s0 = LT * i + .15; f, L, yr, ye = tou(Tp(s0), Tp(LT * (i + 1) - .10), 2.08, 1.50, tori_y(*Tp(LT * (i + .5))) + 2.32, 1.02, lambda s, o, s0=s0: tori_y(*Tp(s0 + s)), (.1, 2.95, 5.75, 8.55), [(1, 2.95, 5.75), (-1, 5.75, 8.55)] if i == 0 else [(1, .1, 2.95), (-1, 2.95, 5.75)] if i == 1 else [(1, 2.95, 5.75), (-1, 5.75, 8.55)])
    if i == 0:      # 門：看板と、上に載る小さい屋根
        g = Kao(f.P(-.10, 0, 0)[[0, 2]], (-f.n)[[0, 2]]); s_ = 1 if g.n @ f.e < 0 else -1; yk_ = ye + .36; bU = np.cross(f.e, up); O_ = f.P(-.44, yk_, 0) - bU * .56; box3('ki', O_, bU * 1.12, up * .33, f.e * .06, 'xXyYzZ', None, 16, KI * .8); quad('mono', O_ - f.e * .004, bU * 1.12, up * .33, -f.e, muv('kan'), None, 40, 1.05)      # 文字は、通りから門へ向かう人が読める向き。裏にも字があるかは写真で確かめられず、外側だけにした（推定）
        h0 = yr + .78; c0, c1 = .75, 3.55
        for u in (-1, 1):
            yaneita(f.P(c0 - .45, h0, u * 1.45), f.P(c1 + .45, h0, u * 1.45), f.P(c1 + .45, h0 + .70, 0), f.P(c0 - .45, h0 + .70, 0))
            for s in (c0 - .45, c1 + .45): box3('ki', f.P(s - .03, h0 - .15, u * 1.46), f.e * .06, up * .19, f.n * -u * 1.46 + up * .70, 'xXyY', None, 10, KI)
            f.box('ki', c0 - .3, c1 + .3, h0 - .02, h0 + .14, u * 1.0 - .07, u * 1.0 + .07, faces='xXyzZ', dens=9, col=KI)
            for s in (c0, (c0 + c1) / 2, c1): f.box('ki', s - .07, s + .07, yr - .62, h0, u * 1.0 - .07, u * 1.0 + .07, faces='xXzZ', dens=9, col=KI)
            for a, b in ((c0, (c0 + c1) / 2), (c1, (c0 + c1) / 2)): sujikai(f, b, yr - .40, a, h0 - .02, u * 1.0)
        for s in (c0, c1): g = Kao(f.P(s, 0, 0)[[0, 2]], f.n[[0, 2]]); g.box('ki', -1.2, 1.2, h0 - .02, h0 + .13, -.06, .06, faces='xXyYzZ', dens=9, col=KI); g.box('ki', -.05, .05, yr, h0 + .62, -.05, .05, faces='xXzZ', dens=8, col=KI); [sujikai(g, 0, yr + .06, u * .95, h0, 0) for u in (-1, 1)]
# 源泉閣側：階段の上に、低い屋根から順に3つ
gk = lambda s, o: g_y(s - .001); F1_ = lambda s0: (lambda s, o: g_y(s0 + s))
tou(gp(-.55), gp(4.35), 1.85, 1.38, 12.02, .92, F1_(-.55), (.12, 2.3, 4.7), [(-1, 2.3, 4.7), (1, 2.3, 4.7)]); tou(gp(4.55), gp(9.0), 1.85, 1.38, 13.05, .92, F1_(4.55), (.12, 2.2, 4.3), [(-1, .12, 2.2), (1, 2.2, 4.3)]); tou([-23.75, -87.0], [-29.7, -91.2], 2.0, 1.42, 13.95, 1.0, lambda s, o: Y['K'], (.3, 3.4, 6.8), [(1, .3, 3.4)])
for sg in (-1, 1):      # 階段の木の手すり
    for s0, s1, n, y0, y1 in GD[1:]:
        a, b = v3(gp(s0 - .25, sg * (GW - .32)), y0 + .82), v3(gp(s1 + .15, sg * (GW - .32)), y1 + .82); box3('ki', a - n_g * .035, b - a, up * .07, n_g * .07, 'xXyYzZ', None, 10, KI); box3('ki', a - up * .42 - n_g * .02, b - a, up * .05, n_g * .04, 'yYzZ', None, 6, KI)
        for t in (0.02, .5, .97): p = a + (b - a) * t; q = y0 if t < .1 else y1 if t > .9 else g_y((s0 + s1) / 2); box3('ki', V(p[0], q - .03, p[2]) - e_g * .035 - n_g * .035, e_g * .07, up * (p[1] - q), n_g * .07, 'xXzZ', None, 8, KI)
# 中村屋側：折れ曲がる1枚の低い屋根
S_, U_ = SOTO_N[1:], UCHI_N[1:]; hi_ = lambda a, b, t: lerp(mid(a, b), a, t); yl = Y['K'] + 2.10; ob = .26; h_ = [L2(a, b) / 2 for a, b in zip(S_, U_)]; yu = yl + .32 + ob; ye = yu - .06; yr = ye + .66
for i in range(3):
    (a0, a1), (b0, b1) = S_[i:i + 2], U_[i:i + 2]
    for p0, p1, q0, q1 in ((a0, a1, b0, b1), (b0, b1, a0, a1)):
        e0, e1 = hi_(p0, q0, 1.14), hi_(p1, q1, 1.14); m0, m1 = mid(p0, q0), mid(p1, q1); yaneita(v3(e0, ye), v3(e1, ye), v3(m1, yr), v3(m0, yr)); c0, c1 = hi_(p0, q0, .82), hi_(p1, q1, .82); l = L2(c0, c1); f = Kao(c0, (c1[0] - c0[0], c1[1] - c0[1])); keta(f, .02, l - .02, 0, yl, ob); n = max(1, round(l / 2.7)); uchi = p0 is b0
        for j in range(n if i < 2 else n + 1): hashira(f, min(l - .1, l * j / n + .1), 0, Y['K'], yl, zh=.22)
        for j in range(n):
            if (j + i + uchi) % 2 == 0 and not (uchi and i == 0): koshi(f, l * j / n + .22, l * (j + 1) / n - .02, Y['K'] + .26, yl - .02, 0)
        if not KAN:
            m = round(l / .5); ch = chart(v3(e0, ye - .15), v3(e1, 0) - v3(e0, 0), v3(m0, yr) - v3(e0, ye), 5)
            for j in range(m): t = (j + .5) / m; a = v3(lerp(e0, e1, t), ye - .20); b = v3(lerp(m0, m1, t), yr - .20); box3('ki', a - f.e * .025 + (b - a) * .03, f.e * .05, up * .10, (b - a) * .96, 'xXy', ch, col=KI * .9)
    m0, m1 = mid(a0, b0), mid(a1, b1); l = L2(m0, m1); f = Kao(m0, (m1[0] - m0[0], m1[1] - m0[1])); f.box('ki', 0, l, yr - .32, yr - .12, -.06, .06, faces='yzZ', dens=8, col=KI); n = max(1, round(l / 2.7))
    for j in range(n): tani(f, l * (j + .04) / n, .95, yu - .18, yr - .28); DEN.append(tuple(f.P(l * (j + .5) / n, yu + .02, 0)))
for a, b, p, q in ((S_[0], U_[0], None, None),):      # 通り沿いの屋根の下へ入る端の三角
    m = mid(a, b); men_poly('ki', [v3(hi_(a, b, 1.1), ye - .02), v3(hi_(b, a, 1.1), ye - .02), v3(m, yr - .05)], (-.6, 0, .8), None, chart(v3(a, ye), v3(b, 0) - v3(a, 0), up * .7, 6), KI)
# ---------- 足元の灯・木の根元の石 ----------
def wa(C, r0, r1, y0, y1, key, n=8, col=1, glow=0, uv=(0, 0, 1, 1)):
    P = [V(C[0], 0, C[2]) + V(math.sin(i / n * 2 * math.pi), 0, math.cos(i / n * 2 * math.pi)) * 1 for i in range(n)]
    for i in range(n):
        d0, d1 = P[i] - V(C[0], 0, C[2]), P[(i + 1) % n] - V(C[0], 0, C[2]); o = V(C[0], C[1], C[2]); A, B_ = o + d0 * r0 + up * y0, o + d1 * r0 + up * y0; C_, D_ = o + d1 * r1 + up * y1, o + d0 * r1 + up * y1; nn = nrm(np.cross(B_ - A, D_ - A)); q = muv(key, uv[0] + (uv[2] - uv[0]) * i / n, uv[1], uv[0] + (uv[2] - uv[0]) * (i + 1) / n, uv[3]); c = chart(A, B_ - A, D_ - A, 14); X = np.array([A, B_, C_, D_]); emit('mono', X, np.tile(nn, (4, 1)), np.array([[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]]), c, on(c, X), np.ones(3) * col, [0, 1, 2, 0, 2, 3], glow, 0)
AKARI = []
for (x, z), k in zip(Q.TOU, TOU_Y): C = V(x, Y[k], z); wa(C, .17, .115, -.03, .56, 'kane', 8, 1.0); wa(C, .105, .115, .56, .70, 'hi', 8, .95, 2.0); wa(C, .135, .02, .70, .755, 'kane', 8, 1.2); AKARI.append((x, Y[k] + .63, z))
def iwa(x, y, z, r, k):   # 転がした石：下を埋めた、いびつな半球
    n = 5 if KAN else 6; a0 = rng.random() * 6; R_ = [(1.0, -.25), (.95, .28), (.52, .62)]; o = V(x, y, z); j = rng.uniform(.8, 1.2, (3, n)); P = [[o + V(math.sin(a0 + i / n * 6.283) * q * r * j[t, i] * 1.15, h * r * j[t, 0], math.cos(a0 + i / n * 6.283) * q * r * j[t, i]) for i in range(n)] for t, (q, h) in enumerate(R_)]; c = chart(o + V(-r, r * .5, r), (2 * r, 0, 0), (0, 0, -2 * r), 12); u0 = rng.random() * .9; X = np.array([p for q in P for p in q] + [o + up * r * .70 * j[2, 0]]); nn = np.array([nrm((p - o) * V(1, 1.2, 1) + up * r * .1) for p in X]); uv = np.array([[(p[0] - x) / 8 / 1.0, (p[2] - z)] for p in X]); a, b, _, d = muv(k, u0 + .04, .5, 1, 1); uv = np.stack([a + uv[:, 0] * .99, b + uv[:, 1] * .12], 1); I = [t for q in range(2) for i in range(n) for t in (q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, q * n + i, (q + 1) * n + (i + 1) % n, (q + 1) * n + i)] + [t for i in range(n) for t in (2 * n + i, 2 * n + (i + 1) % n, 3 * n)]; emit('mono', X, nn, uv, c, on(c, X), np.ones(3) * rng.uniform(.8, 1.1), I)
for x, z, r in KI_WA:
    y = dan_y(x, z); n = 9 if KAN else 14; wa(V(x, y, z), r * .92, 0.02, .02, .13, 'kane', 8, (1.9, 1.7, 1.1))
    for i in range(n): a = i / n * 6.283; q = rng.uniform(.12, .20); iwa(x + math.sin(a) * r, y + .01, z + math.cos(a) * r, q, 'taka0')
# ---------- まとめ（make_goza.py の後半。焼き込みの呼び出しは下で行う） ----------
TOU = [tuple(p) for p in Q.TOU]; jc = -1; T_ = G_[G_.index('# ---------- まとめ：焼き込み面の並べ方'):]
exec(kae(T_, ('goza.bin', f'{NA}.bin'), ('goza.json', f'{NA}.json'), ('col=1.6,', 'col=3.2,'), ("d['col'] / 1.6", "d['col'] / 3.2"), ("exec(open(os.path.join(HERE, 'make_goza_bake.py'), encoding='utf-8').read())", ''), ('shukka(); sys.exit()', 'shukka(); shukka_s(); sys.exit()'), ("if 'shape' in ARG:", """if not KAN: os.makedirs(os.path.join(HERE, 'v25'), exist_ok=True); open(os.path.join(HERE, 'v25', 'hasira.json'), 'w').write(json.dumps({'hasi': HASI, 'kosi': KOSI}))      # 歩く計算（v25/aruku.py）が、柱と格子の位置を読む
def shukka_s():      # スマホ用：絵も半分にして同じ所へ置く
    if not KAN: return
    from PIL import Image
    for n, r, q in (('mono', 1024, 52), ('mono_n', 512, 38)):
        if not os.path.exists(f'{OUT}/../yuji/{n}.webp'): print('無いので飛ばす', n); continue
        Image.open(f'{OUT}/../yuji/{n}.webp').convert('RGB').resize((r, r), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=q, method=6)
if 'shape' in ARG:""")))
# ---------- 焼き込み：make_goza_bake.py を、材質の色・まわりの建物・灯りだけ替えて使う ----------
i0 = BK.index("mk = flat('ki'"); i1 = BK.index('xs_ = np.arange'); i2 = BK.index("hako([loc(*q)"); i3 = BK.index("w = bpy.data.worlds"); i4 = BK.index('for i, (s, y, d_) in enumerate(DEN)'); i5 = BK.index("sc.render.engine = 'CYCLES'"); i6 = BK.index('ID = np.full'); i7 = BK.index('Yo = yogore(); ') + len('Yo = yogore(); ')
GX, GZ, GS_ = -52., -97., .25; GR = np.array([[(lambda d, x, z: d if d is not None else tori_y(x, z) + .0 if naka([SO[0], UCHI_T[0], UCHI_T[1], SO[1]], x, z) else Hw(x, z))(dan_y(GX + i * GS_, GZ + j * GS_), GX + i * GS_, GZ + j * GS_) for i in range(204)] for j in range(156)])      # 足元の汚れを付けるための、床の高さの表
exec(kae(BK[i6:i7], ('h = y - np.interp(p[..., 0], np.arange(-5, 42, 1.), G_)', 'h = y - GR[np.clip(((p[..., 2] - GZ) / GS_).astype(int), 0, 155), np.clip(((p[..., 0] - GX) / GS_).astype(int), 0, 203)]; h = np.where(h < 0, .5, h)'))); Yo = Yo.astype('f4'); del AB
import gc; gc.collect(); exec(BK[:i0])
mj = flat('ji', lin((140, 137, 132))); ms = flat('shiro', lin((205, 202, 194))); mc = flat('cha', lin((150, 110, 74))); mgs = []
def heikin(p): a = Image.open(p).convert('RGB'); a.draft('RGB', (512, 512)); return np.asarray(a.resize((512, 512), Image.BOX), 'f4') / 255
shukka_s()      # スマホ用は、先に新しい mono.webp を縮めて置く。後だと、前の回の古い絵の色で焼いてしまう
IMG = heikin(f'{OUT}/mono.webp'); KM_ = {k: heikin(f'{OUT}/../goza/{k}.webp').mean((0, 1)) ** 2.2 for k in ('ki', 'yane')}
for k in ('ki', 'yane', 'mono'):
    d = D[k]; t = d['i'].reshape(-1, 3); g = d['k'][t[:, 0], 0]; c = np.clip(d['col'][t[:, 0]], 0, 3.2)
    if k != 'mono': a = np.tile(KM_[k], (len(t), 1)) * c
    else: q = d['uv'][t].mean(1); a = IMG[np.clip(((1 - q[:, 1]) * 512).astype(int), 0, 511), np.clip((q[:, 0] * 512).astype(int), 0, 511)] ** 2.2 * c
    a = np.clip(a, .01, .85); key = np.round(np.sqrt(a) * 6).astype(int)
    for u_ in np.unique(key[g == 0], axis=0): m_ = (g == 0) & (key == u_).all(1); mkobj(k, d['p'], t[m_], flat(k, tuple(a[m_].mean(0))))
del IMG; gc.collect()
TP = [SO[0], UCHI_T[0], UCHI_T[1], SO[1]]; tk_ = lambda x, z: tori_y(x, z) - .12 if any(naka(TP, x + i, z + j) for i in (-1.2, 0, 1.2) for j in (-1.2, 0, 1.2)) else 99      # 焼くときだけの仮の地面。通り沿いの通路では床の下へ下げる（そのままだと床の上に最大21cm突き出し、床に黒い丸ができた）
def gk_(x, z):      # 源泉閣側の通路も同じ（階段の下の床と段が真っ黒になっていた）
    s, d = (x - G0[0]) * GU[0] + (z - G0[1]) * GU[1], -(x - G0[0]) * GU[1] + (z - G0[1]) * GU[0]
    return min(g_y(max(-.99, min(8.59, s + i))) for i in (-1.2, 0, 1.2)) - .12 if -2.2 < s < 9.8 and abs(d) < GW + 1.2 else 99
p = np.array([[x, min(gnd(x, z) - .02, tk_(x, z), gk_(x, z), 99 if dan_y(x, z) is None else dan_y(x, z) - .5), z] for z in np.arange(-112., -46.) for x in np.arange(-72., 10.)]); nx = 82; mkobj('ground', p, [t_ for j in range(65) for i in range(nx - 1) for t_ in (j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1)], mj)
exec(BK[BK.index('def hako(P'):i2])
for ids, y0, y1, m_ in ((912422973, 10, 24, ms), (954629639, 8, 18, ms), (954629645, 10, 17, mc), (605085502, 7, 14.8, mc)): hako([b for b in S['bld'] if b['id'] == ids][0]['p'], y0, y1, m_)      # まわりの建物：中村屋旅館、源泉閣、トイレ棟、射的の店。高さは推定
exec(BK[i3:i4])
for q in DEN: lamp(q, 9, (1, .70, .40), .08)      # 通路の天井をあたためる灯り（写真では梁の上に隠れている。強さは推定）
for q in AKARI:      # 足元の灯：上は黒い傘でふさがり、ガラスの高さから横と下へ光が出る。設計者の夜の写真では、灯のまわりの芝と後ろの石積みが明るく、離れた石積みの正面は暗い。強さは写真に合わせた推定
    for a in range(4): lamp((q[0] + .19 * math.cos(a * math.pi / 2 + .4), q[1], q[2] + .19 * math.sin(a * math.pi / 2 + .4)), 4 * float(ARG.get('aka', 1)), (1, .96, .86), .04)      # aka=1.5 などで、足元の灯だけを強くして試せる
exec(kae(BK[i5:i6] + BK[i7:], ("mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 if yoru else 0", 'pass'))); shukka_s()
