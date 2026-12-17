const fs = require('fs');
const W = 'E:/安卓工程/';
const D = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8'));
const M = D.材料;
const names = Object.keys(M).filter(n => /月兰/.test(n));
console.log('材料含月兰的：', names.join('、'));
for (const n of ['月兰花瓣', '月兰花瓣（二转）', '月兰花瓣（三转）', '月兰花粉', '月兰精液', '月兰蝶后眼']) {
  const m = M[n];
  if (!m) { console.log(n, '（无）'); continue; }
  console.log('\n===== ' + n);
  const c = JSON.parse(JSON.stringify(m));
  console.log(JSON.stringify({ 转数: c.转数, 品相: c.品相, 来源状态: c.来源状态, 来源: c.来源, 商铺: c.商铺, 获取文案: c.获取文案, 旧来源文案: c.旧来源文案 }, null, 1));
}
const L = JSON.parse(fs.readFileSync(W + '材料名录.json', 'utf8'));
console.log('\n材料名录 keys:', Object.keys(L).slice(0, 8).join(','));
const arr = L.材料 || L.名录 || L.list || Object.values(L).find(Array.isArray);
if (arr) { const x = arr.find(o => o.名称 === '月兰花瓣'); console.log('名录 月兰花瓣:', JSON.stringify(x)); }