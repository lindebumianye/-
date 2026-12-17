// v0.5.52：HL003 = 七香酒虫×1 + 任意九颗兽王眼×9（玉盘 10 份）
const fs = require('fs');
const W = 'E:/安卓工程/';
const F = W + 'server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
const r = RT['配方']['HL003'];
r['输入蛊虫解析'] = [{ n: '七香酒虫', q: 1, 泛称: false, 转数原文: '三转' }];
r['输入蛊虫原文'] = '七香酒虫（三转）';
r['输入材料'] = [];
r['输入材料原文'] = '任意九颗兽王眼×9（七香酒虫自带双瞳，合九种兽王眼共成九目）';
r['输入类别'] = [{ 类别: '兽王眼', 数量: 9 }];
r['成功率'] = 0.9;
r['备注'] = (String(r['备注'] || '').replace(/^v0\.5\.51[^｜]*｜?/, '')) + ' ｜ v0.5.52：七香酒虫×1＋九种兽王眼×9，玉盘 10 格';
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
console.log('HL003 已改：', JSON.stringify({ 输入: r['输入蛊虫解析'], 类别: r['输入类别'], 率: r['成功率'] }));

/* engine 内嵌 REFINE_RECIPES */
let e = fs.readFileSync(W + 'engine.js', 'utf8');
const oldFrag = '"HL003":{"编号":"HL003","配方名":"任意九颗兽王眼→九眼酒虫","输入":[],"材料":["任意九颗兽王眼"]';
const newFrag = '"HL003":{"编号":"HL003","配方名":"七香酒虫＋九种兽王眼→九眼酒虫","输入":[{"n":"七香酒虫","q":1,"g":0}],"材料":["任意九颗兽王眼"]';
const c = e.split(oldFrag).length - 1;
e = e.split(oldFrag).join(newFrag);
fs.writeFileSync(W + 'engine.js', e, 'utf8');
console.log('engine HL003 命中 ' + c);
/* client hook 文案 */
const hookOld = 'R["HL003"]["输入材料原文"]="任意九颗兽王眼（九眼即以九种兽王之眼为料）";';
const hookNew = 'R["HL003"]["输入材料原文"]="任意九颗兽王眼×9（七香酒虫自带双瞳，合九种兽王眼共成九目）";';
let n = 0;
for (const f of ['tools/_注入材料补丁.js']) {
  let s = fs.readFileSync(W + f, 'utf8');
  n = s.split(hookOld).length - 1;
  s = s.split(hookOld).join(hookNew);
  fs.writeFileSync(W + f, s, 'utf8');
}
console.log('注入脚本 hook 文案替换 ' + n);