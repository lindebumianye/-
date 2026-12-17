// 机制计入强度：算每条蛊的「非伤害强度」折价，与预算对比，出报告（不落盘）
const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');

// 预算（纯伤基准，单体）——与标准文件第二节一致
const BUD = { 1: 124, 2: 240, 3: 950, 4: 2850, 5: 9500, 6: 50000, 7: 210000, 8: 900000 };
// 群体档预算
const BUD_AOE = { 1: 100, 2: 240, 3: 950, 4: 1900, 5: 8000, 6: 40000, 7: 170000, 8: 700000 };

// 控制状态（按 0.5 次出手折价）
const CTRL = ['冻结', '定身', '睡眠', '沉默', '麻痹', '封印', '失声', '眩晕', '混乱'];
const DOT = ['中毒', '灼烧', '流血', '腐蚀'];

/** 返回该条蛊的机制折价（点伤害） */
function mechCost(g, B) {
  const fx = g.effects || [];
  let cost = 0;
  const detail = [];
  const add = (n, why) => { if (n > 0) { cost += n; detail.push(why + '=' + Math.round(n)); } };
  for (const f of fx) {
    if (f.type === 'damage') continue;
    if (f.type === 'shield') add(f.value || 0, '盾' + (f.value || 0));
    else if (f.type === 'heal') add(f.value || 0, '治' + (f.value || 0));
    else if (f.type === 'heal_pct') add((f.value || 0) * B * 3, '治%');
    else if (f.type === 'status') {
      const L = f.layers || 1;
      if (CTRL.includes(f.name)) add(0.5 * B * L, f.name + L + '层');
      else if (DOT.includes(f.name)) add(600 * L, f.name + L + '层');
      else add(0.2 * B * L, f.name + L + '层');
    } else if (f.type === 'buff') {
      const d = Math.abs(f.delta || 0), u = f.unit || '';
      const s = f.stat || '';
      if (s === '力量' || s === '伤害' || s === '全属性') add(d / 100 * 1.5 * B, s + d + '%');
      else if (s === '速度') add(d / 10 * 0.2 * B, s + d);
      else if (s === '命中' || s === '闪避') add(d / 100 * 0.6 * B, s + d + '%');
      else if (s === '减伤') add(d / 100 * 2 * B, s + d + '%');
      else if (s === '防御' || s === '护甲') add(d / 100 * 0.8 * B, s + d + '%');
      else if (s === '攻击') add(d / 100 * 1.2 * B, s + d + '%');
      else add(d / 100 * 0.5 * B, s + d + (u === '%' ? '%' : ''));
    } else if (f.type === 'pierce') add((f.value || 0) * 0.6 * B, '破防' + Math.round((f.value || 0) * 100) + '%');
    else if (f.type === 'lifesteal') add(0, '');   // 吸血按伤害比例，迭代后在主流程算
    else if (f.type === 'mark') add((f.value || 0) * 1.5 * B, '标记');
    else if (f.type === 'damage_reduce') add((f.value || 0) * 2 * B, '减伤' + Math.round((f.value || 0) * 100) + '%');
    else if (f.type === 'reflect') add((f.value || 0) * 1.2 * B, '反伤');
    else if (f.type === 'cleanse' || f.type === 'cleanse_status') add(0.3 * B, '净化');
    else if (f.type === 'consume') add(-0.15 * B, '自耗');
    else if (f.type === 'tame' || f.type === 'summon') add(0.5 * B, f.type);
  }
  // 吸血：按 (伤害部分) 折价，先按预算粗估
  for (const f of fx) if (f.type === 'lifesteal') add((f.value || 0) * 0.35 * B, '吸血' + Math.round((f.value || 0) * 100) + '%');
  return { cost, detail };
}

const rows = [];
for (const nm in gu) {
  const g = gu[nm], z = g['转数'] || 0;
  if (!z || !BUD[z]) continue;
  const fx = g.effects || [];
  const dm = fx.filter(f => f.type === 'damage');
  if (!dm.length) continue;                       // 纯机制蛊不参与
  const aoe = dm.some(f => f.target === 'enemy_all');
  const B = aoe ? BUD_AOE[z] : BUD[z];
  const dmgNow = dm.reduce((a, f) => a + (f.value || 0), 0);
  const { cost, detail } = mechCost(g, B);
  const should = Math.max(Math.round(B * 0.4), Math.round(B - cost));
  rows.push({ nm, z, aoe, B, dmgNow, cost: Math.round(cost), should, detail: detail.join(' ') });
}
rows.sort((a, b) => Math.abs(b.dmgNow - b.should) - Math.abs(a.dmgNow - a.should));
const need = rows.filter(r => Math.abs(r.dmgNow - r.should) > Math.max(10, r.B * 0.05));
console.log('带伤害的蛊 ' + rows.length + ' 条 · 需要调 ' + need.length + ' 条（偏差 >5%）\n');
console.log('前 40 条偏差最大：');
console.log('名称'.padEnd(16) + '转 群  预算   现伤    机制折价  应得    差');
for (const r of rows.slice(0, 40)) {
  console.log(String(r.nm).padEnd(16) + String(r.z).padEnd(2) + (r.aoe ? '群 ' : '   ') +
    String(r.B).padStart(6) + String(r.dmgNow).padStart(8) + String(r.cost).padStart(9) +
    String(r.should).padStart(8) + String(r.dmgNow - r.should).padStart(9));
}
// 统计：多少条是「机制折价 > 预算一半」
const heavy = rows.filter(r => r.cost > r.B * 0.5);
console.log('\n机制折价超过预算一半的 ' + heavy.length + ' 条：' + heavy.slice(0, 20).map(r => r.nm).join('、'));
// 按流派汇总需调条数
const byS = {};
for (const r of need) { const p = gu[r.nm]['流派'] || '?'; byS[p] = (byS[p] || 0) + 1; }
console.log('\n按流派：' + Object.entries(byS).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join('  '));