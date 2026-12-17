const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const L = s.split('\n');
function find(pat, max = 25, ctx = 140) {
  const re = new RegExp(pat); let n = 0;
  L.forEach((line, i) => { if (re.test(line) && n < max) { console.log((i + 1) + ': ' + line.trim().slice(0, 240)); n++; } });
}
console.log('--- ferryOf/ferryTarget/FERRY in root engine');
find('ferryOf|ferryTarget|FERRY_PAIRS|FERRY_FEE|FERRY_CD|BRIDGE_TILES|WADE_TILES', 30);
console.log('--- exports at end');
console.log(L.slice(-25).map(x => x.slice(0, 200)).join('\n'));
console.log('--- ROAD_NAMES / ROAD_BED / surfaceOf lines');
find('ROAD_NAMES|ROAD_BED|function surfaceOf|function groundOf|passableWorld', 25);
console.log('--- _mine_0555 rename lines');
const m = fs.readFileSync('E:/安卓工程/_mine_0555/engine.js', 'utf8').split('\n');
m.forEach((line, i) => { if (/ROAD_NAMES = new Set|t === '渡口'|t === '桥'|t === '桥' \|\|/.test(line)) console.log('MINE ' + (i + 1) + ': ' + line.trim().slice(0, 220)); });
console.log('--- contract 1255-1285');
const cc = fs.readFileSync('E:/安卓工程/契约/check_contract.py', 'utf8').split('\n');
for (let i = 1254; i < 1285; i++) console.log((i + 1) + ': ' + cc[i].slice(0, 190));
console.log('--- contract 1440-1500');
for (let i = 1439; i < cc.length; i++) console.log((i + 1) + ': ' + cc[i].slice(0, 190));