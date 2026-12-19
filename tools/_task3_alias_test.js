/* Task #3 别名读侧归一单测：直接从 server/index.js 抽取函数，避免重复实现 */
const fs = require('fs');
const path = require('path');
const W = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(W, 'server/index.js'), 'utf8');
const alias = JSON.parse(fs.readFileSync(path.join(W, '材料别名表.json'), 'utf8'));
const E = require(path.join(W, 'engine.js'));

function extract(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) throw new Error('找不到函数 ' + name);
  let i = src.indexOf('{', m.index), depth = 0, j = i;
  for (; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) { j++; break; }
  }
  return src.slice(m.index, j);
}
const names = ['canonMatName', 'matOwnCount', 'matDeduct', 'groupAliasOf', 'groupOwnCount'];
const sandbox = { Object, Number, String, Math };
new Function('S', 'MAT_ALIAS_PAIRS', 'MAT_ALIAS_GROUPS', names.map(extract).join('\n') + '\n' +
  names.map(n => 'S.' + n + '=' + n + ';').join('') + '\n')(sandbox, alias.一对一, alias.组);
const { canonMatName, matOwnCount, matDeduct, groupAliasOf, groupOwnCount } = sandbox;

function assert(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; }
assert(canonMatName('酸味美酒') === '杨梅酒', 'HL001 旧名→正名');
assert(canonMatName('七味香粉') === '七种香料', 'HL002 旧名→正名');
assert(canonMatName('任意九颗兽王眼') === '百兽王的眼珠', 'HL003 泛称→组正名');
const p = { inventory: { 酸味美酒: 2, 杨梅酒: 3 } };
assert(matOwnCount(p, '杨梅酒') === 5, '老存档新旧键合计持有数');
assert(matDeduct(p, '杨梅酒', 4) === 0, '扣料优先正名再旧名');
assert(!p.inventory['杨梅酒'] && p.inventory['酸味美酒'] === 1, '扣料后旧键保留余量');

function matsOf(inv) {
  const mats = Object.assign({}, inv);
  for (const [oldName, newName] of Object.entries(alias.一对一)) {
    if (!mats[oldName] && mats[newName]) mats[oldName] = mats[newName];
    if (!mats[newName] && mats[oldName]) mats[newName] = mats[oldName];
  }
  for (const g of alias.组) {
    const totalOwn = groupOwnCount({ inventory: inv }, g);
    for (const label of g.泛称) mats[label] = totalOwn;
  }
  return mats;
}
const base = { stones: 1000, zhenyuan: 1000, zhuan: 5, refineBonus: 0 };
const h1 = E.refineCheck(Object.assign({ gu: { 酒虫: 2 }, mats: matsOf({ 酸味美酒: 1, 甜味美酒: 1, 苦味美酒: 1, 辣味美酒: 1 }) }, base), 'HL001');
assert(h1.ok, 'HL001 老键库存可合炼：' + h1.reason);
const h2 = E.refineCheck(Object.assign({ gu: { 四味酒虫: 2 }, mats: matsOf({ 七味香粉: 1 }) }, base), 'HL002');
assert(h2.ok, 'HL002 旧名库存归一后可合炼：' + h2.reason);
const h3 = E.refineCheck(Object.assign({ gu: { 七香酒虫: 2 }, mats: matsOf({ '百兽王的眼珠': 9 }) }, base), 'HL003');
assert(h3.ok, 'HL003 泛称认账 9 只：' + h3.reason);
const g = alias.组[0];
assert(groupOwnCount({ inventory: { '百兽王的眼珠': 9 } }, g) >= g.份数, 'HL003 组份数 9 达标');
assert(groupOwnCount({ inventory: { '百兽王的眼珠': 8 } }, g) < g.份数, 'HL003 组份数 8 不达标');
assert(!!groupAliasOf('任意九颗兽王眼'), '泛称可反查组');
/* _matRows 全局入口：寨内 1~3 与城内 1~5 都不得出现仙材 / 墓碑 / 别名旧名 */
const grade = JSON.parse(fs.readFileSync(path.join(W, '材料总表.json'), 'utf8')).材料;
const fnSrc = extract('_matRows');
const rowsFn = new Function('MAT_GRADE', fnSrc + '\nreturn _matRows;')(grade);
for (const [max, min, label] of [[3, 1, '寨内'], [5, 1, '城内']]) {
  const rows = rowsFn(max, min);
  const bad = rows.filter(r => {
    const m = grade[r.名称];
    return m && (m.仙材 || m.已剔除 || m.不参与图鉴);
  });
  assert(!bad.length, `${label}铺 ${rows.length} 条，无仙材/墓碑/别名`);
}
console.log('别名单测结束');
