// 用最新块文件替换 6 份 client 里已插入的 QM_BUILDING 区域（旧标记是 5 等号，按正则整段替换）
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const files = [
  'server/client.html',
  'app/src/main/assets/client.html',
  'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html',
  'runtime/server/client.html',
  'styles/base/client.html'
];
const whole = fs.readFileSync(path.join(ROOT, 'tools/_QM_BUILDING_块.html'), 'utf8').replace(/^\uFEFF/, '');
const css = whole.slice(whole.indexOf('/* === QM_BUILDING_CSS_BEGIN'), whole.indexOf('</style>')).replace(/\s+$/, '');
const js = whole.slice(whole.indexOf('/* === QM_BUILDING_JS_BEGIN'), whole.indexOf('</script>')).replace(/\s+$/, '');

for (const rel of files) {
  const p = path.join(ROOT, rel);
  let s = fs.readFileSync(p, 'utf8');
  const reCss = /\/\* =+ QM_BUILDING_CSS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_CSS_END =+ \*\//;
  const reJs = /\/\* =+ QM_BUILDING_JS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_JS_END =+ \*\//;
  const okC = reCss.test(s), okJ = reJs.test(s);
  s = s.replace(reCss, css).replace(reJs, js);
  fs.writeFileSync(p, s, 'utf8');
  console.log(rel + ' → CSS ' + okC + ' / JS ' + okJ + ' / ' + Buffer.byteLength(s, 'utf8') + ' 字节 / 3等号:' + (s.indexOf('/* === QM_BUILDING_JS_BEGIN === */') > 0));
}