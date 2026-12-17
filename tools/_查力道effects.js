const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const obj = loadGu('E:/安卓工程/engine.js');
const N = ['白豕蛊', '粉豕蛊', '花豕蛊', '黄骆天牛蛊', '龙丸蛐蛐蛊', '蛮力天牛蛊', '熊力蛊', '搏斗蛊', '大力蛊', '旋踵蛊', '白象元力蛊', '驰马骏力蛊', '黑蟒缠力蛊', '石龟负力蛊', '熊豪蛊', '蓄力蛊', '自力更生蛊', '大力屙屎蛊', '狂暴蛊', '奋战蛊', '龙胆蛊', '龙力蛊'];
for (const n of N) {
  const g = obj[n];
  console.log(n + ' (' + g['转数'] + '转) 持续=' + g['持续'] + ' 消耗自身=' + g['消耗自身']);
  console.log('  ' + JSON.stringify(g.effects));
}