// 血月蛊：补齐月道料（月芒蛊的月 + 血气蛊的血 + 血瑰 + 月兰精液），并把九眼酒虫提到 90%
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const rt = rd('server/自创蛊_运行时.json');
const F = rt.配方;

const hy = F['HL009'];
if (hy) {
  hy['输入材料'] = ['血瑰', '月兰精液'];
  hy['输入材料原文'] = '血瑰×1＋月兰精液×1（血道 + 月道，缺一不可）';
  hy['备注'] = 'v0.5.49：血月蛊必须同时有血道与月道成分，月兰精液补月道，血瑰补血道';
  console.log('· HL009 补月兰精液');
}
const jy = F['HL003'];
if (jy) {
  jy['成功率'] = 0.90;
  jy['基数校验'] = { 阈值: 0.85, 加成: 0, 粗配系数: 0.6, 口径: '九眼是杂投，按平配走基准成功率' };
  console.log('· HL003 九眼酒虫 → 90%');
}
fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 2), 'utf8');