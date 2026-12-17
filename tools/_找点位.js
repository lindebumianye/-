const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
function show(key, span = 200, max = 4) {
  let i = -1, c = 0;
  console.log('==== ' + key);
  while ((i = S.indexOf(key, i + 1)) !== -1 && c < max) {
    console.log('  [' + i + '] ...' + S.slice(Math.max(0, i - span), i + span).replace(/\n/g, '\\n') + '\n');
    c++;
  }
  if (!c) console.log('  (无)');
}
show('东坡蜂箱', 260, 3);
show('LOCS', 120, 3);
show('地点表', 150, 3);