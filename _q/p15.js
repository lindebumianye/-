const fs=require('fs'); const s=fs.readFileSync('E:/安卓工程/engine.js','utf8');
let i=-1; while((i=s.indexOf('applyGuEffects',i+1))>=0){ const ln=s.slice(0,i).split('\n').length; const line=s.slice(s.lastIndexOf('\n',i)+1, s.indexOf('\n',i)); console.log('L'+ln+': '+line.trim().slice(0,170)); }
const k=s.indexOf('q.word || n'); console.log('---word---\n'+s.slice(k-300,k+200));
