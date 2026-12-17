// 把 QM_BUILDING 块插到 client.html 的 </body> 前（6 份镜像统一处理）
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const block = fs.readFileSync(path.join(ROOT, 'tools/_QM_BUILDING_块.html'), 'utf8').replace(/^\uFEFF/, '');
const files = [
  'server/client.html',
  'app/src/main/assets/client.html',
  'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html',
  'runtime/server/client.html',
  'styles/base/client.html'
];
let ok = 0, skip = 0;
for (const rel of files) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { console.log('缺文件：' + rel); continue; }
  let s = fs.readFileSync(p, 'utf8');
  if (s.indexOf('QM_BUILDING_JS_BEGIN') >= 0) { console.log('已有块，跳过：' + rel); skip++; continue; }
  const i = s.lastIndexOf('</body>');
  if (i < 0) { console.log('没有 </body>：' + rel); continue; }
  s = s.slice(0, i) + block + '\n' + s.slice(i);
  fs.writeFileSync(p, s, 'utf8');
  ok++;
  console.log('插入：' + rel + ' → ' + Buffer.byteLength(s, 'utf8') + ' 字节');
}
console.log('完成 ' + ok + ' 份，跳过 ' + skip + ' 份');