# 部品の一覧：式、範囲、マスの大きさ、色の式
import numpy as np, katachi as K
M = K.ME_; OTOKO, ONNA = K.Kao(ago=1.06, hana=1.08, hyo=1.15), K.Kao(ago=.93, hana=.92, hoho=.4, hyo=.7, me=1.1)
b = lambda a, c: (M + np.array(a), M + np.array(c))
BUHIN = dict(
    kao=(K.kao(OTOKO), *b((-.105, -.19, -.125), (.105, .135, .125)), .00125, lambda P: K.kaoiro(OTOKO, P)), kaoF=(K.kao(ONNA), *b((-.105, -.19, -.125), (.105, .135, .125)), .00125, lambda P: K.kaoiro(ONNA, P)),
    kami=(K.kami(0.), *b((-.11, -.16, -.14), (.11, .15, .13)), .0016, K.kamiiro), kamiL=(K.kami(1.), *b((-.12, -.24, -.15), (.12, .15, .13)), .0016, K.kamiiro),
    nitto=(K.nitto(), *b((-.12, -.01, -.15), (.12, .17, .12)), .0016, K.nittoiro), masuku=(K.masuku(OTOKO), *b((-.10, -.12, -.03), (.10, .02, .13)), .0013, None),
    scarf=(K.makimono(), (-.15, 1.06, -.16), (.15, 1.52, .19), .0024, K.sukafuiro), daun=(K.daun(), (-.56, .77, -.20), (.56, 1.51, .20), .0032, K.dauniro), zubon=(K.zubon(), (-.21, .03, -.16), (.21, .99, .16), .003, K.zuboniro),
    kutu=(K.kutu(), (-.17, -.01, -.13), (.17, .17, .20), .0018, K.kutuiro), te=(K.te_(), (-.66, .74, -.09), (.66, 1.02, .11), .0016, K.teiro), rukku=(K.rukku(), (-.23, .90, -.36), (.23, 1.47, .20), .0028, K.rukkuiro), sumaho=(K.sumaho(), (-.66, .74, -.09), (-.40, 1.0, .11), .0016, None))
# 骨への付き方、色の番号、近い用の三角形の数、絵の細かさの重み
IRO = ['hada', 'kami', 'ue', 'sita', 'kutu', 'maki', 'bousi', 'kaban', 'siro', 'te', 'kuro', 'obi']
_T = dict(kao=('atama', 0, 3000, 2.6), kaoF=('atama', 0, 3000, 2.6), kami=('kami', 1, 1000, 1.3), kamiL=('kami', 1, 1100, 1.2), nitto=('kami', 6, 600, 1.2), masuku=('atama', 8, 260, 1.4), scarf=('maki', 5, 900, 1.1), daun=('daun', 2, 2800, 1.), zubon=('zubon', 3, 1500, .8), kutu=('kutu', 4, 800, 1.1), te=('te', 9, 1500, 1.3), rukku=('se', 7, 900, .8), sumaho=('teR', 10, 44, .6))
for _k, _v in _T.items(): BUHIN[_k] = (*BUHIN[_k], _v[0], _v[1], _v[2], _v[3])
OKU = dict(zubon=lambda x, y, z: y > .90, kao=lambda x, y, z: y < 1.405, kaoF=lambda x, y, z: y < 1.405, te=lambda x, y, z: (abs(x) - .172) * .573 + (1.392 - y) * .8196 < .490, kami=lambda x, y, z: 0)
