const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sb = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(src, sb, { filename: 'engine.js' });
const E = sb.ENGINE;
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const idx = {}; cx.forEach(x => idx[x['名称']] = x);
for (const nm of ['月芒蛊', '青鬃蛊', '驭兽蛊', '奴隶蛊']) {
  console.log('\n【' + nm + '】');
  console.log('  沙箱 engine: ' + JSON.stringify(E.GU_BATTLE.gu[nm] && E.GU_BATTLE.gu[nm].effects).slice(0, 260));
  console.log('  图鉴      : ' + JSON.stringify(idx[nm] && idx[nm]['effects']).slice(0, 260));
}