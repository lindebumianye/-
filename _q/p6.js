const fs=require('fs');
const g=fs.readFileSync('E:/安卓工程/tools/_建新系统表.js','utf8');
const L=(i)=>g.slice(0,i).split('\n').length;
let k=g.indexOf('魂形态'); console.log('first @L'+L(k));
let k2=g.indexOf('SOUL_SHAPES'); console.log('SOUL_SHAPES in gen @', k2);
// print the 魂形态 section of generator
let a=g.indexOf('魂形态'); let b=g.indexOf('};', g.indexOf('魂形态', a+10));
console.log(g.slice(a-300, a+2600));
