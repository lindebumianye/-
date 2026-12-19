/* Task #3：材料转数 / 仙凡界线裁定落地
 * 依据：docs/gdd/材料转数仙凡界线_裁定清单_v1.md（85 条逐条裁定，用户已拍板）
 * 口径：玩法转数 1~5 不动；仙转数 1~9 仅展示；仙材布尔；别名读侧归一；表驱动、不按名字硬编码判定。
 * 用法：node tools/材料裁定落地_TASK3.js   （一次性迁移脚本，已执行；保留作审计与回滚对照）
 */
const fs = require('fs');
const path = require('path');
const W = path.resolve(__dirname, '..');
const rd = f => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(path.join(W, f), JSON.stringify(o, null, 2) + '\n');

const CODE_XIAN = '仙级渠道：宝黄天拍卖／仙窍产出／福地特产／天庭流通；凡世商铺不售';
const RENAME = {
  酸味美酒: '杨梅酒', 甜味美酒: '黄金蜜酒', 苦味美酒: '苦贝酒', 辣味美酒: '白粮液',
  七味香粉: '七种香料', 青竹酿: '青竹酒', 百兽王眼珠: '百兽王的眼珠', 幽冥水: '幽冥水母'
};
const DELETE = ['息壤', '镔铁', '砚石', '鲨魔心', '蛊师心脏'];
/* 仙级条目：值为「仙转数」；null = 仙级但不占转数槽（仙级能量 / 仙级货币） */
const XIAN = {
  枣焰: 6, 凤鸣火: 8, 黑灯瞎火: 6, 象牙焰: 7, 流萤火: 6, 飞火: 6, 龙蛇并舞火: 6,
  惊涛升龙火: 9, 光明华轮火: 9, 青神石炉火: 9, 光阴河水: 6,
  天晶: 8, 冰道晶精: 8, 冰心: 6, 地极天罡: 6, 幽火: 6,
  仙元石: null, 天气: null, 地气: null, 人气: null,
  万目大明牛角: 8
};
/* 凡级转数 / 品相调整（转数仅 1~5 玩法口径） */
const FIX = {
  九叶生机草: { 转数: 2, 品相: '凡' },
  野猪牙: { 转数: 1, 品相: '凡' },
  龙鳞土: { 转数: 2, 品相: '凡' },
  龙鳞: { 转数: 3, 品相: '凡' },
  龙爪: { 转数: 3, 品相: '凡' },
  百兽王的眼珠: { 转数: 3, 品相: '凡' },
  七种香料: { 转数: 2, 品相: '凡' },
  天然元泉: { 转数: 4, 品相: '凡', 仙材: false }
};
/* 凡级降档后的商铺价格（买价/卖价），与「转数·品相」文案同源 */
const PRICE = {
  九叶生机草: [30, 15], 野猪牙: [12, 6], 龙鳞土: [30, 15],
  龙鳞: [80, 40], 龙爪: [80, 40], 天然元泉: [240, 120]
};
const SRC_OVERRIDE = {
  杨梅酒: '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻',
  黄金蜜酒: '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻',
  苦贝酒: '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻',
  白粮液: '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻',
  七种香料: '【二转·凡】购买：三寨商铺常驻（45 元石）／城内材料铺常驻',
  青竹酒: '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻',
  百兽王的眼珠: '【三转·凡】掉落：狮子岭·狮王·金鬃（首领 · 35%）；购买：无（首领专属，不上架）',
  幽冥水母: '【一转·凡】掉落：月兰花海·幽冥水母（仙蛊食料生物，非独立材料）'
};
/* 逐条作用说明修正（裁定 §二「作用说明修正」列） */
const DESC = {
  参须: '地听肉耳草的根须，二转侦测蛊材',
  月兰花瓣: '月光蛊（一转）主食料',
  知心草: '炼蛊材料，见于十成仙蛊方',
  金簪草: '三转金蚕蛊辅料，金家战略物资',
  九宫花: '炼蛊辅料（原著仅列名）',
  九叶生机草: '可撕成生机叶疗伤；原文为二转蛊虫',
  斑斓霸王花: '八转慧剑仙蛊食料（食料≠仙材）',
  木兰: '原著仅列名，草蛊食料类未坐实',
  丹青香: '换魂仙蛊（七转）食料，宝黄天有售（食料≠仙材）',
  仙元石: '仙级货币，天庭出产，补充仙元；非炼蛊材料',
  问鼎石: '炼蛊辅料（原著仅列名）',
  龙鳞土: '凡道蛊材，达不到仙材标准；凡级低转',
  天晶: '八转太古仙材，天晶鹰巢所产',
  冰道晶精: '八转仙材，冰道阵法核心',
  笑石: '乐山乐水仙蛊食料（食料≠仙材）',
  地极天罡: '难处理的仙材，黑泥与罡气互转所成',
  幽火: '独立仙材，可布阵屏蔽智道推算（非幽火蛇胆）',
  冰心: '六转仙材，炼制六转仙蛊；孪生冰心七转',
  野猪牙: '低转普通兽材，原文为普通野猪牙',
  幽火蛇胆: '幽火龙蟒之胆，宝黄天有售',
  百兽王的眼珠: '百兽王的眼珠，九眼酒虫（四转）主材',
  牛角: '普通牛角，凡级兽材；与八转仙材万目大明牛角并非一物',
  龙鳞: '普通龙鳞凡级；云龙龙鳞为仙蛊食料',
  龙爪: '龙爪蛊相关凡级材料；邻近七转仙材记载不指此物',
  枣焰: '仙材火焰，火性内敛；非九转天地人三火',
  凤鸣火: '八转仙材，火焰分两层，可消弭鬼气',
  黑灯瞎火: '仙材火焰，能令视野模糊',
  象牙焰: '七转仙材，上古荒兽大象牙中所生',
  流萤火: '仙材火焰',
  飞火: '仙材火焰',
  龙蛇并舞火: '仙材火焰',
  惊涛升龙火: '九转仙材，天地人三火之人火',
  光明华轮火: '九转仙材，天地人三火之天火',
  青神石炉火: '九转仙材，天地人三火之地火',
  光阴河水: '宙道仙级蛊食料，仙蛊栖身其中的光阴之河水',
  杨梅酒: '原文「酸的是杨梅酒」；合炼四味酒虫的酸味酒',
  黄金蜜酒: '原文「甜的是黄金蜜酒」；蜂巢所采，合炼四味酒虫的甜味酒',
  苦贝酒: '原文「苦的是苦贝酒」；合炼四味酒虫的苦味酒',
  白粮液: '原文「辣的白粮液」；合炼四味酒虫的辣味酒',
  七种香料: '七种香料，七香酒虫（三转）主材',
  青竹酒: '青茅山古月山寨所酿凡酒，一坛两块元石，可支撑酒虫四日所需；合炼四味酒虫的引子之一',
  天气: '晋升蛊仙所需三气之一，仙级能量·非转数材料',
  地气: '晋升蛊仙所需三气之一，仙级能量·非转数材料',
  人气: '晋升蛊仙所需三气之一，仙级能量·非转数材料；人气蛊为七转仙蛊',
  山气: '乐山乐水仙蛊食料（食料≠仙材）',
  水气: '普通水气凡级；气道仙材气流另论',
  幽冥水母: '幽冥水母，仙蛊食料生物（非独立「幽冥水」材料）',
  万目大明牛角: '八转仙材，万目大明牛（太古荒兽）之角，充斥金道、土道道痕'
};

