# -*- coding: utf-8 -*-
import json, io, re

R = r'E:\安卓工程\runtime'


def J(p):
    return json.load(io.open(R + '\\' + p, encoding='utf-8'))


rec = J('修订蛊虫收录表.json')
print('收录表 keys', list(rec.keys())[:8])
for k, v in rec.items():
    if isinstance(v, list):
        print(' 列表', k, len(v))
    elif isinstance(v, dict):
        print(' 对象', k, len(v))
    else:
        print(' 值', k, str(v)[:40])

lst = None
for k, v in rec.items():
    if isinstance(v, list) and v and isinstance(v[0], dict) and '名称' in v[0]:
        lst = v
        print('条目表:', k, len(v))
        print('字段:', ', '.join(v[0].keys()))
        print('样例:', {kk: (str(vv)[:20]) for kk, vv in v[0].items()})
        break

cx = J('修订图鉴数据.json')['蛊虫']
proto = J('server\\自创蛊_运行时.json')['原型']
print('\n原型', len(proto))
pn = set(proto.keys())
cn = {g['名称'] for g in cx}
print('原型有图鉴无', len(pn - cn), list(pn - cn)[:10])
print('图鉴有原型无', len(cn - pn), list(cn - pn)[:10])
p0 = proto[list(proto)[0]]
print('原型字段', list(p0.keys()))

eng = io.open(R + '\\engine.js', encoding='utf-8').read()
i = eng.find('GU_BATTLE')
print('\nengine GU_BATTLE 首次出现', i, eng[i - 80:i + 120].replace('\n', ' | '))
for m in re.finditer(r'const GU_BATTLE\s*=', eng):
    print('定义位置', m.start(), eng[m.start():m.start() + 100].replace('\n', ' '))