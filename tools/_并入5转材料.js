/* 把 新增5转材料.json 并入 server/自创蛊_运行时.json 的 材料 表（自由炼制要认这些料）
 * 同时同步 client.html 内联 GU_CRAFT_DATA.材料（客户端合炼界面要显示）
 * 用法：node tools\_并入5转材料.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const NEW = Object.assign({}, rd('新增5转材料.json').材料, (() => {
  try { return rd('新增流派材料.json').材料; } catch (e) { return {}; }
})());

/* 1) server/自创蛊_运行时.json */
const rtPath = path.join(ROOT, 'server/自创蛊_运行时.json');
const RT = rd('server/自创蛊_运行时.json');
let added = 0, updated = 0;
for (const [n, m] of Object.entries(NEW)) {
  const rec = {
    名称: n, E: m.E, 主元素: m.主元素, 主元素值: m.E[m.主元素] || 5,
    F: m.F, 形态: '主料', M: m.M, 作用方式: '持续', T: m.T, R: m.R, S: m.S,
    来源: '五转材料补档', 获取方式: m.来源.map(s => s.点位 + '（深处 · ' + Math.round(s.概率 * 100) + '%）').join('；'),
    推导置信度: '高（3a 五转补档，人工定档）', 配方引用次数: 0, 仙材: false,
    分类: m.分类, 品相: m.品相
  };
  if (RT.材料[n]) { RT.材料[n] = Object.assign({}, RT.材料[n], rec); updated++; }
  else { RT.材料[n] = rec; added++; }
}
console.log('运行时材料：新增 ' + added + ' / 更新 ' + updated + '，总数 ' + Object.keys(RT.材料).length);

/* 2) client.html 内联 GU_CRAFT_DATA */
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
const MARK = 'window.GU_CRAFT_DATA = ';
const inlineAdd = {};
for (const [n, m] of Object.entries(NEW)) {
  inlineAdd[n] = { 名称: n, E: m.E, F: m.F, M: m.M, T: m.T, R: m.R, S: m.S, 主元素: m.主元素,
    获取方式: RT.材料[n].获取方式 };
}
let clientDone = 0;
for (const rel of CLIENTS) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  const at = s.indexOf(MARK);
  if (at < 0) { console.log('找不到 GU_CRAFT_DATA：' + rel); continue; }
  const objStart = s.indexOf('{', at + MARK.length);
  /* 配平括号截取整个对象字面量 */
  let depth = 0, end = -1, inStr = false, esc = false;
  for (let i = objStart; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (!depth) { end = i; break; } }
  }
  if (end < 0) { console.log('GU_CRAFT_DATA 截取失败：' + rel); continue; }
  const lit = s.slice(objStart, end + 1);
  let data;
  try { data = JSON.parse(lit); } catch (e) { console.log('GU_CRAFT_DATA 非严格 JSON，跳过 ' + rel + '：' + e.message); continue; }
  let c = 0;
  Object.entries(inlineAdd).forEach(([n, v]) => { if (!data.材料[n]) { data.材料[n] = v; c++; } });
  const next = 'window.GU_CRAFT_DATA = ' + JSON.stringify(data);
  s = s.slice(0, at) + next + s.slice(end + 1);
  if (WRITE) { fs.writeFileSync(p, s, 'utf8'); clientDone++; }
  console.log(rel.padEnd(42) + ' 补 ' + c + ' 条');
}

if (WRITE) {
  fs.writeFileSync(rtPath, JSON.stringify(RT, null, 2) + '\n', 'utf8');
  console.log('已写盘：server/自创蛊_运行时.json；client ' + clientDone + ' 份');
} else console.log('（未写盘，加 --write 落盘）');