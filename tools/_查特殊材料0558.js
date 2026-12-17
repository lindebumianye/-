const d = require('E:/安卓工程/材料总表.json');
const arr = Array.isArray(d['材料']) ? d['材料'] : Object.values(d['材料'] || {});
console.log('材料条数', arr.length, '样例键', Object.keys(arr[0]).join(','));
const byName = {};
for (const m of arr) byName[m['名称']] = m;
for (const n of ['鱼胶', '鱼鳞', '蜂蜜', '青竹酒', '猴豪酒', '猴儿酒', '酒糟', '猴儿酒香']) {
  const m = byName[n];
  console.log(n, m ? JSON.stringify({ 转: m['转数'], 品: m['品相'], 元素: m['元素'] || m['流派'], 获取: (m['获取'] || '').slice(0, 60) }) : '（无）');
}