const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const ch = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');

console.log('=== server 里的合炼/拆解分支名 ===');
const cases = [...sv.matchAll(/case '([a-z_]+)':/g)].map(m => m[1]);
console.log(cases.filter(c => /refine|craft|gu_|trade|stall|chat|bag|inv/.test(c)).join('  '));

console.log('\n=== 自由合炼：client 里怎么发 ===');
for (const kw of ['自由合炼', 'calcFreeRefine', 'freeRefine', '可自由合炼']) {
  let i = -1, n = 0;
  while ((i = ch.indexOf(kw, i + 1)) >= 0 && n < 3) {
    n++;
    console.log('\n[' + kw + '] 行 ' + ch.slice(0, i).split('\n').length);
    console.log('  ' + ch.slice(Math.max(0, i - 150), i + 250).replace(/\r?\n/g, ' ⏎ '));
  }
}

console.log('\n=== 交易：stall_add / trade_offer ===');
let i = sv.indexOf("case 'stall_add'");
console.log(i > 0 ? sv.slice(i, i + 1400) : '无 stall_add');
i = sv.indexOf("case 'trade_offer'");
console.log('\n--- trade_offer ---');
console.log(i > 0 ? sv.slice(i, i + 1300) : '无');