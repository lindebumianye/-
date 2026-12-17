// 全库体检：描述声称的机制是否真有对应 effects
const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const bt = require('E:/安卓工程/蛊虫战斗表.json')['蛊虫'];
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];

const cnt = a => { const m = {}; for (const x of a) m[x] = (m[x] || 0) + 1; return m; };
const TYPES = ['damage', 'heal', 'shield', 'buff', 'status', 'pierce', 'lifesteal', 'reflect', 'mark', 'tame', 'summon', 'consume', 'damage_reduce'];
const has = (fx, t) => (fx || []).some(f => f.type === t);
const txt = s => String(s || '');

console.log('【规模】');
console.log('  图鉴 ' + cx.length + ' · 战斗表 ' + Object.keys(bt).length + ' · engine ' + Object.keys(gu).length);

const noFx = [], 假伤害 = [], 假回复 = [], 假护盾 = [], 假减益 = [], 假增益 = [], 假吸血 = [], 假破防 = [], 假控制 = [];
for (const nm in gu) {
  const g = gu[nm], fx = g.effects || [], d = txt(g['机制陈述']) + txt(g['简介']) + txt(g['效果']);
  if (!fx.length) { noFx.push(nm); continue; }
  if (/造成\s*[\d,]{2,}\s*点伤害/.test(d) && !has(fx, 'damage')) 假伤害.push(nm);
  if (/(恢复|治疗|回复)\s*[\d,]{2,}\s*点生命/.test(d) && !has(fx, 'heal')) 假回复.push(nm);
  if (/获得\s*[\d,]{2,}\s*点护盾/.test(d) && !has(fx, 'shield')) 假护盾.push(nm);
  if (/(目标|敌方)[^。；]{0,12}(命中|速度|攻击|防御|减伤)\s*-\d/.test(d) && !has(fx, 'buff') && !has(fx, 'damage_reduce')) 假减益.push(nm);
  if (/自身[^。；]{0,10}(力量|速度|闪避|命中|伤害|减伤)\s*\+\d/.test(d) && !has(fx, 'buff') && !has(fx, 'damage_reduce')) 假增益.push(nm);
  if (/转化为自身生命|吸血/.test(d) && !has(fx, 'lifesteal')) 假吸血.push(nm);
  if (/无视目标[^。；]{0,6}\d+%\s*减伤/.test(d) && !has(fx, 'pierce')) 假破防.push(nm);
  if (/(定身|睡眠|沉默|麻痹|冻结|封印)/.test(d) && !has(fx, 'status')) 假控制.push(nm);
}
const sec = (t, a) => console.log((a.length ? '  ✗ ' : '  ✓ ') + t + ' ' + a.length + ' 条' + (a.length ? '：' + a.slice(0, 12).join('、') : ''));
sec('描述有伤害但无 damage', 假伤害);
sec('描述有回复但无 heal', 假回复);
sec('描述有护盾但无 shield', 假护盾);
sec('描述有减益但无 buff', 假减益);
sec('描述有增益但无 buff', 假增益);
sec('描述有吸血但无 lifesteal', 假吸血);
sec('描述有破防但无 pierce', 假破防);
sec('描述有控制但无 status', 假控制);
console.log((noFx.length ? '  · ' : '  ✓ ') + '无 effects（纯被动/非战斗）' + noFx.length + ' 条');
if (noFx.length) console.log('     ' + noFx.join('、'));

console.log('\n【图鉴侧】');
const cxNoFx = cx.filter(x => !(x['effects'] || []).length);
const cxHasText = cxNoFx.filter(x => /造成\s*[\d,]{2,}\s*点伤害/.test(txt(x['描述']) + txt(x['效果'])));
console.log((cxHasText.length ? '  ✗ ' : '  ✓ ') + '图鉴声称伤害却无 effects：' + cxHasText.length + ' 条' + (cxHasText.length ? '：' + cxHasText.map(x => x['名称']).slice(0, 15).join('、') : ''));
const 未实装 = cx.filter(x => /未实装/.test(txt(x['落地']) + txt(x['描述']))).map(x => x['名称']);
console.log('  · 标注「未实装」：' + 未实装.length + ' 条 ' + 未实装.join('、'));

console.log('\n【effects 类型分布】');
const m = {};
for (const nm in gu) for (const f of (gu[nm].effects || [])) m[f.type] = (m[f.type] || 0) + 1;
console.log('  ' + Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join('  '));
const inval = Object.keys(m).filter(k => !TYPES.includes(k));
console.log((inval.length ? '  ✗ 未知类型：' : '  ✓ 类型全部合法') + inval.join('、'));