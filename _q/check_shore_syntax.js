const fs = require('fs');
const files = [
  'E:/安卓工程/styles/base/client.html',
  'E:/安卓工程/server/client.html',
  'E:/安卓工程/runtime/server/client.html',
  'E:/安卓工程/app/src/main/assets/client.html',
  'E:/安卓工程/runtime/android/app/src/main/assets/client.html',
  'E:/压测/服_新系统/server/client.html'
];
for (const p of files) {
  const s = fs.readFileSync(p, 'utf8');
  const re = /<script[^>]*>([\s\S]*?)<\/script>/g;
  let m, k = 0, bad = 0;
  while ((m = re.exec(s))) {
    if (!m[1].trim()) continue;
    k++;
    try { new Function(m[1]); } catch (e) { bad++; console.log('  BAD', p, k, e.message.slice(0, 120)); }
  }
  console.log(p, 'scripts', k, 'bad', bad, 'shoreClass', (s.match(/else if\(t==='水岸'\)cl\+=/g) || []).length);
}