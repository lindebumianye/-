const fs = require('fs');
for (const [f, ind] of [['材料总表.json', 2], ['server/自创蛊_运行时.json', 2], ['材料获取方式.json', 1], ['新增材料掉落明细.json', 2], ['材料名录.json', 2], ['合炼配方表.json', 2]]) {
  const s = fs.readFileSync('E:/安卓工程/' + f, 'utf8');
  let ok = false;
  for (const nl of ['', '\n']) {
    const t = JSON.stringify(JSON.parse(s), null, ind) + nl;
    if (t === s) { ok = '完全相同 indent=' + ind + ' nl=' + JSON.stringify(nl); break; }
  }
  console.log(f, ok || ('不同 len ' + s.length + ' 末尾=' + JSON.stringify(s.slice(-3)) + ' crlf=' + s.includes('\r\n')));
}