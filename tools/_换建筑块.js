// 用最新块文件替换 6 份 client 里已插入的 QM_BUILDING 区域（CSS 段 / JS 段分别替换）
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

function swap(s, begMark, endMark, neu) {
  const a = s.indexOf(begMark);
  if (a < 0) return { s, ok: false };
  const e0 = s.indexOf(endMark, a);
  if (e0 < 0) return { s, ok: false };
  const e = e0 + endMark.length;
  return { s: s.slice(0, a) + neu + s.slice(e), ok: true };
}
for (const rel of files) {
  const p = path.join(ROOT, rel);
  let s = fs.readFileSync(p, 'utf8');
  const r1 = swap(s, '/* === QM_BUILDING_CSS_BEGIN === */', '/* === QM_BUILDING_CSS_END === */', css);
  const r2 = swap(r1.s, '/* === QM_BUILDING_JS_BEGIN === */', '/* === QM_BUILDING_JS_END === */', js);
  fs.writeFileSync(p, r2.s, 'utf8');
  console.log(rel + ' → CSS ' + r1.ok + ' / JS ' + r2.ok + ' / ' + Buffer.byteLength(r2.s, 'utf8') + ' 字节');
}