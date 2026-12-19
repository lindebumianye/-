# -*- coding: utf-8 -*-
"""把战斗 HUD 覆盖层落地到四份权威 client.html（纯覆盖层，不动原结构）。
- 在末尾 </body> 前注入 <style id="qmBattleHud">（契约标记成对）
- 复制 战斗背景.png 到四份 client 各自目录（裸相对路径，四份 CSS 完全一致）
- 备份后缀 .hud.bak（不覆盖旧 .btlayout.bak）
- 幂等：已注入则跳过；改前 md5 必须是干净基线 13d4b27e...
- 不改版本戳、不打包、不部署、不碰 INTEGRITY
"""
import os, shutil, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSS = open(os.path.join(ROOT, 'theme', 'battle', 'qm-battle-hud.css'), encoding='utf-8').read().rstrip('\n')
IMG_SRC = os.path.join(ROOT, 'theme', 'battle', '战斗背景.png')
BASE_MD5 = '13d4b27ef9833eea07f151dc75eb9b6c'

TARGETS = [
    os.path.join(ROOT, 'server', 'client.html'),
    os.path.join(ROOT, 'styles', 'base', 'client.html'),
    os.path.join(ROOT, 'runtime', 'server', 'client.html'),
    os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'client.html'),
]

md5 = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()
assert os.path.exists(IMG_SRC), '配图不存在: ' + IMG_SRC
assert 'QM_BATTLE_HUD_BEGIN' in CSS and 'QM_BATTLE_HUD_END' in CSS, '契约标记缺失'

result = {}
for t in TARGETS:
    assert os.path.exists(t), '目标不存在: ' + t
    s = open(t, encoding='utf-8').read()
    before = md5(t)
    if 'id="qmBattleHud"' in s:
        result[t] = before
        print('已注入，跳过:', os.path.relpath(t, ROOT))
        # 仍确保配图在同目录
        dst = os.path.join(os.path.dirname(t), '战斗背景.png')
        if not os.path.exists(dst):
            shutil.copy(IMG_SRC, dst)
        continue
    assert before == BASE_MD5, '基线不符，拒绝注入: %s (%s)' % (os.path.relpath(t, ROOT), before)
    bak = t + '.hud.bak'
    if not os.path.exists(bak):
        shutil.copy(t, bak)
    idx = s.rfind('</body>')
    assert idx > 0, '</body> 未找到: ' + t
    s2 = s[:idx] + CSS + '\n\n' + s[idx:]
    assert 'QM_BATTLE_HUD_BEGIN' in s2 and 'QM_BATTLE_HUD_END' in s2, '契约标记注入失败'
    open(t, 'w', encoding='utf-8').write(s2)
    after = md5(t)
    result[t] = after
    shutil.copy(IMG_SRC, os.path.join(os.path.dirname(t), '战斗背景.png'))
    print('已落地:', os.path.relpath(t, ROOT), before[:12], '->', after[:12], '(+%d B)' % (len(s2.encode('utf-8')) - len(s.encode('utf-8'))))

# Node 静态服把 /client.html 映射到 /server/client.html，裸相对 url('战斗背景.png')
# 实际解析到 ROOT/战斗背景.png（ROOT=server/ 或 runtime/ 的父级），不是 client 同目录。
# 因此除四份同目录副本外，再补两份到两个 HTTP 静态根，保证服务端实跑也能出图。
for d in (os.path.join(ROOT, 'runtime'), ROOT):
    shutil.copy(IMG_SRC, os.path.join(d, '战斗背景.png'))
    print('静态根副本:', os.path.relpath(d, ROOT) or '(工程根)')

vals = set(result.values())
print('\n四份 md5 一致:', len(vals) == 1, list(vals)[0] if len(vals) == 1 else vals)
assert len(vals) == 1, '四份 md5 不一致'
print('配图已复制到四份 client 同目录；备份后缀 .hud.bak；未改版本戳/未打包/未部署/未动 INTEGRITY。')
