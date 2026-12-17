const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const SKIP = /[\\/](node_modules|\.git|build|_定版备份|\.backup|_mine_|_online_|_弃用|契约|\.probe|\.tmp_restore|runtime\\_release|hotfix)[\\/]/i;
const hits = [];
function walk(d, depth) {
  if (depth > 4) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (SKIP.test(p + path.sep)) continue;
    if (e.isDirectory()) { walk(p, depth + 1); continue; }
    if (!/\.(json|js|html|md|txt)$/i.test(e.name)) continue;
    const st = fs.statSync(p);
    if (st.size > 20000000) continue;
    const s = fs.readFileSync(p, 'utf8');
    const n = s.split('月兰坡').length - 1;
    if (n) hits.push([p.replace(ROOT + '\\', ''), n, st.size]);
  }
}
walk(ROOT, 0);
hits.sort((a, b) => b[1] - a[1]);
for (const [p, n, sz] of hits) console.log(String(n).padStart(4), String(sz).padStart(9), p);