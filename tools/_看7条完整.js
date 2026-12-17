const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const G = loadGu('E:/安卓工程/engine.js');
for (const nm of ['星辉叠影蛊', '月芒蛊', '青鬃蛊', '血月凝蛊', '钢皮蛊', '萍踪浪迹蛊', '浪迹江湖蛊']) {
  console.log('\n【' + nm + '】');
  console.log(JSON.stringify(G[nm], null, 1));
}