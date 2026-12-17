// 对比线上 v0.5.33 与本机 engine.js 的地图块（WORLD_GRID / GROUND / SURFACE）
const fs = require('fs');
const A = fs.readFileSync('E:/安卓工程/tools/_rollback/engine.live.js', 'utf8');   // 线上旧
const B = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');                        // 本机新
function block(s, name) {
  const tag = '/* === ' + name + '_BEGIN ===';
  const i = s.indexOf(tag);
  if (i < 0) return null;
  const j = s.indexOf('/* === ' + name + '_END ===', i);
  return j < 0 ? null : s.slice(i, j + 40);
}
for (const n of ['WORLD_GRID', 'WORLD_GROUND', 'WORLD_SURFACE']) {
  const a = block(A, n), b = block(B, n);
  console.log('=== ' + n + ' ===');
  console.log('  线上: ' + (a ? a.length + ' 字符' : '无'));
  console.log('  本机: ' + (b ? b.length + ' 字符' : '无'));
  console.log('  是否一致: ' + (a === b));
  if (a && b) {
    // 行/列
    const rows = m => { const r = /rows:\s*(\d+)/.exec(m), c = /cols:\s*(\d+)/.exec(m); return (r ? r[1] : '?') + ' 行 × ' + (c ? c[1] : '?') + ' 列'; };
    console.log('  线上尺寸: ' + rows(a));
    console.log('  本机尺寸: ' + rows(b));
  }
}
// 全局：两文件里 WORLD 定义附近的差异行数
const la = A.split('\n'), lb = B.split('\n');
console.log('\n行数 线上 ' + la.length + ' / 本机 ' + lb.length);