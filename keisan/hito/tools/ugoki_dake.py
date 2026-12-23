# 動きだけを焼き直して data/hito.bin・hito.json に入れ替える（形と絵はそのまま）
import json, os, numpy as np; from ugoki import zenbu
D = os.path.dirname(os.path.abspath(__file__)) + '/../data/'; J = json.load(open(D + 'hito.json')); b = open(D + 'hito.bin', 'rb').read()[:J['mat']]; F, C = zenbu(); m = np.zeros((*F.shape[:2], 3, 4), '<f2'); m[:] = F
J['ugoki'] = C; J['mn'] = len(F); open(D + 'hito.bin', 'wb').write(b + m.tobytes()); json.dump(J, open(D + 'hito.json', 'w'), separators=(',', ':')); print(m.nbytes // 1024, 'KB')
