// v0.5.45：按「元素 × 转数」缺口补档，覆盖 1~5 转（含低转补底档）
// 起因：v0.5.44 只从 2 转往上补，1 转缺 风/炼/智/信 的底档料；而且覆盖统计没做元素归一（力道≠力），漏判。
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const doc = rd('材料总表.json');
const M = doc.材料;
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const PROTOS = CRAFT.原型;
const normE = e => String(e == null ? '' : e).replace(/道$/, '');
const CN = ['', '一', '二', '三', '四', '五'];
const SUF = t => '（' + CN[t] + '转）';
const rootName = n => String(n).replace(/（[一二三四五]转）$/, '');
const TIER_PRICE = { 1: 12, 2: 45, 3: 180, 4: 700, 5: 2600 };
const RANK_MUL = { '凡': 1, '精': 1.6, '珍': 2.6 };
const priceOf = (t, r) => Math.round((TIER_PRICE[Math.min(5, Math.max(1, Number(t) || 1))] || 12) * (RANK_MUL[r] || 1));

// 1) 需求（只算可产出原型）
const demand = {};
CX.forEach(g => {
  const T = Number(g.转数) || 1; if (T > 5) return;
  const P = PROTOS[String(g.名称).trim()]; if (!P || P['可产出'] === false) return;
  (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用').forEach(e => {
    demand[e] = demand[e] || {}; (demand[e][T] = demand[e][T] || []).push(P);
  });
});

// 2) 现状（元素归一，别把「力道」当成新元素）
const inv = {};
Object.values(M).forEach(m => {
  if (m.可作材料 === false) return;
  const t = Number(m.转数) || 1;
  Object.keys(m.E || {}).forEach(k => {
    const e = normE(k);
    if (Number(m.E[k] || 0) >= 3 && e !== '通用') { inv[e] = inv[e] || {}; (inv[e][t] = inv[e][t] || []).push(m.名称); }
  });
});

const avg = (arr, f) => arr.reduce((s, x) => s + (Number(x[f]) || 0), 0) / (arr.length || 1);
const added = [];
for (const e of Object.keys(demand)) {
  for (let t = 1; t <= 5; t++) {
    const gu = demand[e][t] || []; if (!gu.length) continue;
    const have = (inv[e] && inv[e][t]) || [];
    const want = gu.length >= 3 ? 2 : 1;
    const lack = want - have.length; if (lack <= 0) continue;
    const tF = avg(gu, 'F'), tM = avg(gu, 'M'), tR = avg(gu, 'R'), tS = avg(gu, 'S');
    const cands = Object.values(M).filter(m => {
      if (m.可作材料 === false || m.仙材) return false;
      if (/类材料$|材料$|蛊材$/.test(m.名称)) return false;
      let v = 0; Object.keys(m.E || {}).forEach(k => { if (normE(k) === e) v += Number(m.E[k] || 0); });
      if (v < 3) return false;
      return !M[rootName(m.名称) + SUF(t)];
    });
    if (!cands.length) { console.log('· ' + e + '@' + t + ' 无底料可升'); continue; }
    const statOf = m => ({
      F: Math.max(1, Math.min(5, Math.round(Number(m.F) || 2) + (t - (Number(m.转数) || 1)))),
      M: Math.max(1, Math.min(5, Math.round(Number(m.M) || 2) + (t - (Number(m.转数) || 1)))),
      R: Math.max(0, Math.min(5, Math.round(Number(m.R) || 1) + (t - (Number(m.转数) || 1)))),
      S: Math.max(0, Math.min(3, Math.round(Number(m.S) || 0)))
    });
    const dist = m => { const s = statOf(m); return Math.abs(s.F - tF) / 5 * 2 + Math.abs(s.M - tM) / 5 + Math.abs(s.R - tR) / 5 * 0.5 + Math.abs(s.S - tS) / 5; };
    cands.sort((a, b) => dist(a) - dist(b) || Math.abs((Number(a.转数) || 1) - t) - Math.abs((Number(b.转数) || 1) - t));
    for (let i = 0; i < lack && i < cands.length; i++) {
      const base = cands[i];
      const nm = rootName(base.名称) + SUF(t);
      if (M[nm]) continue;
      const E = {}; E[e] = 3 + 2 * t; E['通用'] = 1;
      const s = statOf(base);
      const price = priceOf(t, base.品相 || '凡');
      M[nm] = {
        名称: nm, 转数: t, 品相: base.品相 || '凡', 分类: base.分类 || '其他', 主元素: e,
        E, F: s.F, M: s.M, R: s.R, S: s.S, T: t,
        可作材料: true, 仙材: false, 来源: [], 来源状态: '商铺在售',
        转数依据: '按需补档：' + e + '道在' + CN[t] + '转缺料（' + gu.length + '只蛊要），' + rootName(base.名称) + ' 的' + CN[t] + '转档',
        档位: [t], 同源基础: rootName(base.名称),
        商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.45 按需补档' },
        旧来源文案: '', 主元素值: Math.round((E[e] / (E[e] + 1)) * 100) / 100, 补档来源: 'v0.5.45 缺口驱动'
      };
      inv[e] = inv[e] || {}; (inv[e][t] = inv[e][t] || []).push(nm);
      added.push({ 新名: nm, 元素: e, 转: t, 底料: base.名称, 需求蛊: gu.length });
    }
  }
}

const byT = {}, byR = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; });
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: doc.统计 && doc.统计.来源状态, 证据冲突数: 0 };
doc.版本 = 'v0.5.45';
fs.writeFileSync(path.join(ROOT, '材料总表.json'), JSON.stringify(doc, null, 2), 'utf8');
console.log('新增补档 ' + added.length + ' 条，总数 ' + Object.keys(M).length + '，转分布 ' + JSON.stringify(byT));
added.forEach(a => console.log('  + ' + a.新名 + '（' + a.元素 + '·' + a.转 + '转）← ' + a.底料 + '，需求 ' + a.需求蛊 + ' 只'));