// 用法: node _tp.js <r> <c> [account]
const { DatabaseSync } = require('node:sqlite');
const E = require('E:/压测/服_新系统/engine.js');
const acc = process.argv[4] || 'skinview01';
let r = Number(process.argv[2]), c = Number(process.argv[3]);
// 找最近的可站立格
const W = E.WORLD;
if (!E.passableWorld(r, c)) {
  let best = null, bd = 1e9;
  for (let dr = -6; dr <= 6; dr++) for (let dc = -6; dc <= 6; dc++) {
    const rr = r + dr, cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= W.rows || cc >= W.cols) continue;
    if (!E.passableWorld(rr, cc)) continue;
    const d = dr * dr + dc * dc;
    if (d < bd) { bd = d; best = [rr, cc]; }
  }
  console.log('target not passable, snap to', best);
  [r, c] = best;
}
const db = new DatabaseSync('E:/压测/服_新系统/server/data/qingmao.db');
const row = db.prepare('SELECT snapshot FROM players WHERE account_id=?').get(acc);
const p = JSON.parse(row.snapshot);
console.log('old pos', p.mapR, p.mapC, 'tile', W.grid[p.mapR][p.mapC], '-> new', r, c, 'tile', W.grid[r][c]);
p.mapR = r; p.mapC = c; p.moving = false; p.pathQueue = []; p.fight = null; p.dead = false; p.koPending = false;
db.prepare('UPDATE players SET snapshot=? WHERE account_id=?').run(JSON.stringify(p), acc);
db.close();
console.log('OK');