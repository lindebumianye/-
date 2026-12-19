# -*- coding: utf-8 -*-
"""把质感层落地到本地四份权威 client.html（纯覆盖层，不动原结构）。
- 给 <html> 加 data-qm-skin="premium"
- 在 <body> 前注入 <style id="qmPremium">（CSS 内联，字体用相对路径）
- 复制字体到四份 client 各自目录
- 每份写 .bak 备份；校验注入幂等（重复跑不重复插）
- 不改版本戳、不打包、不部署、不碰 INTEGRITY（那是发版时统一重算）
"""
import os, shutil, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSS = open(os.path.join(ROOT, 'theme', 'premium', 'qm-premium.css'), encoding='utf-8').read()
FONT_SRC = os.path.join(ROOT, 'theme', 'fonts', 'QM_SerifSC.woff2')

TARGETS = [
    os.path.join(ROOT, 'server', 'client.html'),
    os.path.join(ROOT, 'styles', 'base', 'client.html'),
    os.path.join(ROOT, 'runtime', 'server', 'client.html'),
    os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'client.html'),
]

for t in TARGETS:
    assert os.path.exists(t), '目标不存在: ' + t
    s = open(t, encoding='utf-8').read()
    before = hashlib.md5(s.encode('utf-8')).hexdigest()
    if 'id="qmPremium"' in s:
        print('已注入，跳过:', os.path.relpath(t, ROOT)); continue
    # 备份
    bak = t + '.premium.bak'
    if not os.path.exists(bak):
        shutil.copy(t, bak)
    # 加属性
    s2 = s.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-qm-skin="premium">', 1)
    assert s2 != s, 'html标签未匹配: ' + t
    # 注入 CSS（body 前，与预览脚本同口径）
    inject = '<style id="qmPremium">\n' + CSS + '\n</style>\n'
    s2 = s2.replace('<body>', inject + '<body>', 1)
    assert 'id="qmPremium"' in s2, '注入失败: ' + t
    open(t, 'w', encoding='utf-8').write(s2)
    after = hashlib.md5(s2.encode('utf-8')).hexdigest()
    # 字体复制到同目录
    d = os.path.dirname(t)
    shutil.copy(FONT_SRC, os.path.join(d, 'QM_SerifSC.woff2'))
    print('已落地:', os.path.relpath(t, ROOT), before[:10], '->', after[:10], '(+%d B)' % (len(s2)-len(s)))

print('\n全部完成。备份后缀 .premium.bak；未改版本戳/未打包/未部署/未动 INTEGRITY。')
