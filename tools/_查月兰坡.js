const fs = require('fs');
const W = 'E:/安卓工程/';
function mk(name) {
  console.log('===== ' + name);
  let s;
  try { s = fs.readFileSync(W + name, 'utf8'); } catch (e) { console.log('  读取失败', e.message); return; }
  let i = 0, n = 0;
  while ((i = s.indexOf('月兰坡', i)) >= 0 && n < 12) {
    console.log('  @' + i + '  …' + s.slice(Math.max(0, i - 90), i + 60).replace(/\r?\n/g, ' ') + '…');
    i += 3; n++;
  }
  console.log('  共 ' + ((s.match(/月兰坡/g) || []).length) + ' 处');
}
mk('历练点怪物表.json');
mk('野怪分级.json');
mk('engine.js');
mk('server/client.html');
mk('材料总表.json');
mk('材料获取方式.json');
mk('材料图鉴.json');
mk('app/src/main/assets/怪物战斗表现.json');