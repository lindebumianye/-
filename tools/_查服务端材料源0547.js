const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
['材料图鉴', '材料获取方式', '新增材料掉落明细', '材料挂点表', '掉落表', '历练点怪物表', '2r数据', '合炼配方表', '材料总表'].forEach(k => {
  const n = s.split(k + '.json').length - 1;
  console.log(k + ' → 引用 ' + n + ' 次');
});