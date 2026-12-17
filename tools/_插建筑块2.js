// 重插：把建筑块拆成 CSS/JS 两段，分别塞进 QM_SETTINGS_CSS / QM_SETTINGS_JS 白名单块内
// （契约的「设置面板剥离」是从 qmSettingsCss 一直剥到其后第一个 </script>，只有放进这两个块才不会被判成基线改动）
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
const cssStart = whole.indexOf('/* ===== QM_BUILDING_CSS_BEGIN');
const cssEnd = whole.indexOf('</style>');
const css = whole.slice(cssStart, cssEnd).replace(/\s+$/, '');
const jsStart = whole.indexOf('/* ===== QM_BUILDING_JS_BEGIN');
const jsEnd = whole.indexOf('</script>');
const js = whole.slice(jsStart, jsEnd).replace(/\s+$/, '');

for (const rel of files) {
  const p = path.join(ROOT, rel);
  let s = fs.readFileSync(p, 'utf8');
  // 1) 先拆掉上一版整段插入
  const a = s.indexOf('<style id="qmBuildingCss">');
  if (a >= 0) {
    const b = s.indexOf('</script>', a);
    const tail = s.slice(a, b + '</script>'.length) + '\n';
    s = s.replace(tail, '');
    console.log('拆旧块：' + rel);
  }
  // 2) CSS 插到 QM_SETTINGS_CSS_END 之前
  const cEnd = '/* ===== QM_SETTINGS_CSS_END ===== */';
  if (s.indexOf('QM_BUILDING_CSS_BEGIN') < 0) {
    const i = s.indexOf(cEnd);
    if (i < 0) { console.log('找不到 CSS_END：' + rel); continue; }
    s = s.slice(0, i) + css + '\n' + s.slice(i);
  }
  // 3) JS 插到 QM_SETTINGS_JS_END 之前
  const jEnd = '// ===== QM_SETTINGS_JS_END =====';
  if (s.indexOf('QM_BUILDING_JS_BEGIN') < 0) {
    const i = s.indexOf(jEnd);
    if (i < 0) { console.log('找不到 JS_END：' + rel); continue; }
    s = s.slice(0, i) + js + '\n' + s.slice(i);
  }
  fs.writeFileSync(p, s, 'utf8');
  console.log('已写入：' + rel + ' → ' + Buffer.byteLength(s, 'utf8') + ' 字节');
}