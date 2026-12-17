// 纯单核基准：与本机同脚本对比，得到线上/本机单核性能比
const fs = require('fs');
const path = process.argv[2] || 'server/自创蛊_运行时.json';
const raw = fs.readFileSync(path, 'utf8');
// 预热
for (let i = 0; i < 3; i++) JSON.parse(raw);
const t0 = process.hrtime.bigint();
let n = 0;
while (Number(process.hrtime.bigint() - t0) < 2e9) { JSON.parse(raw); n++; }
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
// 再加一段纯算术，避免只测 IO
const t1 = process.hrtime.bigint();
let x = 0, k = 0;
while (Number(process.hrtime.bigint() - t1) < 1e9) { x += Math.sqrt(k++); }
console.log(JSON.stringify({
  parsePerSec: Math.round(n / (ms / 1000)),
  bytes: raw.length,
  arithPerSecM: Math.round(k / 1e6),
  cpu: require('os').cpus()[0].model
}));