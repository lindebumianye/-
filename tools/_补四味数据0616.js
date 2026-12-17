/* v0.5.61 四味拆分：材料/配方数据定点补丁
 * local 模式：就地改本地真源（材料总表 / server/自创蛊_运行时.json / engine.js / 合炼配方表 / 材料获取方式 / 新增材料掉落明细 / 固定配方基数表.md）
 * online 模式：拿备份的线上基线，在内存中打同一套补丁，写到 _本轮修正_20261216_四味拆分/推/ 下
 */
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程/';
const BK = ROOT + '_本轮修正_20261216_四味拆分/前/';
const OUT = ROOT + '_本轮修正_20261216_四味拆分/推/';
const MODE = process.argv[2] || 'local';
const FOUR = ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'];
const OLD = '酸甜苦辣四味美酒', OLD3 = '酸甜苦辣四味美酒（三转）';
function assert(c, m) { if (!c) throw new Error('断言失败: ' + m); }

function patchMatZong(txt) {
  const j = JSON.parse(txt);
  assert(j.材料[OLD] && j.材料[OLD3], '材料总表缺旧条目');
  assert(j.统计.总数 === 555 && j.统计.转数['2'] === 148 && j.统计.转数['3'] === 113 && j.统计.来源状态['商铺在售'] === 271,
    '材料总表统计与预期不符: ' + JSON.stringify({ 总: j.统计.总数, t2: j.统计.转数['2'], t3: j.统计.转数['3'], 铺: j.统计.来源状态['商铺在售'] }));
  delete j.材料[OLD]; delete j.材料[OLD3];
  j.统计.总数 -= 2; j.统计.转数['2'] -= 1; j.统计.转数['3'] -= 1; j.统计.来源状态['商铺在售'] -= 2;
  const n = Object.keys(j.材料).length;
  assert(n === j.统计.总数, '总数校验失败 ' + n + ' vs ' + j.统计.总数);
  assert(Object.values(j.统计.转数).reduce((a, b) => a + b, 0) === n, '转数合计校验失败');
  const out = JSON.stringify(j, null, 2);
  assert(!out.includes(OLD), '材料总表仍残留旧名');
  return out;
}

function patchRuntime(txt) {
  const j = JSON.parse(txt);
  assert(j.材料[OLD] && j.材料[OLD3], '运行时缺旧材料');
  delete j.材料[OLD]; delete j.材料[OLD3];
  for (const m of ['瀑心水珠', '狮王心', '醉仙酿', ...FOUR]) assert(j.材料[m], '运行时材料表缺 ' + m);
  const r1 = j.配方.HL001, r2 = j.配方.HL134;
  assert(r1 && Array.isArray(r1.输入材料) && r1.输入材料.length === 1 && r1.输入材料[0] === OLD, 'HL001 输入材料不符预期: ' + JSON.stringify(r1 && r1.输入材料));
  r1.输入材料 = FOUR.slice(); r1.输入材料原文 = FOUR.join('＋'); r1.新增材料 = []; r1.成功率 = 0.95;
  assert(r2 && Array.isArray(r2.输入材料) && r2.输入材料.includes(OLD3), 'HL134 不含三转档: ' + JSON.stringify(r2 && r2.输入材料));
  r2.输入材料 = ['瀑心水珠', '狮王心', '醉仙酿']; r2.输入材料原文 = '瀑心水珠＋狮王心＋醉仙酿'; r2.新增材料 = []; r2.成功率 = 0.93;
  const t1 = j.配方目标 && j.配方目标.HL001, t2 = j.配方目标 && j.配方目标.HL134;
  assert(t1 && t2, '配方目标缺 HL001/HL134');
  t1.输入材料 = FOUR.slice(); t1.输入材料总数 = 4; t1.输入材料命中材料表 = 4; t1.成功率 = 0.95;
  t2.输入材料 = ['瀑心水珠', '狮王心', '醉仙酿']; t2.输入材料总数 = 3; t2.输入材料命中材料表 = 3; t2.成功率 = 0.93;
  assert(!JSON.stringify(j).includes(OLD), '运行时仍残留旧名');
  return JSON.stringify(j, null, 2);
}

