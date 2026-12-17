const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const names = ['酒虫', '四味酒虫', '七香酒虫', '九眼酒虫'];
for (const n of names) {
  const key = '"' + n + '":{"名称":"' + n + '"';
  let idx = -1, count = 0, out = [];
  while ((idx = s.indexOf(key, idx + 1)) >= 0) { count++; out.push(idx); }
  console.log('=== ' + n + ' 出现 ' + count + ' 处：' + out.join(','));
  if (out[0] != null) console.log(s.slice(out[0], out[0] + 700).replace(/\n/g, ' '));
}