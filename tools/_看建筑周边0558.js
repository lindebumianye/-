const E = require('E:/安卓工程/engine.js');
const G = E.WORLD.grid;
const spots = [['东坡养鱼鳞盘', 291, 149], ['熊家聚材坊', 321, 163], ['熊家酒场', 323, 163], ['白家聚材坊', 293, 149], ['醉肆', 289, 149]];
for (const [n, r, c] of spots) {
  console.log('=== ' + n + ' @' + r + ',' + c);
  for (let rr = r - 3; rr <= r + 3; rr++) {
    const row = [];
    for (let cc = c - 4; cc <= c + 4; cc++) {
      const v = (G[rr] || [])[cc] || '·';
      row.push(v.length > 4 ? v.slice(0, 4) : v);
    }
    console.log('  ' + row.join('|'));
  }
  const P = E.WORLD.PLACES[n];
  console.log('  可进入', P['可进入'], '危险', P['危险'], '| 山寨', P['归属山寨']);
}
console.log('VILLAGES keys', Object.keys(E.VILLAGES || {}).join(','));
const bs = (E.VILLAGES || {})['白家寨'] || (E.VILLAGES || {})['熊家寨'];
console.log('白家寨/熊家寨样例', JSON.stringify(bs).slice(0, 300));