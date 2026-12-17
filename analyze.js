// 解析 .cpuprofile：按 self time 排序热函数
const fs = require('fs');
const file = process.argv[2];
const prof = JSON.parse(fs.readFileSync(file, 'utf8'));
const nodes = new Map();
for (const n of prof.nodes) nodes.set(n.id, n);
const self = new Map();
const samples = prof.samples || [], deltas = prof.timeDeltas || [];
let total = 0;
for (let i = 0; i < samples.length; i++) {
  const d = (deltas[i] || 0) / 1000;   // ms
  total += d;
  const id = samples[i];
  self.set(id, (self.get(id) || 0) + d);
}
const rows = [];
for (const [id, ms] of self) {
  const n = nodes.get(id); if (!n) continue;
  const f = n.callFrame;
  const name = (f.functionName || '(anon)') + ' @ ' + (f.url || '').replace(/^.*[\\/]/, '') + ':' + (f.lineNumber + 1);
  rows.push({ name, ms: Math.round(ms), pct: (ms / total * 100) });
}
rows.sort((a, b) => b.ms - a.ms);
// 按函数名聚合（跨调用点）
const byName = new Map();
for (const r of rows) {
  const k = r.name.split(' @ ')[0] + ' @ ' + r.name.split(' @ ')[1].split(':')[0];
  byName.set(k, (byName.get(k) || 0) + r.ms);
}
const agg = [...byName].map(([name, ms]) => ({ name, ms, pct: Math.round(ms / total * 1000) / 10 }))
  .sort((a, b) => b.ms - a.ms);
console.log('总样本时长 ' + Math.round(total) + 'ms，节点 ' + prof.nodes.length);
console.log('--- 按函数聚合 self time Top 22 ---');
for (const r of agg.slice(0, 22)) console.log(String(r.pct).padStart(5) + '%  ' + String(r.ms).padStart(6) + 'ms  ' + r.name);