const fs = require('fs');
const W = 'E:/安卓工程/';
const E = require(W + 'engine.js');
const P = E.WORLD.PLACES || {};
const hits = Object.keys(P).filter(n => /月兰|月下/.test(n));
console.log('PLACES 月兰/月下：', hits.join('、'));
for (const n of hits) console.log('  ', n, '|', P[n].类别, '|', P[n].大区 || '', '|', (P[n].说明 || '').slice(0, 40));
const T = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
console.log('\n历练点里含月兰的：', T.历练点.filter(p => /月兰/.test(p.名称)).map(p => p.名称 + ' / ' + p.类型 + ' / ' + p.推荐档位 + ' | 首领 ' + (p.首领 && p.首领.名称)));
const mp = T.地点映射.filter(r => /月兰/.test(r.怪表点位) || /月兰/.test(r.地图地点));
console.log('地点映射：', JSON.stringify(mp));

// 野猪相关
console.log('\n--- 野猪 ---');
console.log('T keys:', Object.keys(T).join(','));
console.log('地点映射 里含野猪或竹林的：', JSON.stringify(T.地点映射.filter(r => /野猪|竹林|青茅山/.test(r.地图地点) || /野猪|竹林|青茅山/.test(r.怪表点位))));
const G = JSON.parse(fs.readFileSync(W + '野怪分级.json', 'utf8'));
console.log('野怪分级 keys:', Object.keys(G).join(','));
const around = Object.keys(G.怪 || G.怪物 || {});
console.log('分级条目数', around.length);
console.log('含野猪的键:', around.filter(k => /野猪|猪/.test(k)).join('、'));
const M = JSON.parse(fs.readFileSync(W + '怪物战斗表现.json', 'utf8'));
const mk = Object.keys(M.怪物 || M);
console.log('怪物战斗表现 keys:', Object.keys(M).slice(0, 6).join(','), '| 含野猪:', Object.keys(M.怪物 || M).filter(k => /野猪/.test(k)).join('、'));