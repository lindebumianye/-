const fs = require('fs');
const tool = require('E:/安卓工程/tools/_guReader.js');
const gu = tool.loadGu('E:/安卓工程/engine.js');
const codex = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8'));
const arr = Array.isArray(codex) ? codex : (codex.gu || codex.list || codex.条目 || []);
const NAMES = ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊', '棕熊本力', '豕蛊', '黑白豕蛊'];
const boost = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫加强表.json', 'utf8'));
const barr = boost.gu || boost.list || boost.条目 || [];
console.log('战斗表 ' + Object.keys(gu).length + ' / 图鉴 ' + arr.length + ' / 加强表 ' + barr.length);
for (const nm of NAMES) {
  console.log('\n===== 【' + nm + '】 =====');
  const b = gu[nm];
  console.log('战斗表: ' + (b ? JSON.stringify(b) : '❌ 无'));
  const c = arr.find(x => (x.蛊名 || x.名称 || x.name) === nm);
  if (c) {
    console.log('图鉴: 转' + (c.转数 || c.转) + ' ' + (c.流派 || c.道) + ' | 真元' + (c.真元 ?? c.消耗) + ' 冷却' + (c.冷却 ?? '—'));
    console.log('  效果: ' + (c.效果 || '（空）'));
    console.log('  描述: ' + String(c.描述 || '').slice(0, 160));
  } else console.log('图鉴: ❌ 无');
  const bb = barr.find(x => (x.蛊名 || x.名称 || x.name) === nm);
  console.log('加强表: ' + (bb ? JSON.stringify(bb).slice(0, 200) : '无'));
}