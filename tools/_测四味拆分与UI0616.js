/* v0.5.61 回归：四味拆分 + 玉盘 UI 修复（本地 + 线上推包） */
const fs = require('fs');
const ROOT = 'E:/安卓工程/';
const FOUR = ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'];
const OLD = '酸甜苦辣四味美酒', OLD3 = '酸甜苦辣四味美酒（三转）';
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('✗ ' + m); } }

const mt = JSON.parse(fs.readFileSync(ROOT + '材料总表.json', 'utf8'));
const rt = JSON.parse(fs.readFileSync(ROOT + 'server/自创蛊_运行时.json', 'utf8'));
ok(!mt.材料[OLD] && !mt.材料[OLD3], '材料总表 已删两条合计材料');
for (const n of FOUR) {
  ok(mt.材料[n] && mt.材料[n].转数 === 1 && mt.材料[n].商铺 && mt.材料[n].商铺.常驻 && mt.材料[n].商铺.买价 === 12, '材料总表 ' + n + ' 一转常驻 12 元石');
}
ok(mt.统计.总数 === Object.keys(mt.材料).length && mt.统计.总数 === 553, '材料总表 总数 553 一致');
ok(Object.values(mt.统计.转数).reduce((a, b) => a + b, 0) === 553 && mt.统计.转数['2'] === 147 && mt.统计.转数['3'] === 112, '材料总表 转数统计一致');
ok(mt.统计.来源状态['商铺在售'] === 269, '材料总表 商铺在售 269');

