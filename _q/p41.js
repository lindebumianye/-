const fs = require('fs');
const files = [
  'E:/安卓工程/styles/base/client.html',
  'E:/安卓工程/server/client.html',
  'E:/安卓工程/runtime/server/client.html',
  'E:/安卓工程/app/src/main/assets/client.html',
  'E:/安卓工程/runtime/android/app/src/main/assets/client.html',
];
const pats = ["else if(t==='渡口')cl+='bridge';", "只能在渡口过江", "渡口 · 唯一可过江的通道，可通行", "if(t==='寨门')a.appendChild(btn('出寨窜门'", "'碧龙江':'#2f6a86','渡口':'#c8a45a'"];
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  console.log(f.split('/').slice(-3).join('/'), 'len', s.length);
  for (const p of pats) console.log('   ', s.split(p).length - 1, p.slice(0, 50));
}
// engine copies exact strings
const eng = ['E:/安卓工程/engine.js', 'E:/安卓工程/runtime/engine.js', 'E:/安卓工程/app/src/main/assets/engine.js', 'E:/安卓工程/runtime/android/app/src/main/assets/engine.js'];
for (const f of eng) {
  const s = fs.readFileSync(f, 'utf8');
  console.log('ENG', f, 'CRLF', (s.match(/\r\n/g) || []).length > 1000,
    'road', s.includes("WORLD.ROAD_NAMES = new Set(['路', '石路', '渡口', '巷道', '城外山道']);"),
    'surf', s.includes("else if (t === '渡口') code = 1;"),
    'export', s.includes('WORLD, tileWorld, passableWorld, regionAt, regionFactionAt, viewportOf,'));
}