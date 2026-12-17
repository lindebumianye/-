const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
['输入材料', '输入类别', 'GU_CRAFT_DATA', '配方目标', 'refineDecision'].forEach(k => console.log(k + ' → ' + (s.split(k).length - 1)));
const i = s.indexOf('GU_CRAFT_DATA');
console.log('GU_CRAFT_DATA 片段：' + JSON.stringify(s.slice(i - 60, i + 120)));
const j = s.indexOf('配方');
console.log('首次「配方」上下文：' + JSON.stringify(s.slice(j - 80, j + 120)));