const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const codex = rd('修订图鉴数据.json');
const rt = rd('server/自创蛊_运行时.json');
const items = codex.蛊虫 || codex;
const names = new Set(Array.isArray(items) ? items.map(x => x.名称 || x.name || x.n) : Object.keys(items));
const mats = rt.材料, protos = rt.原型;
['三百年寿蛊', '五百年寿蛊', '三更蛊', '雪球蛊', '神游蛊', '人窍', '柳石黄', '天然元泉', '幽影牙', '饭袋草蛊', '饭袋草', '千年寿蛊', '极乐雪蝠群', '八荒血粉', '青泽腐土'].forEach(n => {
  console.log(n.padEnd(6) + ' 图鉴:' + (names.has(n) ? '有' : '无') + '  原型:' + (protos[n] ? 'T' + protos[n].T : '无') + '  材料:' + (mats[n] ? 'T' + mats[n].T : '无'));
});
console.log('\n图鉴条数 ' + names.size + ' / 原型 ' + Object.keys(protos).length + ' / 材料 ' + Object.keys(mats).length);
// 寿蛊系在图鉴里的名字
console.log('含寿蛊的图鉴条目:', [...names].filter(n => /寿蛊/.test(n)).join('、'));
console.log('含饭袋的条目:', [...names].filter(n => /饭袋/.test(n)).join('、'), '| 材料:', Object.keys(mats).filter(n => /饭袋/.test(n)).join('、'));