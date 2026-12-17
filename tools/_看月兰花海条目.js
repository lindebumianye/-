const fs = require('fs');
const W = 'E:/安卓工程/';
const T = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
const p = T.历练点.find(x => /月兰/.test(x.名称));
console.log(JSON.stringify(p, null, 1));
console.log('\n--- meta 样例键/其他点 原名 ---');
console.log(T.历练点.slice(0, 6).map(x => x.名称 + ' | 原名=' + x.原名).join('\n'));
console.log('meta', JSON.stringify(T.meta).slice(0, 500));