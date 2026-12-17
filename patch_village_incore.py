# -*- coding: utf-8 -*-
"""三寨：加「四角必须在青茅山椭圆内」约束，并扩展偏移搜索序列"""
import io
from pathlib import Path

P = Path(r'E:\安卓工程\runtime\建南疆地图.py')
t = io.open(P, encoding='utf-8').read()
orig = t

OLD = """    def frames_ok(fl):
        for _v, R0, C0 in fl:
            if not (2 <= R0 <= ROWS-FRAME_H-3 and 2 <= C0 <= COLS-FRAME_W-3): return False
            sub = mask[R0-3:R0+FRAME_H+3, C0-3:C0+FRAME_W+3]
            if sub.size == 0 or sub.any(): return False
        return True"""

NEW = """    def in_core(rr, cc):
        return ((rr-cr0)/CORE_RX)**2 + ((cc-cc0)/CORE_RY)**2 <= 1.0
    def frames_ok(fl):
        for _v, R0, C0 in fl:
            if not (2 <= R0 <= ROWS-FRAME_H-3 and 2 <= C0 <= COLS-FRAME_W-3): return False
            # 三寨必须整框落在青茅山核心区椭圆内（用户要求：分开但要留在山里）
            for rr in (R0, R0+FRAME_H):
                for cc in (C0, C0+FRAME_W):
                    if not in_core(rr, cc): return False
            sub = mask[R0-3:R0+FRAME_H+3, C0-3:C0+FRAME_W+3]
            if sub.size == 0 or sub.any(): return False
        return True"""

assert OLD in t, 'frames_ok 片段未命中'
t = t.replace(OLD, NEW)

OLD2 = """    for off_r in (-12,-6,0,-18,-24,-30,6,12,18,24,30):
        for off_c in (10,0,-10,-20,20,-30,30):"""
NEW2 = """    for off_r in (0,-6,-12,6,-18,12,-24,18,-30,24,30):
        for off_c in (-6,-10,0,6,-16,10,16,-20,20,-30,30):"""
assert OLD2 in t, '偏移序列未命中'
t = t.replace(OLD2, NEW2)

assert t != orig
io.open(P, 'w', encoding='utf-8', newline='\n').write(t)
print('补丁完成')