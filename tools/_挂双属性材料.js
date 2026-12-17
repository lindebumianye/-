// 把 30 条双属性材料并进四张表：材料总表 / 运行时材料 / 历练点怪物掉落 / 原型必需元素
// 用法：node tools/_挂双属性材料.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(o, null, 1), 'utf8');
const norm = e => String(e == null ? '' : e).replace(/道$/, '');

const SRC_FILE = process.argv.find(a => a.endsWith('.json')) || '双属性材料.json';
const DUAL = rd(SRC_FILE).材料;
const TOTAL = rd('材料总表.json');
const mats = TOTAL.材料 || TOTAL;
const RT = rd('server/自创蛊_运行时.json');
const DUNGEON = rd('历练点怪物表.json');

// ── 1. 材料总表 ──────────────────────────────────────────
let added = 0, skipped = [];
for (const [name, m] of Object.entries(DUAL)) {
  if (mats[name]) { skipped.push(name); continue; }
  const srcTxt = m.来源.map(s => s.点位 + '（' + Math.round(s.概率 * 100) + '%）').join('；');
  const copy = Object.assign({}, m);
  delete copy._pair;
  copy.旧来源文案 = '【' + ['', '一', '二', '三', '四', '五'][m.转数] + '转·' + m.品相 + '】' + srcTxt;
  mats[name] = copy;
  added++;
}
console.log('材料总表：新增', added, '跳过', skipped.length, skipped.join(',') || '—');

// ── 2. 运行时材料 ────────────────────────────────────────
let added2 = 0;
for (const [name, m] of Object.entries(DUAL)) {
  if (RT.材料[name]) continue;
  const srcTxt = m.来源.map(s => s.点位 + '（' + Math.round(s.概率 * 100) + '%）').join('；');
  RT.材料[name] = {
    名称: name, E: m.E, 主元素: m.主元素, 主元素值: m.E[m.主元素],
    F: m.F, 形态: m.形态 || '辅料', M: m.M, 作用方式: '持续', T: m.T, R: m.R, S: m.S,
    来源: '双属性材料补档', 获取方式: srcTxt,
    推导置信度: '高（人工定档，配套复合蛊）', 配方引用次数: 0, 仙材: false,
    分类: m.分类, 品相: m.品相,
  };
  added2++;
}
console.log('运行时材料：新增', added2, '总数', Object.keys(RT.材料).length);

// ── 3. 历练点怪物掉落 ────────────────────────────────────
let dropAdd = 0;
for (const [name, m] of Object.entries(DUAL)) {
  for (const s of m.来源) {
    if (!s.怪) continue;
    let hit = 0;
    for (const p of Object.values(DUNGEON.历练点)) {
      if (p['名称'] !== s.点位) continue;
      for (const mob of (p['普通怪'] || [])) {
        if (mob['名称'] !== s.怪) continue;
        mob['掉落'] = mob['掉落'] || [];
        if (!mob['掉落'].includes(name)) { mob['掉落'].push(name); dropAdd++; hit++; }
      }
    }
    if (!hit) console.log('  [!] 没找到怪：' + s.点位 + ' / ' + s.怪 + '（' + name + '）');
  }
}
console.log('历练点掉落：挂了', dropAdd, '处');

// ── 4. 原型必需元素 ──────────────────────────────────────
const ELEMS = ['力道', '星', '风', '光', '暗', '火', '魂', '律', '月', '水', '土', '画', '变化', '毒',
  '木', '血', '食', '阵', '骨', '气', '虚', '偷', '冰', '音', '宙', '雷', '炼', '金', '奴', '情',
  '刀', '剑', '智', '人', '魅', '云', '信', '宇', '兵', '梦', '运'];
function nameElems(name) {
  const s = String(name || ''); const hits = []; let rest = s;
  for (const e of [...ELEMS].sort((a, b) => b.length - a.length)) {
    if (e.length >= 2 && rest.includes(e)) { const n = norm(e); if (!hits.includes(n)) hits.push(n); rest = rest.split(e).join('|'); }
  }
  for (const e of ELEMS) { if (e.length === 1 && rest.includes(e)) { const n = norm(e); if (!hits.includes(n)) hits.push(n); } }
  return hits;
}
const pairOK = new Set(Object.values(DUAL).filter(m => Object.keys(m.E || {}).length >= 2).map(m => {
  const k = Object.keys(m.E).map(norm);
  return [k[0], k[1]].sort().join('+');
}));
let fixed = [], skippedProto = [];
for (const [name, p] of Object.entries(RT.原型)) {
  if (Number(p['元素需求数'] || 1) < 2) continue;
  const main = norm(p['主元素']);
  const second = nameElems(name).find(e => e !== main);
  if (!second) { continue; }
  const key = [main, second].sort().join('+');
  if (!pairOK.has(key)) { skippedProto.push(name + '(' + key + ')'); continue; }
  const need = (p['必需元素'] || []).slice();
  const has = need.some(e => norm(e) === second);
  if (!has) {
    // 保持原来的「X道」写法
    const style = need.find(e => /道$/.test(String(e)));
    need.push(style ? second + '道' : second);
    p['必需元素'] = need;
    fixed.push(name + ' → ' + need.join('+'));
  }
}
console.log('原型必需元素：修', fixed.length, '只；元素对不在支范围', skippedProto.length);
console.log('  ' + fixed.slice(0, 12).join(' ｜ '));

if (WRITE) {
  wr('材料总表.json', TOTAL);
  wr('server/自创蛊_运行时.json', RT);
  wr('历练点怪物表.json', DUNGEON);
  console.log('已写：材料总表.json / server/自创蛊_运行时.json / 历练点怪物表.json');
} else {
  console.log('试运行（加 --write 落盘）');
}