function patchEngine(txt) {
  const L = txt.split('\n');
  function findLine(re, name) {
    const idxs = []; L.forEach((l, i) => { if (re.test(l)) idxs.push(i); });
    assert(idxs.length === 1, 'engine 找不到唯一 ' + name + ' 行数=' + idxs.length);
    return idxs[0];
  }
  function replaceObj(re, name, fn) {
    const i = findLine(re, name);
    const m = L[i].match(/^(\s*const \w+ = )(.*)(;\s*)$/);
    assert(m, name + ' 行格式不符');
    const obj = JSON.parse(m[2]);
    assert(JSON.stringify(obj) === m[2], name + ' 往返不一致');
    fn(obj);
    L[i] = m[1] + JSON.stringify(obj) + m[3];
  }
  replaceObj(/^\s*const REFINE_RECIPES = /, 'REFINE_RECIPES', (o) => {
    assert(o.HL001 && o.HL001.材料.length === 1 && o.HL001.材料[0] === OLD, 'engine HL001 不符: ' + JSON.stringify(o.HL001 && o.HL001.材料));
    o.HL001.材料 = FOUR.slice(); o.HL001.率 = 0.95;
    assert(o.HL134 && o.HL134.材料.length === 1 && o.HL134.材料[0] === '瀑心水珠＋狮王心', 'engine HL134 不符: ' + JSON.stringify(o.HL134 && o.HL134.材料));
    o.HL134.材料 = ['瀑心水珠', '狮王心', '醉仙酿']; o.HL134.率 = 0.93; o.HL134.新增材料 = [];
  });
  replaceObj(/^\s*const MAT_DROPS = /, 'MAT_DROPS', (o) => {
    assert(o['云狸'] && o['云狸'].some(x => x.m === OLD), 'engine MAT_DROPS 云狸未含旧料: ' + JSON.stringify(o['云狸']));
    o['云狸'] = o['云狸'].filter(x => x.m !== OLD);
    assert(o['云狸'].length === 1 && o['云狸'][0].m === '太清露', '云狸掉落清理后不符: ' + JSON.stringify(o['云狸']));
  });
  replaceObj(/^\s*const MAT_SOURCES = /, 'MAT_SOURCES', (o) => {
    assert(o[OLD] && o[OLD3], 'engine MAT_SOURCES 缺旧键');
    delete o[OLD]; delete o[OLD3];
  });
  const out = L.join('\n');
  assert(!out.includes(OLD), 'engine 仍残留旧名');
  return out;
}

function patchHeLian(txt) {
  const j = JSON.parse(txt);
  const r1 = j.配方.HL001, r2 = j.配方.HL134;
  assert(r1 && r1.输入材料.length === 1 && r1.输入材料[0] === OLD, '合炼表 HL001 不符: ' + JSON.stringify(r1 && r1.输入材料));
  r1.输入材料 = FOUR.slice(); r1.输入材料原文 = FOUR.join('＋'); r1.新增材料 = []; r1.成功率 = 0.95;
  assert(r2 && Array.isArray(r2.输入材料) && r2.输入材料.length === 1 && r2.输入材料[0] === '瀑心水珠＋狮王心', '合炼表 HL134 不符: ' + JSON.stringify(r2 && r2.输入材料));
  r2.输入材料 = ['瀑心水珠', '狮王心', '醉仙酿']; r2.输入材料原文 = '瀑心水珠＋狮王心＋醉仙酿'; r2.新增材料 = []; r2.成功率 = 0.93;
  const out = JSON.stringify(j, null, 2);
  assert(!out.includes(OLD), '合炼表仍残留旧名');
  return out;
}

function patchHuoQu(txt) {
  const j = JSON.parse(txt);
  assert(j.获取方式[OLD] && j.获取方式[OLD3], '材料获取方式缺旧键');
  delete j.获取方式[OLD]; delete j.获取方式[OLD3];
  assert(j.统计.材料数 === 315 && j.统计.有获取方式 === 315 && j.统计.键数 === 315 && j.统计.未知 === 0, '材料获取方式统计与预期不符: ' + JSON.stringify(j.统计));
  j.统计.材料数 = 313; j.统计.有获取方式 = 313; j.统计.键数 = 313;
  const out = JSON.stringify(j, null, 1);
  assert(!out.includes(OLD), '材料获取方式仍残留旧名');
  return out;
}

