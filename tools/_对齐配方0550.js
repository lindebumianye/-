// v0.5.50 阶段B（终版）：T≤5 固定配方补「元素调料」+ 目标蛊六维按投料定档
// 与 0549 的差别：保留目标主元素（保流派），只在必要时改成复合元素；禁止拿兽王眼/首领专属料当调料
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

// 手工裁定（自动补料补不出来的）
const MANUAL = {
  HL018: { 主元素: '魂', 必需: ['魂道', '火道'], 补料: ['焰心核（二转）'] },
  HL098: { 补料: ['风画绢','画魂笔'] },
  HL099: { 补料: ['星轨砂（二转）'] },
  HL129: { 补料: ['兽王精血'] },
  HL130: { 补料: ['阵纹石（二转）', '地极天罡'] },
  HL132: { 删料: ['竹青粉'], 补料: ['风羽', '风画绢（二转）'] },
  HL035: { 主元素: '水', 必需: ['水道'] }
};

const candBy = {};
Object.keys(MT).forEach(n => {
  const m = MT[n];
  if (!m || m['可作材料'] === false) return;
  if (m['兽王眼']) return;                    // 首领专属眼不做调料
  const e = elN(m['主元素']); if (!e || e === '通用') return;
  (candBy[e] = candBy[e] || []).push({ n, T: Number(m['转数'] || 1), 品: m['品相'] || '凡', E: m.E || {}, 买: (m['商铺'] || {}).买价 || 0, 主: e });
});
const 品阶 = { 凡: 0, 精: 1, 珍: 2 };
Object.keys(candBy).forEach(e => candBy[e].sort((a, b) => (品阶[a.品] - 品阶[b.品]) || (b.E[e] || 0) - (a.E[e] || 0) || a.买 - b.买));

