// 0616i：检查 月光蛊 在 自创蛊_运行时.json 的材料/投料视图/禁投视图/原型 里的条目
const fs = require('fs');
const J = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8'));
console.log('顶层键:', Object.keys(J).join(','));
for (const k of ['材料', '投料视图', '禁投视图', '原型']) {
  const t = J[k] || {};
  console.log(k, '条数', Object.keys(t).length, '| 月光蛊:', t['月光蛊'] ? JSON.stringify(t['月光蛊']).slice(0, 400) : '无');
}
console.log('禁投视图名单:', Object.keys(J['禁投视图'] || {}).join('、'));
// 检查所有 可作材料===false 的条目
const falses = [];
for (const k of Object.keys(J['投料视图'] || {})) if (J['投料视图'][k]['可作材料'] === false) falses.push(k);
console.log('投料视图里 可作材料===false:', falses.join('、') || '无');
const falses2 = [];
for (const k of Object.keys(J['材料'] || {})) if (J['材料'][k]['可作材料'] === false) falses2.push(k);
console.log('材料里 可作材料===false:', falses2.join('、') || '无');
// 客户端数据块
const html = fs.readFileSync('E:/安卓工程/_本轮修正_20261216_本命蛊/前/client.html', 'utf8');
const i = html.indexOf('<script id="qm3jData"');
console.log('client qm3jData @', i, '片段:', JSON.stringify(html.slice(i, i + 200)));