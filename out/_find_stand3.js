const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const cr = 270, cc = 160;
let best = null, bd = 1e9;
for (let dr = -8; dr <= 8; dr++) for (let dc = -6; dc <= 6; dc++) {
  const r = cr + dr, c = cc + dc;
  if (!E.passableWorld(r, c)) continue;
  const d = dr * dr + dc * dc;
  if (d < bd && W.grid[r][c] !== '黄龙江支流') { bd = d; best = [r, c, W.grid[r][c]]; }
}
console.log(JSON.stringify(best));