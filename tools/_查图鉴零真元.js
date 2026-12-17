const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const z = doc['蛊虫'].filter(x => !(Number(x['真元']) > 0));
console.log('图鉴真元=0 的条目 ' + z.length + ' 条：');
z.forEach(x => console.log('  ' + String(x['名称']).padEnd(12) + String(x['转数']) + '转  fx=' + JSON.stringify(x.effects || x['effects'] || null)));
const names = {};
doc['蛊虫'].forEach(x => names[x['名称']] = (names[x['名称']] || 0) + 1);
const dup = Object.keys(names).filter(k => names[k] > 1);
console.log('\n图鉴重名 ' + dup.length + ' 个：' + dup.slice(0, 40).join('、'));