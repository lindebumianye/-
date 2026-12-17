const fs = require('fs');
const a = JSON.parse(fs.readFileSync('E:/安卓工程/_本轮修正_20261216/前/野怪分级_打补丁后_重生成前.json', 'utf8'));
const b = JSON.parse(fs.readFileSync('E:/安卓工程/野怪分级.json', 'utf8'));
function diff(x, y, p, out) {
  if (out.length > 25) return;
  if (typeof x !== typeof y || (x === null) !== (y === null)) { out.push(p + ': ' + JSON.stringify(x) + ' ≠ ' + JSON.stringify(y)); return; }
  if (typeof x !== 'object') { if (x !== y) out.push(p + ': ' + JSON.stringify(x) + ' ≠ ' + JSON.stringify(y)); return; }
  const ks = new Set([...Object.keys(x || {}), ...Object.keys(y || {})]);
  for (const k of ks) diff(x ? x[k] : undefined, y ? y[k] : undefined, p + '.' + k, out);
}
const out = [];
diff(a, b, '', out);
console.log('重生成前后差异条数:', out.length ? out.length : 0);
console.log(out.join('\n') || '（完全一致）');