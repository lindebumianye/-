// v0.5.50 阶段B（v3）：固定配方「层级 + 元素 + 六维」三重对齐
// 1) 投料层级 V.T 必须贴近目标转数（高转蛊不能全靠低转料，否则跨转闸把产物压回低转）
// 2) 必需元素必须能被池子覆盖（覆盖率 100%），主元素保持流派不变
// 3) 最后把目标蛊的 F/M/R/S/主元素值 按投料定档，匹配 ≥0.85 才落地
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const DRY = process.argv.includes('--dry');

const rt = rd('server/自创蛊_运行时.json');
const MT = rd('材料总表.json').材料;
const M = rt.材料, P = rt.原型, R = rt.配方;
const pool = Object.assign({}, M, P);
const cfg = {};
const RATE = { 1: 0.95, 2: 0.95, 3: 0.93, 4: 0.91, 5: 0.90 };
const r1 = x => Math.round(Number(x) * 10) / 10;
const elN = e => String(e || '').replace(/道$/, '');

const CODEX = (() => { const m = {}; rd('修订图鉴数据.json').蛊虫.forEach(x => m[x.名称] = String(x.流派 || '').split(/[／\/、,，]/).map(y => y.trim().replace(/道$/, '')).filter(Boolean)); return m; })();
const MANUAL = {
  HL018: { 主元素: '魂', 补料: ['焰心核（二转）'] },
  HL098: null,
  HL099: { 补料: ['星轨砂（二转）'] },
  HL129: { 补料: ['兽王精血'] },
  HL130: { 补料: ['阵纹石（二转）', '地极天罡'] },
  HL132: { 删料: ['竹青粉'], 补料: ['风羽', '风画绢'] },
  HL035: { 主元素: '水' }
};

// 材料候选（不含兽王眼）
const matList = Object.keys(MT).map(n => {
  const m = MT[n];
  return { n, T: Number(m['转数'] || 1), 主: elN(m['主元素']), E: m.E || {}, 品: m['品相'] || '凡', 买: (m['商铺'] || {}).买价 || 0, eye: !!m['兽王眼'] };
}).filter(m => m.主 && m.主 !== '通用' && !m.eye && MT[m.n]['可作材料'] !== false);

const itemsOf = r => {
  const o = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) o.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10), 蛊: true }); });
  (r['输入材料'] || []).forEach(n => { const m = String(n).match(/^(.*?)[×xX*](\d+)$/); o.push({ 名称: m ? m[1] : n, 数量: m ? parseInt(m[2], 10) : 1 }); });
  return o;
};
const qty = its => its.reduce((s, x) => s + x.数量, 0);
const eV = (its, tp) => {
  const V = A.calcPoolVector(its, pool, cfg);
  if (!V) return null;
  const gate = A.elementGate(V, tp, cfg);
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  return { V, gate, raw, eff: A.effectiveMatch(raw, gate, cfg) };
};
function alignTo(tp, V) {
  tp.F = r1(V.F); tp.M = r1(V.M); tp.R = r1(V.R); tp.S = r1(V.S);
  tp['主元素值'] = r1(V['主元素值']);
  const E = V.E || {}, tot = Object.values(E).reduce((a, b) => a + b, 0) || 1;
  const major = Object.entries(E).filter(([e, v]) => elN(e) !== '通用' && v >= 1.5 && v / tot >= 0.15)
    .sort((a, b) => b[1] - a[1]).map(x => elN(x[0]));
  const need = [elN(tp['主元素'])].concat(major.filter(e => e !== elN(tp['主元素']))).slice(0, 3);
  tp['必需元素'] = [...new Set(need)].filter(Boolean).map(e => e + '道');
  tp['元素需求数'] = tp['必需元素'].length;
}
const snap = tp => JSON.parse(JSON.stringify({ F: tp.F, M: tp.M, R: tp.R, S: tp.S, 值: tp['主元素值'], 需: tp['必需元素'], 数: tp['元素需求数'], 主: tp['主元素'] }));
const back = (tp, s) => { tp.F = s.F; tp.M = s.M; tp.R = s.R; tp.S = s.S; tp['主元素值'] = s.值; tp['必需元素'] = s.需; tp['元素需求数'] = s.数; tp['主元素'] = s.主; };

