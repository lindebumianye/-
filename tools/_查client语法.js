const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const tag = '<script id="qmSettingsJs">';
const i = s.indexOf(tag);
if (i < 0) { console.log('找不到 qmSettingsJs'); process.exit(1); }
const j = s.indexOf('</script>', i);
const code = s.slice(i + tag.length, j);
try { new Function(code); console.log('QM_SETTINGS_JS 语法 OK，长度', code.length); }
catch (e) { console.log('语法错误:', e.message); process.exit(1); }
// 顺带检查页面里其它 script 块（粗查）
const re = /<script[^>]*>([\s\S]*?)<\/script>/g;
let k = 0, bad = 0;
while (true) {
  const m = re.exec(s);
  if (!m) break;
  if (!m[1].trim()) continue;
  k++;
  try { new Function(m[1]); } catch (e) { bad++; console.log('  script#' + k + ' 语法错误:', e.message.slice(0, 80)); }
}
console.log('共 ' + k + ' 个内联 script，语法错误 ' + bad + ' 个');