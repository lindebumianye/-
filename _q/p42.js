const E = require('E:/安卓工程/engine.js'); const W = E.WORLD;
let shown = 0, good = null;
for (const [r, c] of W.BRIDGE_TILES) {
  const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].map(([rr, cc]) => [rr, cc, E.tileWorld(rr, cc), E.passableWorld(rr, cc)]);
  if (shown < 6) { console.log('bridge', r, c, JSON.stringify(nb)); shown++; }
  for (const a of nb) for (const b of nb) {
    if (a === b || !a[3] || !b[3] || a[2] === '桥' || b[2] === '桥') continue;
    const q = E.findPathWorld(a[0], a[1], b[0], b[1], false);
    if (q && q.length && !good) good = { br: r, bc: c, from: [a[0], a[1], a[2]], to: [b[0], b[1], b[2]], steps: q.length };
  }
}
console.log('good', JSON.stringify(good));
// 为什么 null：仅对相邻两侧直接找
for (const [r, c] of W.BRIDGE_TILES.slice(0, 40)) {
  const l = [r, c - 1], rt = [r, c + 1], u = [r - 1, c], d = [r + 1, c];
  const pairs = [];
  if (E.tileWorld(...l) && E.tileWorld(...l) !== '桥' && E.tileWorld(...rt) && E.tileWorld(...rt) !== '桥') pairs.push([l, rt]);
  if (E.tileWorld(...u) && E.tileWorld(...u) !== '桥' && E.tileWorld(...d) && E.tileWorld(...d) !== '桥') pairs.push([u, d]);
  if (pairs.length) {
    const q = E.findPathWorld(pairs[0][0][0], pairs[0][0][1], pairs[0][1][0], pairs[0][1][1], false);
    console.log('跨桥邻对', r, c, JSON.stringify(pairs[0]), 'path', q && q.length, 'dist', Math.abs(pairs[0][0][0] - pairs[0][1][0]) + Math.abs(pairs[0][0][1] - pairs[0][1][1]));
  }
}