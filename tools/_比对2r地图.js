// 对比线上 v0.5.33 与本机 2r数据.json 的 地点映射 / 点位掉落池 / 冒险层效果
const fs = require('fs');
const A = JSON.parse(fs.readFileSync('E:/安卓工程/tools/_rollback/2r.live.json', 'utf8').replace(/^\uFEFF/, ''));
const B = JSON.parse(fs.readFileSync('E:/安卓工程/2r数据.json', 'utf8').replace(/^\uFEFF/, ''));
for (const k of ['地点映射', '点位掉落池', '怪物掉落映射', '基础材料商铺', '首领材料_不进商店']) {
  const a = Object.keys(A[k] || {}), b = Object.keys(B[k] || {});
  const onlyA = a.filter(x => !b.includes(x)), onlyB = b.filter(x => !a.includes(x));
  console.log('=== ' + k + ' ===  线上 ' + a.length + ' / 本机 ' + b.length);
  if (onlyA.length) console.log('  只在线上: ' + onlyA.join('、'));
  if (onlyB.length) console.log('  只在本机: ' + onlyB.join('、'));
  if (!onlyA.length && !onlyB.length) {
    const diff = a.filter(x => JSON.stringify(A[k][x]) !== JSON.stringify(B[k][x]));
    console.log('  同名但内容不同: ' + (diff.length ? diff.join('、') : '无'));
  }
}
const ea = Object.keys(A.冒险层效果 || {}), eb = Object.keys(B.冒险层效果 || {});
console.log('=== 冒险层效果 ===  线上 ' + ea.length + ' / 本机 ' + eb.length);
console.log('  只在本机: ' + eb.filter(x => !ea.includes(x)).join('、') || '无');
console.log('  只在线上: ' + ea.filter(x => !eb.includes(x)).join('、') || '无');