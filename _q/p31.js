const fs = require('fs');
function probe(file, keys, ctx = 60, max = 4) {
  const s = fs.readFileSync(file, 'utf8');
  console.log('=== ' + file + ' len=' + s.length);
  for (const k of keys) {
    let idx = -1, n = 0;
    while ((idx = s.indexOf(k, idx + 1)) >= 0 && n < max) {
      const l = s.slice(0, idx).split('\n').length;
      console.log(JSON.stringify(k), '@' + l, JSON.stringify(s.slice(Math.max(0, idx - ctx), idx + ctx)).slice(0, 230));
      n++;
    }
  }
}
probe('E:/安卓工程/server/index.js', ["case 'move'", 'passableWorld', 'exploreAround(', 'pathQueue', 'p.mapR', 'koPending', 'p.moving', 'case \'path\'', 'INTENTS'], 70, 3);
probe('E:/安卓工程/server/client.html', ["'渡口'", '走桥', '小地图', 'mini', 'dock', '桥'], 60, 4);