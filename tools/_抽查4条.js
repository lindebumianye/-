const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const cxIdx = {}; cx.forEach(x => cxIdx[x['名称']] = x);
const bt = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];

const NAMES = ['白豕蛊', '黑豕蛊', '白银舍利蛊', '熊力蛊'];
for (const nm of NAMES) {
  const g = gu[nm], x = cxIdx[nm], b = bt[nm];
  console.log('\n' + '='.repeat(60));
  console.log('【' + nm + '】' + (x ? ' 图鉴有' : ' 图鉴无') + (g ? ' / engine 有' : ' / engine 无') + (b ? ' / 战斗表有' : ' / 战斗表无'));
  if (x) {
    console.log('  转数: ' + x['转数'] + ' · 流派: ' + (x['流派'] || '—'));
    console.log('  真元: ' + x['真元'] + ' · 冷却: ' + x['冷却']);
    console.log('  效果: ' + (x['效果'] || '（空）'));
    console.log('  描述: ' + (x['描述'] || x['机制陈述'] || '（空）'));
    console.log('  effects: ' + JSON.stringify(x['effects'] || []));
  }
  if (g && (!x || JSON.stringify(g.effects) !== JSON.stringify(x['effects']))) {
    console.log('  engine effects: ' + JSON.stringify(g.effects || []));
  }
}