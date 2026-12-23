"""まわりの粒の数（1.2cmのマスの27近傍の和）。少ない所＝縁・ちぎれた所"""
import numpy as np; from scipy.ndimage import uniform_filter
def mabara(x, h=.012): i = np.floor((x - x.min(0)) / h).astype(int) + 1; n = i.max(0) + 2; D = np.bincount(np.ravel_multi_index(i.T, n), minlength=int(np.prod(n))).reshape(n).astype('f4'); D = uniform_filter(D, 3) * 27; return D[tuple(i.T)]
