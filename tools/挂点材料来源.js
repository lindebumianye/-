/* tools/挂点材料来源.js —— v0.4.20 给 15 种「查无来源」的合炼材料挂真实掉落点
 *
 * 依据：runtime\待补来源材料.json 里的建议挂点（用户已确认「按建议来」）。
 * 每条挂点都落到一个**已存在的点位 + 已存在的怪**上，四张表同时写：
 *   ① runtime\docs\资料\蛊真人_新增材料掉落明细.csv   —— 生成器的源，可重放
 *   ② runtime\历练点怪物表.json  普通怪/首领 的 掉落[]
 *   ③ engine.MAT_DROPS           怪 → [{m,p,q}]
 *   ④ runtime\掉落表.json         基础材料_商铺常驻（仅商铺类）
 * 幂等：已存在的行 / 已出现的材料名跳过，可反复跑。
 *
 * 用法：node tools\挂点材料来源.js [--dry]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = path.join(ROOT, 'runtime');
const DRY = process.argv.includes('--dry');
const JF = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const JOut = (f, o) => fs.writeFileSync(path.join(R, f), JSON.stringify(o, null, 2) + '\n', 'utf8');

/* ── 挂点表：材料 → 点 / 怪 / 概率 / 数量 / 档位 / 备注 ───────────────── */
const PLAN = [
  { 材料: '风羽',     点位: '月下竹林',           怪: '竹叶青',        怪级: '普通怪', 概率: 0.18, 数量: [1, 2], 档位: '二转期', 档: 'A 一~二转常用', 备注: '风道禽羽，竹林顶风处飘落' },
  { 材料: '风道道痕', 点位: '月下竹林',           怪: '青竹老狐',      怪级: '首领',   概率: 0.22, 数量: [1, 1], 档位: '二转期', 档: 'B 三转进阶', 备注: '风道道痕，竹林首领身上成型' },
  { 材料: '音道蛊材', 点位: '月下竹林',           怪: '竹节虫',        怪级: '普通怪', 概率: 0.10, 数量: [1, 1], 档位: '二转期', 档: 'B 三转进阶', 备注: '竹节中空鸣响，可作音道蛊材' },
  { 材料: '炎核',     点位: '赤炎坡',             怪: '火岩兽',        怪级: '普通怪', 概率: 0.15, 数量: [1, 1], 档位: '二转期', 档: 'A 一~二转常用', 备注: '火属性凝核，出火岩兽腹腔' },
  { 材料: '残铁',     点位: '铁鳞坡',             怪: '铁鳞兽',        怪级: '普通怪', 概率: 0.20, 数量: [1, 1], 档位: '二转期', 档: 'A 一~二转常用', 备注: '铁鳞剥落后的残铁片' },
  { 材料: '断剑残片', 点位: '铁鳞坡',             怪: '鳞背蜥',        怪级: '普通怪', 概率: 0.12, 数量: [1, 1], 档位: '二转期', 档: 'B 三转进阶', 备注: '坡上旧战场遗剑，被蜥拖回巢' },
  { 材料: '剑心核',   点位: '铁鳞坡',             怪: '坡主·铁甲犀',   怪级: '首领',   概率: 0.15, 数量: [1, 1], 档位: '二转期', 档: 'B 三转进阶', 备注: '断剑里未散的剑意凝核' },
  { 材料: '顽石',     点位: '猴群石林',           怪: '石猴',          怪级: '普通怪', 概率: 0.22, 数量: [1, 2], 档位: '一转期', 档: 'A 一~二转常用', 备注: '石林落石，被猴群敲下的顽石' },
  { 材料: '雷磁核',   点位: '轰雷山·禁地',        怪: '石雷龟',        怪级: '普通怪', 概率: 0.12, 数量: [1, 1], 档位: '三转期', 档: 'C 四转以上', 备注: '雷击石心凝出的磁核' },
  { 材料: '月兰花瓣', 点位: '月兰花海（月兰坡）', 怪: '月兰蝶',        怪级: '普通怪', 概率: 0.20, 数量: [1, 2], 档位: '一转期', 档: 'A 一~二转常用', 备注: '整瓣月兰，与月兰花粉分开计' },
  { 材料: '野猪牙',   点位: '狮子岭',             怪: '山狮',          怪级: '普通怪', 概率: 0.16, 数量: [1, 1], 档位: '一转期', 档: 'A 一~二转常用', 备注: '岭上兽类獠牙（野猪同源）' },
  { 材料: '尸毒',     点位: '白骨原',             怪: '食腐秃鹫',      怪级: '普通怪', 概率: 0.14, 数量: [1, 1], 档位: '一转期', 档: 'B 三转进阶', 备注: '食腐体内积毒，可瓶装' },
  { 材料: '腐泥',     点位: '深潭 · 黄贝',        怪: '黄贝',          怪级: '普通怪', 概率: 0.18, 数量: [1, 2], 档位: '一转期', 档: 'A 一~二转常用', 备注: '潭底腐泥，贝类附着处最厚' },
];
const SHOP = [
  { 材料: '玉石',    备注: '商铺常驻，玉石类基础料' },
  { 材料: '七种香料', 备注: '商铺常驻，酒食类配料' },
];

