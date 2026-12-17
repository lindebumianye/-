# -*- coding: utf-8 -*-
import re
p = r'E:\安卓工程\styles\skins\qm_skins.js'
t = open(p, encoding='utf-8').read()
MOUNT_NEW = ["紫幽山","纯白雪山","铁牙山","三叉山","飞猴山","义天山",
             "紫幽山·深处","纯白雪山·深处","铁牙山·深处","三叉山·深处","飞猴山·深处","义天山·深处"]
WATER_NEW = ["毒水瀑布","毒水瀑布·深处","碧口","深水","碧湾","江湾","深潭","黄口","黄湾","深淤","江口","黄龙江支流"]

def parse(body):
    return [s.strip().strip('"').strip("'") for s in body.split(',') if s.strip()]

mm = re.search(r'MOUNTAIN\s*=\s*new Set\(\[(.*?)\]\)', t, re.S)
assert mm
wm = re.search(r'WATER\s*=\s*new Set\(\[(.*?)\]\)', t[mm.end():], re.S)
assert wm
w0, w1 = mm.end() + wm.start(), mm.end() + wm.end()

m_names = parse(mm.group(1))
w_names = parse(wm.group(1))
# 清掉早先误插进 WATER 的山名
w_names = [n for n in w_names if n not in MOUNT_NEW]
for n in MOUNT_NEW:
    if n not in m_names: m_names.append(n)
for n in WATER_NEW:
    if n not in w_names: w_names.append(n)

m_new = 'MOUNTAIN=new Set([' + ', '.join('"%s"' % n for n in m_names) + '])'
w_new = 'WATER=new Set([' + ', '.join('"%s"' % n for n in w_names) + '])'
# 从后往前替换，避免偏移
t2 = t[:mm.start()] + m_new + t[mm.end():w0] + w_new + t[w1:]
open(p, 'w', encoding='utf-8', newline='\n').write(t2)
print('fixed: MOUNTAIN %d -> %d, WATER %d -> %d' % (len(parse(mm.group(1))), len(m_names), len(parse(wm.group(1))), len(w_names)))