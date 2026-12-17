/* 第 16 批 第 2 批：自身增益 / 护盾 类勘察
 * 用法：node tools\_fx6_scan.js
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

const groups = { buff: [], shield: [], damage_reduce: [], status: [], heal: [], cleanse: [], summon: [] };
Object.keys(gu).forEach(n => {
  const t = FX.mainType(n);
  if (groups[t]) groups[t].push(n);
});
const topN = o => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => k + ':' + o[k]).join('  ');
Object.keys(groups).forEach(t => {
  const arr = groups[t];
  const sch = {};
  arr.forEach(n => { const s = gu[n]['流派'] || '(无)'; sch[s] = (sch[s] || 0) + 1; });
  console.log('\n[' + t + '] ' + arr.length + ' 只');
  console.log('   流派 ' + topN(sch));
  /* 每种形态挑代表（按流派） */
  const seen = {};
  const pick = [];
  arr.forEach(n => {
    const s = gu[n]['流派'] || '(无)';
    if (!seen[s]) { seen[s] = 1; pick.push(n + '(' + s + ')'); }
  });
  console.log('   代表 ' + pick.slice(0, 22).join('  '));
  /* 当前粒子族 */
  const kd = {};
  arr.forEach(n => { const k = FX.kindOf(n); kd[k] = (kd[k] || 0) + 1; });
  console.log('   粒子族 ' + topN(kd));
});
process.exit(0);