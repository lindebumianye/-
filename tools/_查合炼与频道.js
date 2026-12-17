const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const gu = require('E:/安卓工程/tools/_guReader.js').loadGu('E:/安卓工程/engine.js');
const EQs = fs.readFileSync('E:/安卓工程/engine.js', 'utf8').slice(fs.readFileSync('E:/安卓工程/engine.js', 'utf8').indexOf('GU_EQUIP = ') + 11, fs.readFileSync('E:/安卓工程/engine.js', 'utf8').indexOf('};', fs.readFileSync('E:/安卓工程/engine.js', 'utf8').indexOf('GU_EQUIP = ')) + 1);
const EQ = JSON.parse(EQs);

console.log('=== 四条蛊现状 ===');
for (const nm of ['书虫', '纸鹤蛊', '幡然蛊', '浪子蛊', '浪子']) {
  const c = d['蛊虫'].find(x => x['名称'] === nm);
  console.log('\n【' + nm + '】图鉴:' + (c ? c['转数'] + '转 ' + c['流派'] + ' | ' + c['描述'].slice(0, 90) : '❌无'));
  console.log('  GU_BATTLE:' + (gu[nm] ? '有' : '无') + ' | GU_EQUIP:' + (EQ[nm] ? JSON.stringify(EQ[nm]).slice(0, 120) : '无'));
}
const similar = d['蛊虫'].filter(x => /浪子|拆解|幡然/.test(x['名称'])).map(x => x['名称']);
console.log('\n名字带浪子/拆解/幡然的：' + similar.join('、'));

console.log('\n=== 合炼相关分支 ===');
const lit = ['refine_start', 'gu_refine', 'gu_craft', 'refineCheck', 'refineRoll', 'freeRefine', '自由合炼'];
for (const k of lit) {
  const n = sv.split(k).length - 1;
  if (n) {
    const i = sv.indexOf(k);
    console.log('\n[' + k + '] ' + n + ' 处，首次行 ' + sv.slice(0, i).split('\n').length);
    console.log('  ' + sv.slice(Math.max(0, i - 100), i + 220).replace(/\r?\n/g, ' ⏎ '));
  }
}
console.log('\n=== 世界频道 ===');
const i2 = sv.indexOf("case 'world_chat'");
if (i2 > 0) console.log(sv.slice(i2, i2 + 900));