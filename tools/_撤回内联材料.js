/* 把「新增材料」从客户端内联 GU_CRAFT_DATA 里撤回（基础层必须与基线逐字节一致）
 * 之后由 QM 块在运行时合并同一批材料，效果不变、基线不动。
 * 用法：node tools\_撤回内联材料.js [--write]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const NAMES = Object.keys(Object.assign({}, rd('新增5转材料.json').材料, rd('新增流派材料.json').材料));
console.log('待撤回材料 ' + NAMES.length + ' 种');

const FILES = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
const ORIG_SIZE = 2361847;   // 改动前 6 份统一字节数
for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  const at = s.indexOf('window.GU_CRAFT_DATA = ');
  if (at < 0) { console.log('无内联块：' + rel); continue; }
  const st = s.indexOf('{', at);
  let depth = 0, end = -1, inStr = false, esc = false;
  for (let i = st; i < s.length; i++) {
    const ch = s[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (!depth) { end = i; break; } }
  }
  const data = JSON.parse(s.slice(st, end + 1));
  let removed = 0;
  NAMES.forEach(n => { if (data.材料[n] && data.材料[n]['来源'] === '五转材料补档' || (data.材料[n] && data.材料[n]['获取方式'] && /五转深处|深处 · \d+%/.test(data.材料[n]['获取方式']) && NAMES.includes(n))) { delete data.材料[n]; removed++; } });
  const lit = 'window.GU_CRAFT_DATA = ' + JSON.stringify(data);
  s = s.slice(0, at) + lit + s.slice(end + 1);
  console.log(rel.padEnd(42) + ' 删 ' + removed + ' 条，材料 ' + Object.keys(data.材料).length + '，字节 ' + Buffer.byteLength(s) + '（目标 ' + ORIG_SIZE + '）');
  if (WRITE) fs.writeFileSync(p, s, 'utf8');
}