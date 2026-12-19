# -*- coding: utf-8 -*-
"""把「位置回归对角 + HUD 视觉保留」覆盖层落地到四份权威 client.html。
- 在 #qmBattleHud 之后、</body> 之前注入 <style id="qmBtlDiag2">（契约标记成对）
- 不动 HUD 块一个字符；只新增覆盖定位的独立块
- 备份后缀 .diag2.bak（基于当前 HUD 版本 697f5efe），保留 .hud.bak / .btlayout.bak
- 幂等：已注入则跳过；改前四份 md5 必须是 697f5efbd95dfd9efb9100f5a8e3bf3e
- 不改配图路径 / 版本戳 / 打包 / 部署 / INTEGRITY
"""
import os, shutil, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSS = open(os.path.join(ROOT, 'theme', 'battle', 'qm-battle-diag2.css'), encoding='utf-8').read().rstrip('\n')
BASE_MD5 = '697f5efbd95dfd9efb9100f5a8e3bf3e'

TARGETS = [
    os.path.join(ROOT, 'server', 'client.html'),
    os.path.join(ROOT, 'styles', 'base', 'client.html'),
    os.path.join(ROOT, 'runtime', 'server', 'client.html'),
    os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'client.html'),
]

md5 = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()
assert 'QM_BTL_DIAG2_BEGIN' in CSS and 'QM_BTL_DIAG2_END' in CSS, '契约标记缺失'
assert CSS.count('QM_BTL_DIAG2_BEGIN') == 1 and CSS.count('QM_BTL_DIAG2_END') == 1, '契约标记不唯一'

result = {}
for t in TARGETS:
    assert os.path.exists(t), '目标不存在: ' + t
    s = open(t, encoding='utf-8').read()
    before = md5(t)
    if 'id="qmBtlDiag2"' in s:
        result[t] = before
        print('已注入，跳过:', os.path.relpath(t, ROOT))
        continue
    assert before == BASE_MD5, '基线不符，拒绝注入: %s (%s)' % (os.path.relpath(t, ROOT), before)
    # 前置校验：HUD 块完整且在 diag2 插入点之前
    assert 'id="qmBattleHud"' in s and 'QM_BATTLE_HUD_BEGIN' in s and 'QM_BATTLE_HUD_END' in s, 'HUD 块缺失'
    assert s.index('QM_BATTLE_HUD_END') < s.rfind('</body>'), 'HUD 块位置异常'
    bak = t + '.diag2.bak'
    if not os.path.exists(bak):
        shutil.copy(t, bak)
        print('  备份:', os.path.basename(bak))
    idx = s.rfind('</body>')
    assert idx > 0, '</body> 未找到: ' + t
    s2 = s[:idx] + CSS + '\n\n' + s[idx:]
    assert 'QM_BTL_DIAG2_BEGIN' in s2 and 'QM_BTL_DIAG2_END' in s2, '契约标记注入失败'
    assert s2.index('QM_BATTLE_HUD_END') < s2.index('QM_BTL_DIAG2_BEGIN'), '覆盖块必须在 HUD 块之后'
    open(t, 'w', encoding='utf-8').write(s2)
    after = md5(t)
    result[t] = after
    print('已落地:', os.path.relpath(t, ROOT), before[:12], '->', after[:12], '(+%d B)' % (len(s2.encode('utf-8')) - len(s.encode('utf-8'))))

vals = set(result.values())
print('\n四份 md5 一致:', len(vals) == 1, list(vals)[0] if len(vals) == 1 else vals)
assert len(vals) == 1, '四份 md5 不一致'
print('备份后缀 .diag2.bak；HUD 块未改；配图路径未改；未打包 / 未部署 / 未动 INTEGRITY。')
