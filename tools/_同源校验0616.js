// 0616n：校验 server/client.html 剥离 qm-new-sys 后与 base 同源（月兰花海正名归一）
const fs = require('fs');
const srv = fs.readFileSync(process.argv[2], 'utf8');
const base = fs.readFileSync(process.argv[3], 'utf8');
const norm = srv.replace(/\n\n<script id="qm-new-sys">[\s\S]*?<\/script>/, '');
let a = norm, b = base;
if (a !== b) a = a.replace(/月兰花海 · /g, '月兰花海（月兰坡） · ');
if (a === b) { console.log('同源 OK（归一后逐字相等）len=' + base.length); process.exit(0); }
let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
console.log('不同源：首个差异 @' + i + '\nsrv: ' + JSON.stringify(a.slice(Math.max(0, i - 60), i + 80)) + '\nbase:' + JSON.stringify(b.slice(Math.max(0, i - 60), i + 80)));
process.exit(1);