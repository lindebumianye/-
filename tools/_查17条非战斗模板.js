const fs = require('fs');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const bt = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
const NAMES = ['三步芳草蛊', '血瑰蛊', '镇魔铁索蛊', '松针蛊', '豪夺蛊', '定星蛊', '马到成功蛊', '乐山乐水蛊', '合魂蛊', '呕心婴泣蛊', '将魂蛊', '怨魂蛊', '蒙尘蛊', '虎吼蛊', '诗魂蛊', '紫烟蝉', '通天蛊'];
const idx = {}; cx['蛊虫'].forEach(x => idx[x['名称']] = x);
for (const nm of NAMES) {
  const x = idx[nm]; if (!x) { console.log(nm + ' → 图鉴无'); continue; }
  const inBt = bt['蛊虫'][nm] ? '战斗表有' : '非战斗';
  console.log('\n【' + nm + '】' + (x['流派'] || '?') + ' ' + (x['转数'] || '?') + ' 转 · ' + inBt);
  console.log('  效果: ' + (x['效果'] || '').slice(0, 90));
  console.log('  描述: ' + String(x['描述'] || '').slice(0, 160));
}