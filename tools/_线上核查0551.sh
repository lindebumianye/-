#!/bin/bash
cd /opt/qms
echo '--- 客户端九格 ---'
grep -c '玉盘一次最多投 9 份' client.html
grep -o '数量:9' client.html | head -1
echo '--- 线上运行时 ---'
python3 - <<'PY'
import json
d=json.load(open('/opt/qms/server/自创蛊_运行时.json'))
m=d['材料']
print('材料',len(m),'| 人窍 in:',('人窍' in m),'| 三皇五帝酒 in:',('三皇五帝酒' in m),'| 青竹酿 in:',('青竹酿' in m))
print('配方',len(d['配方']),'原型',len(d['原型']),'投料视图',len(d['投料视图']))
r=d['配方']['HL003']
print('HL003 材料:',r.get('输入材料'),'类别:',r.get('输入类别'),'率:',r.get('成功率'))
print('HL029 材料:',d['配方']['HL029'].get('输入材料'),'蛊:',[x['n']+'x'+str(x['q']) for x in d['配方']['HL029'].get('输入蛊虫解析',[])])
PY
echo '--- 引擎 ---'
grep -c 'maxZhuan' engine.js
grep -c 'cultivateAdd' engine.js
echo '--- 酒虫被动口径 ---'
grep -o '修炼速度+25%（四转及以下生效）' engine.js | head -1