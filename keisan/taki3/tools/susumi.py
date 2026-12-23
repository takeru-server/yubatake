"""落ちる湯の「崩れの進み」。計算をそのまま並べると、出てすぐからでこぼこで、固まった雪に見えた。写真は、樋の口から約3割がほぼなめらかで、下ほど荒れる。
そこで、落ち始めから t 秒の所に、計算の中の toki(t) 秒の形を置く（初めはゆっくり、終わりで計算の約9割の時刻。途中は半分以下の深さ）。流れの向きには NOBI 倍に伸ばし、筋にする。どちらも写真に合わせた推定"""
import numpy as np
T1, TE, KATA, NOBI = .33, .285, 1.7, 1.3
def toki(t): return TE * np.clip(np.asarray(t, 'f8') / T1, 0, 1.15)**KATA
def hayasa(t): return TE * KATA / T1 * np.clip(np.asarray(t, 'f8') / T1, 0, 1.15)**(KATA - 1)      # toki の傾き。速さに掛ける
