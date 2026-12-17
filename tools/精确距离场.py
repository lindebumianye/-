# -*- coding: utf-8 -*-
"""精确欧氏距离场（Felzenszwalb & Huttenlocher 两遍抛物线下包络）。
无 scipy 依赖；返回每个像素到最近 inside=True 像素的欧氏距离，inside 上为 0。
"""
import numpy as np

_INF = 1e20


def _edt1d(f):
    n = f.shape[0]
    d = np.empty(n, dtype=np.float64)
    v = np.zeros(n, dtype=np.int64)
    z = np.empty(n + 1, dtype=np.float64)
    k = 0
    v[0] = 0
    z[0] = -_INF
    z[1] = _INF
    for q in range(1, n):
        vk = v[k]
        s = ((f[q] + q * q) - (f[vk] + vk * vk)) / (2.0 * (q - vk))
        while s <= z[k]:
            k -= 1
            vk = v[k]
            s = ((f[q] + q * q) - (f[vk] + vk * vk)) / (2.0 * (q - vk))
        k += 1
        v[k] = q
        z[k] = s
        z[k + 1] = _INF
    k = 0
    for q in range(n):
        while z[k + 1] < q:
            k += 1
        vk = v[k]
        dq = q - vk
        d[q] = dq * dq + f[vk]
    return d


def edt(inside):
    """inside: bool 2D。返回 float64 距离（像素）。"""
    inside = np.asarray(inside, dtype=bool)
    h, w = inside.shape
    f = np.where(inside, 0.0, 1e12)
    for y in range(h):
        f[y, :] = _edt1d(f[y, :])
    for x in range(w):
        f[:, x] = _edt1d(f[:, x])
    return np.sqrt(f)
