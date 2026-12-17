const fs = require('fs');
const W = 'E:/安卓工程/';
const S = fs.readFileSync(W + 'engine.js', 'utf8');
// 找 kind === 'boar' 分支
let i = S.indexOf("if (kind === 'boar')");
if (i < 0) i = S.indexOf("kind === 'boar'") - 200;
console.log('--- engine boar 分支 @' + i);
console.log(S.slice(i - 300, i + 1400));
const G = JSON.parse(fs.readFileSync(W + '野怪分级.json', 'utf8'));
console.log('\n--- 野怪分级 点位 含竹林/青茅:', Object.keys(G.点位).filter(k => /竹林|青茅/.test(k)).join('、') || '无');
console.log('--- 野怪分级 点位样例:', JSON.stringify(G.点位['江口'] || Object.values(G.点位)[0]));
console.log('--- 野怪分级 怪物样例:', JSON.stringify(G.怪物['月兰蝶']));
console.log('--- 统计:', JSON.stringify(G.统计).slice(0, 400));
const J = fs.readFileSync(W + 'server/index.js', 'utf8');
const k = J.indexOf("kind === 'boarKing'");
console.log('\n--- server 附近:', J.slice(k - 600, k + 800));