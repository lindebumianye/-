const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const k = s.indexOf('GU_EQUIP = ');
const gs = s.indexOf('{', k + 10);
let d = 0, ge = -1;
for (let i = gs; i < s.length; i++) {
  const c = s[i];
  if (c === '"') { i++; while (i < s.length && !(s[i] === '"' && s[i - 1] !== '\\')) i++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
}
const E = JSON.parse(s.slice(gs, ge + 1));
console.log('GU_EQUIP 共 ' + Object.keys(E).length + ' 条');
for (const nm of ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊', '棕熊本力', '钢皮蛊']) {
  console.log('\n【' + nm + '】' + (E[nm] ? '' : ' → GU_EQUIP 无'));
  if (E[nm]) console.log(JSON.stringify(E[nm], null, 1));
}
console.log('\n=== 带「每游戏天」的条目 ===');
for (const nm in E) if (E[nm]['数值'] && E[nm]['数值']['每游戏天']) console.log('  ' + nm + ' → ' + JSON.stringify(E[nm]['数值']));
console.log('\n=== 含「豕」或「熊」的 GU_EQUIP 键 ===');
console.log(Object.keys(E).filter(n => /豕|熊/.test(n)).join('、') || '（无）');