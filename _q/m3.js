const fs = require('fs');
const cur = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const old = JSON.parse(fs.readFileSync('E:/安卓工程/契约/快照/大城贴图前_关键文件/大地图.json', 'utf8'));
function rectStat(j, r0, c0, h, w) {
  const cnt = {}; let total = 0; const names = new Set();
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) {
    const t = (j.grid[r] || [])[c]; total++; cnt[t] = (cnt[t] || 0) + 1; names.add(t);
  }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 12);
  return { total, unique: names.size, top };
}
console.log('current 商家城 center 245,372 rect 32x32 @229,356:', JSON.stringify(rectStat(cur, 229, 356, 32, 32)));
console.log('current 铁家 center 56,391 rect 15x15 @49,384:', JSON.stringify(rectStat(cur, 49, 384, 15, 15)));
// old city matrices from snapshot
console.log('old 商家 rect 171,74:', JSON.stringify(rectStat(old, 171, 74, 32, 32)));
console.log('old 铁家 rect 106,145:', JSON.stringify(rectStat(old, 106, 145, 15, 15)));
// old matrix sample rows
for (let r = 0; r < 5; r++) console.log('old商家 r' + (171 + r) + ':', old.grid[171 + r].slice(74, 106).map(x => x.replace(/^商家城·?/, '').slice(0, 5)).join('|'));
// current 商家 surroundings row 245 c 340..420 collapsed
const regionAt = (arr, r, c) => { for (const [k, a] of Object.entries(cur.PLACE_AREAS)) { /* ellipse test approximate bbox */ if (Math.abs(r - a.r) <= (a.ry || 0) && Math.abs(c - a.c) <= (a.rx || 0)) return k + '(' + Math.hypot((r - a.r) / (a.ry || 1), (c - a.c) / (a.rx || 1)).toFixed(1) + ')'; } return ''; };
// exact membership: use grid tile names matching area's 边缘/深处
const areaName = {};
for (const [k, a] of Object.entries(cur.PLACE_AREAS)) { if (a.边缘) areaName[a.边缘] = k; if (a.深处) areaName[a.深处] = k; }
function rectOwners(r0, c0, h, w) {
  const cnt = {};
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) {
    const t = cur.grid[r][c]; const k = areaName[t] || (/江|河/.test(t) ? 'RIVER:' + t : (cur.meta && cur.meta['地形计数'] && t === '桥' ? '桥' : (/草|林|山岩|路|门|墙|浅滩/.test(t) ? 'wild:' + t : 'other:' + t)));
    cnt[k] = (cnt[k] || 0) + 1;
  }
  return cnt;
}
console.log('current 商家 rect owners:', JSON.stringify(rectOwners(229, 356, 32, 32)));
console.log('current 铁家 rect owners:', JSON.stringify(rectOwners(49, 384, 15, 15)));
// list current places/areas for 商家/铁家 full
console.log('CUR PLACE 商家:', JSON.stringify(cur.PLACES['商家·商家城']));
console.log('CUR AREA 商家:', JSON.stringify(cur.PLACE_AREAS['商家·商家城']));
console.log('CUR PLACE 铁家:', JSON.stringify(cur.PLACES['铁家·万程山']));
console.log('CUR AREA 铁家:', JSON.stringify(cur.PLACE_AREAS['铁家·万程山']));
console.log('OLD AREA 商家:', JSON.stringify(old.PLACE_AREAS['商家·商家城']).slice(0, 900));
console.log('OLD AREA 铁家:', JSON.stringify(old.PLACE_AREAS['铁家·万程山']).slice(0, 700));