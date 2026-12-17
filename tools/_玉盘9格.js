// v0.5.51：玉盘 8 格 → 9 格（九眼酒虫要投九颗兽王眼）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html',
  'styles/dark/client.html', 'styles/square/client.html'];
const R = [
  ["if(total>=8){toast('玉盘一次最多投 8 份',true);return;}", "if(total>=9){toast('玉盘一次最多投 9 份',true);return;}"],
  ["'已投 '+q+' 份 / 至少 3 份 · 上限 8 份 · 点击格子 +1，点玉盘小圆移除'", "'已投 '+q+' 份 / 至少 3 份 · 上限 9 份 · 点击格子 +1，点玉盘小圆移除'"],
  ["for(var i=0;i<8;i++){", "for(var i=0;i<9;i++){"],
  ["var a=(-90+i*45)*Math.PI/180", "var a=(-90+i*40)*Math.PI/180"]
];
for (const f of CLIENTS) {
  let s = fs.readFileSync(W + f, 'utf8');
  const log = [];
  for (const [a, b] of R) {
    const n = s.split(a).length - 1;
    if (n !== 1) { log.push('✗ 命中 ' + n + ' 次：' + a.slice(0, 30)); continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(W + f, s, 'utf8');
  console.log(f + ' ' + (log.length ? log.join('；') : '已改') + ' → ' + Buffer.byteLength(s, 'utf8'));
}
let sv = fs.readFileSync(W + 'server/index.js', 'utf8');
const a = "if (total > 8) return { ok: false, reason: '玉盘一次最多投 8 份' };";
const b = "if (total > 9) return { ok: false, reason: '玉盘一次最多投 9 份' };";
console.log('server 命中 ' + (sv.split(a).length - 1) + ' 次');
sv = sv.split(a).join(b);
fs.writeFileSync(W + 'server/index.js', sv, 'utf8');
console.log('server/index.js 已改');