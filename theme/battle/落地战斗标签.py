# -*- coding: utf-8 -*-
"""把「操作页标签置底 + 内容在上」覆盖层落地到四份权威 client.html。
- 在 #qmBtlDiag2 之后、</body> 之前注入 <style id="qmBtlTabs">（契约标记成对）
- 不改 qmBattleHud / qmBtlDiag2 两块任何一个字节；只新增独立小块
- 备份后缀 .tabs.bak（基于 89a9c6b6 终态），保留 .diag2.bak / .hud.bak / .btlayout.bak
- 幂等：已注入则跳过；改前四份 md5 必须全部等于 89a9c6b69a48861068af11b2bada131e
- 不改配图路径 / 版本戳 / 打包 / 部署 / INTEGRITY
"""
import os, shutil, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSS = open(os.path.join(ROOT, 'theme', 'battle', 'qm-battle-tabs.css'), encoding='utf-8').read().rstrip('\n')
BASE_MD5 = '89a9c6b69a48861068af11b2bada131e'

TARGETS = [
    os.path.join(ROOT, 'server', 'client.html'),
    os.path.join(ROOT, 'styles', 'base', 'client.html'),
    os.path.join(ROOT, 'runtime', 'server', 'client.html'),
    os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'client.html'),
]

md5 = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()
assert 'QM_BTL_TABS_BEGIN' in CSS and 'QM_BTL_TABS_END' in CSS, '契约标记缺失'
assert CSS.count('QM_BTL_TABS_BEGIN') == 1 and CSS.count('QM_BTL_TABS_END') == 1, '契约标记不唯一'

def block(s, begin, end):
    i, j = s.find(begin), s.find(end)
    assert i >= 0 and j > i, '块标记异常: %s/%s' % (begin, end)
    return s[i:j + len(end)]

result = {}
for t in TARGETS:
    assert os.path.exists(t), '目标不存在: ' + t
    s = open(t, encoding='utf-8').read()
    before = md5(t)
    if 'id="qmBtlTabs"' in s:
        result[t] = before
        print('已注入，跳过:', os.path.relpath(t, ROOT))
        continue
    assert before == BASE_MD5, '基线不符，拒绝注入: %s (%s)' % (os.path.relpath(t, ROOT), before)
    # 前置校验：HUD 块与 diag2 块完整，且 diag2 在插入点之前
    for b, e in [('QM_BATTLE_HUD_BEGIN', 'QM_BATTLE_HUD_END'),
                 ('QM_BTL_DIAG2_BEGIN', 'QM_BTL_DIAG2_END')]:
        assert s.count(b) == 1 and s.count(e) == 1, '旧块标记异常: %s/%s' % (b, e)
        assert s.index(b) < s.index(e), '旧块顺序异常: %s' % b
    assert s.index('QM_BATTLE_HUD_END') < s.index('QM_BTL_DIAG2_BEGIN'), 'diag2 必须在 HUD 之后'
    idx = s.rfind('</body>')
    assert idx > s.index('QM_BTL_DIAG2_END'), 'diag2 必须在插入点之前'
    hud_before, diag_before = block(s, 'QM_BATTLE_HUD_BEGIN', 'QM_BATTLE_HUD_END'), block(s, 'QM_BTL_DIAG2_BEGIN', 'QM_BTL_DIAG2_END')
    bak = t + '.tabs.bak'
    if not os.path.exists(bak):
        shutil.copy(t, bak)
        print('  备份:', os.path.basename(bak))
    s2 = s[:idx] + CSS + '\n\n' + s[idx:]
    # 旧两块字节未动的强校验
    assert block(s2, 'QM_BATTLE_HUD_BEGIN', 'QM_BATTLE_HUD_END') == hud_before, 'HUD 块被改动'
    assert block(s2, 'QM_BTL_DIAG2_BEGIN', 'QM_BTL_DIAG2_END') == diag_before, 'diag2 块被改动'
    assert s2.count('QM_BTL_TABS_BEGIN') == 1 and s2.count('QM_BTL_TABS_END') == 1, '新块标记异常'
    assert s2.index('QM_BTL_DIAG2_END') < s2.index('QM_BTL_TABS_BEGIN'), '新块必须在 diag2 之后'
    open(t, 'w', encoding='utf-8').write(s2)
    after = md5(t)
    result[t] = after
    print('已落地:', os.path.relpath(t, ROOT), before[:12], '->', after[:12], '(+%d B)' % (len(s2.encode('utf-8')) - len(s.encode('utf-8'))))

vals = set(result.values())
print('\n四份 md5 一致:', len(vals) == 1, list(vals)[0] if len(vals) == 1 else vals)
assert len(vals) == 1, '四份 md5 不一致'
print('备份后缀 .tabs.bak；HUD / diag2 两块未改；未打包 / 未部署 / 未动 INTEGRITY。')
