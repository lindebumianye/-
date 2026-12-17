// v0.5.44：按「元素 × 转数」缺口补同源档位材料（只补缺口）
// 关键口径：
//  · 补档料只带一个主元素 + 少量通用，避免副元素把「无关元素污染度」顶过 0.30 闸门
//  · 底料优先级：同元素、升档后数值最贴近该档目标蛊；跳过「XX类材料」这种泛称条目
//  · 每档需求蛊≥3 只补 2 条（能凑不同组合），否则补 1 条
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

// 1) 需求
const demand = {};
CX.forEach(g => {
  const T = Number(g.转数) || 1; if (T > 5) return;
  const P = PROTOS[String(g.名称).trim()]; if (!P || P['可产出'] === false) return;
  (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用').forEach(e => {
    demand[e] = demand[e] || {}; (demand[e][T] = demand[e][T] || []).push(P);
  });
});

// 2) 现状
const inv = {};
Object.values(M).forEach(m => {
  if (m.可作材料 === false) return;
  const t = Number(m.转数) || 1;
  Object.keys(m.E || {}).forEach(e => { if ((m.E[e] || 0) >= 3 && e !== '通用') { inv[e] = inv[e] || {}; (inv[e][t] = inv[e][t] || []).push(m.名称); } });
});

const avg = (arr, f) => arr.reduce((s, x) => s + (Number(x[f]) || 0), 0) / (arr.length || 1);
const added = [];
Object.keys(demand).forEach(e => {
  for (let t = 2; t <= 5; t++) {
    const gu = demand[e][t] || []; if (!gu.length) continue;
    const have = (inv[e] && inv[e][t]) || [];
    const want = gu.length >= 3 ? 2 : 1;
    let lack = want - have.length; if (lack <= 0) continue;
    const tF = avg(gu, 'F'), tM = avg(gu, 'M'), tR = avg(gu, 'R'), tS = avg(gu, 'S');
    const cands = Object.values(M).filter(m => {
      if (m.可作材料 === false) return false;
      if (/类材料$|材料$/.test(m.名称)) return false;
      if (m.仙材) return false;
      if (Number((m.E || {})[e] || 0) < 3) return false;
      const nm = rootName(m.名称) + SUF(t);
      return !M[nm];
    });
    if (!cands.length) { console.log('· ' + e + '@' + t + ' 无底料'); continue; }
    const statOf = m => ({
      F: Math.max(1, Math.min(5, Math.round(Number(m.F) || 2) + (t - 1))),
      M: Math.max(1, Math.min(5, Math.round(Number(m.M) || 2) + (t - 1))),
      R: Math.max(0, Math.min(5, Math.round(Number(m.R) || 1) + (t - 1))),
      S: Math.max(0, Math.min(3, Math.round(Number(m.S) || 0) + Math.floor((t - 1) / 2)))
    });
    const dist = m => { const s = statOf(m); return Math.abs(s.F - tF) / 5 * 2 + Math.abs(s.M - tM) / 5 + Math.abs(s.R - tR) / 5 * 0.5 + Math.abs(s.S - tS) / 5; };
    cands.sort((a, b) => dist(a) - dist(b) || (Number(a.转数) || 1) - (Number(b.转数) || 1));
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
        转数依据: '按需补档：' + e + '道在' + CN[t] + '转缺料（' + gu.length + '只蛊要），' + rootName(base.名称) + ' 升' + CN[t] + '转',
        档位: [t], 同源基础: rootName(base.名称),
        商铺: { 买价: price, 卖价: Math.round(price / 2), 常驻: true, 来源: 'v0.5.44 按需补档' },
        旧来源文案: '', 主元素值: Math.round((E[e] / (E[e] + 1)) * 100) / 100, 补档来源: 'v0.5.44 缺口驱动'
      };
      inv[e] = inv[e] || {}; (inv[e][t] = inv[e][t] || []).push(nm);
      added.push({ 新名: nm, 元素: e, 转: t, 底料: base.名称, 需求蛊: gu.length });
    }
  }
});

// 3) 统计刷新
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; byS[m.来源状态] = (byS[m.来源状态] || 0) + 1; });
doc.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
fs.writeFileSync(path.join(ROOT, '材料总表.json'), JSON.stringify(doc, null, 2), 'utf8');
console.log('新增补档 ' + added.length + ' 条，总数 ' + Object.keys(M).length + '，转分布 ' + JSON.stringify(byT));
const byE = {}; added.forEach(a => byE[a.元素] = (byE[a.元素] || 0) + 1);
console.log('按元素：' + JSON.stringify(byE));
added.forEach(a => console.log('  + ' + a.新名 + '（' + a.元素 + '·' + a.转 + '转）← ' + a.底料));