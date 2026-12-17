/* 第 16 批 第 3/4/5 批勘察：状态类 / 特殊机制 / 兜底 orb 的名字与流派
 * 用法：node tools\_fx7_scan.js
 */
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const gu = E.GU_BATTLE.gu;
const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const i0 = H.indexOf('// ===== 第 16 批：战斗特效层');
const i1 = H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const nodes = [];
function mk(t) {
  const n = {
    tagName: t, id: '', className: '', innerHTML: '', parentNode: null, firstChild: null, _kids: [],
    style: { props: {}, setProperty(k, v) { this.props[k] = String(v); }, left: '', top: '' },
    appendChild(c) { nodes.push(c); c.parentNode = this; this._kids.push(c); if (!this.firstChild) this.firstChild = c; return c; },
    removeChild(c) { const i = nodes.indexOf(c); if (i >= 0) nodes.splice(i, 1); const j = this._kids.indexOf(c); if (j >= 0) this._kids.splice(j, 1); this.firstChild = this._kids[0] || null; c.parentNode = null; return c; },
    addEventListener() {}, getAttribute() { return null; }, setAttribute() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 60 }; },
  };
  return n;
}
global.window = global; window.E = E;
global.document = { createElement: mk, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}, body: mk('body'), documentElement: mk('html') };
new Function(H.slice(i0, i1))();
const FX = window.QM_FX;

const groups = {};
Object.keys(gu).forEach(n => {
  const t = FX.mainType(n);
  (groups[t] = groups[t] || []).push(n);
});
const topN = o => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => k + ':' + o[k]).join('  ');

['status', 'summon', 'tame', 'cleanse', 'heal', 'heal_pct', 'regen', 'zy', 'detect', 'reflect', 'mark', 'eat_burn', 'consume', 'stealth', 'lifesteal', 'pierce', 'true_hit', 'judge', 'extra_action', 'swap', 'zy_cost', 'cleanse_status', 'damage_reduce'].forEach(t => {
  const arr = groups[t] || [];
  if (!arr.length) return;
  console.log('\n[' + t + '] ' + arr.length + ' 只');
  console.log('   样本 ' + arr.slice(0, 26).join(' / '));
});

/* 全部 status 效果里出现的状态名（effects 里的文本可能是 status:xxx） */
const st = {};
Object.keys(gu).forEach(n => {
  (gu[n].effects || []).forEach(e => {
    if (e.type === 'status') { const k = String(e.status || e.name || e.value || JSON.stringify(e)); st[k] = (st[k] || 0) + 1; }
  });
});
console.log('\n[status 子类型] ' + topN(st));

/* 兜底 orb：名字里到底有什么字 */
const orb = Object.keys(gu).filter(n => FX.shapeOf(n) === 'orb');
console.log('\n[兜底 orb] ' + orb.length + ' 只');
const ch = {};
orb.forEach(n => { const s = n.replace(/蛊$/, ''); for (const c of s) ch[c] = (ch[c] || 0) + 1; });
const pairs = [];
Object.keys(ch).forEach(c => pairs.push([c, ch[c]]));
pairs.sort((a, b) => b[1] - a[1]);
console.log('   字频 ' + pairs.slice(0, 70).map(p => p[0] + p[1]).join(' '));
console.log('   样本 ' + orb.slice(0, 60).join(' / '));
const os = {};
orb.forEach(n => { const s = gu[n]['流派'] || '(无)'; os[s] = (os[s] || 0) + 1; });
console.log('   流派 ' + topN(os));
const ot = {};
orb.forEach(n => { const g = gu[n], fx = (g.effects || []); const t = fx.length ? fx[0].type : '?'; ot[t] = (ot[t] || 0) + 1; });
console.log('   主效果 ' + topN(ot));

/* 全表：名字尾字分布（造型表该补哪些字） */
const tail = {};
Object.keys(gu).forEach(n => { const s = n.replace(/蛊$/, ''); const c = s[s.length - 1]; if (c) tail[c] = (tail[c] || 0) + 1; });
const tp = [];
Object.keys(tail).forEach(c => tp.push([c, tail[c]]));
tp.sort((a, b) => b[1] - a[1]);
console.log('\n[全表末字] ' + tp.slice(0, 60).map(p => p[0] + p[1]).join(' '));
process.exit(0);