// 找 REFINE_RECIPES 里可用作测试的配方（输入含 酒虫 或 月光蛊，转数<=2）
const E = require('E:/安卓工程/engine.js');
const R = E.REFINE_RECIPES || {};
console.log('配方数', Object.keys(R).length);
for (const id in R) {
  const r = R[id];
  if (!r || !r.可) continue;
  if ((r.输入 || []).some(x => x.n === '酒虫' || x.n === '月光蛊') && r.转数 <= 2) {
    console.log(id, r.配方名, '| 输入', JSON.stringify(r.输入), '| 材料', JSON.stringify(r.材料), '| 率', r.率, '| 转', r.转数, '| 石', r.石, '真元', r.真元, '| 日', r.日);
  }
}