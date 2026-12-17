const fs = require('fs');
const W = 'E:/安卓工程/';
const E = require(W + 'engine.js');
const P = E.WORLD.PLACES;
console.log('WORLD.PLACES 含竹林的键:', Object.keys(P).filter(k => /竹林/.test(k)));
for (const k of Object.keys(P).filter(k => /竹林/.test(k))) console.log(' ', k, JSON.stringify(P[k]));
console.log('PLACE_AREAS 含竹林的键:', Object.keys(E.WORLD.PLACE_AREAS || {}).filter(k => /竹林/.test(k)));
const G = JSON.parse(fs.readFileSync(W + '野怪分级.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('野怪分级.点位 含竹林:', Object.keys(G.点位).filter(k => /竹林|青茅山|山寨/.test(k)));
const T = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
console.log('历练点 含竹林/山:', T.历练点.map(x => x.名称).filter(n => /竹|山|寨|林/.test(n)).slice(0, 40).join('、'));
// 野怪分级 点位里 转数=1 的点和示例
console.log('\n一招 点位示例(转数1前3):', Object.keys(G.点位).filter(k => G.点位[k].转数 === 1).slice(0, 5).map(k => k + '=' + JSON.stringify(G.点位[k])).join('\n'));
// 看 1转首领 魂魄/兽王阶 字段样例
const b1 = Object.keys(G.怪物).filter(k => G.怪物[k].阶级 === '首领' && G.怪物[k].转数 === 1).slice(0, 4);
for (const k of b1) console.log(' 1转首领', k, JSON.stringify(G.怪物[k]));