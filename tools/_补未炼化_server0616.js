// 0616m：放开「未炼化的蛊也可以作为合炼材料」（玉盘自由/定向合炼 + 固定配方 refine_start）
// 用法：node tools/_补未炼化_server0616.js <目标文件> [--out <输出文件>]
const fs = require('fs');
const args = process.argv.slice(2);
if (!args.length) { console.error('用法: node tools/_补未炼化_server0616.js <文件> [--out <输出>]'); process.exit(1); }
const src = args[0];
let out = src;
const oi = args.indexOf('--out');
if (oi >= 0 && args[oi + 1]) out = args[oi + 1];
let s = fs.readFileSync(src, 'utf8');
const hasBom = s.charCodeAt(0) === 0xFEFF;
if (hasBom) s = s.slice(1);
const eol = s.includes('\r\n') ? '\r\n' : '\n';
const N = t => t.replace(/\n/g, eol);

// ---- 1) craftCheckItems：去掉「尚未炼化，不能参与合炼」拦截 ----
const old1 = N(`    if (m.__kind === '蛊' && n !== '废蛊' && E.GU_SKILLS[n] &&
        !(p.refinedGu || []).includes(n) && !(p.customGu || {})[n])
      return { ok: false, reason: '【' + n + '】尚未炼化，不能参与合炼' };`);
const new1 = N(`    // v0.5.60：未炼化的蛊也可以作为合炼材料（不再要求已炼化；装空窍 / 战斗 / 上架仍须已炼化）`);

// ---- 2) refine_start：去掉未炼化蛊拦截 ----
const old2 = N(`      // 阶段3a：未炼化的蛊不能参与合炼
      const r0 = chk.recipe;
      const unr = (r0.输入 || []).find(x => !(p.refinedGu || []).includes(x.n));
      if (!need(client, !unr, '【' + (unr ? unr.n : '') + '】尚未炼化，不能参与合炼')) break;`);
const new2 = N(`      // v0.5.60：未炼化的蛊也可以作为合炼材料（不再校验 refinedGu）`);

function countOf(hay, needle) { let c = 0, i = 0; while ((i = hay.indexOf(needle, i)) >= 0) { c++; i += needle.length; } return c; }

let done = 0, already = 0;
for (const [tag, o, n] of [['craftCheckItems', old1, new1], ['refine_start', old2, new2]]) {
  const c = countOf(s, o);
  if (c === 1) { s = s.replace(o, n); done++; console.log('  ✓ 替换 ' + tag); }
  else if (c === 0 && s.includes(n)) { already++; console.log('  · 已打过 ' + tag); }
  else { console.error('  ✗ ' + tag + ' 锚点命中 ' + c + ' 次，文件未写入：' + src); process.exit(2); }
}
// 残留自检
const bad1 = /尚未炼化，不能参与合炼/.test(s);
const bad2 = /【' \+ \(unr \? unr\.n : ''\) \+ '】尚未炼化/.test(s);
if (bad1 || bad2) { console.error('  ✗ 仍残留未炼化合炼拦截：' + src); process.exit(3); }
// 保留原有结尾换行与 BOM 状态
fs.writeFileSync(out, (hasBom ? '\uFEFF' : '') + s, 'utf8');
console.log('  → ' + out + '（替换 ' + done + ' 处，已存在 ' + already + ' 处，' + (eol === '\r\n' ? 'CRLF' : 'LF') + '）');