const codex = rd('材料图鉴.json');
const total = rd('材料总表.json');
const srcDoc = rd('材料获取方式.json');
const hookDoc = rd('材料挂点表.json');
const dropDoc = rd('掉落表.json');
const runtime = rd('server/自创蛊_运行时.json');
const before = { 图鉴: codex.材料.length, 总表: Object.keys(total.材料).length };

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function newNameOf(n) { return RENAME[n] || n; }
function xianText(n) {
  const z = XIAN[n];
  return z ? `【仙${z}转·仙材】${CODE_XIAN}` : `【仙级·非转数材料】${CODE_XIAN}`;
}
function rankText(n, fix) {
  const z = (fix && fix.转数) || 1;
  return '一二三四五'[z - 1] + '转';
}

/* ---------- 1. 材料总表：旧名留作别名条目，新名克隆为正名条目 ---------- */
for (const [oldName, newName] of Object.entries(RENAME)) {
  const o = total.材料[oldName];
  if (!o) throw new Error('总表缺旧名：' + oldName);
  const n = clone(o); n.名称 = newName;
  const fix = FIX[newName];
  if (fix) Object.assign(n, fix);
  if (XIAN[newName] != null || newName in XIAN) {
    n.仙材 = true; n.仙转数 = XIAN[newName]; n.仙级渠道 = CODE_XIAN;
    n.来源状态 = '仙级渠道'; n.转数依据 = '裁定：原文仙材，玩法转数保持原档';
    n.商铺 = { 买价: 0, 卖价: 0, 常驻: false, 来源: '仙材不入凡世商铺（D-01）' };
    n.获取文案 = xianText(newName);
  } else {
    n.获取文案 = `【${rankText(newName, fix)}·${n.品相}】${n.获取文案 || '购买：三寨商铺常驻／城内材料铺常驻'}`;
  }
  if (DESC[newName]) n.说明 = DESC[newName];
  total.材料[newName] = n;
  Object.assign(o, {
    别名: true, 正名: newName, 不参与图鉴: true, 来源状态: '已并入别名',
    转数依据: '旧名仅用于老存档读取，读侧归一到正名',
    商铺: { 买价: 0, 卖价: 0, 常驻: false, 来源: '旧名别名，已下架' },
    获取文案: '旧名别名：' + newName + '（' + (o.获取文案 || '') + '）'
  });
  srcDoc.获取方式[newName] = n.获取文案;
  srcDoc.获取方式[oldName] = o.获取文案;
}
/* 仙级 / 凡级调整（含未改名的原条目） */
for (const [name, z] of Object.entries(XIAN)) {
  const n = total.材料[name];
  if (!n) continue;
  n.仙材 = true; n.仙转数 = z; n.仙级渠道 = CODE_XIAN;
  n.来源状态 = '仙级渠道'; n.转数依据 = '裁定：原文仙材，玩法转数保持原档';
  n.商铺 = { 买价: 0, 卖价: 0, 常驻: false, 来源: '仙材不入凡世商铺（D-01）' };
  n.获取文案 = xianText(name);
  srcDoc.获取方式[name] = n.获取文案;
}
for (const [name, fix] of Object.entries(FIX)) {
  const n = total.材料[name]; if (!n) continue;
  Object.assign(n, fix);
  if (n.T != null) n.T = fix.转数;
  n.获取文案 = `【${rankText(name, fix)}·${n.品相}】${n.获取文案 || ''}`.replace(/^【[^】]+】/, `【${rankText(name, fix)}·${n.品相}】`);
  srcDoc.获取方式[name] = n.获取文案;
}
for (const [name, d] of Object.entries(DESC)) {
  const n = total.材料[name]; if (n) n.说明 = d;
}
for (const [name, txt] of Object.entries(SRC_OVERRIDE)) {
  const n = total.材料[name]; if (!n) continue;
  n.获取文案 = txt; srcDoc.获取方式[name] = txt;
}
for (const [name, [buy, sell]] of Object.entries(PRICE)) {
  const n = total.材料[name]; if (!n) continue;
  n.商铺.买价 = buy; n.商铺.卖价 = sell;
  const body = (n.获取文案 || '').replace(/^(?:【[^】]*】)+/, '');
  n.获取文案 = `【${rankText(name, FIX[name])}·${n.品相}】${body}`;
  srcDoc.获取方式[name] = n.获取文案;
}
/* D-02 青竹酒承接凡酒商铺位；D-04 新增万目大明牛角 */
{
  const j = total.材料.青竹酒;
  j.转数 = 1; j.T = 1; j.品相 = '凡'; j.仙材 = false; j.仙转数 = null;
  j.来源状态 = '商铺在售'; j.转数依据 = 'D-02：原著凡酒，正名青竹酒·凡级一转';
  j.商铺 = { 买价: 12, 卖价: 6, 常驻: true, 来源: '承接原青竹酿商铺位（凡酒重定价）' };
  j.获取文案 = '【一转·凡】购买：三寨商铺常驻（12 元石）／城内材料铺常驻';
  j.说明 = DESC.青竹酒;
  srcDoc.获取方式.青竹酒 = j.获取文案;
}
{
  const b = clone(total.材料.牛角);
  b.名称 = '万目大明牛角'; b.转数 = 5; b.T = 5; b.品相 = '精';
  b.仙材 = true; b.仙转数 = 8; b.仙级渠道 = CODE_XIAN;
  b.来源状态 = '仙级渠道'; b.转数依据 = 'D-04：万目大明牛角，八转仙材（玩法转数保持 1~5）';
  b.商铺 = { 买价: 0, 卖价: 0, 常驻: false, 来源: '仙材不入凡世商铺（D-01）' };
  b.获取文案 = xianText('万目大明牛角'); b.说明 = DESC.万目大明牛角;
  total.材料.万目大明牛角 = b; srcDoc.获取方式.万目大明牛角 = b.获取文案;
}
/* 删除项：保留墓碑条目供老存档读取，彻底下架、不进图鉴与商铺 */
for (const n of DELETE) {
  const v = total.材料[n]; if (!v) continue;
  Object.assign(v, {
    不参与图鉴: true, 已剔除: true, 可合炼: false, 来源状态: '已剔除',
    转数依据: '裁定：原文查无或人名误收，非材料',
    商铺: { 买价: 0, 卖价: 0, 常驻: false, 来源: '已剔除' },
    获取文案: '已剔除：非原著材料（保留老存档读取兼容）'
  });
  srcDoc.获取方式[n] = v.获取文案;
}
/* 统计重算 */
{
  const ts = { 总数: 0, 转数: {}, 品相: {}, 来源状态: {}, 证据冲突数: 0 };
  for (const v of Object.values(total.材料)) {
    ts.总数++;
    ts.转数[v.转数] = (ts.转数[v.转数] || 0) + 1;
    ts.品相[v.品相] = (ts.品相[v.品相] || 0) + 1;
    ts.来源状态[v.来源状态] = (ts.来源状态[v.来源状态] || 0) + 1;
  }
  total.统计 = ts;
  const n = Object.keys(srcDoc.获取方式).length;
  srcDoc.统计 = { 材料数: n, 有获取方式: n, 未知: 0, 键数: n };
}

