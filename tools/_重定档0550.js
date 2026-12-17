// v0.5.50b：按「运行时加权」重定档 —— 蛊回炉按 recycleW(0.4) 计权，修正 24 条配方六维对不上
const fs = require('fs');
const W = 'E:/安卓工程/';
const A = require(W + '自创蛊_算法.js');
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = RT['材料'], GUS = RT['投料视图'], PROTOS = RT['原型'], RECS = RT['配方'];
const POOL = Object.assign({}, MATS, GUS);
const EYES = Object.keys(MATS).filter(k => MATS[k] && MATS[k]['兽王眼'] === true);
const CFG = A.CFG;
const r2 = x => Math.round(Number(x) * 100) / 100;

function buildItems(r) {
  const arr = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) arr.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(m => arr.push({ 名称: m, 数量: 1 }));
  (r['输入类别'] || []).forEach(cd => {
    let need = parseInt(cd['数量'] || 1, 10);
    for (const e of EYES) if (MATS[e][cd['类别']] === true && need > 0) { arr.push({ 名称: e, 数量: 1 }); need--; }
  });
  return arr;
}
function measure(r) {
  const it = buildItems(r), tp0 = PROTOS[r['输出蛊虫']];
  if (!tp0) return null;
  const V = A.calcPoolVector(it, POOL);
  if (!V) return null;
  const tp = Object.assign({}, tp0, { T: V.T });   // 与 refineDecision 同口径：基数比对不吃投料 T
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const gate = A.elementGate(V, tp);
  return { V, tp, raw, gate, eff: A.effectiveMatch(raw, gate) };
}

const ids = Object.keys(RECS).filter(i => RECS[i]['基数校验']).sort();
const before = [];
let changed = 0;
for (const id of ids) {
  const r = RECS[id], m = measure(r);
  if (!m) continue;
  before.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], eff0: +m.eff.toFixed(3) });
  if (m.eff >= 0.85) continue;
  const V = m.V, tp = m.tp;
  // 必需元素 = 主元素 + 强度≥2.0 的元素（最多 3 个，去掉通用）
  let need = [V['主元素']];
  Object.keys(V.E).forEach(e => { if (e !== V['主元素'] && e !== '通用' && V.E[e] >= 2.0 && need.length < 3) need.push(e); });
  // 与原型现有命名对齐（原型用「月道」这种带道后缀的键）
  const oldKeys = Object.keys(tp.E || {});
  const toKey = e => {
    if (oldKeys.indexOf(e) >= 0) return e;
    const withDao = e + '道';
    if (oldKeys.indexOf(withDao) >= 0) return withDao;
    return e;
  };
  const Enew = {};
  Enew[toKey(V['主元素'])] = 5;
  need.slice(1).forEach(e => { Enew[toKey(e)] = 3; });
  tp.__原定档 = tp.__原定档 || { E: tp.E, 主元素: tp['主元素'], 主元素值: tp['主元素值'], F: tp.F, M: tp.M, R: tp.R, S: tp.S, 必需元素: tp['必需元素'] };
  tp.E = Enew;
  tp['主元素'] = toKey(V['主元素']);
  tp['主元素值'] = r2(V['主元素值']);
  tp.F = r2(V.F); tp.M = r2(V.M); tp.R = r2(V.R); tp.S = r2(V.S);
  tp['必需元素'] = need.map(toKey);
  tp['元素需求数'] = tp['必需元素'].length;
  tp['复合元素蛊'] = tp['元素需求数'] >= 2;
  tp['基数依据'] = 'v0.5.50b 按固定配方投料（蛊按回炉 0.4 计权）重定档（配方：' + r['配方名'] + '）';
  changed++;
}
fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(RT, null, 1), 'utf8');
console.log('重定档原型 ' + changed + ' 只（共 ' + ids.length + ' 条带基数校验配方）');
const bad = [];
for (const id of ids) {
  const m = measure(RECS[id]);
  if (!m) continue;
  if (m.eff < 0.85) bad.push(id + ' ' + RECS[id]['配方名'] + ' eff=' + m.eff.toFixed(3));
}
console.log('重算后仍 <0.85 的：' + bad.length); bad.forEach(x => console.log('  ' + x));