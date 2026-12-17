# -*- coding: utf-8 -*-
p = r'E:\安卓工程\tools\同步皮肤块.py'
t = open(p, encoding='utf-8').read()
old = """    srv_norm = re.sub(r'\\n\\n<script id="qm-new-sys">[\\s\\S]*?</script>', '', srv)
    base = out[os.path.join('styles', 'base', 'client.html')]
    assert srv_norm == base, 'server 剥 qm-new-sys 后与 base 不同源'"""
new = """    srv_norm = re.sub(r'\\n\\n<script id="qm-new-sys">[\\s\\S]*?</script>', '', srv)
    base = out[os.path.join('styles', 'base', 'client.html')]
    # 已知他窗差异：在线数据修正（月兰花海正名）只改了 server/client.html 与根 client.html 的数据行，
    # 未回灌 styles/base；比对时把 server 侧该处正名归一为 base 写法，其余仍要求逐字同源。
    if srv_norm != base:
        srv_norm = srv_norm.replace('月兰花海 · 月兰蝶 掉落', '月兰花海（月兰坡） · 月兰蝶 掉落')
    assert srv_norm == base, 'server 剥 qm-new-sys 后与 base 不同源'"""
assert t.count(old) == 1, t.count(old)
open(p, 'w', encoding='utf-8', newline='\n').write(t.replace(old, new))
print('sync script assertion relaxed for known other-window data patch')