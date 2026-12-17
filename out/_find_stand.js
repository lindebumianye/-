const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const names = ['毒水瀑布'];
const g = W.grid;
// list passable cells within bbox or near it
const targets = [['毒水瀑布', 262, 75, 17, 15], ['碧口', 96, 405, 9, 9], ['深潭', 197, 76, 9, 9], ['黄龙江支流', 260, 158, 4, 21]];
for (const [name, r0, c0, w, h] of targets) {
  let pass = [];
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) if (E.passableWorld(r, c)) pass.push([r, c, g[r][c]]);
  console.log(name, 'passable in bbox:', pass.length, pass.slice(0, 8).map(p => p.join('/')).join(' '));
  // nearest passable to center
  const cr = r0 + (h >> 1), cc = c0 + (w >> 1);
  let best = null, bd = 1e9;
  for (let dr = -12; dr <= 12; dr++) for (let dc = -12; dc <= 12; dc++) {
    const rr = cr + dr, c2 = cc + dc;
    if (rr < 0 || c2 < 0 || rr >= W.rows || c2 >= W.cols) continue;
    if (!E.passableWorld(rr, c2)) continue;
    const d = dr * dr + dc * dc;
    if (d < bd) { bd = d; best = [rr, c2, g[rr][c2]]; }
  }
  console.log('  center', cr, cc, 'nearest passable:', JSON.stringify(best));
}