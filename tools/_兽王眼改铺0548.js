// 兽王眼：首领专属，不上任何商铺（含行商）
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');
const doc = rd('材料总表.json');
const CN = ['', '一', '二', '三', '四', '五'];
let n = 0;
Object.values(doc.材料).forEach(m => {
  if (!m.兽王眼) return;
  const T = Number(m.转数) || 1;
  m.商铺 = { 买价: 0, 卖价: 120 * T, 常驻: false, 来源: '首领专属 · 不上架' };
  m.获取文案 = '【' + CN[T] + '转·精】掉落：' + (m.点位 || '') + '·' + (m.首领 || '') + '（首领 · 35% · 同转以下才掉）；购买：无（首领专属，不上架）';
  n++;
});
doc.口径.兽王眼 = '每个首领一只「XX眼」，转数=该首领所在点位转数；只走首领掉落，不上架；九眼酒虫需任意九颗';
wr('材料总表.json', doc);
console.log('兽王眼改为首领专属 ' + n + ' 条');
console.log('样本：' + doc.材料['蜂王眼'].获取文案);