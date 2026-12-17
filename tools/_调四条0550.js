const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const MT = rd('材料总表.json').材料;
const pool = Object.assign({}, rt.材料, rt.原型);
const elN = e => String(e || '').replace(/道$/, '');
['风画绢（二转）', '星轨砂（二转）', '兽王精血', '阵纹石（二转）', '地极天罡', '风羽'].forEach(n => {
  const m = MT[n];
  console.log(n, m ? 'T' + m['转数'] + ' 主' + m['主元素'] + ' E' + JSON.stringify(m.E) + ' w' + (Number(m['转数']) * (1 + Number(m.R) * 0.2)).toFixed(2) + ' 买' + (m['商铺'] || {}).买价 : '不存在');
});
const test = {
  HL098: ['忆念蛊', '画意蛊', '山盟蛊', '竹青粉', '幻竹叶', '魂丝', '风画绢（二转）'],
  HL099: ['星轨砂', '雷磁核', '蛊蜕', '星轨砂（二转）'],
  HL129: ['血瑰蛊', '三步芳草蛊', '花灵露', '血砂', '兽王精血'],
  HL130: ['阵心蛊', '酒虫', '浊酒', '元石', '阵纹石（二转）', '地极天罡']
};
Object.keys(test).forEach(id => {
  const r = rt.配方[id], tp = rt.原型[r['输出蛊虫']];
  const items = test[id].map(n => ({ 名称: n, 数量: 1 }));
  const V = A.calcPoolVector(items, pool, {});
  const g = A.elementGate(V, tp, {});
  console.log('\n' + id + ' ' + r['输出蛊虫'] + ' 主=' + tp['主元素'] + ' 需=' + JSON.stringify(tp['必需元素']));
  console.log('  V 主=' + V['主元素'] + V['主元素值'] + ' E=' + JSON.stringify(Object.fromEntries(Object.entries(V.E).sort((a, b) => b[1] - a[1]))));
  console.log('  闸门: ' + JSON.stringify(g));
});