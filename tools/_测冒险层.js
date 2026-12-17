const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

const D2 = JSON.parse(fs.readFileSync('E:/安卓工程/2r数据.json', 'utf8').replace(/^\uFEFF/, ''));
const adv = D2['冒险层效果'];

for (const nm of ['藤讯蛊', '灵光一闪蛊', '纸鹤蛊', '幡然蛊', '灵光一现蛊', '书虫', '饭袋草蛊']) {
  const r = E.adventureOf(adv, [nm]);
  console.log(nm.padEnd(8) + ' → ' + JSON.stringify(r));
}