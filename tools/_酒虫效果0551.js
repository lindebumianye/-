// v0.5.51：酒虫一系（酒虫/四味/七香/九眼）统一为「伤害 + 修炼速度」被动，按蛊自身转数封顶生效
const fs = require('fs');
const W = 'E:/安卓工程/';
const PLAN = [
  { 名: '酒虫', T: 1, X: 10 },
  { 名: '四味酒虫', T: 2, X: 15 },
  { 名: '七香酒虫', T: 3, X: 20 },
  { 名: '九眼酒虫', T: 4, X: 25 }
];
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function eff(p) {
  return [
    { type: 'buff', stat: '伤害', delta: p.X, unit: '%', target: 'self', passive: true, maxZhuan: p.T, raw: '伤害+' + p.X + '%（' + CN[p.T] + '转及以下生效）' },
    { type: 'buff', stat: '修炼速度', delta: p.X, unit: '%', target: 'self', passive: true, maxZhuan: p.T, raw: '修炼速度+' + p.X + '%（' + CN[p.T] + '转及以下生效）' }
  ];
}
const text = p => '被动：收入空窍后凝练真元——所有蛊虫造成的伤害+' + p.X + '%、修炼速度+' + p.X + '%（仅对' + CN[p.T] + '转及以下蛊师生效，转数更高时不生效）';

/* ① 蛊虫加强表 */
const A = JSON.parse(fs.readFileSync(W + '蛊虫加强表.json', 'utf8'));
const arr = Array.isArray(A) ? A : (A['蛊虫'] || A['列表'] || Object.values(A));
for (const p of PLAN) {
  let e = arr.find(x => x && x['名称'] === p.名);
  if (!e) { console.log('加强表缺 ' + p.名 + '，跳过'); continue; }
  e['effects'] = eff(p);
  e['效果原文'] = text(p);
  e['机制陈述'] = text(p);
  e['简介'] = text(p);
  e['冒险层'] = ['永久（' + CN[p.T] + '转及以下）：所有蛊虫伤害+' + p.X + '%，修炼速度+' + p.X + '%'];
  console.log('加强表 ' + p.名 + ' ✓');
}
fs.writeFileSync(W + '蛊虫加强表.json', JSON.stringify(A, null, 1), 'utf8');

/* ② 蛊虫空窍效果表（九眼在这张表里） */
const KS = JSON.parse(fs.readFileSync(W + '蛊虫空窍效果表.json', 'utf8'));
const K = KS['蛊虫'] || {};
for (const p of PLAN) {
  const e = K[p.名];
  if (!e) continue;
  e['effects'] = eff(p);
  e['数值'] = { 全属性伤害: p.X / 100, 修炼速度: p.X / 100 };
  e['效果原文'] = text(p);
  e['简介'] = text(p);
  e['通道'] = 'equip_passive';
  e['enabled'] = true;
  e['状态'] = 'landed';
  e['挂起原因'] = '';
  e['已生效通道'] = Array.from(new Set([].concat(e['已生效通道'] || [], ['equipPassiveOf'])));
  console.log('空窍表 ' + p.名 + ' ✓');
}
fs.writeFileSync(W + '蛊虫空窍效果表.json', JSON.stringify(KS, null, 1), 'utf8');

/* ③ 图鉴文案 */
const GD = JSON.parse(fs.readFileSync(W + '蛊虫图鉴.json', 'utf8'));
const garr = Array.isArray(GD) ? GD : (GD['蛊虫'] || Object.values(GD));
for (const p of PLAN) {
  const e = garr.find(x => x && x['名称'] === p.名);
  if (!e) { console.log('图鉴缺 ' + p.名); continue; }
  e['描述原文'] = text(p);
  e['机制摘要'] = '食道，收入空窍后凝炼真元：所有蛊虫造成的伤害+' + p.X + '%，修炼速度+' + p.X + '%，仅对' + CN[p.T] + '转及以下蛊师生效';
  e['机制陈述'] = text(p);
  e['机制分句'] = ['收入空窍后凝练真元', '所有蛊虫造成的伤害+' + p.X + '%', '修炼速度+' + p.X + '%', '仅对' + CN[p.T] + '转及以下蛊师生效'];
  e['冒险层'] = ['永久（' + CN[p.T] + '转及以下）：所有蛊虫伤害+' + p.X + '%，修炼速度+' + p.X + '%'];
  e['机制来源'] = 'v0.5.51 酒虫系列统一口径（伤害＋修炼速度，按转数封顶）';
  e['描述呈现口径'] = '纯机制效果陈述（含转数生效上限）';
  console.log('图鉴 ' + p.名 + ' ✓');
}
fs.writeFileSync(W + '蛊虫图鉴.json', JSON.stringify(GD, null, 1), 'utf8');

/* ④ engine 内嵌：GU_BATTLE.gu 与 GU_EQUIP */
function findEntry(s, name) {
  const key = '"' + name + '":{"名称":"' + name + '"';
  const i = s.indexOf(key);
  if (i < 0) return null;
  let j = s.indexOf('{', i), depth = 0, inStr = false, esc = false;
  for (let k = j; k < s.length; k++) {
    const ch = s[k];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return { start: i + key.length - 1, end: k + 1, text: s.slice(j, k + 1) }; }
  }
  return null;
}
let eng = fs.readFileSync(W + 'engine.js', 'utf8');
let hit = 0, miss = [];
for (const p of PLAN) {
  const e = findEntry(eng, p.名);
  if (!e) { miss.push(p.名); continue; }
  const obj = JSON.parse(e.text);
  obj['effects'] = eff(p);
  obj['机制陈述'] = text(p);
  obj['简介'] = text(p);
  if (obj['数值']) obj['数值'] = { 全属性伤害: p.X / 100, 修炼速度: p.X / 100 };
  eng = eng.slice(0, e.start) + JSON.stringify(obj) + eng.slice(e.end);
  hit++;
}
fs.writeFileSync(W + 'engine.js', eng, 'utf8');
console.log('engine 内嵌改写 ' + hit + ' 处' + (miss.length ? '，缺：' + miss.join('、') : ''));