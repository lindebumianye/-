const fs = require('fs');
function probe(file, pat, max = 20, ctx = 110) {
  const s = fs.readFileSync(file, 'utf8'); const L = s.split('\n'); console.log('=== ' + file + ' lines=' + L.length);
  const re = new RegExp(pat); let n = 0;
  L.forEach((line, i) => { if (re.test(line) && n < max) { console.log((i + 1) + ': ' + line.trim().slice(0, 230)); n++; } });
}
probe('E:/安卓工程/契约/check_contract.py', 'map_meta|MAP_META|meta\\.|META|商家城32|第8批地图调整|大地图.json 与 engine', 25);
probe('E:/安卓工程/runtime/建南疆地图.py', 'meta|META|anchor|锚|WORLD_REV|rev', 25);
probe('E:/安卓工程/engine.js', 'WORLD_REV|MAP_META|WORLD_META|meta\\s*[:=]', 12, 80);