const fs = require('fs');
const f = process.argv[2] || 'E:/安卓工程/server/client.html';
const s = fs.readFileSync(f, 'utf8');
const L = s.split('\n');
for (const key of ['QM_MAT_PATCH', 'QM_MAT_DEL', 'QM_RECIPE_PATCH', 'GU_CRAFT_DATA']) {
  console.log('\n==== ' + key);
  L.forEach((l, i) => {
    if (!l.includes(key)) return;
    if (l.length > 1200) {
      // 长行只打印非赋值处出现
      const idxs = [];
      let p = 0;
      while ((p = l.indexOf(key, p)) >= 0) { idxs.push(p); p += key.length; }
      const lineNo = i + 1;
      if ([457, 20408, 20409, 20410, 20414].includes(lineNo)) { console.log(' 行' + lineNo + ' (长行定义)'); return; }
      console.log(' 行' + lineNo + ' 出现' + idxs.length + '次: ' + idxs.slice(0, 4).map(p => l.slice(Math.max(0, p - 100), p + 120)).join(' ‖ '));
    } else {
      console.log(' 行' + (i + 1) + ' ' + l.trim().slice(0, 500));
    }
  });
}