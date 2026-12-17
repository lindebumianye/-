const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;
for (const k in E.GU_EQUIP) {
  const e = E.GU_EQUIP[k];
  if (e['通道'] === 'equip_passive') console.log(k, JSON.stringify({ effects: e.effects, 数值: e['数值'] }), '\n');
}