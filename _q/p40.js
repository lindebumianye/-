const fs = require('fs'), path = require('path');
function grep(file, pat, max = 12, ctx = 100) {
  if (!fs.existsSync(file)) { console.log('MISSING ' + file); return; }
  const L = fs.readFileSync(file, 'utf8').split('\n'); let n = 0; console.log('=== ' + file);
  L.forEach((line, i) => { if (new RegExp(pat).test(line) && n < max) { console.log((i + 1) + ': ' + line.trim().slice(0, 230)); n++; } });
}
grep('E:/安卓工程/server/index.js', '渡口|桥|ferry|FERRY', 30);
grep('E:/安卓工程/runtime/建南疆地图.py', '通行|渡口|桥格|渡口对数|第10|桥可', 25);
// client copies
function walk(dir, out = []) { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { if (/node_modules|\.git|\.gradle|^build$|备份|_bak/.test(f.name)) continue; const p = path.join(dir, f.name); if (f.isDirectory()) walk(p, out); else if (f.name === 'client.html') out.push(p); } return out; }
for (const p of walk('E:/安卓工程')) { const st = fs.statSync(p); console.log('CLIENT', p, st.size, st.mtime.toISOString().slice(5, 16)); }
// contract client paths
const cc = fs.readFileSync('E:/安卓工程/契约/check_contract.py', 'utf8').split('\n');
console.log('--- contract clients/_engines');
cc.forEach((l, i) => { if (/_clients\s*=|_engines\s*=|5 份 client|client\.html.*同源|同步皮肤块/.test(l)) console.log((i + 1) + ': ' + l.slice(0, 200)); });
// tools/同步皮肤块.py head
const sync = fs.readFileSync('E:/安卓工程/tools/同步皮肤块.py', 'utf8');
console.log('--- 同步皮肤块.py len', sync.length); console.log(sync.split('\n').slice(0, 60).join('\n').slice(0, 2500));
// tuning compare
function tun(p) { const s = fs.readFileSync(p, 'utf8'); const m = /const TUNING = (\{.*?\});/s.exec(s); return m ? m[1] : null; }
const t0 = tun('E:/安卓工程/engine.js'); for (const p of ['E:/安卓工程/runtime/engine.js', 'E:/安卓工程/runtime/android/app/src/main/assets/engine.js']) { console.log('TUNING same', p, tun(p) === t0); }