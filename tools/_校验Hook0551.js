// 校验客户端注入的 hook 脚本语法
const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const i = s.indexOf('/* v0.5.48 类别投料 */');
if (i < 0) { console.log('未找到 hook'); process.exit(1); }
const j = s.indexOf('/*QM_PROTO_PATCH_END*/');
const code = s.slice(i, j);
try { new Function(code); console.log('hook 语法 OK，长度 ' + code.length); }
catch (e) { console.log('hook 语法错误: ' + e.message); }
for (const k of ['数量:9', '_TX=', '酒虫一系文案', '人窍', '青竹酿']) console.log(k + ' → ' + (s.split(k).length - 1));