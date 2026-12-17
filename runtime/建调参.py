# -*- coding: utf-8 -*-
"""
建调参.py —— v0.4.5 调参数据生成器（单一来源：runtime/调参.json）

做三件事：
  1. 校验调参.json 分组齐全、类型/范围合法；
  2. 生成三份服务端副本（runtime/server/调参.json、server/调参.json），字节一致；
  3. 向三份 engine.js 注入 TUNING 生成块（BEGIN/END 标记），并在返回对象里挂上 TUNING。

用法：
  py -3 -X utf8 建调参.py
  （在 runtime/ 目录下执行；WB = 仓库根 = 脚本上一级）

铁律：调参.json 是唯一人工入口；engine.js 块内与服务端副本都是脚本产物，勿手改。
"""
import json
import os
import sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = os.path.join(WB, 'runtime', '调参.json')

ENGINE_TARGETS = [
    os.path.join(WB, 'runtime', 'engine.js'),
    os.path.join(WB, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'engine.js'),
    os.path.join(WB, 'app', 'src', 'main', 'assets', 'engine.js'),
    os.path.join(WB, 'engine.js'),
]

SERVER_COPIES = [
    os.path.join(WB, 'runtime', 'server', '调参.json'),
    os.path.join(WB, 'server', '调参.json'),
]

REQUIRED_GROUPS = ['战斗', '真元', '养蛊', '经济', '成长', '猎场', '秘境', '洞府', '蜕变']
BEGIN = '/* === TUNING_BEGIN'
END = '/* === TUNING_END === */'


def load_master():
    with open(MASTER, encoding='utf-8') as f:
        data = json.load(f)
    missing = [g for g in REQUIRED_GROUPS if g not in data]
    if missing:
        raise SystemExit('[调参] 缺分组：%s' % missing)
    # —— 轻量类型/范围校验（调参阶段先卡住明显写错的数）——
    curve = data['真元']['曲线']
    if not (isinstance(curve, list) and len(curve) == 6):
        raise SystemExit('[调参] 真元.曲线 必须是长度 6 的数组')
    cap = data['养蛊']['成长上限']
    if not (isinstance(cap, list) and len(cap) == 6):
        raise SystemExit('[调参] 养蛊.成长上限 必须是长度 6 的数组')
    for g, keys in {
        '战斗': ['潮湿', '隐身减伤', '闪避基础', '召唤位', '炼蛊失败', '昏迷现实秒', '虚弱'],
        '养蛊': ['饱食衰减每小时', '同材料日上限', '成长上限', '喜食', '能吃', '六维权重'],
        '经济': ['买价', '卖价', '功勋折算', '任务', '客栈回满', '打坐', '悬赏超时惩罚', '合炼天数'],
    }.items():
        for k in keys:
            if k not in data[g]:
                raise SystemExit('[调参] %s 缺键：%s' % (g, k))
    return data


def write_server_copies(data):
    blob = json.dumps(data, ensure_ascii=False, indent=2)
    for path in SERVER_COPIES:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(blob + '\n')
    print('[调参] 服务端副本 %d 份已同步：%s' % (len(SERVER_COPIES),
          '; '.join(os.path.relpath(p, WB) for p in SERVER_COPIES)))


def render_block(data):
    body = json.dumps(data, ensure_ascii=False, indent=2)
    header = ('/* === TUNING_BEGIN === 由 建调参.py 生成，勿手改；'
              '单一来源 runtime/调参.json === */')
    sync = ('// 消除双口径：GU_TIERS 模板真元以真元曲线为准\n'
            '[1,2,3,4,5].forEach(function(t){ CFG.GU_TIERS[t].真元 = TUNING.真元.曲线[t]; });')
    return '%s\nconst TUNING = %s;\n%s\n%s' % (header, body, sync, END)


def patch_engine(path, data):
    with open(path, encoding='utf-8') as f:
        src = f.read()

    block = render_block(data)
    import re
    begs = [m.start() for m in re.finditer(re.escape(BEGIN), src)]
    if begs:
        # 跨多对残留块：从首个 BEGIN 到末个 END 整体替换，避免重复声明
        i = begs[0]
        j = src.rindex(END) + len(END)
        src = src[:i] + block + src[j:]
    else:
        anchor = '/* === WORLD_GRID_BEGIN ==='
        if anchor not in src:
            raise SystemExit('[调参] engine.js 找不到 WORLD_GRID_BEGIN 锚点：%s' % path)
        k = src.index(anchor)
        src = src[:k] + block + '\n\n' + src[k:]

    # 返回对象里挂上 TUNING（紧挨 CFG）
    if 'TUNING,' not in src:
        if 'guRoomOf, CFG, MAPS,' in src:
            src = src.replace('guRoomOf, CFG, MAPS,', 'guRoomOf, CFG, TUNING, MAPS,', 1)
        else:
            raise SystemExit('[调参] engine.js 返回对象找不到 CFG 挂载点：%s' % path)

    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(src)
    print('[调参] engine 注入 TUNING 块：%s' % os.path.relpath(path, WB))


def main():
    data = load_master()
    write_server_copies(data)
    for path in ENGINE_TARGETS:
        if not os.path.exists(path):
            raise SystemExit('[调参] engine.js 不存在：%s' % path)
        patch_engine(path, data)
    print('[调参] 完成。')


if __name__ == '__main__':
    sys.exit(main())
