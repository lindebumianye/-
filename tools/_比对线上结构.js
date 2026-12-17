// 线上 vs 本地：各数据文件的结构签名（条数/键），判断哪些是语义差异、哪些只是格式差异
const fs = require('fs');
const load = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const dir = 'E:/安卓工程/tools/_online/';
function sig(o) {
  if (Array.isArray(o)) return 'array[' + o.length + ']';
  if (!o || typeof o !== 'object') return typeof o;
  const keys = Object.keys(o);
  const out = [];
  for (const k of keys) {
    const v = o[k];
    if (Array.isArray(v)) out.push(k + '[' + v.length + ']');
    else if (v && typeof v === 'object') {
      const n = Object.keys(v).length;
      out.push(k + '{' + n + '}');
    } else out.push(k);
  }
  return out.join(',');
}
const names = ['2r数据.json', '不可使用蛊虫表.json', '材料获取方式.json', '掉落表.json', '非战斗向蛊虫表.json', '蛊虫空窍效果表.json', '蛊虫图鉴.json', '怪物战斗表现.json', '合炼配方表.json', '青茅山原数据.json', '四至五转蛊虫表.json', '新增材料掉落明细.json', '修订蛊虫收录表.json', '修订图鉴数据.json'];
for (const n of names) {
  let a, b;
  try { a = load('E:/安卓工程/' + n); } catch (e) { console.log(n + ' 本地解析失败'); continue; }
  try { b = load(dir + n); } catch (e) { console.log(n + ' 线上解析失败'); continue; }
  const sa = sig(a), sb = sig(b);
  console.log('=== ' + n + ' ===');
  console.log('  本地: ' + sa.slice(0, 200));
  console.log('  线上: ' + sb.slice(0, 200));
  if (sa === sb) console.log('  → 结构签名一致（可能只是格式/字段微调）');
  else console.log('  → 结构不同');
}