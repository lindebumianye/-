const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const p = M.PLACES['青茅山'];
console.log('可进入=', p.可进入, '遇怪=', JSON.stringify(p.遇怪).slice(0, 200));
console.log('区域类型=', Array.isArray(p.区域) ? '数组 ' + p.区域.length : typeof p.区域);
if (Array.isArray(p.区域)) {
  console.log('首项键=', Object.keys(p.区域[0]).join('/'));
  console.log(JSON.stringify(p.区域[0], null, 1).slice(0, 1200));
}
console.log('---- PLACE_AREAS.青茅山');
const a = M.PLACE_AREAS['青茅山'];
console.log(Array.isArray(a) ? '数组 ' + a.length : JSON.stringify(a).slice(0, 600));
if (Array.isArray(a)) console.log(JSON.stringify(a[0], null, 1).slice(0, 800));