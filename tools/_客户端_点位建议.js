/* 客户端最小补丁 2：地图悬停标题追加「 ｜ 建议X转」（读 E.placeHint）
 * 用法：node tools\_客户端_点位建议.js [--write]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const FILES = [
  'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html',
  'server/client.html', 'styles/base/client.html'
];
const OLD_A = "d.title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'');";
const NEW_A = "d.title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'')+(E.placeHint?E.placeHint(t):'');";
const OLD_B = "var title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'');";
const NEW_B = "var title='r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':'')+(E.placeHint?E.placeHint(t):'');";
const md5 = b => crypto.createHash('md5').update(b).digest('hex').slice(0, 8);

let base = null, changed = 0;
for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { console.log('缺文件 ' + rel); continue; }
  const s = fs.readFileSync(p, 'utf8');
  const a = s.split(OLD_A).length - 1, b = s.split(OLD_B).length - 1;
  const already = s.split('E.placeHint?E.placeHint(t)').length - 1;
  console.log(rel.padEnd(42) + ' md5=' + md5(fs.readFileSync(p)) + ' A=' + a + ' B=' + b + ' 已打=' + already);
  if (a !== 1 || b !== 1) { console.log('  ✗ 锚点不唯一，跳过'); continue; }
  base = base || md5(fs.readFileSync(p));
  if (md5(fs.readFileSync(p)) !== base) { console.log('  ✗ 基线不同，跳过'); continue; }
  let out = s.replace(OLD_A, NEW_A).replace(OLD_B, NEW_B);
  if (out.split('E.placeHint?E.placeHint(t)').length - 1 !== 2) { console.log('  ✗ 自检失败'); continue; }
  if (WRITE) { fs.writeFileSync(p, out, 'utf8'); changed++; console.log('  ✔ 写入'); }
}
console.log(WRITE ? ('共改 ' + changed + ' 份') : '（未写盘，加 --write 落盘）');