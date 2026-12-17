// v0.5.51：HL029 兽力胎盘蛊 去掉人窍，雪球蛊归蛊位、柳石黄归料位
const fs = require('fs');
const W = 'E:/安卓工程/';
const F = W + 'server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
const r = RT['配方']['HL029'];
r['输入蛊虫解析'] = [{ n: '地藏花蛊', q: 1, 泛称: false, 转数原文: '二转' }, { n: '雪球蛊', q: 3, 泛称: false, 转数原文: '一转' }];
r['输入蛊虫原文'] = '地藏花蛊（二转）＋雪球蛊×3（一转）';
r['输入材料'] = ['柳石黄'];
r['输入材料原文'] = '柳石黄三两（原著方另有人窍，人窍不作普通材料，已从本作移除）';
r['备注'] = (r['备注'] ? r['备注'] + ' ｜ ' : '') + 'v0.5.51：删人窍，雪球蛊改为蛊位×3、柳石黄归料位';
for (const k of ['配方目标']) {
  const t = RT[k] && RT[k]['HL029'];
  if (t) { if (t['输入材料']) t['输入材料'] = ['柳石黄', '雪球蛊']; if (t['输入']) t['输入'] = [{ n: '地藏花蛊', q: 1 }, { n: '雪球蛊', q: 3 }]; }
}
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
console.log('运行时 HL029 已改');

/* engine 内嵌 REFINE_RECIPES */
let e = fs.readFileSync(W + 'engine.js', 'utf8');
const oldFrag = '"HL029":{"编号":"HL029","配方名":"第二空窍线·兽力胎盘蛊","输入":[{"n":"地藏花蛊","q":1,"g":0}],"材料":["人窍＋柳石黄三两＋雪球蛊×30"]';
const newFrag = '"HL029":{"编号":"HL029","配方名":"第二空窍线·兽力胎盘蛊","输入":[{"n":"地藏花蛊","q":1,"g":0},{"n":"雪球蛊","q":3,"g":0}],"材料":["柳石黄"]';
console.log('engine 命中 ' + (e.split(oldFrag).length - 1) + ' 次');
e = e.split(oldFrag).join(newFrag);
fs.writeFileSync(W + 'engine.js', e, 'utf8');
console.log('engine.js 已改，现含人窍 ' + (e.split('人窍').length - 1) + ' 处');