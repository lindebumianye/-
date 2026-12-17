const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
console.log('顶层键:', Object.keys(M).slice(0, 30).join(', '));
for (const k of Object.keys(M)) {
  const v = M[k];
  if (Array.isArray(v)) console.log('  ' + k + ' = 数组 len=' + v.length + ' 首项键=' + (v[0] && typeof v[0] === 'object' ? Object.keys(v[0]).join('/').slice(0, 200) : typeof v[0]));
  else if (v && typeof v === 'object') console.log('  ' + k + ' = 对象 keys=' + Object.keys(v).slice(0, 12).join(','));
  else console.log('  ' + k + ' = ' + String(v).slice(0, 60));
}