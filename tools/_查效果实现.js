const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = s.indexOf('function applyGuEffects');
const blk = s.slice(i, i + 12000);
for (const k of ['reflect', 'mark', 'extra_action', 'immune_status', 'status', 'tame', 'summon', 'cleanse', 'pierce']) {
  const p = blk.indexOf("'" + k + "'");
  if (p < 0) { console.log('--- ' + k + ' 未找到'); continue; }
  console.log('--- ' + k + ' ---');
  console.log(blk.slice(Math.max(0, p - 120), p + 240).replace(/\n/g, ' '));
  console.log();
}