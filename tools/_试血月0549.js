// 血月蛊：补齐「月 + 血」双元素，并试算六维
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型;
const pool = Object.assign({}, M, P);
const tp = P['血月凝蛊'];
console.log('目标 血月凝蛊', JSON.stringify({ T: tp.T, E: tp.E, F: tp.F, M: tp.M, R: tp.R, S: tp.S, 必需: tp['必需元素'] }));
const base = [{ 名称: '月芒蛊', 数量: 1 }, { 名称: '血气蛊', 数量: 1 }, { 名称: '血瑰', 数量: 1 }];
const cands = ['月华结晶', '月兰精液', '月兰花粉', '月兰花瓣', '月魄砂', '月华结晶'];
const uniq = [...new Set(cands)];
const all = uniq.concat(Object.keys(M).filter(n => /月/.test(n) && (M[n].E['月'] || 0) > 0));
const seen = new Set();
all.forEach(n => {
  if (seen.has(n) || !M[n]) return; seen.add(n);
  const items = base.concat([{ 名称: n, 数量: 1 }]);
  const V = A.calcPoolVector(items, pool, {});
  if (!V) return;
  const gate = A.elementGate(V, tp, {});
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  const eff = A.effectiveMatch(raw, gate, {});
  console.log(n + '（T' + M[n].T + ' 月' + (M[n].E['月'] || 0) + '）闸门=' + gate['通过'] + ' 缺=' + JSON.stringify(gate['缺失元素']) + ' 主=' + V['主元素'] + ' eff=' + eff.toFixed(3));
});