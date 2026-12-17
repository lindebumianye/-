const fs = require('fs');
const PL = JSON.parse(fs.readFileSync('E:/安卓工程/tools/_引擎PLACES.json', 'utf8'));
for (const n of ['黄果山', '紫幽山', '影宗', '商家·商家城', '百炼山', '江心大漩涡·尸皇芋顶天', '纯白雪山', '飞猴山']) {
  console.log('=====', n);
  console.log(JSON.stringify(PL[n], null, 1).slice(0, 900));
}