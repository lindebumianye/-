// 通用：从 engine.js 的 GU_BATTLE 块读条目
const fs = require('fs');
function loadGu(enginePath) {
  const src = fs.readFileSync(enginePath, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E);
  const block = src.slice(b, e);
  const gs = block.indexOf('{', block.indexOf('gu: {'));
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  return JSON.parse(block.slice(gs, ge + 1));
}
module.exports = { loadGu };
if (require.main === module) {
  const obj = loadGu('E:/安卓工程/engine.js');
  const names = ['狼烟蛊', '狼吞蛊', '狼嚎蛊', '狼图蛊', '狼奔蛊', '狼顾蛊', '天青狼毛蛊', '狗胆蛊', '狗胆包天蛊', '狗胆包山蛊', '狗胆包海蛊', '驭犬蛊', '驭熊蛊', '驭狼蛊', '驭狐蛊', '御鹤蛊', '兽语蛊', '兽力胎盘蛊'];
  for (const nm of names) {
    const o = obj[nm];
    if (!o) { console.log(nm.padEnd(8) + '  ← 引擎缺'); continue; }
    console.log(nm.padEnd(8) + ' ' + String(o['转数']).padStart(2) + '转  真元 ' + String(o['真元']).padStart(6) +
      '  冷却 ' + String(o['冷却']).padStart(2) + '  持续 ' + String(o['持续']).padStart(2) +
      '  fx=' + JSON.stringify((o.effects || []).map(x => x.type)));
  }
}