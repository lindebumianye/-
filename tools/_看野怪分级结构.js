const fs = require('fs');
const W = 'E:/安卓工程/';
const G = JSON.parse(fs.readFileSync(W + '野怪分级.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('顶层键', Object.keys(G), '版本', G.版本, '统计', JSON.stringify(G.统计));
console.log('\n点位 key 数', Object.keys(G.点位).length, '含月兰:', Object.keys(G.点位).filter(k => /月兰/.test(k)));
console.log('点位 月兰花海（月兰坡）:', JSON.stringify(G.点位['月兰花海（月兰坡）'], null, 1));
console.log('\n怪物数', Object.keys(G.怪物).length);
for (const n of ['月兰蝶', '月兰蝶后', '铁牙野猪', '铁牙猪王', '棘刺猪', '黑棘猪王']) console.log(' ', n, JSON.stringify(G.怪物[n]));
console.log('\n含野猪/猪怪的键:', Object.keys(G.怪物).filter(k => /猪/.test(k)).join('、'));
console.log('含猪点位:', Object.keys(G.点位).filter(k => JSON.stringify(G.点位[k]).includes('猪')).map(k => k + ' → ' + JSON.stringify(G.点位[k])).join('\n'));
// 野怪分级中是否已有 野猪 / 野猪王
console.log('\n怪物.野猪 =', JSON.stringify(G.怪物['野猪']), ' 怪物.野猪王 =', JSON.stringify(G.怪物['野猪王']));