/* ---------- 2. 材料图鉴：正名就地替换、删 5 增 1、逐条补字段 ---------- */
{
  const list = codex.材料;
  for (const it of list) {
    const nn = newNameOf(it.名称);
    it.名称 = nn;
    if (DESC[nn]) it.作用说明 = DESC[nn];
    const tv = total.材料[nn] || {};
    if (tv.仙材) { it.仙材 = true; it.仙转数 = tv.仙转数 == null ? null : tv.仙转数; it.仙级渠道 = CODE_XIAN; }
    else { it.仙材 = false; }
    it.玩法转数 = tv.转数; it.品相 = tv.品相;
    if (tv.获取文案) it.获取方式 = tv.获取文案;
  }
  codex.材料 = list.filter(it => !DELETE.includes(it.名称) && !total.材料[it.名称].不参与图鉴);
  const horn = clone(codex.材料.find(x => x.名称 === '牛角'));
  horn.名称 = '万目大明牛角'; horn.分类 = '兽材 / 血肉'; horn.出现次数 = 1; horn.求证 = '已核实';
  horn.作用说明 = DESC.万目大明牛角; horn.仙材 = true; horn.仙转数 = 8;
  horn.仙级渠道 = CODE_XIAN; horn.玩法转数 = 5; horn.品相 = '精';
  horn.获取方式 = CODE_XIAN; horn.亦见于分类 = [];
  codex.材料.push(horn);
  const cats = {};
  codex.材料.forEach(it => { cats[it.分类] = (cats[it.分类] || 0) + 1; });
  const actual = codex.材料.length;
  Object.assign(codex.meta, {
    标称总数: actual, 分类小计之和: actual, 实际列出行数: actual, 去重后收录: actual,
    数字口径: `以实际收录 ${actual} 条为准（Task #3 裁定：85 - 删除5 + 新增万目大明牛角1）`,
    重复名: [], '分类小计（标称）': cats, '分类小计（实际）': cats,
    仙材: '仙材布尔 + 仙转数 1~9 仅展示；玩法转数 1~5 管掉落/商铺；仙材不入凡世商铺',
    '2q裁定': Object.assign({}, codex.meta['2q裁定'], {
      Q69: `按实际来：标称 107 / 分类小计 101 / 原文 91 行 / 旧去重 90 全部按整改后实际 ${actual} 条对齐（D-09）`
    })
  });
}

