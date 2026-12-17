const fs = require('fs');
const p = 'E:/安卓工程/更新说明.md';
let s = fs.readFileSync(p, 'utf8');
const a = '**当前线上版本：v0.5.39**';
if (!s.includes(a)) { console.log('⚠ 头部版本行没找到，跳过'); process.exit(0); }
const start = s.indexOf(a);
const end = s.indexOf('\n', start);
const head = '**当前线上版本：v0.5.45**（服务端 `/opt/qms`，pm2 进程 `qms`）。1~5 转内容线当前状态：材料 473 条（转分布 141/120/95/60/57，寨铺常驻 1~3 转 / 城内材料铺 1~5 转 / 行商刷 4~5 转）、自由合炼原型 668 条、限料口径可用蛊 611/611。v0.5.45 新增「N 转蛊只能用 ≤N 转材料」硬闸门，并补 16 条低转底档料填平缺口。';
s = s.slice(0, start) + head + s.slice(end);
fs.writeFileSync(p, s, 'utf8');
console.log('头部已更新，字节', fs.statSync(p).size);