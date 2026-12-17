/* 回滚客户端两处基线条目（u.label / placeHint 直接改在基础层，违反「剥离后==基线」契约）
 * 用法：node tools\_回滚客户端基线.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const FILES = ['app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html',
  'server/client.html', 'styles/base/client.html'];
const PAIRS = [
  ["(u.label||u.name)||'—'", "u.name||'—'"],
  ["+(E.placeHint?E.placeHint(t):'')", ""]
];
for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  let n1 = s.split(PAIRS[0][0]).length - 1, n2 = s.split(PAIRS[1][0]).length - 1;
  if (!n1 && !n2) { console.log('已是基线 ' + rel); continue; }
  s = s.split(PAIRS[0][0]).join(PAIRS[0][1]).split(PAIRS[1][0]).join(PAIRS[1][1]);
  if (WRITE) { fs.writeFileSync(p, s, 'utf8'); console.log('✔ 回滚 ' + rel + '（label ' + n1 + ' / 点位 ' + n2 + '）'); }
  else console.log('（未写盘）' + rel + ' 回滚 label ' + n1 + ' / 点位 ' + n2);
}