function patchDiaoLuo(txt) {
  const j = JSON.parse(txt);
  assert(j.按怪名['云狸'] && j.按怪名['云狸'].some(x => x.m === OLD), '掉落明细 云狸 缺旧料');
  j.按怪名['云狸'] = j.按怪名['云狸'].filter(x => x.m !== OLD);
  const n0 = j.条目.length;
  j.条目 = j.条目.filter(x => x.材料名 !== OLD);
  assert(j.条目.length === n0 - 1, '条目应减 1，实际 ' + (n0 - j.条目.length));
  assert(Array.isArray(j['2u补挂点']) && j['2u补挂点'].length === 23, '2u补挂点 预期 23');
  j['2u补挂点'] = j['2u补挂点'].filter(x => x.m !== OLD);
  assert(j['2u补挂点'].length === 22, '2u补挂点 应 22');
  assert(Array.isArray(j['2u补挂材料']) && j['2u补挂材料'].length === 23, '2u补挂材料 预期 23');
  j['2u补挂材料'] = j['2u补挂材料'].filter(x => x !== OLD);
  assert(j['2u补挂材料'].length === 22, '2u补挂材料 应 22');
  j['2u挂点总数'] = j.条目.length;
  assert(j['2u挂点总数'] === 111, '2u挂点总数 应 111: ' + j['2u挂点总数']);
  const out = JSON.stringify(j, null, 2);
  assert(!out.includes(OLD), '掉落明细仍残留旧名');
  return out;
}

function patchBaseTable(txt) {
  let out = txt;
  const a = '酒虫×2＋酸甜苦辣四味美酒 |';
  const b = '酒屁蛊＋三环风蛊＋瀑心水珠＋狮王心＋酸甜苦辣四味美酒（三转） |';
  assert(out.split(a).length === 2, '基数表 HL001 行匹配数=' + (out.split(a).length - 1));
  assert(out.split(b).length === 2, '基数表 HL134 行匹配数=' + (out.split(b).length - 1));
  out = out.replace(a, '酒虫×2＋酸味美酒＋甜味美酒＋苦味美酒＋辣味美酒 |');
  out = out.replace(b, '酒屁蛊＋三环风蛊＋瀑心水珠＋狮王心＋醉仙酿 |');
  assert(!out.includes(OLD), '基数表仍残留旧名');
  return out;
}

const result = {};
if (MODE === 'local') {
  const jobs = [
    ['材料总表.json', '材料总表.json', patchMatZong, true],
    ['server/自创蛊_运行时.json', 'server/自创蛊_运行时.json', patchRuntime, true],
    ['engine.js', 'engine.js', patchEngine, true],
    ['合炼配方表.json', '合炼配方表.json', patchHeLian, true],
    ['材料获取方式.json', '材料获取方式.json', patchHuoQu, true],
    ['新增材料掉落明细.json', '新增材料掉落明细.json', patchDiaoLuo, true],
    ['固定配方基数表.md', '固定配方基数表.md', patchBaseTable, true],
  ];
  for (const [src, dst, fn] of jobs) {
    const s = fs.readFileSync(ROOT + src, 'utf8');
    const out = fn(s);
    fs.writeFileSync(ROOT + dst, out, 'utf8');
    result[dst] = Buffer.byteLength(out);
  }
} else if (MODE === 'online') {
  const jobs = [
    ['online_材料总表.json', 'online_材料总表.json', patchMatZong],
    ['online_自创蛊_运行时.json', 'online_自创蛊_运行时.json', patchRuntime],
    ['online_engine.js', 'online_engine.js', patchEngine],
  ];
  for (const [src, dst, fn] of jobs) {
    const s = fs.readFileSync(BK + src, 'utf8');
    const out = fn(s);
    fs.writeFileSync(OUT + dst, out, 'utf8');
    result[dst] = Buffer.byteLength(out);
  }
} else throw new Error('未知模式 ' + MODE);
console.log('OK [' + MODE + ']', JSON.stringify(result));
/* 注：2r数据.json 里的「2u口径.T02补挂点材料」是历史口径清单文本，非运行数据，不改；材料名录.json/.md 为 v0.5.48 旧快照（已含其他下线条目），不在本轮同步范围 */