const CSV = path.join(R, 'docs/资料/蛊真人_新增材料掉落明细.csv');
const pct = p => Math.round(p * 100) + '%';
const qtxt = q => q[0] === q[1] ? String(q[0]) : q[0] + '~' + q[1];

const drops = JF('掉落表.json');
const mobs = JF('历练点怪物表.json');
const engPath = path.join(ROOT, 'engine.js');
let eng = fs.readFileSync(engPath, 'utf8');

/* ── ① CSV：追加缺的行（按 材料名+怪名 去重）────────────────────────── */
let csv = fs.readFileSync(CSV, 'utf8');
const csvHas = (m, mob) => csv.split(/\r?\n/).some(l => l.startsWith(m + ',') && l.includes(',' + mob + ','));
let csvAdd = 0;
const rows = [['材料名', '强度档', '地图', '点位', '点位档位', '怪名', '怪级', '掉落概率', '单次数量', '备注']];
for (const p of PLAN) {
  for (const [m, note] of [[p.材料, p.备注]]) {
    if (csvHas(m, p.怪)) continue;
    rows.push([m, p.档, '青茅山', p.点位, p.档位, p.怪, p.怪级, pct(p.概率), qtxt(p.数量), note]);
    csvAdd++;
  }
}
if (csvAdd && !DRY) {
  const block = rows.map(r => r.join(',')).join('\n');
  fs.writeFileSync(CSV, csv.replace(/\s*$/, '') + '\n' + block + '\n', 'utf8');
}
console.log('【CSV 掉落明细】新增 ' + csvAdd + ' 行');

/* ── ② 怪表 掉落[] ───────────────────────────────────────────────────── */
let mobAdd = 0;
for (const p of PLAN) {
  const point = mobs.历练点.find(x => x.名称 === p.点位);
  if (!point) { console.log('  ! 点位不存在：' + p.点位); continue; }
  let target = p.怪级 === '首领' ? point.首领 : (point.普通怪 || []).find(x => x.名称 === p.怪);
  if (!target) { console.log('  ! 怪不存在：' + p.点位 + ' / ' + p.怪); continue; }
  target.掉落 = target.掉落 || [];
  if (!target.掉落.includes(p.材料)) { target.掉落.push(p.材料); mobAdd++; }
}
console.log('【怪表 掉落】新增 ' + mobAdd + ' 条材料名');

/* ── ③ engine.MAT_DROPS ─────────────────────────────────────────────── */
function patchMatDrops(src) {
  const head = 'const MAT_DROPS = ';
  const at = src.indexOf(head);
  if (at < 0) throw new Error('engine.js 找不到 MAT_DROPS');
  const start = at + head.length;
  let i = start, depth = 0, inStr = false, esc = false;
  for (; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) { i++; break; } }
  }
  const obj = JSON.parse(src.slice(start, i));
  let n = 0;
  for (const p of PLAN) {
    const arr = obj[p.怪] = obj[p.怪] || [];
    if (arr.some(d => d && d.m === p.材料)) continue;
    arr.push({ m: p.材料, p: p.概率, q: p.数量.slice() });
    n++;
  }
  return { text: src.slice(0, start) + JSON.stringify(obj) + src.slice(i), n };
}
const md = patchMatDrops(eng);
eng = md.text;
console.log('【engine.MAT_DROPS】新增 ' + md.n + ' 条掉落');

/* ── ④ 商铺常驻 ─────────────────────────────────────────────────────── */
drops.基础材料_商铺常驻 = drops.基础材料_商铺常驻 || [];
let shopAdd = 0;
for (const s of SHOP) {
  if (!drops.基础材料_商铺常驻.includes(s.材料)) { drops.基础材料_商铺常驻.push(s.材料); shopAdd++; }
}
console.log('【商铺常驻】新增 ' + shopAdd + ' 种');

/* ── 写入 ───────────────────────────────────────────────────────────── */
const book = {
  版本: 'v0.4.20',
  说明: '合炼材料来源挂点台账。每条都落在已存在的点位与已存在的怪上，四张表同源（CSV / 历练点怪物表 / engine.MAT_DROPS / 掉落表商铺）。',
  口径: '概率是「该怪掉落该材料的单次概率」，数量为 [最少, 最多]。改这里之后应重跑 tools\\收口合炼材料.js 与 tools\\查合炼材料.js。',
  掉落挂点: PLAN.map(p => ({
    材料: p.材料, 点位: p.点位, 怪: p.怪, 怪级: p.怪级,
    概率: pct(p.概率), 数量: qtxt(p.数量), 备注: p.备注,
  })),
  商铺挂点: SHOP.map(s => ({ 材料: s.材料, 方式: '商铺常驻（可直接购买）', 备注: s.备注 })),
};
if (!DRY) {
  fs.writeFileSync(engPath, eng, 'utf8');
  JOut('历练点怪物表.json', mobs);
  JOut('掉落表.json', drops);
  JOut('材料挂点表.json', book);
  for (const f of ['历练点怪物表.json', '掉落表.json', '材料挂点表.json']) {
    fs.copyFileSync(path.join(R, f), path.join(ROOT, f));
  }
  console.log('已写回 runtime + 根：engine.js / 历练点怪物表 / 掉落表 / 材料挂点表');
}
console.log(DRY ? '（--dry：未写入）' : '完成');