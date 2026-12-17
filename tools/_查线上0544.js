const fs = require('fs');
const d = JSON.parse(fs.readFileSync('/opt/qms/server/自创蛊_运行时.json', 'utf8'));
const s = fs.readFileSync('/opt/qms/server/client.html', 'utf8');
console.log('原型', Object.keys(d.原型).length, '材料', Object.keys(d.材料).length);
console.log('书虫原型', !!d.原型['书虫'], '幡然', !!d.原型['幡然蛊'], '纸鹤', !!d.原型['纸鹤蛊'], '浪子', !!d.原型['浪子蛊']);
console.log('客户端 QM_PROTO_PATCH 出现次数', (s.match(/QM_PROTO_PATCH/g) || []).length, '| QM_MAT_PATCH', (s.match(/QM_MAT_PATCH/g) || []).length);
console.log('客户端版本戳', (s.match(/QM_BUILD_ID='([^']+)'/) || [])[1]);