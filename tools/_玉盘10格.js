// v0.5.52：玉盘 9 → 10 格（七香酒虫×1 + 九颗兽王眼×9 = 10 份）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html',
  'styles/base/client.html', 'styles/dark/client.html', 'styles/square/client.html'];
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const b0 = s.length;
  let n = 0;
  const rep = (a, b) => { const c = s.split(a).length - 1; n += c; s = s.split(a).join(b); return c; };
  const c1 = rep('if(total>=9){toast(\'玉盘一次最多投 9 份\',true);return;}', 'if(total>=10){toast(\'玉盘一次最多投 10 份\',true);return;}');
  const c2 = rep('上限 9 份', '上限 10 份');
  const c3 = rep('for(var i=0;i<9;i++){ var a=(-90+i*40)*Math.PI/180', 'for(var i=0;i<10;i++){ var a=(-90+i*36)*Math.PI/180');
  fs.writeFileSync(p, s, 'utf8');
  console.log(f + ' · 文案' + c1 + ' · 上限' + c2 + ' · 环' + c3 + ' · ' + b0 + '→' + s.length);
}
/* 服务端上限 */
const SP = W + 'server/index.js';
let sp = fs.readFileSync(SP, 'utf8');
const sp1 = sp.split("if (total > 9) return { ok: false, reason: '玉盘一次最多投 9 份' };").length - 1;
sp = sp.split("if (total > 9) return { ok: false, reason: '玉盘一次最多投 9 份' };")
       .join("if (total > 10) return { ok: false, reason: '玉盘一次最多投 10 份' };");
fs.writeFileSync(SP, sp, 'utf8');
console.log('server/index.js 上限命中 ' + sp1);