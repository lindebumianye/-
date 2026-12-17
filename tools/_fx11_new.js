/* 第 17 批：5 个新造型族的落位核对 + 挑实拍样本（优先 damage 类，才看得到飞行形状）。
 * 用法：node tools\_fx11_new.js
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
const FAM = ['punch', 'plate', 'beast', 'mind', 'mud'];
const hun = {};

all.forEach(n => {
  const s = FX.shapeOf(n);
  if (FAM.indexOf(s) < 0) return;
  (hun[s] = hun[s] || []).push({ n: n, t: FX.mainType(n) || '?' });
});

console.log('总 ' + all.length + ' 只；兜底 orb ' + all.filter(n => FX.shapeOf(n) === 'orb').length + ' 只\n');
FAM.forEach(f => {
  const arr = hun[f] || [];
  const dmg = arr.filter(x => x.t === 'damage').map(x => x.n);
  console.log('【' + f + '】' + arr.length + ' 只 · damage ' + dmg.length +
    (dmg.length ? ' → 实拍样本：' + dmg.slice(0, 3).join(' / ') : ''));
  console.log('   ' + arr.slice(0, 14).map(x => x.n + '(' + x.t + ')').join(' ') + (arr.length > 14 ? ' …' : ''));
  console.log('');
});
process.exit(0);