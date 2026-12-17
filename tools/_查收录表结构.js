const fs = require('fs');
const rec = JSON.parse(fs.readFileSync('E:/安卓工程/修订蛊虫收录表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('顶层: ' + Object.keys(rec).join(', '));
const g = rec['蛊虫'];
console.log('蛊虫类型: ' + (Array.isArray(g) ? 'Array(' + g.length + ')' : typeof g));
if (!Array.isArray(g)) {
  const k = Object.keys(g);
  console.log('键数 ' + k.length + '，前 5 个: ' + k.slice(0, 5).join(', '));
  console.log('样本 ' + k[0] + ': ' + JSON.stringify(g[k[0]], null, 1).slice(0, 900));
} else {
  console.log('样本: ' + JSON.stringify(g[0], null, 1).slice(0, 900));
}
console.log('\n统计: ' + JSON.stringify(rec['统计']).slice(0, 400));