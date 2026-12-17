const fs = require('fs');
const T = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8'));
for (const p of T.历练点.filter(x => x.类型 === '江滩')) {
  console.log('== ' + p.名称 + ' / ' + p.推荐档位);
  for (const m of p.普通怪) console.log('   普通 ' + m.名称 + ' · ' + m.特点 + ' · ' + m.掉落.join('/'));
  if (p.首领) console.log('   首领 ' + p.首领.名称 + ' · ' + p.首领.首领特性 + ' · 附带 ' + p.首领.附带 + ' · ' + p.首领.掉落.join('/'));
}