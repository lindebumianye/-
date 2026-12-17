/* 第 15 批：点位整体贴图 · 清单生成器（B1 水系 11 名）
   从 engine.js 的 WORLD.grid 现算每个点位的 blob（点位名 + 点位名·深处）
   包围盒与格数，写 styles/place_art/manifest.json（生成器/校验用；运行时自行现算同算法）。
   跑法：node tools/建点位图清单.js */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;
const B1 = [
  ['毒水瀑布', 'w01'], ['碧口', 'w02'], ['深水', 'w03'], ['碧湾', 'w04'], ['江湾', 'w05'],
  ['深潭', 'w06'], ['黄口', 'w07'], ['黄湾', 'w08'], ['深淤', 'w09'], ['江口', 'w10'],
  ['黄龙江支流', 'w11']
];
const g = W.grid;
function blob(name) {
  const set = new Set([name, name + '·深处']);
  let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1, n = 0, deep = 0;
  for (let r = 0; r < g.length; r++) {
    const row = g[r];
    for (let c = 0; c < row.length; c++) {
      const t = row[c];
      if (set.has(t)) {
        n++;
        if (t !== name) deep++;
        if (r < r0) r0 = r; if (r > r1) r1 = r;
        if (c < c0) c0 = c; if (c > c1) c1 = c;
      }
    }
  }
  if (!n) return null;
  // 邻格分类：水域邻格（江/海/浅滩/渡口）不算岸；邻接陆地的 blob 格记为岸格 'B'，其余 '#'
  const WATER = new Set([...(W.RIVER_NAMES || []), '浅滩', '黄龙江入海口']);
  const isWater = (t) => !!t && (WATER.has(t) || /江|渡口|海/.test(t));
  const mask = [];
  for (let r = r0; r <= r1; r++) {
    let line = '';
    for (let c = c0; c <= c1; c++) {
      if (!set.has(g[r][c])) { line += '.'; continue; }
      let bank = false;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = g[r + dr] && g[r + dr][c + dc];
        if (!set.has(t) && !isWater(t)) { bank = true; break; }
      }
      line += bank ? 'B' : '#';
    }
    mask.push(line);
  }
  return { slug: '', r0, c0, w: c1 - c0 + 1, h: r1 - r0 + 1, 边缘格数: n - deep, 深处格数: deep, 总格数: n, mask };
}
const out = { 版本: 1, 批次: 'B1 水系', 格像素: { dark: 40, qingyan: 40, pixel_a: 16 }, 点位: {} };
for (const [name, slug] of B1) {
  const b = blob(name);
  if (!b) { console.error('missing blob', name); process.exit(1); }
  b.slug = slug;
  out.点位[name] = b;
  console.log(slug, name, 'r' + b.r0, 'c' + b.c0, b.w + 'x' + b.h, '格数=' + b.总格数, '(边缘' + b.边缘格数 + ' 深处' + b.深处格数 + ')');
}
const dir = path.join(ROOT, 'styles', 'place_art');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(out, null, 1) + '\n', 'utf8');
console.log('written styles/place_art/manifest.json');