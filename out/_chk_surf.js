const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const t = fs.readFileSync('E:/安卓工程/styles/skins/qm_skins.js', 'utf8');
const get = (k) => t.match(new RegExp(k + '\\s*=\\s*new Set\\(\\[(.*?)\\]\\)', 's'))[1].split(',').map(s => s.trim().replace(/"/g, ''));
const M = get('MOUNTAIN'), Wa = get('WATER');
function first(n) { for (let r = 0; r < W.grid.length; r++) { const c = W.grid[r].indexOf(n); if (c >= 0) return [r, c]; } return null; }
const wOut = [], mOut = [];
for (const n of Wa) { const rc = first(n); if (!rc) continue; const s = W.surfaceOf(rc[0], rc[1]); if (s !== 1) wOut.push([n, s]); }
for (const n of M) { const rc = first(n); if (!rc) continue; const s = W.surfaceOf(rc[0], rc[1]); if (s !== 4 && s !== 3) mOut.push([n, s]); }
console.log('WATER set names with sf!=1:', JSON.stringify(wOut));
console.log('MOUNTAIN set names with sf not 3/4:', JSON.stringify(mOut));