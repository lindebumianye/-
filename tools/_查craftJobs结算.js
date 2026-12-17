const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
console.log('=== craftJobs 到期结算 ===');
let i = -1, n = 0;
while ((i = sv.indexOf('craftJobs', i + 1)) >= 0 && n < 10) {
  n++;
  const ln = sv.slice(0, i).split('\n').length;
  console.log('行 ' + ln + ': ' + sv.slice(Math.max(0, i - 130), i + 200).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== tradeProblem ===');
const j = sv.indexOf('function tradeProblem');
console.log(j > 0 ? sv.slice(j, j + 1100) : '（无）');
console.log('\n=== ITEM_ALL 定义 ===');
const k = sv.indexOf('ITEM_ALL');
console.log(sv.slice(Math.max(0, k - 200), k + 400));