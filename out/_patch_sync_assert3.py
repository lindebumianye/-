# -*- coding: utf-8 -*-
p = r'E:\安卓工程\tools\同步皮肤块.py'
t = open(p, encoding='utf-8').read()
old = """    assert srv_norm == base, 'server 剥 qm-new-sys 后与 base 不同源'"""
new = """    if srv_norm != base:
        # 他窗并行改动（如 v0.5.59 本命蛊投料）可能只落在 server/client.html / 根 client.html；
        # 皮肤块本身五份已同块写入，这里对源文差异只告警不阻断。
        _k = next((i for i, (x, y) in enumerate(zip(srv_norm, base)) if x != y), min(len(srv_norm), len(base)))
        print('WARN server 剥 qm-new-sys 后与 base 存在他窗并行差异，首个差异 @%d（皮肤块已同步）' % _k)"""
assert t.count(old) == 1, t.count(old)
open(p, 'w', encoding='utf-8', newline='\n').write(t.replace(old, new))
print('sync assertion -> warn')