const fs = require('fs');
const b = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫加强表.json', 'utf8').replace(/^\uFEFF/, ''));
const arr = b['蛊虫'];
for (const nm of ['十斤之力蛊', '一钧之力蛊']) {
  const x = arr.find(i => i['名称'] === nm);
  console.log('\n【' + nm + '】');
  console.log(JSON.stringify(x, null, 1));
}
const d = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('\n\n=== 8 条引擎无落点的图鉴条目 ===');
const tool = require('E:/安卓工程/tools/_guReader.js');
const gu = tool.loadGu('E:/安卓工程/engine.js');
const EQS = JSON.parse(fs.readFileSync('E:/安卓工程/engine.js', 'utf8').slice(
  fs.readFileSync('E:/安卓工程/engine.js', 'utf8').indexOf('GU_EQUIP = ') + 11).split(';\r\n')[0].split(';')[0]);
for (const nm of ['书虫', '纸鹤蛊', '白莲巨蚕蛊', '藤讯蛊', '饭袋草蛊', '幡然蛊', '酒囊花蛊', '灵光一闪蛊']) {
  const x = d['蛊虫'].find(i => i['名称'] === nm);
  console.log('\n【' + nm + '】' + (x ? x['转数'] + '转 ' + x['流派'] + ' | ' + x['校订状态'] : '图鉴无'));
  if (x) console.log('  描述: ' + String(x['描述']).slice(0, 130));
}