function itemsOf(r) {
  const out = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) out.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => { const m = String(n).match(/^(.*?)[×xX*](\d+)$/); out.push({ 名称: m ? m[1] : n, 数量: m ? parseInt(m[2], 10) : 1 }); });
  return out;
}
const qty = its => its.reduce((s, x) => s + x.数量, 0);
function evalIt(items, tp) {
  const V = A.calcPoolVector(items, pool, cfg);
  if (!V) return null;
  const gate = A.elementGate(V, tp, cfg);
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  return { V, gate, raw, eff: A.effectiveMatch(raw, gate, cfg) };
}
function alignTo(tp, V) {
  tp.F = r1(V.F); tp.M = r1(V.M); tp.R = r1(V.R); tp.S = r1(V.S);
  tp['主元素值'] = r1(V['主元素值']);
  // 必需元素 = 主元素 + 池子里真正占分量的元素（份额≥15% 且权值≥1.5），最多 3 个；
  // 这样「投料酒味重」的蛊就真的要求食道，不会因为无关元素污染把成功率压低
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

  let items = itemsOf(r);
  if (!items.length) return;
  if (items.some(i => !M[i.名称] && !P[i.名称])) { fails.push(id + ' ' + tn + ' 缺料'); return; }
  // 六转及以上的投料不进本轮（用户口径：六转以上不补）
  const highT = items.filter(i => { const m = M[i.名称] || P[i.名称]; return Number(m.T) >= 6; });
  if (highT.length) { fails.push(id + ' ' + tn + ' 含六转以上投料 ' + highT.map(x => x.名称).join('/')); return; }

  const man = MANUAL[id];
  const bak = snap(tp);
  let addedByManual = [];
  if (man) {
    if (man['删料']) items = items.filter(i => !man['删料'].includes(i.名称));
    if (man['补料']) man['补料'].forEach(n => { if (!items.some(i => i.名称 === n) && (M[n] || MT[n])) { items.push({ 名称: n, 数量: 1 }); addedByManual.push(n); } });
    if (man['主元素']) tp['主元素'] = man['主元素'];
    if (man['必需']) tp['必需元素'] = man['必需'];
    tp['元素需求数'] = (tp['必需元素'] || []).length;
  }
  if (qty(items) > 8) { back(tp, bak); fails.push(id + ' ' + tn + ' 份数超 8'); return; }

  const cur0 = evalIt(items, tp);
  if (!cur0) { back(tp, bak); fails.push(id + ' ' + tn + ' 向量不可计'); return; }
  const origElem = elN(tp['主元素']);
  let best = null;
  const tryIt = its => {
    if (qty(its) > 8) return null;
    if (new Set(its.map(x => x.名称)).size !== its.length) return null;
    const before = evalIt(its, tp);
    if (!before) return null;
    alignTo(tp, before.V);
    const after = evalIt(its, tp);
    const okElem = elN(after.V['主元素']) === origElem;
    if (!okElem) back(tp, bak);
    return { its, before, after, okElem, extra: its.filter(x => !items.some(i => i.名称 === x.名称) || addedByManual.includes(x.名称)).map(x => x.名称) };
  };

  best = tryIt(items);
  if (!(best && best.okElem && best.after.eff >= 0.85) && !man) {
    const cands = (candBy[origElem] || []).filter(c => c.T <= tier && !items.some(i => i.名称 === c.n)).slice(0, 12);
    let b2 = null;
    for (const c of cands) {
      const t = tryIt(items.concat([{ 名称: c.n, 数量: 1 }]));
      if (t && t.okElem && t.after.eff >= 0.85) { b2 = t; break; }
      if (t && t.okElem && (!b2 || t.after.eff > b2.after.eff)) b2 = t;
    }
    if (!(b2 && b2.okElem && b2.after.eff >= 0.85)) {
      const c1 = cands.slice(0, 4);
      outer:
      for (let a = 0; a < c1.length; a++) for (let b = a + 1; b < c1.length; b++) {
        const t = tryIt(items.concat([{ 名称: c1[a].n, 数量: 1 }, { 名称: c1[b].n, 数量: 1 }]));
        if (t && t.okElem && t.after.eff >= 0.85) { b2 = t; break outer; }
        if (t && t.okElem && (!b2 || t.after.eff > b2.after.eff)) b2 = t;
      }
    }
    if (b2) best = b2;
  }

  if (!best || !best.okElem || best.after.eff < 0.85) {
    back(tp, bak);
    fails.push(id + ' ' + tn + '(T' + tier + ') ' + (!best ? '不可算' : !best.okElem ? '主元素压不住' : '仍 ' + best.after.eff.toFixed(3)) + ' 原' + cur0.eff.toFixed(3));
    return;
  }

  r['输入材料'] = [...new Set(best.its.filter(x => M[x.名称] || MT[x.名称]).map(x => x.名称))];
  r['输入材料原文'] = r['输入材料'].join('＋');
  const added = best.its.filter(x => !itemsOf({ 输入蛊虫解析: r['输入蛊虫解析'], 输入材料: (rd('server/自创蛊_运行时.json').配方[id]['输入材料'] || []) }).some(i => i.名称 === x.名称)).map(x => x.名称);
  const newAdded = added.filter(n => !(r['新增材料'] || []).includes(n));
  if (newAdded.length) r['新增材料'] = [...(r['新增材料'] || []), ...newAdded];
  r['成功率'] = RATE[tier];
  r['基数校验'] = { 阈值: 0.85, 加成: 0, 粗配系数: 0.6, 口径: '精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折' };
  tp['基数依据'] = 'v0.5.50 按固定配方投料定档（配方：' + (r['配方名'] || id) + '）';
  done++;
  log.push(id + ' ' + tn + '(T' + tier + ') ' + cur0.eff.toFixed(3) + '→' + best.after.eff.toFixed(3) + ' 率' + RATE[tier] + (man ? ' [手工]' : '') + (newAdded.length ? ' ＋' + newAdded.join('、') : '') + '｜' + r['输入材料'].join('＋'));
});

// 收尾复核：目标重定档后，早先算过的配方是否还 ≥0.85
const recheck = [];
Object.keys(R).forEach(id => {
  const r = R[id]; if (!r['基数校验']) return;
  const tp = P[r['输出蛊虫']]; if (!tp) return;
  const ev = evalIt(itemsOf(r), tp);
  if (!ev || ev.eff < 0.85) recheck.push(id + ' ' + r['输出蛊虫'] + ' 复核 ' + (ev ? ev.eff.toFixed(3) : 'null'));
});

console.log('对齐 ' + done + ' 条；失败 ' + fails.length + ' 条');
console.log('\n失败：'); fails.forEach(x => console.log('  ' + x));
console.log('\n收尾复核不达 0.85：'); (recheck.length ? recheck : ['无']).forEach(x => console.log('  ' + x));
console.log('\n明细：'); log.forEach(x => console.log('  ' + x));
fs.writeFileSync(W + 'tools/_对齐0550.txt', log.join('\n') + '\n失败:\n' + fails.join('\n') + '\n复核:\n' + recheck.join('\n'), 'utf8');
if (!DRY) { fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8'); console.log('\n已写回'); } else console.log('\n[dry]');

