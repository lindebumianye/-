const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

console.log('GU_EQUIP 共', Object.keys(E.GU_EQUIP).length, '条');
for (const k of ['黑豕蛊', '白豕蛊', '熊力蛊', '青丝蛊', '天气仙蛊', '地气仙蛊', '人气仙蛊']) {
  const e = E.GU_EQUIP[k];
  console.log('  ' + k.padEnd(8) + ' ' + (e ? JSON.stringify(e) : '不在 GU_EQUIP'));
}
// 看 equip_passive 通道有几条
let n = 0;
for (const k in E.GU_EQUIP) if (E.GU_EQUIP[k]['通道'] === 'equip_passive') n++;
console.log('通道=equip_passive 的条数:', n);