# -*- coding: utf-8 -*-
import json
l = json.load(open('server/自创蛊_运行时.json', encoding='utf-8'))
r = json.load(open('.remote_probe/自创蛊_运行时.json', encoding='utf-8'))
new = [k for k in l['材料'] if k not in r['材料']]
print('新增材料', len(new))
print('样例 材料:', json.dumps(l['材料'][new[0]], ensure_ascii=False)[:300])
print('样例 投料视图:', json.dumps(l['投料视图'].get(new[0]), ensure_ascii=False)[:300])
print('本地投料视图里有多少新增', sum(1 for k in new if k in l['投料视图']))
print('线上投料视图样例:', json.dumps(list(r['投料视图'].items())[0], ensure_ascii=False)[:300])
