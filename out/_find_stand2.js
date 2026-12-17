const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
for (const [name, r0, c0, w, h] of [['黄龙江支流', 260, 158, 4, 21], ['黄口', 205, 399, 9, 9], ['深淤', 237, 284, 9, 9]]) {
  let pass = [];
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) if (E.passableWorld(r, c) && W.grid[r][c].startsWith(name)) pass.push([r, c, W.grid[r][c]]);
  const mid = pass[Math.floor(pass.length / 2)];
  console.log(name, 'passInBlob', pass.length, 'mid', JSON.stringify(mid));
}