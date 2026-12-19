/* Task #3：HL021 / HL145 基数校验复核（支持传入旧版运行时表作对比） */
const fs = require('fs');
const path = require('path');
const W = path.resolve(__dirname, '..');
const A = require(path.join(W, '自创蛊_算法.js'));
const load = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function score(runtime, id) {
  const rt = load(runtime), r = rt.配方[id];
  const mats = rt.材料, protos = rt.原型;
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  (r['输入类别'] || []).forEach(cc => {
    const pool = Object.keys(mats).filter(n => mats[n][cc['类别']] === true);
    items.push({ 名称: pool[0], 数量: parseInt(cc['数量'] || 1, 10) });
  });
  const tp = protos[r['输出蛊虫']];
  const miss = items.filter(it => !mats[it['名称']] && !protos[it['名称']]).map(it => it['名称']);
  if (!tp || miss.length) return { id, 状态: !tp ? '无原型' : '输入缺：' + miss.join('、') };
  const pool = Object.assign({}, mats, protos), c = {};
  const V = A.calcPoolVector(items, pool, c);
  if (!V) return { id, 状态: '投料不可计' };
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const gate = A.elementGate(V, tp, c);
  return { id, 匹配: Math.round(A.effectiveMatch(raw, gate, c) * 1000) / 1000,
    原始: Math.round(raw * 1000) / 1000, 闸门: gate['通过'], 成功率: r['成功率'] };
}
const oldFile = process.argv[2];
for (const id of ['HL021', 'HL145']) {
  const now = score(path.join(W, 'server/自创蛊_运行时.json'), id);
  const before = oldFile ? score(oldFile, id) : null;
  console.log(id, before ? 'before=' + JSON.stringify(before) + ' after=' + JSON.stringify(now) : 'after=' + JSON.stringify(now));
}
