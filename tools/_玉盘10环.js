// v0.5.52 补：玉盘九环 → 十环（换行写法与脚本假设不同）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html',
  'styles/base/client.html', 'styles/dark/client.html', 'styles/square/client.html'];
const A = 'for(var i=0;i<9;i++){\n    var a=(-90+i*40)*Math.PI/180,x=50+41*Math.cos(a),y=50+41*Math.sin(a);';
const B = 'for(var i=0;i<10;i++){\n    var a=(-90+i*36)*Math.PI/180,x=50+41*Math.cos(a),y=50+41*Math.sin(a);';
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const c = s.split(A).length - 1;
  s = s.split(A).join(B);
  fs.writeFileSync(p, s, 'utf8');
  console.log(f + ' 环替换 ' + c);
}