const log = [], fails = [];
let done = 0;
const order = Object.keys(R).sort((a, b) => (Number(R[a]['输出转数']) || 1) - (Number(R[b]['输出转数']) || 1));

order.forEach(id => {
  const r = R[id], tn = r['输出蛊虫'], tp = P[tn];
  const tier = Math.max(1, Math.min(5, Number(r['输出转数']) || 1));
  if (!tp || tier > 5) return;
  if (/舍利|仙蛊|伪蛊/.test(tn) || tp['可产出'] === false) return;
  if ((r['输入蛊虫解析'] || []).some(x => x['泛称'])) return;
  if ((r['输入类别'] || []).length) return;
  if (!MANUAL.hasOwnProperty(id)) { /* 自动 */ }

  let items = itemsOf(r);
  if (!items.length) return;
  if (items.some(i => !M[i.名称] && !P[i.名称])) { fails.push(id + ' ' + tn + ' 缺料'); return; }
  const highT = items.filter(i => Number((M[i.名称] || P[i.名称]).T) >= 6);
  if (highT.length) { fails.push(id + ' ' + tn + ' 含六转以上投料'); return; }

  const bak = snap(tp);
  const man = MANUAL[id];
  const added = [];
  if (man) {
    if (man['删料']) items = items.filter(i => !man['删料'].includes(i.名称));
    (man['补料'] || []).forEach(n => { if (!items.some(i => i.名称 === n) && MT[n]) { items.push({ 名称: n, 数量: 1 }); added.push(n); } });
    if (man['主元素']) tp['主元素'] = man['主元素'];
  }
  const targetT = tier, wantElem = elN(tp['主元素']);

  // —— 层级抬升：把低转料换成同元素的高转料，必要时加一份 ——
  for (let iter = 0; iter < 8; iter++) {
    const v = eV(items, tp);
    if (!v) break;
    if (v.V.T >= targetT - 0.35) break;
    // 先换：找最低转的非蛊料，换同元素、转数更接近目标的
    const lows = items.filter(x => !x.蛊 && M[x.名称]).sort((a, b) => Number(M[a.名称].T) - Number(M[b.名称].T));
    let replaced = false;
    for (const lo of lows) {
      const el = elN(M[lo.名称]['主元素']);
      const curT = Number(M[lo.名称].T);
      const cand = matList.filter(m => m.主 === el && m.T > curT && m.T <= targetT && !items.some(i => i.名称 === m.n))
        .sort((a, b) => Math.abs(b.T - targetT) - Math.abs(a.T - targetT) || a.买 - b.买)[0];
      if (cand) { lo.名称 = cand.n; replaced = true; break; }
    }
    if (!replaced) {
      if (qty(items) >= 8) break;
      const cand = matList.filter(m => m.主 === wantElem && m.T <= targetT && !items.some(i => i.名称 === m.n))
        .sort((a, b) => Math.abs(b.T - targetT) - Math.abs(a.T - targetT) || a.买 - b.买)[0];
      if (!cand) break;
      items.push({ 名称: cand.n, 数量: 1 }); added.push(cand.n);
    }
  }

  let best = null;
  const attempt = its => {
    if (qty(its) > 8) return null;
    if (new Set(its.map(x => x.名称)).size !== its.length) return null;
    const pre = eV(its, tp); if (!pre) return null;
    alignTo(tp, pre.V);
    const post = eV(its, tp);
    const dom = elN(post.V['主元素']); const okElem = dom === wantElem || (CODEX[tn] || []).includes(dom);
    const okT = Math.abs(Number(post.V.T) - targetT) <= 1.2;
    if (!(okElem && okT)) { back(tp, bak); return { its, pre, post, okElem, okT }; }
    if (post.eff < 0.85) back(tp, bak);
    return { its, pre, post, okElem, okT };
  };

  best = attempt(items);

  // 元素补料（自动）：目标元素占比不够时补同元素料
  if (!(best && best.okElem && best.okT && best.post.eff >= 0.85) && !man) {
    const cands = matList.filter(m => m.主 === wantElem && m.T <= targetT && !items.some(i => i.名称 === m.n))
      .sort((a, b) => Math.abs(b.T - targetT) - Math.abs(a.T - targetT) || a.买 - b.买).slice(0, 10);
    let b2 = null;
    for (const c of cands.concat(cands.slice(0, 4))) {
      const t = attempt(items.concat([{ 名称: c.n, 数量: 1 }]));
      if (t && t.okElem && t.okT && t.post.eff >= 0.85) { b2 = t; break; }
      if (t && t.okElem && t.okT && (!b2 || t.post.eff > b2.post.eff)) b2 = t;
    }
    if (b2) best = b2;
  }

  const ok = best && best.okElem && best.okT && best.post.eff >= 0.85;
  if (!ok) {
    back(tp, bak);
    fails.push(id + ' ' + tn + '(T' + tier + ') ' + (!best ? '不可算' : !best.okElem ? '主元素压不住' : !best.okT ? '层级 ' + best.post.V.T.toFixed(2) + ' 偏离' : '匹配 ' + best.post.eff.toFixed(3)));
    return;
  }

  // 落地
  const beforeNames = (rd('server/自创蛊_运行时.json').配方[id]['输入材料'] || []);
  r['输入材料'] = [...new Set(best.its.filter(x => !x.蛊 && (M[x.名称] || MT[x.名称])).map(x => x.名称))];
  r['输入材料原文'] = r['输入材料'].join('＋');
  const newOnes = r['输入材料'].map(x => x.replace(/×\d+$/, '')).filter(n => !beforeNames.map(y => y.replace(/×\d+$/, '')).includes(n));
  if (newOnes.length) r['新增材料'] = [...new Set([...(r['新增材料'] || []), ...newOnes])];
  r['成功率'] = RATE[tier];
  r['基数校验'] = { 阈值: 0.85, 加成: 0, 粗配系数: 0.6, 口径: '精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折' };
  tp['基数依据'] = 'v0.5.50 按固定配方投料定档（配方：' + (r['配方名'] || id) + '）';
  done++;
  log.push(id + ' ' + tn + '(T' + tier + ') V.T=' + best.post.V.T.toFixed(2) + ' 匹配' + best.post.eff.toFixed(3) + ' 率' + RATE[tier] + (newOnes.length ? ' ＋' + newOnes.join('、') : '') + '｜' + r['输入材料'].join('＋'));
});

const recheck = [];
Object.keys(R).forEach(id => {
  const r = R[id]; if (!r['基数校验']) return;
  const tp = P[r['输出蛊虫']]; if (!tp) return;
  const v = eV(itemsOf(r), tp);
  if (!v || v.eff < 0.85) recheck.push(id + ' ' + r['输出蛊虫'] + ' 复核 ' + (v ? v.eff.toFixed(3) : 'null'));
});

console.log('对齐 ' + done + ' 条；未处理 ' + fails.length + ' 条');
console.log('\n未处理：'); fails.forEach(x => console.log('  ' + x));
console.log('\n复核不达 0.85：' + (recheck.length ? '' : '无')); recheck.forEach(x => console.log('  ' + x));
const effs = log.map(x => Number((x.match(/匹配([\d.]+)/) || [])[1]));
console.log('\n匹配度 min ' + Math.min(...effs) + ' / 中位 ' + effs.sort((a, b) => a - b)[Math.floor(effs.length / 2)] + ' / max ' + Math.max(...effs));
fs.writeFileSync(W + 'tools/_对齐0550.txt', log.join('\n') + '\n未处理:\n' + fails.join('\n'), 'utf8');
if (!DRY) { fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8'); console.log('已写回'); } else console.log('[dry]');

