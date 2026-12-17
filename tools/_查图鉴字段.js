const fs = require('fs');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const keys = new Set();
for (const x of cx) for (const k of Object.keys(x)) keys.add(k);
console.log('图鉴字段共 ' + keys.size + ' 个：');
console.log('  ' + [...keys].join('、'));
const idx = {}; cx.forEach(x => idx[x['名称']] = x);
console.log('\n白豕蛊 全字段：' + JSON.stringify(idx['白豕蛊'], null, 1).slice(0, 900));
// 空效果统计
const noEffect = cx.filter(x => !String(x['效果'] || '').trim());
console.log('\n「效果」为空的 ' + noEffect.length + ' 条：' + noEffect.map(x => x['名称']).slice(0, 30).join('、'));
// 无冷却字段
const noCd = cx.filter(x => x['冷却'] === undefined);
console.log('无「冷却」字段 ' + noCd.length + ' 条');
const noZy = cx.filter(x => x['真元'] === undefined);
console.log('无「真元」字段 ' + noZy.length + ' 条');