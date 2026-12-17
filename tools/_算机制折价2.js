// 机制计入强度 v2：DOT 按目标血 2% 折价、护盾/治疗按面值、控制按 0.3B —— 出报告
const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');

const BUD = { 1: 124, 2: 240, 3: 950, 4: 2850, 5: 9500, 6: 26000, 7: 72000, 8: 200000 };
const BUD_AOE = { 1: 100, 2: 240, 3: 950, 4: 1900, 5: 8000, 6: 22000, 7: 61000, 8: 170000 };
const CTRL = ['定身', '睡眠', '沉默', '麻痹', '冻结', '封印', '失声'];
const DOT = ['灼烧', '中毒', '冻伤', '流血', '腐蚀'];
const FLOOR = 0.5;   // 伤害下限：不低于预算的一半

function mechRatio(g, B) {
  const fx = g.effects || [];
  let r = 0; const det = [];
  const add = (v, w) => { if (Math.abs(v) > 1e-6) { r += v; det.push(w + '+' + v.toFixed(3)); } };
  for (const f of fx) {
    if (f.type === 'damage') continue;
    switch (f.type) {
      case 'shield': add((f.value || 0) / B, '盾'); break;
      case 'heal': add((f.value || 0) / B, '治'); break;
      case 'heal_pct': add((f.value || 0) * 3, '治%'); break;
      case 'status': {
        const L = f.layers || 1;
        if (CTRL.includes(f.name)) add(0.30 * L, f.name);
        else if (DOT.includes(f.name)) add(0.02 * L, f.name);
        else add(0.10 * L, f.name);
        break;
      }
      case 'buff': {
        const d = Math.abs(f.delta || 0), s = f.stat || '';
        if (s === '力量' || s === '伤害' || s === '全属性' || s === '所有蛊虫造成的伤害') add(d / 100 * 1.2, s);
        else if (s === '速度' || s === '出手速度') add(d / 10 * 0.10, s);
        else if (s === '命中' || s === '判定成功率' || s === '闪避') add(d / 100 * 0.35, s);
        else if (s === '减伤' || s === '护甲') add(d / 100 * 1.0, s);
        else if (s === '防御') add(d / 100 * 0.5, s);
        else if (s === '攻击') add(d / 100 * 0.7, s);
        else if (s === '生命上限' || s === '气血上限') add(d / 100 * 0.8, s);
        else if (s === '真元上限') add(d / 100 * 0.1, s);
        else add(d / 100 * 0.3, s);
        break;
      }
      case 'pierce': add((f.value || 0) * 0.5, '破防'); break;
      case 'lifesteal': add((f.value || 0) * 0.45, '吸血'); break;
      case 'mark': add((f.value || 0) * 0.9, '标记'); break;
      case 'damage_reduce': add((f.value || 0) * 1.0, '减伤'); break;
      case 'reflect': add((f.value || 0) * 0.8, '反伤'); break;
      case 'cleanse': case 'cleanse_status': add(0.15, '净化'); break;
      case 'consume': add(-0.10, '自耗'); break;
      case 'tame': case 'summon': add(0.40, f.type); break;
      default: break;
    }
  }
  return { r, det };
}

const rows = [];
for (const nm in gu) {
  const g = gu[nm], z = g['转数'] || 0;
  if (!z || !BUD[z]) continue;
  const dm = (g.effects || []).filter(f => f.type === 'damage');
  if (!dm.length) continue;
  const aoe = dm.some(f => f.target === 'enemy_all');
  const B = aoe ? BUD_AOE[z] : BUD[z];
  const now = dm.reduce((a, f) => a + (f.value || 0), 0);
  const { r, det } = mechRatio(g, B);
  const should = Math.round(B * Math.max(FLOOR, 1 - r));
  rows.push({ nm, z, aoe, B, now, r, should, det: det.join(' ') });
}
rows.sort((a, b) => Math.abs((b.now - b.should) / b.B) - Math.abs((a.now - a.should) / a.B));
const need = rows.filter(x => Math.abs(x.now - x.should) > Math.max(8, x.B * 0.04));
console.log('带伤害 ' + rows.length + ' 条 · 需调 ' + need.length + ' 条（偏差 >4%）\n');
console.log('名称'.padEnd(16) + '转 群   预算     现伤     折价比  应得     差');
for (const x of rows.slice(0, 32)) {
  console.log(String(x.nm).padEnd(16) + String(x.z).padEnd(2) + (x.aoe ? '群' : '  ').padEnd(3) +
    String(x.B).padStart(7) + String(x.now).padStart(9) + x.r.toFixed(2).padStart(8) +
    String(x.should).padStart(8) + String(x.now - x.should).padStart(8));
}
const hi = rows.filter(x => x.r > 0.5);
console.log('\n机制折价 >50% 预算的 ' + hi.length + ' 条：' + hi.map(x => x.nm + '(' + x.r.toFixed(2) + ')').join('、'));
console.log('\n折价分布：0=' + rows.filter(x => x.r <= 0.01).length +
  '  0~0.15=' + rows.filter(x => x.r > 0.01 && x.r <= 0.15).length +
  '  0.15~0.3=' + rows.filter(x => x.r > 0.15 && x.r <= 0.3).length +
  '  0.3~0.5=' + rows.filter(x => x.r > 0.3 && x.r <= 0.5).length +
  '  >0.5=' + rows.filter(x => x.r > 0.5).length);