/* ---------- 3. 挂点表 / 掉落表：野猪牙下沉、酒料正名、仙级渠道档位 ---------- */
{
  for (const row of hookDoc.掉落挂点) {
    if (row.材料 === '野猪牙') {
      row.怪 = '普通野猪'; row.概率 = '20%';
      row.备注 = 'D-06：野猪牙降为凡级一转，取其普通野猪来源；不再按三转山狮计';
    }
  }
  for (const row of hookDoc.商铺挂点) if (row.材料 === '七味香粉') row.材料 = '七种香料';
  hookDoc.仙级挂点 = Object.keys(XIAN).map(n => ({
    材料: n, 渠道: CODE_XIAN, 档位: XIAN[n] ? `仙${XIAN[n]}转` : '仙级·非转数',
    说明: XIAN[n] ? '仙材仅走仙级渠道，凡世商铺与历练点不产' : '仙级能量／货币，非转数炼蛊材料'
  }));
  hookDoc.版本 = 'v0.4.21';
  hookDoc.说明 += '；Task #3：野猪牙降一转、酒料正名，新增仙级挂点档位（表驱动）。';

  const s = JSON.stringify(dropDoc);
  if (s.includes('青竹酿')) {
    const walk = o => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (o && typeof o === 'object') Object.keys(o).forEach(k => {
        if (typeof o[k] === 'string') o[k] = o[k].replace(/青竹酿/g, '青竹酒');
        else walk(o[k]);
      });
    };
    walk(dropDoc);
  }
  const byTier = {};
  for (const [n, z] of Object.entries(XIAN)) {
    const key = z ? `仙${z}转·仙材` : '仙级·非转数';
    (byTier[key] = byTier[key] || []).push(n);
  }
  dropDoc['掉落与转数挂钩'] = dropDoc['掉落与转数挂钩'].concat(
    Object.keys(byTier).sort().map(k => ({
      档位: k, 对应历练点: [], 可出材料: byTier[k], 可出蛊虫: [],
      说明: CODE_XIAN + '；不占用凡世历练点刷怪表'
    }))
  );
  dropDoc['补齐说明'] += ' Task #3：新增仙级档位（宝黄天／仙窍／福地／天庭），青竹酿正名青竹酒。';
}

