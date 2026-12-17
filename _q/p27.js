const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/engine.js','utf8');
let m=s.match(/YEAR_DAYS\s*[:=]\s*\d+/g); console.log('year matches', m);
let i=s.indexOf('DAYS_PER_YEAR'); console.log(i>=0? s.slice(i-60,i+80):'no DAYS_PER_YEAR');
const c=s.match(/CFG\s*=\s*\{[\s\S]{0,400}/); console.log(c? c[0].slice(0,380):'no');
