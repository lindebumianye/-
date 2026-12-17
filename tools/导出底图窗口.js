/* 导出底图窗口.js — 把真实地图若干局部窗口（地名 + 材质码 + 路/墙标记）导成 JSON，
   供 tools\预览底图.py 用同一套图集渲染预览。用法：node tools\导出底图窗口.js [窗口半径=8] */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;
const R = parseInt(process.argv[2] || '8', 10);

function find(fn) {
  for (let r = 2; r < W.rows - 2; r++) for (let c = 2; c < W.cols - 2; c++) if (fn(r, c)) return [r, c];
  return null;
}
/* 优先找「成片」的落点，单格孤例做演示看不出来 */
const near = (r, c, s, n) => {
  let k = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++)
    if (W.surfaceOf(r + dr, c + dc) === s) k++;
  return k >= n;
};
const picks = {
  '水域': find((r, c) => W.surfaceOf(r, c) === 1 && near(r, c, 1, 9)),
  '竹林': find((r, c) => W.surfaceOf(r, c) === 2 && near(r, c, 2, 7)),
  '山岩': find((r, c) => W.surfaceOf(r, c) === 3 && near(r, c, 3, 4)) ||
          find((r, c) => W.surfaceOf(r, c) === 3),
  '寨墙': find((r, c) => W.surfaceOf(r, c) === 8 && near(r, c, 8, 4)),
  '渡口': find((r, c) => W.grid[r][c] === '渡口'),
  '寨内': find((r, c) => W.surfaceOf(r, c) === 6 && near(r, c, 6, 8)),
};

const out = { r: R, windows: {} };
for (const k in picks) {
  const p = picks[k];
  if (!p) { out.windows[k] = null; continue; }
  const [pr, pc] = p;
  const cells = [];
  for (let i = -R; i <= R; i++) {
    const row = [];
    for (let j = -R; j <= R; j++) {
      const r = pr + i, c = pc + j;
      row.push({ n: E.tileWorld(r, c) || '', s: W.surfaceOf(r, c), g: W.groundOf(r, c) });
    }
    cells.push(row);
  }
  out.windows[k] = { r0: pr - R, c0: pc - R, cells };
}
fs.writeFileSync(path.join(ROOT, '_tmp_win.json'), JSON.stringify(out));
console.log('windows:', Object.keys(out.windows).map(k => k + (out.windows[k] ? '@' + out.windows[k].r0 + ',' + out.windows[k].c0 : '(无)')).join(' '));