/* ---------- 4. 运行时材料池：正名条目 + 野猪牙/龙爪调整，保留旧名别名 ---------- */
{
  const mats = runtime.材料;
  for (const [oldName, newName] of Object.entries(RENAME)) {
    const o = mats[oldName]; if (!o) continue;
    const n = clone(o); n.名称 = newName;
    const fix = FIX[newName]; if (fix) { n.T = fix.转数; n.品相 = fix.品相; }
    if (newName in XIAN) { n.仙材 = true; n.仙转数 = XIAN[newName]; }
    mats[newName] = n;
    o.别名 = true; o.正名 = newName;
  }
  if (mats.野猪牙) { mats.野猪牙.T = 1; mats.野猪牙.品相 = '凡'; mats.野猪牙.获取方式 = '【一转·凡】掉落：普通野猪；购买：三寨商铺常驻'; }
  if (mats.龙爪) { mats.龙爪.品相 = '凡'; mats.龙爪.获取方式 = '【三转·凡】购买：三寨商铺常驻／城内材料铺常驻'; }
  if (mats.龙鳞) { mats.龙鳞.品相 = '凡'; mats.龙鳞.获取方式 = '【三转·凡】购买：三寨商铺常驻／城内材料铺常驻'; }
  if (mats.百兽王眼珠) {
    const n = clone(mats.百兽王眼珠); n.名称 = '百兽王的眼珠'; n.品相 = '凡';
    mats['百兽王的眼珠'] = n; mats.百兽王眼珠.别名 = true; mats.百兽王眼珠.正名 = '百兽王的眼珠';
  }
  if (!String(runtime.版本 || '').includes('task3')) runtime.版本 = String(runtime.版本 || '') + '+task3';
}

/* ---------- 5. 别名数据文件（读侧归一唯一数据源） ---------- */
const ALIAS = {
  版本: 'v1.0',
  说明: '材料旧名→正名读侧归一；不改配方数据、不迁移存档。group 项为泛称→具体组，份数由服务端校验。',
  一对一: Object.fromEntries(Object.entries(RENAME).map(([o, n]) => [o, n])),
  组: [
    { 泛称: ['任意九颗兽王眼', '兽王眼', '百兽王眼珠'], 正名: '百兽王的眼珠', 成员: ['百兽王的眼珠'], 份数: 9, 备注: 'HL003：九眼酒虫主材，九种兽王眼可混搭，按组内份数合计' }
  ],
  别名条目: DELETE.map(n => ({ 旧名: n, 状态: '已剔除', 说明: '老存档仅保留读取，不参与图鉴/商铺' }))
};

/* ---------- 写出 ---------- */
wr('材料图鉴.json', codex);
wr('材料总表.json', total);
wr('材料获取方式.json', srcDoc);
wr('材料挂点表.json', hookDoc);
wr('掉落表.json', dropDoc);
wr('server/自创蛊_运行时.json', runtime);
wr('材料别名表.json', ALIAS);

const report = {
  前: before,
  后: {
    图鉴: codex.材料.length,
    总表: Object.keys(total.材料).length,
    获取方式: Object.keys(srcDoc.获取方式).length,
    仙材: Object.values(total.材料).filter(x => x.仙材).length,
    仙转数条目: Object.values(total.材料).filter(x => x.仙转数 != null).length,
    剔除墓碑: Object.values(total.材料).filter(x => x.已剔除).length
  },
  分类: codex.meta['分类小计（实际）']
};
console.log(JSON.stringify(report, null, 2));
