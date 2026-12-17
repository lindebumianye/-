const fs = require('fs');
const J = JSON.parse(fs.readFileSync('E:/安卓工程/怪物战斗表现.json', 'utf8'));
const seen = {};
for (const n of Object.keys(J.怪物)) {
  for (const t of (J.怪物[n].traits || [])) {
    if (!seen[t.type]) seen[t.type] = { sample: t, raw: J.怪物[n].原文, mob: n, count: 0 };
    seen[t.type].count++;
  }
}
for (const k of Object.keys(seen)) console.log(k, '×' + seen[k].count, '|', JSON.stringify(seen[k].sample), '|', seen[k].raw.slice(0, 60));