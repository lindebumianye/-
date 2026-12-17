// 一次性替换：把精确地块名判定改成建筑类型判定
const fs = require('fs');
const p = 'E:/安卓工程/server/index.js';
let s = fs.readFileSync(p, 'utf8');
function rep(a, b) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.log('!! 命中 ' + n + ' 次：' + a.slice(0, 70)); return; }
  s = s.replace(a, b);
  console.log('ok  ' + a.slice(0, 70));
}
rep("if (!need(client, tileOf(p) === '酒肆', '不在酒肆')) break;",
  "if (!need(client, isB(p, 'tavern'), '不在酒肆')) break;");
rep("if (fixed.仅酒肆 && tileOf(p) !== '酒肆') {",
  "if (fixed.仅酒肆 && !isB(p, 'tavern')) {");
rep("if (!need(client, tileOf(p) === '商铺', '不在本寨蛊铺')) break;",
  "if (!need(client, isB(p, 'village_shop') || isB(p, 'gu_shop'), '不在蛊铺')) break;");
rep("if (!need(client, tileOf(p) === '客栈', '不在客栈')) break;",
  "if (!need(client, isB(p, 'inn'), '不在客栈')) break;");
rep("if (!need(client, tileOf(p) === '悬赏榜' && taskList(p).filter(x => !x.多人).length < TASK_CAP,",
  "if (!need(client, isB(p, 'bounty') && taskList(p).filter(x => !x.多人).length < TASK_CAP,");
rep("if (!need(client, tileOf(p) === '悬赏榜', '不在悬赏榜')) break;",
  "if (!need(client, isB(p, 'bounty'), '不在悬赏榜')) break;");
rep("if (!need(client, tileOf(p) === '悬赏榜', '需站在悬赏榜才能提交')) break;",
  "if (!need(client, isB(p, 'bounty'), '需站在悬赏榜才能提交')) break;");
rep("if (!need(client, tileOf(p) === '家主阁', '不在家主阁')) break;",
  "if (!need(client, isB(p, 'clan'), '不在家主阁')) break;");
fs.writeFileSync(p, s);
console.log('写回完成');