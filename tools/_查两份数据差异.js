// 比对根目录与 runtime 下两份数据文件的差异（条数与关键缺失项）
const fs = require('fs');
function load(p) { return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); }
for (const name of ['修订蛊虫收录表.json', '蛊虫加强表.json']) {
  const a = load('E:/安卓工程/' + name);
  const b = load('E:/安卓工程/runtime/' + name);
  console.log('=== ' + name + ' ===');
  const ka = Object.keys(a), kb = Object.keys(b);
  console.log('  顶层键 根=' + ka.join(',') + ' | runtime=' + kb.join(','));
  if (a.蛊虫 || b.蛊虫) {
    const A = Object.keys(a.蛊虫 || {}), B = Object.keys(b.蛊虫 || {});
    console.log('  蛊虫条数 根=' + A.length + ' runtime=' + B.length);
    const onlyA = A.filter(x => !B.includes(x)), onlyB = B.filter(x => !A.includes(x));
    if (onlyA.length) console.log('  只在根有(' + onlyA.length + '): ' + onlyA.slice(0, 12).join('、'));
    if (onlyB.length) console.log('  只在runtime有(' + onlyB.length + '): ' + onlyB.slice(0, 12).join('、'));
  } else {
    const arr = Array.isArray(a) ? a : (a.蛊 || a.list || []);
    console.log('  根 顶层类型=' + (Array.isArray(a) ? 'array' : typeof a) + ' 键=' + ka.slice(0, 8).join(','));
    console.log('  runtime 顶层类型=' + (Array.isArray(b) ? 'array' : typeof b) + ' 键=' + kb.slice(0, 8).join(','));
    if (Array.isArray(arr)) console.log('  条数=' + arr.length);
  }
}