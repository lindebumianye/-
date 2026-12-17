// v0.5.51 修复：上一脚本切片起点算错，把 "名称":"X" 截断成 "名称":"X{...}
const fs = require('fs');
const W = 'E:/安卓工程/';
let s = fs.readFileSync(W + 'engine.js', 'utf8');
for (const n of ['酒虫', '四味酒虫', '七香酒虫']) {
  const bad = '"名称":"' + n + '{"名称":"' + n + '"';
  const cnt = s.split(bad).length - 1;
  console.log(n + ' 损坏处 ' + cnt);
  s = s.split(bad).join('"名称":"' + n + '"');
}
fs.writeFileSync(W + 'engine.js', s, 'utf8');
console.log('写回，长度 ' + s.length);