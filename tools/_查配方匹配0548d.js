const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8').split('\n');
const re = /CRAFT_RECIPES|输入蛊虫解析|rec\.输入材料|r\.输入材料|配方命中|命中配方/;
s.forEach((l, i) => { if (re.test(l)) console.log((i + 1) + ': ' + l.trim().slice(0, 160)); });