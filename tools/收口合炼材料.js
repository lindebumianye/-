/* tools/收口合炼材料.js —— v0.4.19 合炼材料收口（幂等，可反复跑）
 *
 * 原则：不编数据。每条材料按「有据可查的来源」分档：
 *   ① 材料获取方式 已是真值（非「未知」）            → 不动
 *   ② engine.MAT_DROPS 有怪名+概率                  → 回填「野怪掉落：炎蜥（12%）」
 *   ③ 掉落表.材料清单 有类别                        → 回填「掉落表 · 魂道类（首领/野怪产出）」
 *   ④ 掉落表.基础材料_商铺常驻                       → 回填「商铺常驻」
 *   ⑤ 以上都没有                                    → 不编。依赖它的配方改 可合炼:false + 原因，
 *                                                     并登记到 runtime/待补来源材料.json 等挂点
 * 同时同步 engine 内嵌 REFINE_RECIPES 的 可 / 状态 / 因，保证「表里不能炼」= 「运行时不能炼」。
 *
 * 用法：node tools\收口合炼材料.js [--dry]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = path.join(ROOT, 'runtime');
const DRY = process.argv.includes('--dry');
const JF = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const JOut = (f, o) => fs.writeFileSync(path.join(R, f), JSON.stringify(o, null, 2) + '\n', 'utf8');

const ENG = require(path.join(ROOT, 'engine.js'));
const MAT_DROPS = ENG.MAT_DROPS || {};
const recipes = JF('合炼配方表.json');
const huoqu = JF('材料获取方式.json');
const drops = JF('掉落表.json');

// ── 来源索引 ────────────────────────────────────────────────────────────────
const byMob = {};
for (const mob of Object.keys(MAT_DROPS)) {
  for (const d of MAT_DROPS[mob] || []) {
    if (!d || !d.m) continue;
    (byMob[d.m] = byMob[d.m] || []).push({ mob, p: d.p || 0 });
  }
}
const inList = {};
for (const g of drops.材料清单 || []) for (const m of g.材料 || []) inList[m] = g.类别;
const shop = new Set(drops.基础材料_商铺常驻 || []);

const split = s => String(s || '').split(/[＋+、／/]/)
  .map(x => x.replace(/\[新增\]/g, '').trim()).filter(Boolean);
const recipeMats = r => {
  let ns = [];
  for (const m of (r.新增材料 || [])) ns = ns.concat(typeof m === 'string' ? split(m) : [m.名称 || m.n]);
  for (const m of (r.输入材料 || [])) ns = ns.concat(typeof m === 'string' ? split(m) : [m.名称 || m.n]);
  return [...new Set(ns)].filter(Boolean);
};

/** 材料 → {text, 依据} 或 null（无据） */
function sourceOf(m) {
  const doc = huoqu.获取方式[m];
  if (doc && String(doc).trim() !== '未知') return { text: doc, 依据: '获取方式(既有)' };
  if (byMob[m]) {
    const t = '野怪掉落：' + byMob[m].sort((a, b) => b.p - a.p)
      .map(x => x.mob + '（' + Math.round(x.p * 100) + '%）').join('、');
    return { text: t, 依据: 'MAT_DROPS' };
  }
  if (inList[m]) return { text: '掉落表 · ' + inList[m] + '（首领/野怪产出）', 依据: '掉落表材料清单' };
  if (shop.has(m)) return { text: '商铺常驻（可直接购买）', 依据: '掉落表商铺常驻' };
  return null;
}

// ── ① 回填获取方式（对所有配方材料，含暂时关着的）──────────────────────────
const allMats = new Set();
for (const id of Object.keys(recipes.配方)) {
  for (const m of recipeMats(recipes.配方[id])) allMats.add(m);
}
const filled = [], noSrc = [];
for (const m of [...allMats].sort()) {
  const s = sourceOf(m);
  if (!s) { noSrc.push(m); continue; }
  if (String(huoqu.获取方式[m] || '').trim() === '未知' || !huoqu.获取方式[m]) {
    filled.push({ m, ...s });
    if (!DRY) huoqu.获取方式[m] = s.text;
  }
}
console.log('【回填获取方式】' + filled.length + ' 种');
for (const f of filled) console.log('  + ' + f.m + ' → ' + f.text + '   [' + f.依据 + ']');
console.log('【无据可查】' + noSrc.length + ' 种：' + noSrc.join('、'));

// ── ② 恢复：本轮收口关掉的配方，材料补上来源后自动放开 ────────────────────
const MARK = 'v0.4.19 材料收口';
const restored = [];
for (const id of Object.keys(recipes.配方)) {
  const r = recipes.配方[id];
  if (r.可合炼) continue;
  if (String(r.核对说明 || '').indexOf(MARK) < 0) continue;   // 只动本工具亲手关的
  const bad = recipeMats(r).filter(m => !sourceOf(m));
  if (bad.length) continue;                                   // 还有缺的，继续关着
  restored.push({ id, 名: r.配方名 });
  if (DRY) continue;
  r.可合炼 = true;
  delete r.不可合炼原因;
  r.核对说明 = String(r.核对说明).replace(new RegExp(' ?· ?' + MARK, 'g'), '').trim();
}
console.log('【恢复合炼】材料已补来源、重新放开 ' + restored.length + ' 条');
for (const x of restored) console.log('  + ' + x.id + ' ' + x.名);

