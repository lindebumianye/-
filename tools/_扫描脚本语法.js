const fs = require('fs');
const vm = require('vm');
const files = process.argv.slice(2);
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m, i = 0, bad = 0;
  while ((m = re.exec(s))) {
    i++;
    const attrs = m[1] || '', body = m[2] || '';
    if (/type\s*=\s*["'](?!text\/javascript|application\/javascript)/i.test(attrs)) continue;
    if (!body.trim()) continue;
    try { new vm.Script(body, { filename: f + '#' + i }); }
    catch (e) { bad++; console.log(f.split('/').pop() + ' script#' + i + ' ' + e.message + ' | head=' + JSON.stringify(body.slice(0, 80))); }
  }
  console.log(f.split('/').pop() + '：' + i + ' 段，错误 ' + bad);
}