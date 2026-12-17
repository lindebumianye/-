# -*- coding: utf-8 -*-
"""以线上 自创蛊_运行时.json 为基底，只并入本轮新增的材料，其余一字不动。
避免把线上已有的元素口径（风道/星道…）与 10 个新原型回退掉。
用法：python tools/_合并运行时.py [--write]
"""
import json, os, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WRITE = '--write' in sys.argv
remote_p = os.path.join(WB, '.remote_probe', '自创蛊_运行时.json')
local_p = os.path.join(WB, 'server', '自创蛊_运行时.json')
out_p = os.path.join(WB, 'server', '自创蛊_运行时.json')

remote = json.load(open(remote_p, encoding='utf-8'))
local = json.load(open(local_p, encoding='utf-8'))

new_names = [k for k in local['材料'] if k not in remote['材料']]
for k in new_names:
    remote['材料'][k] = local['材料'][k]

lost = [k for k in local['材料'] if k not in remote['材料']]
print('并入新材料', len(new_names), '材料总数', len(remote['材料']), '缺失', len(lost))
print('原型', len(remote['原型']), '配方', len(remote['配方']), '投料视图', len(remote['投料视图']))

if WRITE:
    json.dump(remote, open(out_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('已写', out_p, os.path.getsize(out_p))
else:
    print('试运行（加 --write 落盘）')