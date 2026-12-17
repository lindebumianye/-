/* runtime/落地_战斗通道.js —— 5 只战斗蛊在 GU_EQUIP 里改成 battle_skill 通道 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const P = path.join(ROOT, 'engine.js');
let src = fs.readFileSync(P, 'utf8');
function findObj(str, start) {
  let d = 0, i = start, quote = null, esc = false;
  while (i < str.length) {
    const ch = str[i];
    if (quote) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === quote) quote = null; }
    else if (ch === '"') quote = ch;
    else if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return [start, i]; }
    i++;
  }
  throw new Error('括号未闭合');
}
const tag = 'const GU_EQUIP = ';
const at = src.indexOf(tag);
const bs = src.indexOf('{', at + tag.length);
const [i, j] = findObj(src, bs);
const Q = JSON.parse(src.slice(i, j + 1));
const N = ['毒花蛊', '青丝蛊', '水牢蛊', '疗光蛊', '吞火蛊'];
for (const n of N) {
  const q = Q[n];
  if (!q) { console.log('缺 ' + n); continue; }
  q.状态 = 'landed'; q.通道 = 'battle_skill'; q.enabled = true;
  q.启用钩子 = 'GU_SKILLS 合并（battle_skill）';
  q.挂起原因 = '';
  q.effects = q.effects || [];
  q.已生效通道 = ['GU_SKILLS → resolvePlayerAction'];
  console.log('  ' + n + ' → battle_skill ✓');
}
src = src.slice(0, at) + 'const GU_EQUIP = ' + JSON.stringify(Q) + ';' + src.slice(j + 2);
fs.writeFileSync(P, src, 'utf8');
console.log('GU_EQUIP ' + Object.keys(Q).length + ' 条');