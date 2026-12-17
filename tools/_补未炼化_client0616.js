// 0616m：客户端蛊虫介绍 note 补充「未炼化也可作为合炼材料」
// 用法：node tools/_补未炼化_client0616.js <目标文件> [--out <输出文件>]
const fs = require('fs');
const args = process.argv.slice(2);
if (!args.length) { console.error('用法: node tools/_补未炼化_client0616.js <文件> [--out <输出>]'); process.exit(1); }
const src = args[0];
let out = src;
const oi = args.indexOf('--out');
if (oi >= 0 && args[oi + 1]) out = args[oi + 1];
let s = fs.readFileSync(src, 'utf8');
const hasBom = s.charCodeAt(0) === 0xFEFF;
if (hasBom) s = s.slice(1);
const eol = s.includes('\r\n') ? '\r\n' : '\n';
const N = t => t.replace(/\n/g, eol);

const old1 = N(`    h+='<div class="note">未炼化的蛊<b>不能装入空窍、不能在战斗中使用</b>。炼化需 1 游戏日，期间不能进行任何操作。</div>'+`);
const new1 = N(`    h+='<div class="note">未炼化的蛊<b>不能装入空窍、不能在战斗中使用</b>，但<b>可以作为合炼材料</b>（玉盘、固定配方都能投入）。炼化需 1 游戏日，期间不能进行任何操作。</div>'+`);

function countOf(hay, needle) { let c = 0, i = 0; while ((i = hay.indexOf(needle, i)) >= 0) { c++; i += needle.length; } return c; }
const c = countOf(s, old1);
let done = 0, already = 0;
if (c === 1) { s = s.replace(old1, new1); done++; console.log('  ✓ 替换蛊虫介绍 note'); }
else if (c === 0 && s.includes(new1)) { already++; console.log('  · 已打过蛊虫介绍 note'); }
else { console.error('  ✗ 锚点命中 ' + c + ' 次，文件未写入：' + src); process.exit(2); }
fs.writeFileSync(out, (hasBom ? '\uFEFF' : '') + s, 'utf8');
console.log('  → ' + out + '（替换 ' + done + ' 处，已存在 ' + already + ' 处，' + (eol === '\r\n' ? 'CRLF' : 'LF') + '）');