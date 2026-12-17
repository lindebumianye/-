// v0.5.51：engine 内嵌补两处 —— GU_EQUIP 九眼酒虫（键序不同）+ REFINE_RECIPES.HL003（旧版七香×2）
const fs = require('fs');
const W = 'E:/安卓工程/';
let s = fs.readFileSync(W + 'engine.js', 'utf8');
const EFF = [
  { type: 'buff', stat: '伤害', delta: 25, unit: '%', target: 'self', passive: true, maxZhuan: 4, raw: '伤害+25%（四转及以下生效）' },
  { type: 'buff', stat: '修炼速度', delta: 25, unit: '%', target: 'self', passive: true, maxZhuan: 4, raw: '修炼速度+25%（四转及以下生效）' }
];
const TXT = '被动：收入空窍后凝练真元——所有蛊虫造成的伤害+25%、修炼速度+25%（仅对四转及以下蛊师生效，转数更高时不生效）';

/* ① GU_EQUIP 九眼酒虫 */
const anchor = '"九眼酒虫":{"状态":"landed"';
const i = s.indexOf(anchor);
if (i < 0) console.log('✗ 没找到 GU_EQUIP 九眼');
else {
  let j = s.indexOf('{', i), depth = 0, inStr = false, esc = false, end = -1;
  for (let k = j; k < s.length; k++) {
    const ch = s[k];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth === 0) { end = k + 1; break; } }
  }
  const obj = JSON.parse(s.slice(j, end));
  obj.effects = EFF;
  obj['数值'] = { 全属性伤害: 0.25, 修炼速度: 0.25 };
  obj['效果原文'] = TXT;
  obj['简介'] = TXT;
  obj['挂起原因'] = '';
  obj['启用钩子'] = 'equipPassiveOf(names, worldDays, equipSince, opt)';
  s = s.slice(0, j) + JSON.stringify(obj) + s.slice(end);
  console.log('✓ GU_EQUIP 九眼酒虫 已改');
}

/* ② REFINE_RECIPES.HL003 */
const oldR = '"HL003":{"编号":"HL003","配方名":"七香酒虫→九眼酒虫","输入":[{"n":"七香酒虫","q":2,"g":0}],"材料":["九种百兽王眼珠"],"新增材料":[],"输出":"九眼酒虫","转数":4,"率":0.55';
const newR = '"HL003":{"编号":"HL003","配方名":"任意九颗兽王眼→九眼酒虫","输入":[],"材料":["任意九颗兽王眼"],"新增材料":[],"输出":"九眼酒虫","转数":4,"率":0.9';
const n1 = s.split(oldR).length - 1;
s = s.split(oldR).join(newR);
console.log('REFINE_RECIPES.HL003 命中 ' + n1 + ' 次');
/* 九眼旧效果文案统一 */
const oldT = '收入空窍后凝练真元，真元上限大幅提升，全属性伤害+25%；被动探知：破隐／测谎';
const n2 = s.split(oldT).length - 1;
s = s.split(oldT).join(TXT);
console.log('九眼旧文案替换 ' + n2 + ' 处');
fs.writeFileSync(W + 'engine.js', s, 'utf8');
console.log('engine.js 现 ' + Buffer.byteLength(s, 'utf8') + ' 字节');