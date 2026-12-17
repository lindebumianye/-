// 线上数据级冒烟（修正版）：codexFilter 传数组、REFINE_RECIPES 是对象
const fs = require('fs');
const E = require('/opt/qms/engine.js');
const REV = JSON.parse(fs.readFileSync('/opt/qms/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, '')).蛊虫 || [];
const DOC = JSON.parse(fs.readFileSync('/opt/qms/修订蛊虫收录表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('图鉴 =', REV.length, '| 收录表 =', Object.keys(DOC.蛊虫 || {}).length);
console.log('codexFilter(全部) =', E.codexFilter(REV, [], []).length);
console.log('codexFilter(一转) =', E.codexFilter(REV, [1], []).length, '| (力道) =', E.codexFilter(REV, [], ['力道']).length);
console.log('codexSchools =', Object.keys(E.codexSchools(REV) || {}).length, '个流派');
console.log('GU_BATTLE =', Object.keys(E.GU_BATTLE.gu).length, '| GU_EQUIP =', Object.keys(E.GU_EQUIP).length);
const R = Object.values(E.REFINE_RECIPES || {});
console.log('REFINE_RECIPES =', R.length, '条；可拆解产物 =', new Set(R.map(r => r.输出)).size, '只');
const names = new Set(REV.map(g => g.名称));
console.log('可拆解产物中在图鉴里的 =', [...new Set(R.map(r => r.输出))].filter(n => names.has(n)).length);
// 抽查三条用户点名过的图鉴条目
for (const n of ['白豕蛊', '黑豕蛊', '白银舍利蛊', '熊力蛊', '浪子蛊']) {
  const g = REV.find(x => x.名称 === n);
  console.log('  [' + n + '] ' + (g ? (g.转数 + '转/' + g.流派 + '｜' + String(g.效果 || g.描述 || '').slice(0, 70)) : '不在图鉴'));
}
console.log('野猪王 boss =', E.makeEnemy('boarKing', 1000).boss, '| 普通野猪 boss =', !!E.makeEnemy('boar', 1000).boss);