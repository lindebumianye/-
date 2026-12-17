// 加强表同步：251 条一至三转条目对齐新锚点（真元/冷却/effects/描述）
// 用法：node tools\_修补EE_加强表.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_加强表_20261214');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const gu = loadGu(path.join(ROOT, 'engine.js'));
const cx = readJSON(path.join(ROOT, '修订图鉴数据.json'))['蛊虫'];
const cxIdx = {}; cx.forEach(x => cxIdx[x['名称']] = x);

const ZY = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200 };

function findGu(nm) {
  if (gu[nm]) return gu[nm];
  // 去掉末尾「蛊」再试
  const alt = nm.replace(/蛊$/, '');
  if (gu[alt]) return gu[alt];
  if (gu[alt + '蛊']) return gu[alt + '蛊'];
  // 加强表里可能带「（xx）」
  const base = nm.replace(/（.*?）/g, '');
  if (gu[base]) return gu[base];
  return null;
}
function findCx(nm) {
  if (cxIdx[nm]) return cxIdx[nm];
  const alt = nm.replace(/蛊$/, '');
  if (cxIdx[alt]) return cxIdx[alt];
  if (cxIdx[alt + '蛊']) return cxIdx[alt + '蛊'];
  const base = nm.replace(/（.*?）/g, '');
  if (cxIdx[base]) return cxIdx[base];
  return null;
}

const file = path.join(ROOT, '蛊虫加强表.json');
const doc = readJSON(file);
const list = doc['蛊虫'];

let hit = 0, miss = 0, cxFallback = 0;
const misses = [];
for (const row of list) {
  let g = findGu(row['名称']);
  let src = 'engine';
  if (!g) { const c0 = findCx(row['名称']); if (c0) { g = c0; src = 'codex'; cxFallback++; } }
  if (!g) { miss++; misses.push(row['名称']); row['对齐状态'] = '未匹配（engine 与图鉴都没有）'; continue; }
  hit++;
  const z = g['转数'];
  // 真元 / 冷却
  if (g['真元'] != null) row['真元消耗'] = g['真元'];
  if (g['冷却'] != null) row['冷却回合'] = g['冷却'];
  row['转数'] = z;
  if (g['流派']) row['流派'] = g['流派'];
  // effects 与数值
  const fx = g.effects || [];
  row['effects'] = JSON.parse(JSON.stringify(fx));
  const dm = fx.filter(f => f.type === 'damage').map(f => f.value);
  const sh = fx.filter(f => f.type === 'shield').map(f => f.value);
  const hl = fx.filter(f => ['heal', 'heal_pct'].includes(f.type)).map(f => f.value);
  if (dm.length) row['伤害数值'] = dm;
  else if (!row['伤害数值'] || !row['伤害数值'].length) row['伤害数值'] = [];
  if (sh.length) row['护盾数值'] = sh;
  if (hl.length) row['治疗数值'] = hl;
  // 描述
  const c = findCx(row['名称']);
  const desc = (c && (c['描述'] || c['机制陈述'])) || g['机制陈述'] || g['描述'] || row['效果原文'];
  row['效果原文'] = desc;
  row['效果'] = (c && c['效果']) || g['简介'] || g['效果'] || '';
  row['对齐状态'] = src === 'engine' ? '已对齐引擎' : '已对齐图鉴（非战斗蛊）';
}
// meta
doc.meta['数值口径'] = '2026-12-14 起本表与 engine 的 GU_BATTLE 同源；真元与伤害均为新锚点，勿再按旧档位换算';
doc.meta['档位'] = {
  '1': { 缩放系数: 1, 单体伤害: 124, 群体伤害: 100, 护盾: 80, 治疗: 40, 冷却回合: 1, 真元消耗: ZY[1], 说明: '一转（2026-12-14 新锚点）' },
  '2': { 缩放系数: 1.94, 单体伤害: 240, 群体伤害: 240, 护盾: 400, 治疗: 180, 冷却回合: 2, 真元消耗: ZY[2], 说明: '二转（2026-12-14 新锚点）' },
  '3': { 缩放系数: 7.66, 单体伤害: 950, 群体伤害: 950, 护盾: 1800, 治疗: 500, 冷却回合: 3, 真元消耗: ZY[3], 说明: '三转（2026-12-14 新锚点）' }
};
doc.meta['对齐说明'] = '本表条目已逐条对齐 engine.js 的 GU_BATTLE（真元按 36/165/700，伤害按机制折价后的实测值）；未匹配到的条目保留原值并在「对齐状态」标记';
backup(file);
saveJSON(file, doc);
console.log('加强表 ' + list.length + ' 条 · 对齐 ' + hit + ' · 未匹配 ' + miss);
if (misses.length) console.log('  未匹配：' + misses.join('、'));
console.log(WRITE ? '已写入。' : '【试运行】加 --write 才落盘');