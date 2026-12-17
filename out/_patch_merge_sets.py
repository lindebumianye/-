# -*- coding: utf-8 -*-
"""并入：水域 13 名 -> WATER，野外山 12 名 -> MOUNTAIN（qm_skins.js / 像素 mirror / 核查脚本）"""
import io, os, sys
ROOT = r'E:\安卓工程'
MOUNT_NEW = ["紫幽山","纯白雪山","铁牙山","三叉山","飞猴山","义天山",
             "紫幽山·深处","纯白雪山·深处","铁牙山·深处","三叉山·深处","飞猴山·深处","义天山·深处"]
WATER_NEW = ["毒水瀑布","毒水瀑布·深处","碧口","深水","碧湾","江湾","深潭","黄口","黄湾","深淤","江口","黄龙江支流"]

def add_names(line, names):
    # line 形如  var X = new Set([...]);
    assert 'new Set([' in line and ']);' in line
    head, tail = line.split('new Set([', 1)
    body, rest = tail.split(']);', 1)
    existing = [s.strip().strip('"').strip("'") for s in body.split(',') if s.strip()]
    add = [n for n in names if n not in existing]
    if not add:
        return line, []
    q = '"'
    ins = ''.join(', ' + q + n + q for n in add)
    return head + 'new Set([' + body + ins + ']);' + rest, add

def patch(path, mapping):
    t = open(path, encoding='utf-8').read()
    lines = t.split('\n')
    changed = {}
    for i, ln in enumerate(lines):
        for key, names in mapping.items():
            if ('var ' + key + ' = new Set([' in ln) or ('var ' + key + '=new Set([' in ln) or ('const ' + key + '=new Set([' in ln) or ('const ' + key + ' = new Set([' in ln):
                nl, add = add_names(ln, names)
                if add:
                    lines[i] = nl
                    changed.setdefault(key, []).extend(add)
    if changed:
        open(path, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    return changed

mapping = {'MOUNTAIN': MOUNT_NEW, 'WATER': WATER_NEW}
for rel in [r'styles\skins\qm_skins.js', r'styles\pixel_a\qm_tile_art_pixel_a.js', r'tools\_皮肤适配核查.js']:
    p = os.path.join(ROOT, rel)
    ch = patch(p, mapping)
    print(rel, '->', {k: len(v) for k, v in ch.items()})