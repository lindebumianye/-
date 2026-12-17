/* 同步材料分级到炼制数据：材料总表 → server/自创蛊_运行时.json 的 材料（含 T / E 补全）
 * 只改 材料 表，不动 配方 / 原型 / 投料视图。
 * 用法：node tools\_同步材料表.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

const MAT = rd('材料总表.json').材料;
const rtPath = path.join(ROOT, 'server/自创蛊_运行时.json');
const RT = rd('server/自创蛊_运行时.json');
const C = RT.材料;

let added = 0, tChanged = 0, ePatched = 0;
const details = [];
for (const [n, m] of Object.entries(MAT)) {
  if (m.来源状态 === '占位名·不入掉落') continue;   // 占位名不进炼制库
  const t = Number(m.转数) || 1;
  if (!C[n]) {
    C[n] = {
      名称: n, E: m.E || { 通用: 3 }, 主元素: m.主元素 || '通用', 主元素值: (m.E && m.E[m.主元素]) || 3,
      F: m.F == null ? 3 : m.F, 形态: '主料', M: m.M == null ? 3 : m.M, 作用方式: '持续',
      T: t, R: m.R == null ? 1 : m.R, S: m.S == null ? 1 : m.S,
      来源: '材料总表补录', 获取方式: m.商铺 ? ('商铺常驻 · 买价 ' + m.商铺.买价) : ((m.来源[0] && m.来源[0].点位) || '未知'),
      推导置信度: '中（3a 分级补录）', 配方引用次数: 0, 仙材: !!m.仙材,
      分类: m.分类, 品相: m.品相
    };
    added++;
    continue;
  }
  const oldT = Number(C[n].T) || 0;
  if (oldT !== t) { details.push(n + ' T' + oldT + '→' + t); C[n].T = t; tChanged++; }
  if (!C[n].E && m.E) { C[n].E = m.E; C[n].主元素 = m.主元素; C[n].主元素值 = m.E[m.主元素] || 3; ePatched++; }
  else if (m.来源状态 !== '已落点' && m.E && !C[n].分类) { ePatched++; }
  C[n].分类 = C[n].分类 || m.分类;
  C[n].品相 = m.品相;
}
console.log('材料库：新增 ' + added + ' 条，T 变更 ' + tChanged + ' 条，补元素 ' + ePatched + ' 条，总数 ' + Object.keys(C).length);
console.log('T 变更样例：' + details.slice(0, 20).join('；'));

const byT = {};
Object.values(C).forEach(x => { const t = Number(x.T) || 1; byT[t] = (byT[t] || 0) + 1; });
console.log('按 T 分布：' + JSON.stringify(byT));

if (WRITE) {
  fs.writeFileSync(rtPath, JSON.stringify(RT, null, 2) + '\n', 'utf8');
  console.log('已写盘 server/自创蛊_运行时.json');
} else console.log('（未写盘，加 --write 落盘）');