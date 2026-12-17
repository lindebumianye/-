const fs = require('fs');
const f = process.argv[2];
const s = fs.readFileSync(f, 'utf8');
const L = s.split('\n');
console.log(f, 'bytes', Buffer.byteLength(s), 'lines', L.length);
const pats = ['#modal.qm-full .jd-right', '#modal.qm-full .jd-grid', '#modal.qm-full .jd-info', '#modal.qm-full .jd-putlist', 'QM_MAT_PATCH_BEGIN', 'QM_MAT_PATCH_END', 'window.QM_MAT_DEL', 'window.QM_RECIPE_PATCH', '已投 \'+items().length', '已投 \'+items().length+\' 种 / 8 格', '@media (max-height:430px)', '/*QM_MAT_PATCH_BEGIN*/'];
for (const p of pats) {
  const hit = [];
  L.forEach((l, i) => { if (l.includes(p)) hit.push((i + 1) + ': ' + l.trim().slice(0, 260)); });
  console.log('\n[' + p + ']', hit.length ? '\n  ' + hit.join('\n  ') : '无');
}