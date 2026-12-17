/* runtime/恢复_熊力蛊.js —— 熊力蛊是熊家寨本命蛊（BENMING + 出生数据），
 * 名单虽未收（青茅山掉落表标「参考蛊」），但游戏逻辑硬依赖，按 A3「名单漏收」补回。
 *
 * 从 engine.js.bak.v0413 的 GU_BATTLE 段取回该条，写进 蛊虫战斗表.json。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const R = __dirname;
const ROOT = path.join(R, '..');
const NAME = '熊力蛊';

function findObj(str, start) {
  let d = 0, i = start, quote = null, esc = false;
  while (i < str.length) {
    const ch = str[i];
    if (quote) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return [start, i]; }
    i++;
  }
  throw new Error('括号未闭合');
}

const bak = fs.readFileSync(path.join(ROOT, 'engine.js.bak.v0413'), 'utf8');
const a = bak.indexOf('/* === GU_BATTLE_BEGIN');
const b = bak.indexOf('/* === GU_BATTLE_END');
const seg = bak.slice(a, b);
const gi = seg.indexOf('gu:');
const brace = seg.indexOf('{', gi);
const [i, j] = findObj(seg, brace);
const gu = JSON.parse(seg.slice(i, j + 1));
console.log('备份 GU_BATTLE 条目', Object.keys(gu).length);
if (!gu[NAME]) { console.log('备份里没有 ' + NAME); process.exit(1); }
console.log(NAME + ' 备份数据：', JSON.stringify(gu[NAME]).slice(0, 200));

const p = path.join(R, '蛊虫战斗表.json');
const t = JSON.parse(fs.readFileSync(p, 'utf8'));
if (t.蛊虫[NAME]) { console.log('战斗表已有 ' + NAME + '，跳过'); }
else {
  t.蛊虫[NAME] = gu[NAME];
  fs.writeFileSync(p, JSON.stringify(t, null, 2) + '\n', 'utf8');
  console.log('已写回 蛊虫战斗表.json：' + NAME + '，现共 ' + Object.keys(t.蛊虫).length + ' 条');
}