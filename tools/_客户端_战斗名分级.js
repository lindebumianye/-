/* 客户端最小补丁：战斗卡片名字优先读 u.label（野怪分级显示名）
 * 只替换 「u.name||'—'」 → 「(u.label||u.name)||'—'」，不碰布局/坐标/样式
 * 用法：node tools\_客户端_战斗名分级.js [--write]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');

const FILES = [
  'app/src/main/assets/client.html',
  'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html',
  'runtime/server/client.html',
  'server/client.html',
  'styles/base/client.html'
];
const OLD = "u.name||'—'";
const NEW = "(u.label||u.name)||'—'";

const md5 = b => crypto.createHash('md5').update(b).digest('hex').slice(0, 8);
const seen = {};
for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { console.log('缺文件 ' + rel); continue; }
  const buf = fs.readFileSync(p);
  const s = buf.toString('utf8');
  const n = s.split(OLD).length - 1;
  seen[rel] = { md5: md5(buf), n, size: buf.length };
  console.log(rel.padEnd(42) + ' md5=' + md5(buf) + '  命中 ' + n + ' 处');
}
const hashes = new Set(Object.values(seen).map(x => x.md5));
if (hashes.size !== 1) console.log('\n⚠ 六份 md5 不一致，仅改 md5 与 server/client.html 相同者');
const base = seen['server/client.html'] && seen['server/client.html'].md5;

let changed = 0;
for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  if (seen[rel].md5 !== base) { console.log('跳过（基线不同）' + rel); continue; }
  let s = fs.readFileSync(p, 'utf8');
  const before = s.split(OLD).length - 1;
  if (!before) { console.log('已打过补丁 ' + rel); continue; }
  s = s.split(OLD).join(NEW);
  // 自检：替换后不应再出现原始形态，且 u.label 出现次数 == before
  const after = s.split(OLD).length - 1;
  const labels = s.split('u.label||u.name').length - 1;
  if (after !== 0 || labels !== before) { console.log('✗ 自检失败，跳过 ' + rel); continue; }
  if (WRITE) { fs.writeFileSync(p, s, 'utf8'); changed++; console.log('✔ 写入 ' + rel + '（' + before + ' 处）'); }
  else console.log('（未写盘）' + rel + ' 将改 ' + before + ' 处');
}
console.log(WRITE ? ('\n共改 ' + changed + ' 份') : '\n（未写盘，加 --write 落盘）');