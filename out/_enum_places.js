// L3 点位整图：枚举 PLACE_AREAS，剔除已做 11 处与两座大城，出剩余批次清单 + slug 规划
const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD, g = W.grid;
const man = require('E:/安卓工程/styles/place_art/manifest.json');
const done = new Set(Object.keys(man.点位));
// 两座大城：现有风格保留，不做点位整图
const SKIP = new Set(['商家·商家城', '铁家·万程山']);

function blob(name) {
  const deep = name + '·深处';
  let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1, n = 0;
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
    const t = g[r][c];
    if (t === name || t === deep) {
      n++; if (r < r0) r0 = r; if (r > r1) r1 = r; if (c < c0) c0 = c; if (c > c1) c1 = c;
    }
  }
  return n ? { r0, c0, w: c1 - c0 + 1, h: r1 - r0 + 1, n } : null;
}

const byCat = {};
let slug = 12;
const rows = [];
for (const [name, a] of Object.entries(W.PLACE_AREAS)) {
  if (done.has(name) || SKIP.has(name)) continue;
  const b = blob(name);
  if (!b) { console.error('blob 缺失', name); continue; }
  const s = 'w' + String(slug++).padStart(2, '0');
  (byCat[a.类别] = byCat[a.类别] || []).push({ name, slug, cat: a.类别, ...b, 深处: a.深处格数 || 0 });
}
for (const cat of Object.keys(byCat)) {
  const arr = byCat[cat].sort((x, y) => x.n - y.n);
  console.log('\n== ' + cat + ' (' + arr.length + ') ==');
  for (const x of arr) console.log(`${x.slug}  ${x.name}  ${x.w}x${x.h}  格=${x.n}`);
}
console.log('\n剩余合计:', Object.values(byCat).reduce((s, a) => s + a.length, 0));
