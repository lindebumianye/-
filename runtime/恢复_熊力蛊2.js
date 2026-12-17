/* runtime/恢复_熊力蛊2.js ——
 *   ① engine.js 的 GU_SKILLS 手写段把「熊力蛊」插回（它是熊家寨本命蛊，不能删）
 *   ② LEGACY_GU 去掉已删的「灵涎蛊」，保留熊力蛊
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const P = path.join(ROOT, 'engine.js');
const BAK = path.join(ROOT, 'engine.js.bak.v0413');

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

const bak = fs.readFileSync(BAK, 'utf8');
let src = fs.readFileSync(P, 'utf8');

/* ① 从备份里摘出熊力蛊的手写条目原文 */
const bt = 'const GU_SKILLS = ';
const ba = bak.indexOf(bt) + bt.length;
const [, bj] = findObj(bak, ba);
const bseg = bak.slice(ba, bj + 1);
const kp = bseg.indexOf("'熊力蛊'");
let entry = null;
if (kp >= 0) {
  const br = bseg.indexOf('{', kp);
  const [, en] = findObj(bseg, br);
  entry = bseg.slice(kp, en + 1);
  console.log('备份手写条目：' + entry.slice(0, 120) + '…');
}

/* 插到当前手写段末尾 */
const a = src.indexOf(bt) + bt.length;
const [i, j] = findObj(src, a);
let seg = src.slice(i, j + 1);
if (seg.indexOf("'熊力蛊'") >= 0) {
  console.log('手写段已有熊力蛊，跳过插入');
} else if (entry) {
  // 找最后一条的结尾：seg 末尾是 }，往前找最后一个 '},' 或 '}'
  const tail = seg.lastIndexOf('}');
  // 在最后一个条目后补逗号 + 换行 + 新条目
  let cut = tail;
  while (cut > 0 && /[ \t\r\n]/.test(seg[cut - 1])) cut--;
  const needComma = seg[cut - 1] !== ',';
  seg = seg.slice(0, cut) + (needComma ? ',' : '') + '\n    ' + entry + '\n  ' + seg.slice(cut);
  try { new Function('return ' + seg); } catch (e) { console.error('语法校验失败：' + e.message); process.exit(1); }
  src = src.slice(0, i) + seg + src.slice(j + 1);
  console.log('已插回 GU_SKILLS 手写段');
}

/* ② LEGACY_GU 去灵涎蛊 */
const oldLine = "const LEGACY_GU = { '月光蛊': 1, '溪流蛊': 1, '熊力蛊': 1, '灵涎蛊': 1 };";
const newLine = "const LEGACY_GU = { '月光蛊': 1, '溪流蛊': 1, '熊力蛊': 1 };";
if (src.includes(oldLine)) { src = src.replace(oldLine, newLine); console.log('LEGACY_GU 已移除灵涎蛊'); }
else console.log('LEGACY_GU 原样未命中，跳过');

fs.writeFileSync(P, src, 'utf8');
console.log('engine.js 已写回');