ok(!rt.材料[OLD] && !rt.材料[OLD3] && Object.keys(rt.材料).length === 553, '运行时 材料表 553 无合计条目');
for (const n of FOUR) ok(rt.材料[n] && rt.材料[n].T === 1, '运行时 有 ' + n);
const r1 = rt.配方.HL001, r2 = rt.配方.HL134;
ok(JSON.stringify(r1.输入材料) === JSON.stringify(FOUR) && r1.成功率 === 0.95 && r1.新增材料.length === 0, '运行时 HL001 输入=四味美酒 率95%');
ok(r1.输入材料原文 === FOUR.join('＋'), '运行时 HL001 输入材料原文');
ok(JSON.stringify(r2.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && r2.成功率 === 0.93 && r2.新增材料.length === 0, '运行时 HL134 输入=瀑心水珠+狮王心+醉仙酿 率93%');
ok(r2.输入材料原文 === '瀑心水珠＋狮王心＋醉仙酿', '运行时 HL134 输入材料原文');
ok(JSON.stringify(rt.配方目标.HL001.输入材料) === JSON.stringify(FOUR) && rt.配方目标.HL001.输入材料命中材料表 === 4 && rt.配方目标.HL001.成功率 === 0.95, '配方目标 HL001 同步');
ok(JSON.stringify(rt.配方目标.HL134.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && rt.配方目标.HL134.输入材料命中材料表 === 3 && rt.配方目标.HL134.成功率 === 0.93, '配方目标 HL134 同步');

// 算法实测（走真实 refineDecision）
const GuCreate = require(ROOT + '自创蛊_算法.js');
const mats = Object.assign({}, rt.材料), gus = Object.assign({}, rt.投料视图);
for (const n of Object.keys(rt.禁投视图 || {})) gus[n] = Object.assign({}, rt.禁投视图[n], { 可作材料: false });
{
  const used = [{ 名称: '酒虫', 数量: 2 }, ...FOUR.map(n => ({ 名称: n, 数量: 1 }))];
  const d = GuCreate.refineDecision(r1, used, mats, gus, rt.原型['四味酒虫'], null, { random: () => 0.5 });
  const bm = d.基数契合 || {};
  console.log('HL001 实测:', d.路径, '率', d.成功率, '基数', JSON.stringify(bm));
  ok(d.路径 === '配方' && Number(d.成功率) === 0.95 && Number(bm.匹配度) >= 0.85, 'HL001 固定配方路径通过 率95% 基数≥0.85');
  // 旧合计料已经不在材料表，投入会失败/不可合炼
  const dOld = GuCreate.refineDecision(r1, [{ 名称: '酒虫', 数量: 2 }, { 名称: OLD, 数量: 1 }], mats, gus, rt.原型['四味酒虫'], null, { random: () => 0.5 });
  ok(dOld.路径 === '不可合炼', 'HL001 旧合计材料 不可合炼');
}
{
  const used = [{ 名称: '酒屁蛊', 数量: 1 }, { 名称: '三环风蛊', 数量: 1 }, { 名称: '瀑心水珠', 数量: 1 }, { 名称: '狮王心', 数量: 1 }, { 名称: '醉仙酿', 数量: 1 }];
  const d = GuCreate.refineDecision(r2, used, mats, gus, rt.原型['风酒吼蛊'], null, { random: () => 0.5 });
  const bm = d.基数契合 || {};
  console.log('HL134 实测:', d.路径, '率', d.成功率, '基数', JSON.stringify(bm));
  ok(d.路径 === '配方' && Number(d.成功率) === 0.93 && Number(bm.匹配度) >= 0.85, 'HL134 固定配方路径通过 率93% 基数≥0.85');
}
// 酒虫材料转数契约：低转蛊不依赖高于自身转数的材料
ok(FOUR.every(n => rt.材料[n].T <= 2), 'HL001 材料全部 T≤2');
ok(rt.材料['醉仙酿'].T <= 3 && rt.材料['瀑心水珠'].T <= 3 && rt.材料['狮王心'].T <= 3, 'HL134 材料全部 T≤3');

// engine
const E = require(ROOT + 'engine.js');
ok(JSON.stringify(E.REFINE_RECIPES.HL001.材料) === JSON.stringify(FOUR) && E.REFINE_RECIPES.HL001.率 === 0.95, 'engine HL001 同步');
ok(JSON.stringify(E.REFINE_RECIPES.HL134.材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && E.REFINE_RECIPES.HL134.率 === 0.93, 'engine HL134 同步');
ok(E.MAT_DROPS['云狸'] && !E.MAT_DROPS['云狸'].some(x => x.m === OLD) && E.MAT_DROPS['云狸'].length === 1, 'engine MAT_DROPS 云狸 已移旧料');
ok(!(OLD in E.MAT_SOURCES) && !(OLD3 in E.MAT_SOURCES) && E.MAT_SOURCES['酸味美酒'] && E.MAT_SOURCES['醉仙酿'], 'engine MAT_SOURCES 已清');
ok(Object.keys(E.MAT_SOURCES).length === 553, 'engine MAT_SOURCES 553 键');

// 周边数据
const hl = JSON.parse(fs.readFileSync(ROOT + '合炼配方表.json', 'utf8'));
ok(JSON.stringify(hl.配方.HL001.输入材料) === JSON.stringify(FOUR) && hl.配方.HL001.成功率 === 0.95, '合炼配方表 HL001');
ok(JSON.stringify(hl.配方.HL134.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && hl.配方.HL134.成功率 === 0.93 && hl.配方.HL134.新增材料.length === 0, '合炼配方表 HL134');
const hq = JSON.parse(fs.readFileSync(ROOT + '材料获取方式.json', 'utf8'));
ok(!(OLD in hq.获取方式) && !(OLD3 in hq.获取方式) && hq.统计.材料数 === 313 && Object.keys(hq.获取方式).length === 553, '材料获取方式 键数 553 / 统计 313 一致');
const dl = JSON.parse(fs.readFileSync(ROOT + '新增材料掉落明细.json', 'utf8'));
ok(!JSON.stringify(dl).includes(OLD), '掉落明细 无旧名残留');
ok(dl['2u补挂点'].length === 22 && dl['2u补挂材料'].length === 22 && dl['2u挂点总数'] === dl.条目.length, '掉落明细 计数自洽');
const jd = fs.readFileSync(ROOT + '固定配方基数表.md', 'utf8');
ok(!jd.includes(OLD) && jd.includes('酒虫×2＋酸味美酒＋甜味美酒＋苦味美酒＋辣味美酒') && jd.includes('酒屁蛊＋三环风蛊＋瀑心水珠＋狮王心＋醉仙酿'), '固定配方基数表 两行更新');

// 客户端（本地五份 + 线上推包）
function checkClient(f, tag, expectOldCount) {
  const s = fs.readFileSync(f, 'utf8');
  const L = s.split('\n');
  // 用 new Function 解析各补丁变量（只做纯 JSON 解析）
  function grab(prefix) {
    const l = L.find(x => x.startsWith(prefix));
    if (!l) return null;
    let j = l.slice(prefix.length).replace(/;\s*$/, '');
    return JSON.parse(j);
  }
  const mp = grab('window.QM_MAT_PATCH = '), rp = grab('window.QM_RECIPE_PATCH = '), base = grab('window.GU_CRAFT_DATA = ');
  ok(mp && !mp[OLD] && !mp[OLD3] && mp['酸味美酒'] && mp['醉仙酿'], tag + ' MAT_PATCH 清旧料留四酒');
  ok(rp && rp.HL001 && JSON.stringify(rp.HL001.输入材料) === JSON.stringify(FOUR) && rp.HL001.成功率 === 0.95 && rp.HL001.输入材料原文 === FOUR.join('＋'), tag + ' RECIPE_PATCH.HL001 四味美酒 95%');
  ok(rp && rp.HL134 && JSON.stringify(rp.HL134.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && rp.HL134.成功率 === 0.93 && rp.HL134.新增材料.length === 0, tag + ' RECIPE_PATCH.HL134 醉仙酿 93%');
  ok(base && JSON.stringify(base.配方.HL001.输入材料) === JSON.stringify(FOUR) && base.配方.HL001.成功率 === 0.95, tag + ' 基线 HL001 已更新');
  ok(base && JSON.stringify(base.配方.HL134.输入材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && base.配方.HL134.成功率 === 0.93, tag + ' 基线 HL134 已更新');
  const delLine = L.find(x => x.startsWith('window.QM_MAT_DEL = ')) || '';
  const iifeLine = L.find(x => x.startsWith('(function(){try{var _d=[')) || '';
  for (const ln of [delLine, iifeLine]) {
    ok(ln.includes('"酸甜苦辣四味美酒"') && ln.includes('"酸甜苦辣四味美酒（三转）"'), tag + ' 清除清单含两条旧料');
  }
  const left = s.split(OLD).length - 1;
  ok(left === expectOldCount, tag + ' 旧名残留=' + left + '（期望 ' + expectOldCount + '）');
  ok(s.includes('#modal.qm-full .jd-right{min-height:0 !important;gap:4px !important;overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important}'), tag + ' CSS jd-right 可滚');
  ok(s.includes('#modal.qm-full .jd-grid{flex:1 1 auto !important;min-height:72px !important;max-height:none !important;\n  overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;\n  overscroll-behavior:contain !important;touch-action:pan-y !important;gap:3px !important;\n  grid-auto-rows:minmax(30px,auto) !important;align-content:start !important;\n  grid-template-columns:repeat(auto-fill,minmax(64px,1fr)) !important}'), tag + ' CSS jd-grid 可滚+min-height');
  ok(s.includes('#modal.qm-full .jd-info{flex:0 0 auto !important;max-height:64px !important;overflow-y:auto !important;\n  overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important;\n  padding:3px 6px !important}'), tag + ' CSS jd-info 收小+可滚');
  ok(s.includes('#modal.qm-full .jd-putlist{flex:0 0 auto !important;max-height:56px !important;overflow-y:auto !important;'), tag + ' CSS putlist 可滚');
  ok(s.includes('#modal.qm-full .jd-grid{min-height:62px !important}') && s.includes('#modal.qm-full .jd-info{max-height:54px !important}') && s.includes('#modal.qm-full .jd-putlist{max-height:44px !important}'), tag + ' 矮屏媒体查询生效');
  ok(s.includes("' 种 / 10 格 · 点击格子 +1，点玉盘小圆移除"), tag + ' 已投文案 10 格');
}
const localClients = ['server/client.html', 'styles/base/client.html', 'runtime/server/client.html', 'app/src/main/assets/client.html', 'runtime/android/app/src/main/assets/client.html'];
for (const f of localClients) checkClient(ROOT + f, 'local ' + f, 6);
checkClient(ROOT + '_本轮修正_20261216_四味拆分/推/online_client.html', 'online', 6);

// 线上推包数据与本地真源一致 / 线上 engine 合法
const oMt = fs.readFileSync(ROOT + '_本轮修正_20261216_四味拆分/推/online_材料总表.json');
const oRt = fs.readFileSync(ROOT + '_本轮修正_20261216_四味拆分/推/online_自创蛊_运行时.json');
ok(oMt.equals(fs.readFileSync(ROOT + '材料总表.json')), '线上 材料总表 与本地补丁后一致');
ok(oRt.equals(fs.readFileSync(ROOT + 'server/自创蛊_运行时.json')), '线上 运行时 与本地补丁后一致');
const oE = fs.readFileSync(ROOT + '_本轮修正_20261216_四味拆分/推/online_engine.js', 'utf8');
const oL = oE.split('\n');
function engLine(re, name) {
  const idx = oL.findIndex(l => re.test(l));
  ok(idx >= 0, 'online engine 找 ' + name);
  const m = oL[idx].match(/^(\s*const \w+ = )(.*)(;\s*)$/);
  return JSON.parse(m[2]);
}
const oRR = engLine(/^\s*const REFINE_RECIPES = /, 'REFINE_RECIPES');
const oMD = engLine(/^\s*const MAT_DROPS = /, 'MAT_DROPS');
const oMS = engLine(/^\s*const MAT_SOURCES = /, 'MAT_SOURCES');
ok(JSON.stringify(oRR.HL001.材料) === JSON.stringify(FOUR) && oRR.HL001.率 === 0.95, 'online engine HL001');
ok(JSON.stringify(oRR.HL134.材料) === JSON.stringify(['瀑心水珠', '狮王心', '醉仙酿']) && oRR.HL134.率 === 0.93, 'online engine HL134');
ok(!oMD['云狸'].some(x => x.m === OLD), 'online engine 云狸掉落清旧料');
ok(!(OLD in oMS) && !(OLD3 in oMS) && Object.keys(oMS).length === 553, 'online engine MAT_SOURCES 553');

console.log('\n==== 总计 ' + pass + ' 通过 / ' + fail + ' 失败 ====');
process.exit(fail ? 1 : 0);