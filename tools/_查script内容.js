const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
let k = 0;
while (true) {
  const m = re.exec(s);
  if (!m) break;
  if (!m[2].trim()) continue;
  k++;
  if (k === 30 || k === 31) {
    console.log('==== script#' + k + ' attrs=' + m[1] + ' ====');
    console.log(JSON.stringify(m[2].slice(0, 200)));
    // 找位置
    console.log('char offset', m.index);
  }
}