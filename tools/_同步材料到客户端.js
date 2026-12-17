// v0.5.43：把 自创蛊_运行时.json 的 374 条材料同步进 6 份 client.html 的内联 GU_CRAFT_DATA.材料
// 只替换 "材料" 这一层；投料视图 / 禁投视图 / 原型 / 配方 原样保留。
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/自创蛊_运行时.json'), 'utf8').replace(/^\uFEFF/, ''));
const mats = {};
Object.keys(RT.材料).sort().forEach(n => {
  const m = RT.材料[n];
  mats[n] = {
    名称: n, E: m.E || {}, F: m.F, M: m.M, T: m.T, R: m.R, S: m.S,
    主元素: m.主元素 || '通用', 获取方式: m.获取方式 || ''
  };
});
const FILES = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
const MARK = 'window.GU_CRAFT_DATA = ';

for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { console.log('跳过（不存在）：' + rel); continue; }
  const s = fs.readFileSync(p, 'utf8');
  const at = s.indexOf(MARK);
  if (at < 0) { console.log('✗ 找不到标记：' + rel); continue; }
  const objStart = s.indexOf('{', at + MARK.length);
  let d = 0, end = -1, inStr = false, esc = false;
  for (let i = objStart; i < s.length; i++) {
    const ch = s[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (!d) { end = i; break; } }
  }
  if (end < 0) { console.log('✗ 对象未闭合：' + rel); continue; }
  const obj = JSON.parse(s.slice(objStart, end + 1));
  obj.材料 = mats;
  const out = s.slice(0, objStart) + JSON.stringify(obj) + s.slice(end + 1);
  fs.writeFileSync(p, out, 'utf8');
  console.log(rel + ' → 材料 ' + Object.keys(obj.材料).length + ' 条 / ' + Buffer.byteLength(out, 'utf8') + ' 字节');
}