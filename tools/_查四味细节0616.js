const fs = require('fs');
const names = ['酸甜苦辣四味美酒', '酸甜苦辣四味美酒（三转）', '酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'];
const mt = JSON.parse(fs.readFileSync('E:/安卓工程/材料总表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('材料总表 keys', Object.keys(mt), '材料数', Object.keys(mt.材料).length);
for (const n of names) console.log('\n[总表]', n, JSON.stringify(mt.材料[n], null, 1));
const rt = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8'));
console.log('\n运行时 keys', Object.keys(rt), '材料数', Object.keys(rt.材料).length);
for (const n of names) console.log('\n[运行时材料]', n, JSON.stringify(rt.材料[n]));
console.log('\n配方 keys', Object.keys(rt.配方).slice(0, 5), 'len', Object.keys(rt.配方).length);
for (const id of ['HL001', 'HL134']) {
  console.log('\n[配方]', id, JSON.stringify(rt.配方[id], null, 1));
  console.log('[配方目标]', id, JSON.stringify(rt.配方目标 && rt.配方目标[id], null, 1));
}
// 搜索运行时里其它引用
const s = fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8').split('\n');
s.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log('运行时行', i + 1, l.trim().slice(0, 240)); });
// 引擎
const e = fs.readFileSync('E:/安卓工程/engine.js', 'utf8').split('\n');
e.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log('\n引擎行', i + 1, l.trim().slice(0, 500)); });
// 客户端
for (const f of ['E:/安卓工程/server/client.html']) {
  const c = fs.readFileSync(f, 'utf8').split('\n');
  c.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log('\n客户端行', i + 1, l.trim().slice(0, 400)); });
}