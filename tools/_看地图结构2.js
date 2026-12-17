const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
function shape(o, d, p) {
  if (d > 3) return;
  if (Array.isArray(o)) {
    console.log(p + ' [数组 ' + o.length + ']');
    if (o.length) shape(o[0], d + 1, p + '[0]');
    return;
  }
  if (o && typeof o === 'object') {
    console.log(p + ' {' + Object.keys(o).join(',') + '}');
    for (const k of Object.keys(o).slice(0, 6)) shape(o[k], d + 1, p + '.' + k);
    return;
  }
  console.log(p + ' = ' + String(o).slice(0, 50));
}
for (const name of Object.keys(M.PLACES)) {
  console.log('==== ' + name);
  shape(M.PLACES[name], 0, name);
}