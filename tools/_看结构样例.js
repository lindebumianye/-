const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
console.log('总数 ' + Object.keys(gu).length);
for (const nm of ['火蛟蛊', '金针蛊', '铁钩银划蛊']) {
  console.log('\n' + nm + ' = ' + JSON.stringify(gu[nm], null, 1));
}
const bt = require('E:/安卓工程/蛊虫战斗表.json');
console.log('\n战斗表顶层键: ' + Object.keys(bt));
console.log('战斗表一条 = ' + JSON.stringify(bt['蛊虫']['火蛟蛊'], null, 1));