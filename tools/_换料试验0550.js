// 候选改法评估：对 9 条元素错位的固定配方，试几组语义合理的换料
const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];
const POOL = Object.assign({}, MATS, GUS);
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true);

function build(r, swaps) {
  const arr = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) arr.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => arr.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => { let n = parseInt(cd['数量'] || 1, 10); for (const e of EYES) if (MATS[e][cd['类别']] === true && n > 0) { arr.push({ 名称: e, 数量: 1 }); n--; } });
  if (swaps) for (const [from, to] of swaps) {
    const i = arr.findIndex(x => x['名称'] === from);
    if (i < 0) return null;
    if (to) arr[i] = { 名称: to, 数量: arr[i]['数量'] };
    else arr.splice(i, 1);
  }
  return arr;
}
function judge(id, swaps) {
  const r = RECS[id], it = build(r, swaps);
  if (!it) return { 失败: '换料里没有 ' + JSON.stringify(swaps) };
  const tp = PROTOS[r['输出蛊虫']], V = A.calcPoolVector(it, POOL);
  const P2 = Object.assign({}, tp, { T: V.T, 主元素值: V['主元素值'] });
  const raw = 1 - A.vectorDistance(V, P2) / A.D_MAX;
  const gate = A.elementGate(V, P2);
  const eff = A.effectiveMatch(raw, gate);
  return { eff: +eff.toFixed(3), 份数: it.reduce((s, x) => s + x['数量'], 0), 主: V['主元素'] + '@' + V['主元素值'], E: V.E, F: V.F, M: V.M, R: V.R, S: V.S, 目标F: tp.F, 目标M: tp.M, 目标R: tp.R, 目标S: tp.S };
}
const PLAN = {
  B01: [[], [['兽皮', '兽皮面具（二转）']], [['蛊蜕', '兽皮面具（二转）']], [['玄龟甲', '金狼皮（二转）']], [['兽皮', '兽皮面具（二转）'], ['蛊蜕', null]]],
  B03: [[['剑心核', '剑心竹（三转）']], [['残铁', '断岳刀铁（三转）']], [['断剑残片', '剑心竹（三转）']], [['剑心核', '剑心竹（三转）'], ['残铁', '断岳刀铁（三转）']]],
  HL022: [[['九旋珠', '瀑心水珠']], [['九旋珠', '太清露']], [['贝壳', '瀑心水珠']], [['九旋珠', '瀑心水珠'], ['贝壳', '水气']]],
  HL023: [[['黑鬃', '兽皮面具（二转）']], [['兽皮', '兽皮面具（二转）']], [['黑鬃', '兽皮面具（二转）'], ['兽皮', null]]],
  HL074: [[['道痕残片', '月魂露']], [['道痕残片', '月华结晶']], [['九旋珠', '月魂露']], [['道痕残片', '月魂露'], ['九旋珠', '月魄砂']]],
  HL090: [[['铁刺', '金狼皮']], [['铁刺', '兽皮面具（二转）']], [['兽皮', '金狼皮']]],
  HL094: [[['兽王精血', '龙鳞土']], [['兽王精血', '千钧石']], [['兽王精血', null]]],
  HL118: [[['道痕残片', '焰阵晶']], [['焰心核', '炎核（三转）']], [['道痕残片', '魂丝'], ['焰心核', '炎核（三转）']], [['道痕残片', '焰阵晶'], ['焰心核', '炎核（三转）']]],
  HL139: [[['元石', '阵纹石（二转）']], [['元石', '地极天罡']], [['元石', '阵纹石（二转）'], ['蛊蜕', null]]]
};
for (const id of Object.keys(PLAN)) {
  console.log('=== ' + id + ' ' + RECS[id]['配方名'] + ' → ' + RECS[id]['输出蛊虫']);
  PLAN[id].forEach((sw, i) => console.log('  ' + i + ' ' + (sw.length ? JSON.stringify(sw) : '原案') + ' → ' + JSON.stringify(judge(id, sw))));
}