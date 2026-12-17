// 0616m：对比两个 client.html 的结构差异（script 块列表 / 行数）
const fs = require('fs');
const a = fs.readFileSync(process.argv[2], 'utf8'), b = fs.readFileSync(process.argv[3], 'utf8');
const sa = a.split(/\r?\n/), sb = b.split(/\r?\n/);
console.log('A 行', sa.length, '长', a.length, '| B 行', sb.length, '长', b.length);
const ids = s => (s.match(/<script[^>]*id="[^"]+"[^>]*>/g) || []);
const ia = ids(a), ib = ids(b);
console.log('A script ids', ia.length, '| B script ids', ib.length);
for (const x of ib) if (!ia.includes(x)) console.log('B 新增块:', x);
for (const x of ia) if (!ib.includes(x)) console.log('B 缺失块:', x);
// 块内容长度对比
function blocks(s) { const out = {}; const re = /<script[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g; let m; while ((m = re.exec(s))) out[m[1]] = m[2].length; return out; }
const ba = blocks(a), bb = blocks(b);
for (const k in bb) if (ba[k] !== bb[k]) console.log('块长度变化', k, ba[k], '→', bb[k]);
for (const k in ba) if (!(k in bb)) console.log('块消失', k, ba[k]);