const fs = require('fs'), path = require('path');
function walk(dir, pat, out = [], depth = 0) {
  if (depth > 4) return out;
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const f of ents) {
    if (/node_modules|\.git|\.gradle|^build$|intermediates/.test(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, pat, out, depth + 1);
    else if (pat.test(f.name)) { let st; try { st = fs.statSync(p); } catch (e) { continue; } out.push([p, st.size, st.mtime.toISOString().slice(5, 16)]); }
  }
  return out;
}
console.log('=== 大地图.json files in E:/安卓工程');
for (const [p, s, t] of walk('E:/安卓工程', /大地图.*\.json$/)) {
  let info = '';
  try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); info = `rows=${j.meta && j.meta.rows} cols=${j.meta && j.meta.cols} metaKeys=${Object.keys(j.meta || {}).length} has商家城32=${!!(j.meta && j.meta['商家城32'])} has铁家城15=${!!(j.meta && j.meta['铁家城15'])} 石墙=${j.grid ? j.grid.flat().filter(x => x === '石墙').length : -1}`; } catch (e) { info = 'parse? ' + e.message; }
  console.log(p, s, t, info);
}
console.log('=== 大地图.json in E:/压测');
for (const [p, s, t] of walk('E:/压测', /大地图.*\.json$/)) {
  let info = '';
  try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); info = `rows=${j.meta && j.meta.rows} cols=${j.meta && j.meta.cols} has商家城32=${!!(j.meta && j.meta['商家城32'])} 石墙=${j.grid ? j.grid.flat().filter(x => x === '石墙').length : -1}`; } catch (e) { info = 'parse? ' + e.message; }
  console.log(p, s, t, info);
}
console.log('=== dirs named 商家城32_资料 / 铁家城15_资料 / 备份');
for (const root of ['E:/安卓工程', 'E:/压测']) {
  for (const [p, s, t] of walk(root, /^$^/)) {}
}
for (const d of ['E:/安卓工程/runtime/商家城32_资料', 'E:/安卓工程/runtime/铁家城15_资料', 'E:/安卓工程/商家城32_资料', 'E:/安卓工程/铁家城15_资料']) console.log(d, fs.existsSync(d), fs.existsSync(d) ? fs.readdirSync(d).join(', ') : '');
console.log('=== E:/压测 top dirs');
console.log(fs.readdirSync('E:/压测', { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name).join(' | '));
console.log('=== E:/安卓工程 top dirs');
console.log(fs.readdirSync('E:/安卓工程', { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name).join(' | '));