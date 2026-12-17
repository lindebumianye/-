const fs = require('fs');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
let i = -1, n = 0;
while ((i = en.indexOf('refineRecipeById', i + 1)) >= 0 && n < 8) {
  n++;
  console.log('[' + n + '] 行 ' + en.slice(0, i).split('\n').length + ': ' + JSON.stringify(en.slice(Math.max(0, i - 90), i + 80)));
}
console.log('\n=== 导出对象（找 RETURN） ===');
const j = en.lastIndexOf('return {');
console.log(JSON.stringify(en.slice(j, j + 900)));