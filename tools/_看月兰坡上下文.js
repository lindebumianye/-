const fs = require('fs');
const W = 'E:/安卓工程/';
function ctx(file, key, max = 6) {
  console.log('\n===== ' + file);
  let s;
  try { s = fs.readFileSync(W + file, 'utf8'); } catch (e) { console.log(' 读取失败', e.message); return; }
  const k = key || '月兰坡';
  let i = 0, n = 0, c = 0;
  while ((i = s.indexOf(k, i)) >= 0) {
    c++;
    if (n < max) { console.log('  @' + i + ': ' + s.slice(Math.max(0, i - 90), i + 50).replace(/\r?\n/g, '⏎')); n++; }
    i += k.length;
  }
  console.log('  合计 ' + c + ' 处');
}
ctx('_定版备份_v0.5.58_20261216/client.html', '月兰坡', 10);
ctx('_定版备份_v0.5.58_20261216/engine.js', '月兰坡', 15);
ctx('server/client.html', '月兰坡', 10);
ctx('engine.js', '月兰坡', 15);
ctx('server/自创蛊_运行时.json', '月兰坡', 15);
ctx('材料获取方式.json', '月兰坡', 15);
ctx('材料名录.json', '月兰坡', 15);
ctx('怪物战斗表现.json', '月兰坡', 10);
ctx('app/src/main/assets/怪物战斗表现.json', '月兰坡', 10);
ctx('悬赏任务池·第二辑.json', '月兰坡', 10);
ctx('2r数据.json', '月兰坡', 10);
ctx('掉落表.json', '月兰坡', 10);