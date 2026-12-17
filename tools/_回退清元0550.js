// 单只回退：清元俑蛊 的六维回到 v0.5.49 前口径（保住 3 转自由可炼），并把 HL115 的基数校验摘掉
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const cur = rd('server/自创蛊_运行时.json');
const old = rd('.backup_配方规整_20261215/运行时_对齐前.json');
const T = '清元俑蛊';
const a = cur.原型[T], b = old.原型[T];
['F', 'M', 'R', 'S', '主元素', '主元素值', '必需元素', '元素需求数', '基数依据'].forEach(k => { if (b[k] !== undefined) a[k] = b[k]; else delete a[k]; });
delete cur.配方.HL115['基数校验'];
cur.配方.HL115['成功率'] = 0.93;
cur.配方.HL115['备注'] = (cur.配方.HL115['备注'] || '') + ' ｜ v0.5.50：本配方投料层级偏低（V.T≈1.8 对 3 转），若按投料定档会把清元俑蛊压成 2 转可炼，故不做基数对齐，保留基准成功率 93%。';
fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(cur, null, 1), 'utf8');
console.log('已回退 ' + T + ' 六维，并摘除 HL115 基数校验');