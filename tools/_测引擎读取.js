const path = 'E:/安卓工程/engine.js';
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync(path, 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
try {
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'engine.js' });
} catch (e) {
  console.log('运行失败:', e.message.slice(0, 200));
  process.exit(1);
}
const E = sandbox.ENGINE || sandbox.window.GU_ENGINE || sandbox.GU_ENGINE;
console.log('导出键:', E ? Object.keys(E).length : '无');
if (!E) { console.log('sandbox keys:', Object.keys(sandbox).slice(0, 20)); process.exit(1); }

const names = ['大力蛊', '蛮力天牛蛊', '龙丸蛐蛐蛊', '黄骆天牛蛊', '白豕蛊', '水光蛊', '一气金光虫',
  '金光虫', '铜皮蛊', '肥甲虫', '兽皮蛊', '火衣蛊', '灵涎蛊', '一星半点蛊', '焦雷豆母蛊', '月霓裳', '爱别离', '驭犬蛊'];
console.log('\n名称 | 转数 | 真元 | 冷却 | effects 类型');
for (const n of names) {
  const g = E.GU_BATTLE.gu[n] || (E.GU_SKILLS || {})[n];
  if (!g) { console.log('  缺', n); continue; }
  console.log('  ' + n.padEnd(8) + ' ' + g.转数 + '  ' + g.真元 + '  ' + g.冷却 + '  [' +
    (g.effects || []).map(e => e.type).join(',') + ']  guRankOf=' + E.guRankOf(n));
}
console.log('\n总条目 GU_BATTLE.gu =', Object.keys(E.GU_BATTLE.gu).length, '| GU_SKILLS =', Object.keys(E.GU_SKILLS).length);