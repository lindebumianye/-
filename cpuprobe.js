// 服务端进程内采样：CPU 核数 + RSS + 事件循环延迟（用 node -r 预加载，不改业务代码）
const fs = require('fs');
const out = process.env.CPU_LOG || 'E:\\压测\\cpu.log';
fs.writeFileSync(out, '');
let last = process.cpuUsage(), lastT = Date.now();
const lags = [];
let lagPrev = Date.now();

setInterval(() => {
  const now = Date.now();
  lags.push(Math.max(0, now - lagPrev - 50));
  if (lags.length > 50) lags.shift();
  lagPrev = now;
}, 50);

const timer = setInterval(() => {
  const u = process.cpuUsage(last), t = Date.now();
  const dt = (t - lastT) / 1000;
  if (dt <= 0) return;
  const cores = (u.user + u.system) / 1e6 / dt;
  const mem = process.memoryUsage();
  const sl = lags.slice().sort((a, b) => a - b);
  const p95 = sl.length ? sl[Math.floor(sl.length * 0.95)] : 0;
  const mx = sl.length ? sl[sl.length - 1] : 0;
  fs.appendFileSync(out, JSON.stringify({
    t, cores: Math.round(cores * 1000) / 1000,
    rssMB: Math.round(mem.rss / 1048576 * 10) / 10,
    heapMB: Math.round(mem.heapUsed / 1048576 * 10) / 10,
    loopP95: p95, loopMax: mx
  }) + '\n');
  last = process.cpuUsage(); lastT = t;
}, 1000);
timer.unref && timer.unref();

// 需要落 --cpu-prof 时：到点自己优雅退出，让 V8 把 profile 写完
if (process.env.AUTO_EXIT) {
  setTimeout(() => { try { fs.appendFileSync(out, '{"exit":1}\n'); } catch (e) {} process.exit(0); },
    Number(process.env.AUTO_EXIT) * 1000);
}