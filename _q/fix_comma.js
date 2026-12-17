const fs=require('fs');
const EF='E:/安卓工程/engine.js';
let raw=fs.readFileSync(EF,'utf8'); const crlf=raw.includes('\r\n'); let e=crlf?raw.replace(/\r\n/g,'\n'):raw;
const a=e.indexOf('/* === GU_BATTLE_BEGIN'); const ga=e.indexOf('    gu: {', a); const ge=e.indexOf('\n', ga);
let tail=e.slice(ga, ge);
if(!tail.endsWith(',')) { e=e.slice(0,ge)+','+e.slice(ge); console.log('comma restored, line tail:', JSON.stringify(e.slice(ge-30,ge+5))); }
fs.writeFileSync(EF, crlf?e.replace(/\n/g,'\r\n'):e);
