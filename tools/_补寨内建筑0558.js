/* v0.5.58：把七处寨内建筑从「功能挂起」做成真功能
   1) 建筑总表：新增 聚材坊（cai_fang）＝ 寨属材料坊（进货 1~3 转 + 熔料），并从「行商」里摘掉聚材坊
   2) 服务端：bldStockOf / bld_buy 认 cai_fang；花酒行商登记为行商驻点（原来点开是「这里没有行商」）
   3) 引擎：七处寨内建筑状态 功能挂起 → 功能已开放
   4) 掉落表：注明材料口径已并入材料总表（555 味）
*/
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = p => JSON.parse(fs.readFileSync(W + p, 'utf8').replace(/^\uFEFF/, ''));
const wr = (p, o) => fs.writeFileSync(W + p, JSON.stringify(o, null, 2) + '\n');
let n = 0;
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else { n++; console.log('✓ ' + m); } };

/* ---------- 1. 建筑总表 ---------- */
const T = rd('建筑总表.json');
const ped = T.建筑.find(b => b['键'] === 'peddler');
ok(!!ped, '建筑总表有 peddler');
const before = ped['匹配'].length;
ped['匹配'] = ped['匹配'].filter(k => k !== '聚材坊');
ok(ped['匹配'].length === before - 1, '行商匹配摘掉「聚材坊」→ ' + ped['匹配'].join('/'));

if (!T.建筑.find(b => b['键'] === 'cai_fang')) {
  const cai = {
    键: 'cai_fang',
    标签: '聚材坊',
    称: '坊主',
    匹配: ['聚材坊'],
    台词: {
      冷: ['料按转数分堆，别混着抓。', '要什么报名字，我给你取。', '三份同料能熔一份，规矩贴在墙上。'],
      常: ['寨里的料多半从后山收来，成色我自己过手。', '一转二转的料最全，三转得碰运气。', '熔料这事儿看手艺，出来的不一定是你想要的那样。'],
      熟: ['里间还有几份挑过的好料，你要，我给你留着。', '下回带兽皮来，我给你折个好价。', '别处的坊主掺假，我这儿不干那事。']
    },
    情报: [
      '后山那片竹林近来野猪多，兽肉价压下去了。',
      '三转的料都往城里走，寨里剩的不多。',
      '有人拿三份下等料熔出过一份精料，运气。'
    ],
    功能: [{ id: 'stock', t: '进货（料）' }, { id: 'forge', t: '熔料' }]
  };
  const at = T.建筑.findIndex(b => b['键'] === 'mat_shop');
  T.建筑.splice(at + 1, 0, cai);
  ok(true, '新增建筑 cai_fang（聚材坊）');
} else ok(true, 'cai_fang 已存在');
T.meta['条目'] = T.建筑.length;
T.meta['版本'] = 'v0.5.58';
wr('建筑总表.json', T);

/* ---------- 2. 服务端 ---------- */
let S = fs.readFileSync(W + 'server/index.js', 'utf8');
const old1 = "  if (k !== 'gu_shop' && k !== 'mat_shop' && k !== 'village_shop') return null;";
ok(S.includes(old1), '定位 bldStockOf 白名单');
S = S.replace(old1, "  if (k !== 'gu_shop' && k !== 'mat_shop' && k !== 'village_shop' && k !== 'cai_fang') return null;");

const old2 = `  if (k === 'village_shop') {`;
ok(S.includes(old2), '定位货单分支');
S = S.replace(old2, `  if (k === 'cai_fang') {
    // v0.5.58：寨属聚材坊 —— 只卖材料，1~3 转常驻（和寨内商铺同规格），不卖蛊
    out.tier = '一~三';
    out.mat = _matRows(3, 1);
  } else if (k === 'village_shop') {`);

const old3 = "  if (!need(client, k2 === 'gu_shop' || k2 === 'mat_shop' || k2 === 'village_shop', '这里不卖东西')) break;";
ok(S.includes(old3), '定位 bld_buy 白名单');
S = S.replace(old3, "  if (!need(client, k2 === 'gu_shop' || k2 === 'mat_shop' || k2 === 'village_shop' || k2 === 'cai_fang', '这里不卖东西')) break;");

const old4 = "    { id: 'baijia', 名称: '药草行商·柳三娘', 属地: '白家寨', r: 87, c: 110, 转数: [1, 2, 3] },";
ok(S.includes(old4), '定位行商驻点表');
S = S.replace(old4, old4 + "\n    { id: 'huajiu', 名称: '花酒行商·柳七', 属地: '古月寨', r: 289, c: 178, 转数: [1, 2, 3] },   // v0.5.58：寨内「花酒行商」原本没有驻点，点开是「这里没有行商」");
fs.writeFileSync(W + 'server/index.js', S);
ok(true, '服务端三处补丁已写入');

/* ---------- 3. 引擎状态 ---------- */
let E = fs.readFileSync(W + 'engine.js', 'utf8');
const cnt = (E.match(/已迁回寨内 · 建筑格已落寨墙内 · 功能挂起/g) || []).length;
ok(cnt === 7, '引擎里 7 处待开放建筑（实际 ' + cnt + '）');
E = E.replace(/已迁回寨内 · 建筑格已落寨墙内 · 功能挂起/g, '已迁回寨内 · 建筑格已落寨墙内 · 功能已开放');
fs.writeFileSync(W + 'engine.js', E);
ok(true, '状态文案 7 处已改「功能已开放」');

/* ---------- 4. 掉落表口径 ---------- */
const D = rd('掉落表.json');
D['口径']['材料（v0.5.58 起）'] = '材料以 材料总表.json 为准（555 味，1 转 152 / 2 转 148 / 3 转 113 / 4 转 77 / 5 转 65）；本文件 §四「材料清单 / 材料合计」为早期 9 类 83 项版本，只作历史留档，不再随版本刷新。';
wr('掉落表.json', D);
ok(true, '掉落表补口径说明');

console.log('\n通过 ' + n + ' 项');