/* 第 17 批勘察：还剩哪些蛊走兜底 orb，它们的名字与流派长什么样。
 * 用法：node tools\_fx10_orb2.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const i0 = H.indexOf('// ===== 第 16 批：战斗特效层');
const i1 = H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const code = H.slice(i0, i1);

const E = require(path.join(ROOT, 'engine.js'));
global.window = global;
window.E = E;
const nodes = [];
function mkNode(tag) {
  const n = {
    tagName: tag, id: '', className: '', innerHTML: '', parentNode: null, firstChild: null, _kids: [],
    childNodes: [],
    style: { props: {}, setProperty(k, v) { this.props[k] = String(v); }, left: '', top: '' },
    appendChild(c) { nodes.push(c); c.parentNode = this; this._kids.push(c); this.childNodes.push(c); if (!this.firstChild) this.firstChild = c; return c; },
    removeChild(c) {
      const i = nodes.indexOf(c); if (i >= 0) nodes.splice(i, 1);
      const j = this._kids.indexOf(c); if (j >= 0) this._kids.splice(j, 1);
      const k = this.childNodes.indexOf(c); if (k >= 0) this.childNodes.splice(k, 1);
      this.firstChild = this._kids[0] || null; c.parentNode = null; return c;
    },
    addEventListener() {}, getAttribute() { return null; }, setAttribute() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 60 }; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    focus() {},
  };
  return n;
}
global.document = {
  readyState: 'complete',
  documentElement: { setAttribute() {}, style: { setProperty() {} }, appendChild(c) { return c; } },
  body: mkNode('body'),
  head: mkNode('head'),
  createElement: mkNode,
  getElementById() { return null; },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  addEventListener() {},
};
try { localStorage; } catch (e) {
  global.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
}
global.requestAnimationFrame = function () { return 0; };
global.cancelAnimationFrame = function () {};
global.setInterval = function () { return 0; };
global.setTimeout = function () { return 0; };

try { new Function(code)(); } catch (e) { console.log('加载失败：', e.message); process.exit(1); }
const FX = window.QM_FX;
if (!FX) { console.log('QM_FX 不存在'); process.exit(1); }

const gu = E.GU_BATTLE.gu;
const all = Object.keys(gu);
const orb = all.filter(n => FX.shapeOf(n) === 'orb');

console.log('总 ' + all.length + ' 只，兜底 orb ' + orb.length + ' 只\n');

/* 末字 / 首字 / 中字频次 */
const last = {}, first = {}, mid = {};
orb.forEach(n => {
  const s = n.replace(/蛊$/, '');
  if (!s) return;
  last[s.slice(-1)] = (last[s.slice(-1)] || 0) + 1;
  first[s[0]] = (first[s[0]] || 0) + 1;
  for (let i = 1; i < s.length - 1; i++) mid[s[i]] = (mid[s[i]] || 0) + 1;
});
const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k)
  .map(([c, v]) => c + v).join(' ');

console.log('【末字 Top40】' + top(last, 40));
console.log('【首字 Top30】' + top(first, 30));
console.log('【中字 Top30】' + top(mid, 30));

/* 按流派分组，看哪些道还剩最多 orb */
const bySchool = {};
orb.forEach(n => {
  const s = (gu[n] && gu[n]['流派']) || '无';
  (bySchool[s] = bySchool[s] || []).push(n);
});
console.log('\n【按流派】');
Object.entries(bySchool).sort((a, b) => b[1].length - a[1].length).forEach(([s, arr]) => {
  console.log('  ' + s + '(' + arr.length + ')  ' + arr.slice(0, 10).join(' ') + (arr.length > 10 ? ' …' : ''));
});

console.log('\n【全量 orb 名字】');
console.log(orb.join(' '));

/* 主效果分布：形状该按"打出去的"还是"套身上的"来分 */
const byType = {};
orb.forEach(n => {
  const ty = FX.mainType(n) || '?';
  (byType[ty] = byType[ty] || []).push(n);
});
console.log('\n【按主效果】');
Object.entries(byType).sort((a, b) => b[1].length - a[1].length)
  .forEach(([k, v]) => console.log('  ' + k + '(' + v.length + ')'));
process.exit(0);