// ── ③ 无据材料 → 配方改不可合炼 ────────────────────────────────────────────
const block = new Set(noSrc);
const disabled = [];
for (const id of Object.keys(recipes.配方)) {
  const r = recipes.配方[id];
  if (!r.可合炼) continue;
  const bad = recipeMats(r).filter(m => block.has(m));
  if (!bad.length) continue;
  disabled.push({ id, 名: r.配方名, bad });
  if (DRY) continue;
  r.可合炼 = false;
  r.不可合炼原因 = '输入材料未入册：' + bad.join('、')
    + '（该材料在 掉落表 / MAT_DROPS / 获取方式 / 新增材料表 均无来源，待挂点后放开）';
  r.核对说明 = ((r.核对说明 || '') + ' · v0.4.19 材料收口').trim();
}
console.log('【配方收口】改不可合炼 ' + disabled.length + ' 条');
for (const d of disabled) console.log('  - ' + d.id + ' ' + d.名 + ' ← ' + d.bad.join('、'));

// ── ④ 同步 engine 内嵌 REFINE_RECIPES（可 / 状态 / 因）─────────────────────
function syncEngine(disabledIds, restoredIds) {
  const p = path.join(ROOT, 'engine.js');
  let eng = fs.readFileSync(p, 'utf8');
  const head = 'const REFINE_RECIPES = ';
  const at = eng.indexOf(head);
  if (at < 0) throw new Error('engine.js 找不到 REFINE_RECIPES');
  const start = at + head.length;
  let i = start, depth = 0, inStr = false, esc = false;
  for (; i < eng.length; i++) {
    const c = eng[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) { i++; break; } }
  }
  const obj = JSON.parse(eng.slice(start, i));
  let nd = 0, nr = 0;
  for (const id of disabledIds) {
    if (!obj[id]) continue;
    obj[id].可 = 0; obj[id].状态 = '不可合炼'; obj[id].因 = recipes.配方[id].不可合炼原因; nd++;
  }
  for (const id of restoredIds) {
    if (!obj[id]) continue;
    obj[id].可 = 1; obj[id].状态 = '可用'; obj[id].因 = ''; nr++;
  }
  if (!DRY) fs.writeFileSync(p, eng.slice(0, start) + JSON.stringify(obj) + eng.slice(i), 'utf8');
  return { nd, nr };
}
const sync = syncEngine(disabled.map(d => d.id), restored.map(d => d.id));
console.log('【引擎同步】关 ' + sync.nd + ' 条 / 开 ' + sync.nr + ' 条');

// ── ④ 待补来源登记表 ───────────────────────────────────────────────────────
const pend = {
  版本: 'v0.4.19',
  说明: '合炼配方用到、但在 掉落表 / MAT_DROPS / 材料获取方式 / 新增材料表 里都查不到来源的材料。'
    + '这些材料对应的配方已改 可合炼:false，不对外承诺可炼。补上来源后跑 tools\\收口合炼材料.js 会自动放开。',
  口径: '「建议挂点」是设计提议（按名字的物性往现有点位靠），不是既成事实；拍板后再进掉落表。',
  材料: noSrc.map(m => ({
    名称: m,
    受影响配方: disabled.filter(d => d.bad.includes(m)).map(d => d.id + ' ' + d.名),
    建议挂点: suggest(m),
  })),
};
function suggest(m) {
  if (/风羽|风道道痕|音道蛊材/.test(m)) return '竹韵/幻竹林一线（风、竹、音）或幻竹叶同源野怪';
  if (/炎核|残铁|断剑残片|剑心核/.test(m)) return '赤炎坡 / 铁壁坡（火与铁，含首领掉落）';
  if (/顽石|腐泥|尸毒/.test(m)) return '洞窟 / 沼泽类点位（土、腐）';
  if (/玉石|七种香料|月兰花瓣|野猪牙/.test(m)) return '商铺常驻或采集点（生活类材料）';
  if (/雷磁核/.test(m)) return '雷殛禁地（雷属性矿材）';
  return '待定';
}
if (!DRY) {
  JOut('待补来源材料.json', pend);
  huoqu.统计 = Object.assign({}, huoqu.统计, {
    键数: Object.keys(huoqu.获取方式).length,
    未知: Object.values(huoqu.获取方式).filter(v => String(v).trim() === '未知').length,
  });
  JOut('材料获取方式.json', huoqu);
  JOut('合炼配方表.json', recipes);
  for (const f of ['材料获取方式.json', '合炼配方表.json', '待补来源材料.json']) {
    fs.copyFileSync(path.join(R, f), path.join(ROOT, f));
  }
  console.log('已写回 runtime + 根：材料获取方式 / 合炼配方表 / 待补来源材料');
}
console.log(DRY ? '（--dry：未写入）' : '完成');