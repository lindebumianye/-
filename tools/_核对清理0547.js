const fs = require('fs');
const W = 'E:/安卓工程/';
const doc = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8').replace(/^\uFEFF/, ''));
const M = doc.材料;
const rt = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8').replace(/^\uFEFF/, '')).材料;
console.log('总表 ' + Object.keys(M).length + ' / 运行时 ' + Object.keys(rt).length);
const notRt = Object.keys(M).filter(k => !rt[k]);
console.log('总表有、运行时没有：' + notRt.join('、'));
const notMat = Object.keys(M).filter(k => M[k].可作材料 === false);
console.log('可作材料=false：' + notMat.join('、'));
const noShop = Object.keys(M).filter(k => !M[k].商铺 || !M[k].商铺.买价);
console.log('无商铺：' + (noShop.length ? noShop.join('、') : '0'));
const noSrc = Object.keys(M).filter(k => !M[k].获取文案 || /未知|占位/.test(M[k].获取文案));
console.log('获取文案缺/含未知：' + (noSrc.length ? noSrc.join('、') : '0'));
console.log('赌石类条目：' + Object.keys(M).filter(k => k.includes('赌石')).join('、') || '无');
console.log('酒类档位：');
['三皇五帝酒', '酸甜苦辣四味美酒', '酸甜苦辣四味美酒（三转）', '五味酒基', '浊酒', '醉仙酿', '陈年佳酿'].forEach(n => {
  if (M[n]) console.log('  ' + n + ' T' + M[n].转数 + ' E=' + JSON.stringify(M[n].E) + ' 价' + (M[n].商铺 || {}).买价);
});
const dup = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
const d2 = JSON.parse(fs.readFileSync(W + '2r数据.json', 'utf8').replace(/^\uFEFF/, ''));
Object.keys(d2.点位掉落池 || {}).forEach(p => {
  const dd = dup(d2.点位掉落池[p]);
  if (dd.length) console.log('2r数据 点位掉落池 ' + p + ' 重复：' + dd.join('、'));
});
const shopNames = Object.keys(d2.基础材料商铺 || {});
console.log('2r商铺 ' + shopNames.length + ' 条');
const mg = JSON.parse(fs.readFileSync(W + '材料图鉴.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('材料图鉴 ' + mg.材料.length + ' 条');