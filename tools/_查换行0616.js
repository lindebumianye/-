// 0616j：数换行分布 + 对比推包换行是否被改
const fs = require('fs');
function stat(file) {
  const s = fs.readFileSync(file, 'utf8');
  const crlf = (s.match(/\r\n/g) || []).length;
  const lfOnly = (s.match(/(?<!\r)\n/g) || []).length;
  console.log(file.split('/').slice(-3).join('/'), 'bytes=' + fs.statSync(file).size, 'CRLF=' + crlf, 'LF-only=' + lfOnly);
}
stat('E:/安卓工程/_定版备份_v0.5.58_20261216/client.html');
stat('E:/安卓工程/_本轮修正_20261216/推/client.html');
stat('E:/安卓工程/_本轮修正_20261216_本命蛊/前/online_client.html');
stat('E:/安卓工程/_本轮修正_20261216_本命蛊/推/online_client.html');
stat('E:/安卓工程/_本轮修正_20261216_本命蛊/前/client.html');
stat('E:/安卓工程/server/client.html');
stat('E:/安卓工程/_定版备份_v0.5.58_20261216/server_index.js');
stat('E:/安卓工程/_本轮修正_20261216_本命蛊/推/online_server_index.js');
stat('E:/安卓工程/server/index.js');
stat('E:/安卓工程/_本轮修正_20261216_本命蛊/前/client.html');