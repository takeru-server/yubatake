# 骨の対応表（ここだけ直せば、別の人の形に差し替えられる）
# 差し替え方：① HYO の3列目に新しいモデルの骨の名前を書く ② その骨の位置（基本の姿勢、身長1.7mに合わせたm、y=上、z=前、x=本人の左）を hone_iti.json に {こちらの名前: [x,y,z]} で置く
#   動きは「基本の姿勢からの、世界の軸での回転」で焼くので、骨のローカル軸の向きは問わない。腕の下がり方（Aの形・Tの形）は、腕と手首の位置から自動で読む
import os, json, numpy as np
HYO = [  # こちらの名前, 親, 一般的な人型の名前, 別の呼び方の例
    ('kosi', None, 'Hips', 'pelvis'), ('hara', 'kosi', 'Spine', 'spine_01'), ('mune', 'hara', 'Chest', 'spine_03'), ('kubi', 'mune', 'Neck', 'neck_01'), ('atama', 'kubi', 'Head', 'head'),
    ('kataL', 'mune', 'LeftShoulder', 'clavicle_l'), ('udeL', 'kataL', 'LeftUpperArm', 'upperarm_l'), ('hijiL', 'udeL', 'LeftLowerArm', 'lowerarm_l'), ('teL', 'hijiL', 'LeftHand', 'hand_l'),
    ('kataR', 'mune', 'RightShoulder', 'clavicle_r'), ('udeR', 'kataR', 'RightUpperArm', 'upperarm_r'), ('hijiR', 'udeR', 'RightLowerArm', 'lowerarm_r'), ('teR', 'hijiR', 'RightHand', 'hand_r'),
    ('momoL', 'kosi', 'LeftUpperLeg', 'thigh_l'), ('suneL', 'momoL', 'LeftLowerLeg', 'calf_l'), ('asiL', 'suneL', 'LeftFoot', 'foot_l'), ('tumaL', 'asiL', 'LeftToes', 'ball_l'),
    ('momoR', 'kosi', 'RightUpperLeg', 'thigh_r'), ('suneR', 'momoR', 'RightLowerLeg', 'calf_r'), ('asiR', 'suneR', 'RightFoot', 'foot_r'), ('tumaR', 'asiR', 'RightToes', 'ball_r')]
HONE = [h[0] for h in HYO]; I = {k: i for i, k in enumerate(HONE)}; OYA = [-1 if h[1] is None else I[h[1]] for h in HYO]; IPPAN = {h[2]: h[0] for h in HYO}
_A = .37; _u = np.array([np.sin(_A), -np.cos(_A), 0]); _k = np.array([.172, 1.392, -.012]); _h = _k + _u * .275; _t = _h + _u * .245
KANSETU = {'kosi': (0, .93, 0), 'hara': (0, 1.04, -.005), 'mune': (0, 1.20, -.012), 'kubi': (0, 1.432, -.022), 'atama': (0, 1.505, -.004), 'kataL': (.03, 1.40, -.008), 'udeL': _k, 'hijiL': _h, 'teL': _t,
           'momoL': (.088, .90, 0), 'suneL': (.093, .485, .004), 'asiL': (.095, .085, -.022), 'tumaL': (.10, .022, .098)}
_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hone_iti.json')
if os.path.exists(_p): KANSETU.update(json.load(open(_p, encoding='utf8')))
for k in list(KANSETU):
    KANSETU[k] = np.array(KANSETU[k], float)
    if k[-1] == 'L' and k[:-1] + 'R' not in KANSETU: KANSETU[k[:-1] + 'R'] = KANSETU[k] * np.array([-1, 1, 1])
J = np.stack([KANSETU[k] for k in HONE]); UDE = KANSETU['teL'] - KANSETU['udeL']; UDE = UDE / np.linalg.norm(UDE); SAGARI = float(np.arctan2(abs(UDE[0]), -UDE[1]))      # 腕の向きと、真下からの開き
