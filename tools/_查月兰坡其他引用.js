const fs = require('fs');
const W = 'E:/安卓工程/';
const J = fs.readFileSync(W + 'server/index.js', 'utf8');
for (const k of ['悬赏任务池', '材料名录', '材料获取方式', '材料图鉴', '怪物战斗表现', '野怪分级', '历练点怪物表']) {
  console.log(k, '→ server/index.js 引用:', J.includes(k));
}
// 看悬赏任务池里的月兰坡
const S = JSON.parse(fs.readFileSync(W + '悬赏任务池·第二辑.json', 'utf8'));
const txt = JSON.stringify(S);
let i = 0; let n = 0;
while ((i = txt.indexOf('月兰坡', i)) >= 0 && n < 5) {
  console.log('  悬赏 @' + i + ': ' + txt.slice(Math.max(0, i - 70), i + 40));
  i += 3; n++;
}
// 掉落表
const D = JSON.parse(fs.readFileSync(W + '掉落表.json', 'utf8'));
const dt = JSON.stringify(D);
i = 0; n = 0;
while ((i = dt.indexOf('月兰坡', i)) >= 0 && n < 5) {
  console.log('  掉落表 @' + i + ': ' + dt.slice(Math.max(0, i - 70), i + 40));
  i += 3; n++;
}
// 2r数据
const R = fs.readFileSync(W + '2r数据.json', 'utf8');
i = 0; n = 0;
while ((i = R.indexOf('月兰坡', i)) >= 0 && n < 5) {
  console.log('  2r数据 @' + i + ': ' + R.slice(Math.max(0, i - 70), i + 40));
  i += 3; n++;
}