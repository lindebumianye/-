// 生成线上版单测（把本地路径替换为 /opt/qms）
const fs = require('fs');
let s = fs.readFileSync('E:/安卓工程/tools/_测未炼化合炼0616.js', 'utf8');
s = s.split("'E:/安卓工程/server/index.js'").join("'/opt/qms/server/index.js'");
s = s.split("'E:/安卓工程/engine.js'").join("'/opt/qms/engine.js'");
s = s.split("'E:/安卓工程/server/自创蛊_运行时.json'").join("'/opt/qms/server/自创蛊_运行时.json'");
fs.writeFileSync('E:/安卓工程/tools/_测未炼化_online0616.js', s, 'utf8');
console.log('written', s.length, /\/opt\/qms\/server\/index\.js/.test(s), /\/opt\/qms\/engine\.js/.test(s), /\/opt\/qms\/server\/自创蛊_运行时\.json/.test(s));