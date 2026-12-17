const fs = require('fs'), path = require('path');
function walk(dir, out = [], depth = 0) {
  if (depth > 3) return out;
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const f of ents) {
    if (/node_modules|\.git|\.gradle|^build$|_release|_bk|备份/.test(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, out, depth + 1);
    else if (/\.(js|py|md|txt|json)$/.test(f.name) && fs.statSync(p).size < 3e5) out.push(p);
  }
  return out;
}
const roots = ['E:/安卓工程/tools', 'E:/安卓工程/契约', 'E:/压测/_q'];
const since = Date.parse('2026-12-15T20:00:00+08:00');
for (const r of roots) {
  for (const p of walk(r)) {
    const st = fs.statSync(p); if (st.mtimeMs < since) continue;
    let s = ''; try { s = fs.readFileSync(p, 'utf8'); } catch (e) { continue; }
    if (/重锚|ROAD_NAMES|surfaceOf|ferry_cross|map meta/.test(s)) {
      const lines = s.split('\n').filter(l => /重锚|ROAD_NAMES|surfaceOf|ferry_cross/.test(l)).slice(0, 4).map(l => l.trim().slice(0, 150));
      console.log(p + ' @' + st.mtime.toISOString().slice(5, 16) + '\n   ' + lines.join('\n   '));
    }
  }
}
// engine exports check
const E = require('E:/安卓工程/engine.js');
console.log('export keys count', Object.keys(E).length, 'WORLD keys sample', Object.keys(E.WORLD).filter(k => /ferry|road|surface|ground|bridge|BRIDGE|WADE/i.test(k)));
console.log('ferryOf in E?', 'ferryOf' in E, 'ferryTarget?', 'ferryTarget' in E, 'typeof WORLD.ferryOf', typeof E.WORLD.ferryOf);
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8').split('\n');
for (let i = 37430; i < 37498; i++) console.log((i + 1) + ': ' + s[i].slice(0, 150));