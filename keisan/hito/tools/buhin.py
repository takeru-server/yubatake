# 部品の一覧：式、範囲、マスの大きさ、色の式
import numpy as np, katachi as K
M = K.ME_; OTOKO, ONNA = K.Kao(ago=.95, hana=1.04, hyo=1.12, me=1.08), K.Kao(ago=.90, hana=.90, hoho=.4, hyo=.7, me=1.15)
b = lambda a, c: (M + np.array(a), M + np.array(c))
BUHIN = dict(
    kao=(K.kao(OTOKO), *b((-.105, -.19, -.125), (.105, .135, .125)), .00125, lambda P: K.kaoiro(OTOKO, P)), kaoF=(K.kao(ONNA), *b((-.105, -.19, -.125), (.105, .135, .125)), .00125, lambda P: K.kaoiro(ONNA, P)),
    kami=(K.kami(0.), *b((-.11, -.16, -.14), (.11, .15, .13)), .0016, K.kamiiro), kamiL=(K.kami(.75), *b((-.12, -.24, -.15), (.12, .15, .13)), .0016, K.kamiiro),
    nitto=(K.nitto(), *b((-.12, -.01, -.15), (.12, .17, .12)), .0016, K.nittoiro), masuku=(K.masuku(OTOKO), *b((-.10, -.12, -.03), (.10, .02, .13)), .0013, None),
    scarf=(K.makimono(), (-.18, 1.06, -.18), (.18, 1.54, .23), .0024, K.sukafuiro), daun=(K.daun(), (-.56, .77, -.20), (.56, 1.51, .20), .0032, K.dauniro), zubon=(K.zubon(), (-.21, .03, -.16), (.21, .99, .16), .003, K.zuboniro),
    kutu=(K.kutu(), (-.17, -.01, -.13), (.17, .17, .20), .0018, K.kutuiro), te=(K.te_(), (-.60, .66, -.09), (.60, 1.0, .12), .0016, K.teiro), rukku=(K.rukku(), (-.23, .90, -.36), (.23, 1.47, .20), .0028, K.rukkuiro), sumaho=(K.sumaho(), (-.60, .66, -.09), (-.26, 1.0, .12), .0016, None))
# 骨への付き方、色の番号、近い用の三角形の数、絵の細かさの重み
IRO = ['hada', 'kami', 'ue', 'sita', 'kutu', 'maki', 'bousi', 'kaban', 'siro', 'te', 'kuro', 'obi', 'kamibukuro']
_T = dict(kao=('atama', 0, 3000, 2.6), kaoF=('atama', 0, 3000, 2.6), kami=('kami', 1, 1000, 1.3), kamiL=('kami', 1, 1100, 1.2), nitto=('kami', 6, 600, 1.2), masuku=('atama', 8, 260, 1.4), scarf=('maki', 5, 900, 1.1), daun=('daun', 2, 2800, 1.), zubon=('zubon', 3, 1500, .8), kutu=('kutu', 4, 800, 1.1), te=('te', 9, 1500, 1.3), rukku=('se', 7, 900, .8), sumaho=('teR', 10, 44, .6),
          koto=('koto', 2, 2600, 1.), yukata=('kimono', 3, 2200, 1.), tanzen=('haori', 2, 2600, 1.), obi=('daun', 11, 300, .9), zori=('kutu', 4, 700, .9), maekake=('daun', 11, 500, .8), fukuro=('teR', 12, 160, .7))
BUHIN.update(koto=(K.koto(), (-.52, .44, -.24), (.52, 1.52, .24), .0030, K.kotoiro), yukata=(K.yukata(), (-.52, .08, -.18), (.52, 1.50, .18), .0028, K.yukatairo), tanzen=(K.tanzen(), (-.54, .16, -.23), (.54, 1.50, .23), .0030, K.tanzeniro), obi=(K.obi(), (-.21, .86, -.17), (.21, 1.09, .18), .0020, None),
    zori=(K.zori(), (-.16, -.01, -.12), (.16, .30, .18), .0018, K.zoriiro), maekake=(K.maekake(), (-.20, .54, -.0), (.20, 1.48, .22), .0024, None), fukuro=(K.fukuro(), (-.60, .42, -.13), (-.24, .90, .13), .0022, K.fukuroiro))
KUMI = dict(daun=('daun', 'zubon', 'kutu', 'maekake'), koto=('koto', 'zubon', 'kutu'), yukata=('yukata', 'tanzen', 'obi', 'zori'))      # 服の組。ほかの部品はどの組にも入る
for _k, _v in _T.items(): BUHIN[_k] = (*BUHIN[_k], _v[0], _v[1], _v[2], _v[3])
OKU = dict(zubon=lambda x, y, z: y > .90, kao=lambda x, y, z: y < 1.405, kaoF=lambda x, y, z: y < 1.405, te=lambda x, y, z: (abs(x) - .172) * K.UDE[0] + (y - 1.392) * K.UDE[1] < .490, kami=lambda x, y, z: 0)
