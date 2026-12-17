const fs = require('fs');
const base = 'E:/安卓工程/';
// 材料获取方式
{
  const j = JSON.parse(fs.readFileSync(base + '材料获取方式.json', 'utf8'));
  console.log('【材料获取方式】统计', JSON.stringify(j.统计));
  console.log(' 键存在', Object.keys(j.获取方式).filter(k => k.includes('四味美酒')));
}
// 新增材料掉落明细
{
  const j = JSON.parse(fs.readFileSync(base + '新增材料掉落明细.json', 'utf8'));
  console.log('\n【掉落明细】keys', Object.keys(j), '数量', j.数量);
  const L = fs.readFileSync(base + '新增材料掉落明细.json', 'utf8').split('\n');
  L.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log(' 行' + (i + 1) + ' ' + l.trim().slice(0, 260)); });
  console.log(' 按材料 keys含四味:', Object.keys(j.按材料 || {}).filter(k => k.includes('四味美酒')));
  console.log(' 按怪名 云狸:', JSON.stringify(j.按怪名['云狸']));
  console.log(' 2u补挂点含四味条数:', (j['2u补挂点'] || []).filter(x => x.m.includes('四味美酒')).length, JSON.stringify((j['2u补挂点'] || []).find(x => x.m.includes('四味美酒'))));
  console.log(' 2u补挂材料含四味:', (j['2u补挂材料'] || []).filter(x => x.includes('四味美酒')));
  console.log(' 条目含四味:', (j.条目 || []).filter(x => x.材料名 && x.材料名.includes('四味美酒')).length);
}
// 材料名录
{
  const j = JSON.parse(fs.readFileSync(base + '材料名录.json', 'utf8'));
  console.log('\n【材料名录】keys', Object.keys(j), '总数', j.总数, '按转数', JSON.stringify(j.按转数), '材料len', j.材料.length);
  const arr = j.材料.filter(x => x.名称.includes('四味美酒'));
  console.log(' 四味条目:', JSON.stringify(arr, null, 0));
  const others = j.材料.filter(x => ['三皇五帝酒', '人窍', '九目兽王珠', '血瑰'].includes(x.名称)).map(x => x.名称);
  console.log(' 仍含旧删条目:', others.join('、') || '无');
  const md = fs.readFileSync(base + '材料名录.md', 'utf8').split('\n');
  md.forEach((l, i) => { if (l.includes('四味美酒')) console.log(' md行' + (i + 1) + ': ' + l.slice(0, 300)); });
  console.log(' md头8行:', md.slice(0, 8).join(' | '));
}
// 合炼配方表
{
  const j = JSON.parse(fs.readFileSync(base + '合炼配方表.json', 'utf8'));
  console.log('\n【合炼配方表】统计', JSON.stringify(j.统计).slice(0, 400));
  console.log(' 配方 HL001 输入:', JSON.stringify(j.配方.HL001.输入材料), j.配方.HL001.成功率);
  console.log(' 配方 HL134 输入:', JSON.stringify(j.配方.HL134.输入材料), j.配方.HL134.成功率);
  console.log(' 2v keys', Object.keys(j['2v'] || {}).slice(0, 10));
}
// 固定配方基数表
{
  const md = fs.readFileSync(base + '固定配方基数表.md', 'utf8').split('\n');
  console.log('\n【固定配方基数表】头10行:\n' + md.slice(0, 12).join('\n'));
  md.forEach((l, i) => { if (l.includes('酸甜苦辣四味美酒')) console.log(' 行' + (i + 1) + ': ' + l); });
}