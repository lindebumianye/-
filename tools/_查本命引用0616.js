// 0616m：列 server/index.js 中 benming / 核心蛊 的所有位置
const fs = require('fs');
const file = process.argv[2] || 'E:/安卓工程/server/index.js';
const pat = new RegExp(process.argv[3] || 'benming|核心蛊', 'g');
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
lines.forEach((l, i) => {
  if (pat.test(l)) {
    pat.lastIndex = 0;
    const t = l.trim();
    console.log((i + 1) + ' [' + l.length + '] ' + t.slice(0, 240) + (t.length > 240 ? ' …' : ''));
  }
});