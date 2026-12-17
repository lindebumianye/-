const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/材料总表.json', 'utf8');
const L = s.split('\n');
L.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log('总表行' + (i + 1) + ':', l.trim().slice(0, 220)); });
const j = JSON.parse(s.replace(/^\uFEFF/, ''));
console.log('\n统计:', JSON.stringify(j.统计, null, 1));
console.log('\n口径:', JSON.stringify(j.口径, null, 1).slice(0, 2000));
console.log('\n三皇五帝酒 总表存在:', !!j.材料['三皇五帝酒'], '人窍存在:', !!j.材料['人窍']);
for (const n of ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒']) console.log(' 有', n, !!j.材料[n]);
// 谁引用了酸甜苦辣四味美酒？搜索材料总表所有字段
console.log('\n来源/描述引用:', JSON.stringify(j).split('酸甜苦辣四味美酒').length - 1);
// 检查"味道"相关：还有没有别的"四味"材料
console.log(Object.keys(j.材料).filter(k => k.includes('味') || k.includes('酒')).join('、'));