/* 第 16 批 第 1 批：五行攻击蛊勘察
 * 用法：node tools\_fx5_scan.js
 * 输出：五行攻击蛊名单、名字尾字词频、当前造型命中分布
 */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const gu = E.GU_BATTLE.gu;
const FS = ['火道', '水道', '冰道', '雷道', '风道'];

function types(g) { return (g.effects || []).map(e => e.type); }
function isAtk(g) { return types(g).indexOf('damage') >= 0; }

const bySchool = {};
FS.forEach(s => bySchool[s] = []);

Object.keys(gu).forEach(n => {
  const g = gu[n];
  const s = g['流派'];
  if (FS.indexOf(s) < 0) return;
  if (!isAtk(g)) return;
  bySchool[s].push(n);
});

let total = 0;
FS.forEach(s => { total += bySchool[s].length; });
console.log('五行攻击蛊合计 ' + total + ' 只');
FS.forEach(s => console.log('  ' + s + ' ' + bySchool[s].length + ' 只'));

/* 尾字词频（去掉末尾「蛊」） */
console.log('\n== 尾字 / 尾二字词频（各系前 18）==');
FS.forEach(s => {
  const c1 = {}, c2 = {};
  bySchool[s].forEach(n => {
    const b = n.replace(/蛊$/, '');
    const t1 = b.slice(-1), t2 = b.slice(-2);
    c1[t1] = (c1[t1] || 0) + 1;
    if (t2.length === 2) c2[t2] = (c2[t2] || 0) + 1;
  });
  const top = o => Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, 18)
    .map(k => k + o[k]).join(' ');
  console.log('  [' + s + '] 尾1: ' + top(c1));
  console.log('  [' + s + '] 尾2: ' + top(c2));
});

/* 当前造型分布 */
console.log('\n== 当前造型命中分布（五行攻击）==');
const H = require('fs').readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const i0 = H.indexOf('// ===== 第 16 批：战斗特效层');
const i1 = H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const code = H.slice(i0, i1);
const nodes = [];
function mkNode(tag) {
  const n = {
    tagName: tag, id: '', className: '', innerHTML: '', parentNode: null, firstChild: null,
    style: { props: {}, setProperty(k, v) { this.props[k] = String(v); }, left: '', top: '' },
    appendChild(c) { nodes.push(c); c.parentNode = this; if (!this.firstChild) this.firstChild = c; return c; },
    removeChild(c) { nodes.splice(nodes.indexOf(c), 1); c.parentNode = null; return c; },
    addEventListener() {}, getAttribute() { return null; }, setAttribute() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 60 }; },
  };
  return n;
}
global.window = global;
window.E = E;
global.document = {
  createElement: mkNode, getElementById() { return null; }, querySelector() { return null; },
  querySelectorAll() { return []; }, addEventListener() {}, body: mkNode('body'), documentElement: mkNode('html'),
};
new Function(code)();
const FX = window.QM_FX;
const dist = {};
let orb = 0;
FS.forEach(s => bySchool[s].forEach(n => {
  const sh = FX.shapeOf(n);
  dist[sh] = (dist[sh] || 0) + 1;
  if (sh === 'orb') orb++;
}));
console.log('  ' + Object.keys(dist).sort((a, b) => dist[b] - dist[a]).map(k => k + ':' + dist[k]).join('  '));
console.log('  仍落兜底 orb: ' + orb + ' 只');

/* orb 的名字样本 */
const orbs = [];
FS.forEach(s => bySchool[s].forEach(n => { if (FX.shapeOf(n) === 'orb') orbs.push(n); }));
console.log('\n== 兜底 orb 样本（前 60）==\n  ' + orbs.slice(0, 60).join('、'));

/* ===== 全量盘：流派分布 / 效果分布 / 造型×效果 ===== */
console.log('\n\n########## 全量 503 只 ##########');
const schCnt = {}, typeCnt = {}, shapeCnt = {}, shType = {};
let noSch = 0;
Object.keys(gu).forEach(n => {
  const g = gu[n], s = g['流派'] || '(无)';
  schCnt[s] = (schCnt[s] || 0) + 1;
  if (!g['流派']) noSch++;
  const t = FX.mainType(n);
  typeCnt[t] = (typeCnt[t] || 0) + 1;
  const sh = FX.shapeOf(n);
  shapeCnt[sh] = (shapeCnt[sh] || 0) + 1;
  const key = sh + '/' + t;
  shType[key] = (shType[key] || 0) + 1;
});
const topN = (o, k) => Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, k)
  .map(x => x + ':' + o[x]).join('  ');
console.log('\n[流派] ' + topN(schCnt, 40));
console.log('\n[主效果] ' + topN(typeCnt, 25));
console.log('\n[造型] ' + topN(shapeCnt, 30));

/* 五行（含非攻击）合计 */
let fsAll = 0;
FS.forEach(s => { fsAll += Object.keys(gu).filter(n => gu[n]['流派'] === s).length; });
console.log('\n五行（火/水/冰/雷/风）全部蛊合计 ' + fsAll + ' 只（含非攻击）');
FS.forEach(s => {
  const arr = Object.keys(gu).filter(n => gu[n]['流派'] === s);
  const t = {};
  arr.forEach(n => { const k = FX.mainType(n); t[k] = (t[k] || 0) + 1; });
  console.log('  ' + s + ' ' + arr.length + ' 只 → ' + topN(t, 8));
});
process.exit(0);
module.exports = { bySchool, gu };