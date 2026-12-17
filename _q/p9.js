const fs=require('fs');
const e=fs.readFileSync('E:/安卓工程/engine.js','utf8');
let a=e.indexOf('/* === GU_BATTLE_BEGIN');
let b=e.indexOf('/* === GU_BATTLE_END');
console.log('block', a, b, 'len', b-a);
console.log(JSON.stringify(e.slice(a, a+360)));
console.log('...');
console.log(JSON.stringify(e.slice(b-260, b+120)));
const seg=e.slice(a,b);
console.log('lines in block', seg.split('\n').length);
// count occurrences of '\n    gu: {'
let k=seg.indexOf('\n    gu: {'); console.log('gu line at', k, 'tail after gu line:', JSON.stringify(seg.slice(seg.indexOf('\n', k+5), seg.indexOf('\n', k+5)+200)));
