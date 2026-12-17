// 0616n：客户端补丁 —— 杀招「核心蛊」称谓改「核心位」+ 空窍浮层提示（任意可用蛊含本命蛊可入核心位）
// 用法：node tools/_补核心位_client0616.js <client.html 路径> [--lf|--crlf]
// 适用：五份 client（四份基线同源 + server 份）。qm-new-sys 块里的放蛊核心蛊文案另由 _补核心位_新系统块0616.js + 注入脚本处理。
const fs = require('fs');
const file = process.argv[2];
const eolArg = process.argv[3] || '';
let raw = fs.readFileSync(file, 'utf8');
const hadCRLF = /\r\n/.test(raw);
const outEol = eolArg === '--crlf' ? '\r\n' : (eolArg === '--lf' ? '\n' : (hadCRLF ? '\r\n' : '\n'));
let s = raw.replace(/\r\n/g, '\n');
const log = [];
function rep(name, from, to, expect) {
  const c = s.split(from).length - 1;
  const want = expect == null ? 1 : expect;
  if (c !== want) throw new Error('[' + name + '] 锚点出现 ' + c + ' 次（应为 ' + want + '）：' + JSON.stringify(from.slice(0, 90)));
  s = s.split(from).join(to);
  log.push(name);
}

rep('comment', `3h D：杀招推演（核心蛊 + 9 辅助蛊圆环 / 空窍浮层）`, `3h D：杀招推演（核心位 + 9 辅助蛊圆环 / 空窍浮层）`);
rep('kmLabel', `function kmLabel(i){return i===0?'核心蛊':'辅助蛊';}`, `function kmLabel(i){return i===0?'核心位':'辅助蛊';}`);
rep('kmSlotName', `function kmSlotName(i){return i===0?'核心蛊':'辅助蛊'+i;}`, `function kmSlotName(i){return i===0?'核心位':'辅助蛊'+i;}`);
rep('km-owned', `个圆（核心蛊 + `, `个圆（核心位 + `);
rep('km-foot', `核心蛊居中，九个辅助蛊环绕；'+`, `核心位居中，九个辅助蛊环绕；'+`);
rep('kiLabel', `function kiLabel(i){return i===0?'核心蛊':'辅助蛊';}`, `function kiLabel(i){return i===0?'核心位':'辅助蛊';}`);
rep('kiSlotName', `function kiSlotName(i){return i===0?'核心蛊':'辅助蛊'+i;}`, `function kiSlotName(i){return i===0?'核心位':'辅助蛊'+i;}`);
rep('ki-note', `需放入<b>核心蛊 + 至少 2 个辅助蛊</b>才可推演（当前核心 `, `需在<b>核心位</b>放入 1 只蛊 + 至少 2 只辅助蛊才可推演（当前核心 `);
rep('ki-foot', `核心蛊居中，九个辅助蛊环绕；二转开核心+2辅助，每升一转 +1。`, `核心位居中，九个辅助蛊环绕；二转开核心位+2辅助，每升一转 +1。`);

/* 浮层提示：旧 kmQiaoRender + 新 kiQiaoRender 各有一份相同的提示行（2 处） */
rep('qiao-hint',
`    '确认后按顺位放入空的已解锁圆；已有蛊的圆顺位后推。<br>'+
`,
`    '确认后按顺位放入空的已解锁圆；已有蛊的圆顺位后推。<br>'+
    '核心位不挑蛊：空窍里任意可用的蛊（含本命蛊）都能放入核心位。<br>'+
`, 2);

const k = s.indexOf('核心蛊');
if (k >= 0) throw new Error('客户端仍残留「核心蛊」@' + k + '：' + JSON.stringify(s.slice(Math.max(0, k - 60), k + 40)));
fs.writeFileSync(file, outEol === '\r\n' ? s.replace(/\n/g, '\r\n') : s, 'utf8');
console.log('OK', log.length, '项 →', file, outEol === '\r\n' ? '(CRLF)' : '(LF)');