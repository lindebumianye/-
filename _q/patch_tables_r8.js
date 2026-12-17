/* r8：同步 12 只魂形蛊的文本口径到 蛊虫战斗表.json + engine.js GU_BATTLE.gu */
const fs = require('fs');
const DEF = {
  '狼魂蛊': { 形: '狼人魂', 单: '对狼类野兽伤害、奴役狼类成功率 +1.5%', 杀招: '（对狼类野兽的杀招同享）', 原著: '多只狼魂蛊可将百人魂凝成狼人魂，带狼之气息，狼王视若同类' },
  '虎魂蛊': { 形: '虎人魂', 单: '对虎类野兽伤害、奴役虎类成功率 +1.5%', 杀招: '（对虎类野兽的杀招同享）', 原著: '原著魂蛊名录有虎魂蛊；效果按狼人魂类推（补全）' },
  '龙魂蛊': { 形: '龙魂', 单: '蛊名带「龙」的蛊伤害 +1.5%', 杀招: '（核心蛊带「龙」的杀招同享）', 原著: '以龙魂蛊炼成龙魂，用龙力蛊、龙鳞蛊、龙行蛊时效果增强' },
  '冰魂蛊': { 形: '冰魂', 单: '冰道蛊虫伤害 +1.5%', 杀招: '（以冰道蛊为核心蛊的杀招同享）', 原著: '将魂魄炼成冰魂，日后用冰道蛊虫得大加成' },
  '月魂蛊': { 形: '月魂', 单: '月道蛊虫伤害 +1.5%', 杀招: '（以月道蛊为核心蛊的杀招同享）', 原著: '原著魂蛊名录有月魂蛊；与冰魂同理' },
  '梦魂蛊': { 形: '梦魂', 单: '梦道蛊虫伤害 +1.5%', 杀招: '（以梦道蛊为核心蛊的杀招同享）', 原著: '原著魂蛊名录有梦魂蛊；与冰魂同理' },
  '风魂蛊': { 形: '风魂', 单: '风道蛊虫伤害 +1.5%', 杀招: '（以风道蛊为核心蛊的杀招同享）', 原著: '原著：风魂蛊与冰魂蛊同效' },
  '云魂蛊': { 形: '云魂', 单: '云道蛊虫伤害 +1.5%', 杀招: '（以云道蛊为核心蛊的杀招同享）', 原著: '原著：云魂蛊与冰魂蛊同效' },
  '马魂蛊': { 形: '马魂', 单: '速度 +1.5%', 杀招: '', 原著: '原著魂蛊名录有马魂蛊；效果为补全' },
  '英魂蛊': { 形: '英魂', 单: '所有蛊与杀招伤害 +1.5%', 杀招: '（杀招同享）', 原著: '原著魂蛊名录有英魂蛊；效果为补全' },
  '气魂蛊': { 形: '气魂', 单: '真元上限 +1.5%', 杀招: '', 原著: '原著魂蛊名录有气魂蛊；效果为补全' },
  '体魂蛊': { 形: '体魂', 单: '气血上限 +1.5%', 杀招: '', 原著: '原著魂蛊名录有体魂蛊；效果为补全' }
};
function rebuild(o, gu) {
  const d = DEF[gu], x = JSON.parse(JSON.stringify(o));
  const mech = '魂形态【' + d.形 + '】（一次性）：使用一只即消耗并铭刻于魂魄（上限 9 条）——每只：' + d.单 + d.杀招 + '；同一种魂形蛊满 9 只合计 +18%（13.5% + 额外 4.5%），混用不同魂形蛊各按 1.5%×只数、无额外';
  x.机制陈述 = mech;
  x.简介 = '一次性使用：把魂形态【' + d.形 + '】铭刻到魂魄上（' + d.单 + '）';
  x.机制原文 = '〔来源〕原著·魂形态｜〔战斗〕' + mech + '｜〔备注〕' + d.原著 + '；一次性消耗蛊：使用后从背包消失，记入魂魄铭刻';
  x.分类词条 = '魂魄形态';
  x.来源 = '原著·魂形态（r8）';
  x.词条 = ['魂魄形态'];
  x.effects = [
    { type: 'soulshape', shape: d.形, stat: '魂形态铭刻', value: 1.5, unit: '%', raw: '每使用一只 +1.5%；同类满 9 只合计 +18%' },
    { type: 'passive', raw: '被动（一次性使用）' }
  ];
  return x;
}

/* 1) 蛊虫战斗表.json */
const BF = 'E:/安卓工程/蛊虫战斗表.json';
const bj = JSON.parse(fs.readFileSync(BF, 'utf8'));
let n = 0;
for (const gu of Object.keys(DEF)) {
  if (!bj.蛊虫[gu]) throw new Error('missing in 战斗表: ' + gu);
  bj.蛊虫[gu] = rebuild(bj.蛊虫[gu], gu); n++;
}
fs.writeFileSync(BF, JSON.stringify(bj));
console.log('蛊虫战斗表.json updated', n, 'entries; gu total', Object.keys(bj.蛊虫).length);

/* 2) engine.js GU_BATTLE.gu 行重写 */
const EF = 'E:/安卓工程/engine.js';
let raw = fs.readFileSync(EF, 'utf8');
const crlf = raw.includes('\r\n'); let e = crlf ? raw.replace(/\r\n/g, '\n') : raw;
const a = e.indexOf('/* === GU_BATTLE_BEGIN');
const b = e.indexOf('/* === GU_BATTLE_END', a);
const seg = e.slice(a, b);
const ga = seg.indexOf('    gu: {'); const glineEnd = seg.indexOf('\n', ga);
if (ga < 0 || glineEnd < 0) throw new Error('gu line not found');
const guObj = JSON.parse(seg.slice(ga + '    gu: '.length, glineEnd).replace(/,\s*$/, ''));
let m = 0; for (const gu of Object.keys(DEF)) { if (!guObj[gu]) throw new Error('missing in engine GU_BATTLE: ' + gu); guObj[gu] = rebuild(guObj[gu], gu); m++; }
const newLine = '    gu: ' + JSON.stringify(guObj);
const newSeg = seg.slice(0, ga) + newLine + seg.slice(glineEnd);
e = e.slice(0, a) + newSeg + e.slice(b);
fs.writeFileSync(EF, crlf ? e.replace(/\n/g, '\r\n') : e);
console.log('engine GU_BATTLE.gu updated', m, 'entries; gu total', Object.keys(guObj).length, '; new gu line len', newLine.length);