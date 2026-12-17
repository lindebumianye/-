const fs = require('fs');
const vm = require('vm');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('D03_2V');
console.log('首次出现行 ' + s.slice(0, i).split('\n').length);
console.log(s.slice(Math.max(0, i - 300), i + 600));
// 运行时读
const sb = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(s, sb, { filename: 'engine.js' });
const E = sb.ENGINE;
const keys = Object.keys(E.GU_BATTLE.gu);
console.log('\n运行时 GU_BATTLE.gu 共 ' + keys.length + ' 条');
// loadGu 的条数
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const raw = loadGu('E:/安卓工程/engine.js');
console.log('loadGu 共 ' + Object.keys(raw).length + ' 条');
// 找运行时与原始块不同的条目
const diff = [];
for (const nm of Object.keys(raw)) {
  const a = JSON.stringify(raw[nm].effects || []), b = JSON.stringify((E.GU_BATTLE.gu[nm] || {}).effects || []);
  if (a !== b) diff.push(nm);
}
console.log('\n运行时 effects 被后置覆盖的条目 ' + diff.length + ' 条：');
console.log('  ' + diff.join('、'));