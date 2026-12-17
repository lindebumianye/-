const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const N = ['火油蛊', '画意蛊', '焦雷土豆蛊', '赶尸蛊', '冰爆蛊', '星芽蛊', '木本蛊', '水源蛊', '浑金蛊', '熊豪蛊', '爆燃蛊', '璞玉蛊', '曝光蛊', '棕熊本力蛊', '骨翼蛊', '御鹤蛊', '血幕天华蛊'];
const idx = {}; doc['蛊虫'].forEach(x => idx[x['名称']] = x);
for (const n of N) {
  const x = idx[n];
  if (!x) { console.log(n.padEnd(10) + ' 图鉴缺'); continue; }
  console.log(n.padEnd(10) + ' 图鉴 转' + x['转数'] + ' 真元=' + x['真元'] + ' 冷却=' + x['冷却'] + ' 流派=' + x['流派']);
}