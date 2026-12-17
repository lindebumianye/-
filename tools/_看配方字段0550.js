const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const rt = rd('server/自创蛊_运行时.json');
const R = rt.配方, mats = rt.材料;
['HL009', 'HL029', 'HL030', 'HL068', 'HL072', 'HL091', 'HL011', 'HL044', 'HL124', 'HL003'].forEach(id => {
  const r = R[id];
  if (!r) return console.log(id + ' 不存在');
  console.log('--- ' + id + ' ' + r['配方名'] + ' 输出=' + r['输出蛊虫']);
  console.log('  输入蛊虫解析: ' + JSON.stringify(r['输入蛊虫解析']));
  console.log('  输入材料: ' + JSON.stringify(r['输入材料']));
  console.log('  输入类别: ' + JSON.stringify(r['输入类别']));
});
console.log('\n月兰精液 in mats:', !!mats['月兰精液'], ' 血瑰:', !!mats['血瑰'], ' 元石:', !!mats['元石']);
console.log('材料键样例:', Object.keys(mats).slice(0, 12).join(' / '));