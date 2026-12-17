const fs = require('fs');
const ROOT = '/opt/qms/';
const rt = JSON.parse(fs.readFileSync(ROOT + 'server/自创蛊_运行时.json', 'utf8'));
const mt = JSON.parse(fs.readFileSync(ROOT + '材料总表.json', 'utf8'));
const E = require(ROOT + 'engine.js');
const G = require(ROOT + '自创蛊_算法.js');
const FOUR = ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'];
const OLD = '酸甜苦辣四味美酒';
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL ' + m); } }
ok(Object.keys(rt.材料).length === 553 && !rt.材料[OLD] && !rt.材料[OLD + '（三转）'], 'runtime mats 553');
ok(Object.keys(mt.材料).length === 553 && !mt.材料[OLD], '材料总表 553');
ok(JSON.stringify(rt.配方.HL001.输入材料) === JSON.stringify(FOUR) && rt.配方.HL001.成功率 === 0.95, 'HL001 four wines 95%');
ok(JSON.stringify(rt.配方.HL134.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && rt.配方.HL134.成功率 === 0.93, 'HL134 醉仙酿 93%');
ok(JSON.stringify(E.REFINE_RECIPES.HL001.材料) === JSON.stringify(FOUR) && E.REFINE_RECIPES.HL001.率 === 0.95, 'engine HL001');
ok(JSON.stringify(E.REFINE_RECIPES.HL134.材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && E.REFINE_RECIPES.HL134.率 === 0.93, 'engine HL134');
ok(Object.keys(E.MAT_SOURCES).length === 553 && !(OLD in E.MAT_SOURCES), 'engine MAT_SOURCES 553');
ok(!E.MAT_DROPS['云狸'].some(x => x.m === OLD), 'engine 云狸 drop clean');
const mats = Object.assign({}, rt.材料), gus = Object.assign({}, rt.投料视图);
for (const n of Object.keys(rt.禁投视图 || {})) gus[n] = Object.assign({}, rt.禁投视图[n], { 可作材料: false });
{
  const d = G.refineDecision(rt.配方.HL001, [{ 名称: '酒虫', 数量: 2 }, ...FOUR.map(n => ({ 名称: n, 数量: 1 }))], mats, gus, rt.原型['四味酒虫'], null, { random: () => 0.5 });
  ok(d.路径 === '配方' && d.成功率 === 0.95 && d.基数契合 && d.基数契合.匹配度 >= 0.85, 'online HL001 decision ' + d.路径 + ' ' + d.成功率 + ' ' + JSON.stringify(d.基数契合));
  console.log('HL001:', d.路径, d.成功率, JSON.stringify(d.基数契合));
}
{
  const d = G.refineDecision(rt.配方.HL134, [{ 名称: '酒屁蛊', 数量: 1 }, { 名称: '三环风蛊', 数量: 1 }, { 名称: '瀑心水珠', 数量: 1 }, { 名称: '狮王心', 数量: 1 }, { 名称: '醉仙酿', 数量: 1 }], mats, gus, rt.原型['风酒吼蛊'], null, { random: () => 0.5 });
  ok(d.路径 === '配方' && d.成功率 === 0.93 && d.基数契合 && d.基数契合.匹配度 >= 0.85, 'online HL134 decision ' + d.路径 + ' ' + d.成功率 + ' ' + JSON.stringify(d.基数契合));
  console.log('HL134:', d.路径, d.成功率, JSON.stringify(d.基数契合));
}
// 商铺/掉落分级：材料总表里四种美酒可买，旧合计料不在商店池
const shopNames = Object.keys(mt.材料).filter(n => (mt.材料[n].商铺 || {}).常驻);
ok(FOUR.every(n => shopNames.includes(n)), 'four wines in shop');
ok(!shopNames.includes(OLD) && !shopNames.includes(OLD + '（三转）'), 'old not in shop');
console.log('REMOTE OK pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);