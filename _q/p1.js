const fs=require('fs');
const j=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const L=(i)=>j.slice(0,i).split('\n').length;
let k=j.indexOf("case 'soul_swallow'"); console.log('@L'+L(k)); console.log(j.slice(k, k+1400));
let a=j.indexOf('const INTENTS'); console.log('=== INTENTS ==='); console.log(j.slice(a, a+600));
let b=j.indexOf('function equipPassiveOf'); console.log('=== equipPassiveOf ==='); console.log(b<0?'(none)':j.slice(b,b+500));
let c=-1,n=0; while((c=j.indexOf('soulForms',c+1))>=0&&n<5){console.log('soulForms @L'+L(c), j.slice(c-120,c+160).replace(/\n/g,' ⏎ '));n++}
