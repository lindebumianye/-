// 打印备份里 settleRefineJobs 原文
const fs = require('fs');
const B = fs.readFileSync('E:/安卓工程/_本轮修正_20261216_本命蛊/前/online_server_index.js', 'utf8').replace(/\r\n/g, '\n');
const i = B.indexOf('function settleRefineJobs(p) {');
const j = B.indexOf('/** ==================== 阶段3i', i);
console.log(B.slice(i, j));