const E = require('./run/engine.js');
const r = 68, c = 117;
console.log('VIEW_RADIUS=', E.WORLD.VIEW_RADIUS, 'PATH_MAX_STEPS=', E.WORLD.PATH_MAX_STEPS);
let pass = 0, names = {};
for (let dr = -6; dr <= 6; dr++) {
  let line = '';
  for (let dc = -6; dc <= 6; dc++) {
    const rr = r + dr, cc = c + dc;
    const t = E.tileWorld(rr, cc);
    const p = E.passableWorld(rr, cc, false);
    if (p) pass++;
    names[t] = (names[t] || 0) + 1;
    line += (dr === 0 && dc === 0) ? '@' : (p ? '.' : '#');
  }
  console.log(String(r + dr).padStart(3), line);
}
console.log('可走格数', pass);
console.log('地块名', JSON.stringify(names, null, 0));
for (const [dr, dc] of [[3, 0], [0, 3], [-3, 0], [0, -3]]) {
  const f = E.findPathWorld(r, c, r + dr, c + dc, false);
  console.log('findPath', r + dr + ',' + (c + dc), '=>', f ? ('len ' + f.length) : 'null');
}