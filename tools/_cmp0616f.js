// 0616f：比较 本地 server/client.html 与 线上（上轮推的）client.html 的玉盘块/相关片段是否一致
const fs = require('fs');
const norm = s => s.replace(/\r\n/g, '\n');
const A = norm(fs.readFileSync('E:/安卓工程/_本轮修正_20261216_本命蛊/前/client.html', 'utf8'));
const B = norm(fs.readFileSync('E:/安卓工程/_本轮修正_20261216_本命蛊/前/online_client.html', 'utf8'));
function seg(s, a, b) { const i = s.indexOf(a); if (i < 0) return null; const j = s.indexOf(b, i + a.length); if (j < 0) return null; return s.slice(i, j + b.length); }
const parts = [
  ['玉盘IIFE', "/* ===== 阶段3j：空窍主入口 · 玉盘合炼（自创蛊 / 合炼双通道） =====", '})();\n</script>'],
  ['showGuIntro', 'function showGuIntro(name){', '\n}'],
  ['背包本命', "if(me.benming)h+='<div class=\"tnote\">本命蛊：<b>'+esc(me.benming)+'</b></div>';", "if(me.benming)h+='<div class=\"tnote\">本命蛊：<b>'+esc(me.benming)+'</b></div>';"],
  ['空窍4768', "if(i<eq.length)h+=`<div class=\"slot filled\">", '卸下</button></div>`;'],
];
for (const [n, a, b] of parts) {
  const x = a === b ? (A.indexOf(a) >= 0 ? a : null) : seg(A, a, b);
  const y = a === b ? (B.indexOf(a) >= 0 ? a : null) : seg(B, a, b);
  if (!x || !y) { console.log(n, 'MISSING', !!x, !!y); continue; }
  if (x === y) { console.log(n, 'SAME len=' + x.length); continue; }
  let k = 0; while (k < x.length && k < y.length && x[k] === y[k]) k++;
  console.log(n, 'DIFF A=' + x.length + ' B=' + y.length, '@' + k);
  console.log('  A: ' + JSON.stringify(x.slice(Math.max(0, k - 30), k + 200)));
  console.log('  B: ' + JSON.stringify(y.slice(Math.max(0, k - 30), k + 200)));
}
// 检查客户端 GuCreate 内嵌块是否一致
const ga = seg(A, "if (typeof module === 'object'", "ALGO_VERSION = '");
const gb = seg(B, "if (typeof module === 'object'", "ALGO_VERSION = '");
console.log('GuCreate嵌入段', ga === gb ? 'SAME' : 'DIFF', ga && ga.length, gb && gb.length);