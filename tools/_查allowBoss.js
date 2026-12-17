// 列出所有带 tame 效果的蛊，以及 allowBoss 标记
const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const b = s.slice(s.indexOf('/* === GU_BATTLE_BEGIN ==='));
const gs = b.indexOf('{', b.indexOf('gu: {'));
let d = 0, i = gs;
for (; i < b.length; i++) { if (b[i] === '{') d++; else if (b[i] === '}') { d--; if (!d) break; } }
const o = JSON.parse(b.slice(gs, i + 1));
const rows = [];
for (const k in o) {
  const g = o[k] || {};
  const e = (g.effects || []).find(x => x && x.type === 'tame');
  if (e) rows.push([k, g.转数, e.allowBoss === true, e.bonus]);
}
console.log('带 tame 效果的蛊共 ' + rows.length + ' 条：');
rows.sort((a, b) => a[1] - b[1]);
for (const r of rows) console.log('  ' + r[0].padEnd(16) + r[1] + '转  allowBoss=' + r[2] + '  bonus=' + r[3]);
console.log('\nallowBoss=true 的只有：' + rows.filter(r => r[2]).map(r => r[0]).join('、'));