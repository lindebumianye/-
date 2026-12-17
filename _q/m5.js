const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('/* === WORLD_GRID_BEGIN');
const j = s.indexOf('/* === WORLD_GRID_END === */');
const seg = s.slice(i, j);
console.log('seg len', seg.length, 'lines', seg.split('\n').length);
const L = seg.split('\n');
for (let k = 0; k < L.length; k++) {
  const l = L[k];
  if (l.length < 300 && /^\s{0,6}[A-Za-z_][A-Za-z0-9_]*\s*[:=]/.test(l)) console.log('L' + (k + 1) + ': ' + l.slice(0, 180));
}
const endLine = s.slice(0, i).split('\n').length;
console.log('WORLD_BEGIN at file line', endLine, 'WORLD_END at', s.slice(0, j).split('\n').length);
// generator structure
const py = fs.readFileSync('E:/安卓工程/runtime/建南疆地图.py', 'utf8').split('\n');
console.log('--- 建南疆地图.py functions');
py.forEach((l, n) => { if (/^(def |class |if __name__)/.test(l)) console.log((n + 1) + ': ' + l.slice(0, 120)); });
// engine old snapshot world keys
const oe = fs.readFileSync('E:/安卓工程/契约/快照/大城贴图前_关键文件/engine.js', 'utf8');
const oi = oe.indexOf('/* === WORLD_GRID_BEGIN'), oj = oe.indexOf('/* === WORLD_GRID_END === */');
console.log('old engine world seg len', oj - oi, 'has BEGIN', oi >= 0);
if (oi >= 0) { const OL = oe.slice(oi, oj).split('\n'); for (let k = 0; k < OL.length; k++) { const l = OL[k]; if (l.length < 300 && /^\s{0,6}[A-Za-z_][A-Za-z0-9_]*\s*[:=]/.test(l)) console.log('OLD L' + (k + 1) + ': ' + l.slice(0, 160)); } }