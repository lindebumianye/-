/* 第 18 批：按「形状 + 主效果」挑实拍样本（只列 damage 的，才看得到飞行体）。
 * 用法：node tools\_fx12_pick.js flame wave serpent
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const code = H.slice(H.indexOf('// ===== 第 16 批：战斗特效层'), H.indexOf('// ===== QM_SETTINGS_JS_END ====='));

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
  body: mkNode('body'), head: mkNode('head'), createElement: mkNode,
  getElementById() { return null; }, querySelector() { return null; },
  querySelectorAll() { return []; }, addEventListener() {},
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
const gu = E.GU_BATTLE.gu;
const want = process.argv.slice(2);
(want.length ? want : ['flame', 'wave', 'serpent']).forEach(sh => {
  const hit = Object.keys(gu).filter(n => FX.shapeOf(n) === sh && FX.mainType(n) === 'damage');
  console.log('【' + sh + '】damage ' + hit.length + ' → ' + hit.slice(0, 6).join(' / '));
});
process.exit(0);