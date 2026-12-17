// 0616m：查杀招 / 核心蛊 / 本命蛊 相关代码位置
const fs = require('fs');
function scan(file) {
  const s = fs.readFileSync(file, 'utf8');
  const lines = s.split(/\r?\n/);
  console.log('=== ' + file + ' 行数=' + lines.length + ' ===');
  const re = /核心|杀招/;
  lines.forEach((l, i) => {
    if (re.test(l)) {
      const t = l.trim();
      console.log((i + 1) + ' [' + l.length + '] ' + t.slice(0, 260) + (t.length > 260 ? ' …' : ''));
    }
  });
}
scan('E:/安卓工程/server/index.js');
scan('E:/安卓工程/server/client.html');