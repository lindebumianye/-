/* 瓦片种类盘点：扫 engine.js WORLD.grid，按 surfaceOf 编码分组统计地名与格数，
   并按 PLACE_AREAS.类别 统计点位规模。跑法：node tools/盘点瓦片种类.js */
const path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;

const names = W.SURFACE_NAMES;
const byCode = {};
const codeCells = {};
for (let r = 0; r < W.rows; r++) {
  const row = W.grid[r] || [];
  for (let c = 0; c < W.cols; c++) {
    const t = row[c];
    if (!t) continue;
    const code = W.surfaceOf(r, c);
    if (!byCode[code]) { byCode[code] = {}; codeCells[code] = 0; }
    byCode[code][t] = (byCode[code][t] || 0) + 1;
    codeCells[code]++;
  }
}
console.log('=== 地表材质分组（surfaceOf 编码） ===');
Object.keys(codeCells).map(Number).sort((a, b) => codeCells[b] - codeCells[a]).forEach(code => {
  const namesMap = byCode[code];
  const distinct = Object.keys(namesMap);
  console.log(`\n[${code}] ${names[code] || '未知'}  格数=${codeCells[code]}  地名数=${distinct.length}`);
  const top = distinct.sort((a, b) => namesMap[b] - namesMap[a]).slice(0, 12);
  console.log('  ' + top.map(n => `${n}(${namesMap[n]})`).join('、'));
  if (distinct.length > 12) console.log(`  …另 ${distinct.length - 12} 个地名`);
});

console.log('\n=== RIVER_NAMES（江水格名） ===');
console.log((W.RIVER_NAMES || []).join('、'));

console.log('\n=== PLACE_AREAS 按类别 ===');
const cat = {};
Object.values(W.PLACE_AREAS || {}).forEach(a => {
  cat[a.类别] = cat[a.类别] || { 数: 0, 格: 0 };
  cat[a.类别].数++;
  cat[a.类别].格 += a.总格数 || 0;
});
Object.entries(cat).sort((a, b) => b[1].数 - a[1].数).forEach(([k, v]) =>
  console.log(`  ${k}: ${v.数} 处 / ${v.格} 格`));
console.log('点位总数:', Object.keys(W.PLACE_AREAS || {}).length);

console.log('\n=== PLACES 按类别 ===');
const pcat = {};
Object.values(W.PLACES || {}).forEach(p => { pcat[p.类别] = (pcat[p.类别] || 0) + 1; });
console.log(pcat);
