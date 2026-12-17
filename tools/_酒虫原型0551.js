// v0.5.51：四只酒虫的运行时原型文案统一（简介/机制/非战斗效果）
const fs = require('fs');
const W = 'E:/安卓工程/';
const F = W + 'server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
const CN = ['', '一', '二', '三', '四'];
const PLAN = [['酒虫', 1, 10], ['四味酒虫', 2, 15], ['七香酒虫', 3, 20], ['九眼酒虫', 4, 25]];
for (const [n, t, x] of PLAN) {
  const P = RT['原型'][n];
  if (!P) { console.log('缺 ' + n); continue; }
  const jian = '收入空窍后凝练真元：所有蛊虫伤害+' + x + '%，修炼速度+' + x + '%（仅对' + CN[t] + '转及以下蛊师生效）';
  const ji = '〔来源〕原著｜〔战斗〕被动：收入空窍后凝练真元，所有蛊虫造成的伤害+' + x + '%、修炼速度+' + x + '%（仅对' + CN[t] + '转及以下蛊师生效）｜〔词条〕增幅';
  P['简介'] = jian;
  P['机制'] = ji;
  if (P['非战斗效果']) {
    P['非战斗效果']['效果原文'] = ji;
    P['非战斗效果']['简介'] = jian;
    P['非战斗效果']['数值'] = { 全属性伤害: x / 100, 修炼速度: x / 100 };
    P['非战斗效果']['挂起原因'] = '';
    P['非战斗效果']['启用钩子'] = 'equipPassiveOf(names, worldDays, equipSince, opt)';
  }
  console.log(n + ' ✓ 简介/机制已统一');
}
const V = RT['投料视图'];
for (const [n] of PLAN) { if (V[n]) V[n]['说明'] = (RT['原型'][n] || {})['简介'] || V[n]['说明']; }
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
console.log('写入完成');