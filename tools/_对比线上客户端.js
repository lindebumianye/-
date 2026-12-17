// 对比线上 client 与本地 client（本地先剥掉本轮 QM_BUILDING 两段）
const fs = require('fs');
const rd = p => fs.readFileSync(p, 'utf8');
const local = rd('E:/安卓工程/server/client.html');
const remote = rd('E:/安卓工程/.probe_v0541/client.remote.html');
const strip = s => s
  .replace(/\/\* =+ QM_BUILDING_CSS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_CSS_END =+ \*\//, '')
  .replace(/\/\* =+ QM_BUILDING_JS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_JS_END =+ \*\//, '');
const base = strip(local);
console.log('本地当前：' + local.length);
console.log('本地剥建筑块后：' + base.length);
console.log('线上：' + remote.length);
console.log('剥块后 vs 线上 差：' + (base.length - remote.length));

function blocks(s) {
  const m = s.match(/QM_[A-Z0-9_]+_BEGIN/g) || [];
  return [...new Set(m)].sort();
}
const bl = blocks(base), br = blocks(remote);
console.log('本地块数 ' + bl.length + '：' + bl.join(','));
console.log('线上块数 ' + br.length + '：' + br.join(','));
console.log('只在本地的块：' + bl.filter(x => br.indexOf(x) < 0).join(',') || '无');
console.log('只在线上：' + br.filter(x => bl.indexOf(x) < 0).join(',') || '无');

// 找首个差异点
let i = 0;
while (i < Math.min(base.length, remote.length) && base[i] === remote[i]) i++;
console.log('首个差异位置：' + i);
console.log('本地上下文：' + JSON.stringify(base.slice(Math.max(0, i - 120), i + 160)));
console.log('线上上下文：' + JSON.stringify(remote.slice(Math.max(0, i - 120), i + 160)));
// 行数
console.log('行数 本地 ' + base.split(/\r?\n/).length + ' / 线上 ' + remote.split(/\r?\n/).length);