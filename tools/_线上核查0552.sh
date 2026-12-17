#!/bin/bash
cd /opt/qms
python3 - <<'PY'
import json
d=json.load(open('/opt/qms/历练点怪物表.json',encoding='utf-8'))
pts=[x['名称'] for x in d['历练点']]
print('历练点',len(pts),'含江滩:',[n for n in ['江口','碧口','江湾','碧湾','深水','深潭'] if n in pts])
mp={r['地图地点']:r['怪表点位'] for r in d['地点映射'] if r.get('已挂载')}
print('映射命中:',{k:mp.get(k) for k in ['江口','碧口','江湾','碧湾','深水','深潭']})
one=[x for x in d['历练点'] if x['名称']=='江口'][0]
print('江口普通怪:',[(m['名称'],m['HP'],m['攻'],m['掉落']) for m in one['普通怪']])
print('江口首领:',one['首领']['名称'],one['首领']['HP'],one['首领']['掉落'])
r=json.load(open('/opt/qms/server/自创蛊_运行时.json',encoding='utf-8'))
m=r['材料']
print('材料',len(m),'| 蛟珠',m.get('蛟珠',{}).get('T'),'| 龙鱼须',m.get('龙鱼须',{}).get('T'),'| 赤鳞',m.get('赤鳞',{}).get('T'))
q=r['配方']['HL003']
print('HL003 蛊:',[(x['n'],x['q']) for x in q['输入蛊虫解析']],'类别:',q['输入类别'],'率:',q['成功率'])
PY
echo '--- 客户端 ---'
grep -c '玉盘一次最多投 10 份' client.html
grep -o 'i<10;i++' client.html | head -1
grep -c '七香酒虫自带双瞳' client.html
echo '--- 引擎 ---'
grep -c '蛟珠' engine.js