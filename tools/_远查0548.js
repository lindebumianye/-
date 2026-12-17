// 在服务器上跑：核对 v0.5.48 数据口径
const fs = require('fs');
const A = require('/opt/qms/自创蛊_算法.js');
const rt = JSON.parse(fs.readFileSync('/opt/qms/server/自创蛊_运行时.json', 'utf8'));
const M = JSON.parse(fs.readFileSync('/opt/qms/材料总表.json', 'utf8')).材料;
const eyes = Object.keys(rt.材料).filter(n => rt.材料[n].兽王眼);
console.log('运行时材料 ' + Object.keys(rt.材料).length + ' / 材料总表 ' + Object.keys(M).length + ' / 兽王眼 ' + eyes.length);
console.log('上架的眼（应为 0）：' + eyes.filter(n => M[n] && M[n].商铺 && M[n].商铺.买价 > 0).length);
console.log('九目兽王珠残留：' + (rt.材料['九目兽王珠'] ? '有' : '无'));
const c = { refineMatchMin: 0.55, refineFreePenalty: 0.2, refineRateFloor: 0.05, refineMaxQty: 8 };
const rng = { random: () => 0.5 };
const base = [{ 名称: '七香酒虫', 数量: 2 }];
const good = A.refineDecision(rt.配方.HL003, base.concat(eyes.slice(0, 9).map(n => ({ 名称: n, 数量: 1 }))), rt.材料, null, rt.原型['九眼酒虫'], c, rng);
const bad = A.refineDecision(rt.配方.HL003, base.concat(eyes.slice(0, 8).map(n => ({ 名称: n, 数量: 1 }))), rt.材料, null, rt.原型['九眼酒虫'], c, rng);
console.log('九颗 → ' + good['路径'] + ' / 可合炼=' + good['可合炼'] + ' / 成功率=' + good['成功率']);
console.log('八颗 → ' + bad['路径'] + ' / 缺口=' + JSON.stringify(bad['固定路径缺口']));
/* 首领掉落里是否挂上了眼 */
const ex = JSON.parse(fs.readFileSync('/opt/qms/历练点怪物表.json', 'utf8'));
let hit = 0, tot = 0;
ex.历练点.forEach(p => { if (p.首领) { tot++; if ((p.首领.掉落 || []).some(x => rt.材料[x] && rt.材料[x].兽王眼)) hit++; } });
console.log('首领挂眼：' + hit + '/' + tot);