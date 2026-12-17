// 对比线上怪表 vs 本地怪表：首领特性字段是否存在，水蜗王/普通水蜗标记
const fs = require('fs');
const load = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
function collect(o, out) {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(x => collect(x, out)); return; }
  if (o.名称) out.push(o);
  for (const k in o) collect(o[k], out);
}
for (const [tag, p] of [['线上', 'E:/安卓工程/tools/_online/历练点怪物表.json'], ['本地', 'E:/安卓工程/历练点怪物表.json']]) {
  const d = load(p); const list = []; collect(d, list);
  const seen = new Set(); const uniq = list.filter(x => !seen.has(x.名称) && seen.add(x.名称));
  const withBoss = uniq.filter(x => x['首领特性名']);
  console.log('=== ' + tag + ' 历练点怪物表（' + uniq.length + ' 只）===');
  console.log('  带「首领特性名」的：' + withBoss.length + ' 只 → ' + withBoss.map(x => x.名称).join('、'));
  const snail = uniq.find(x => x.名称 === '水蜗');
  const king = uniq.find(x => x.名称 && String(x.名称).includes('水蜗王'));
  console.log('  水蜗: ' + (snail ? 'HP ' + snail.HP + ' 首领特性名=' + (snail['首领特性名'] || '无') : '未找到'));
  console.log('  水蜗王: ' + (king ? 'HP ' + king.HP + ' 首领特性名=' + (king['首领特性名'] || '无') : '未找到'));
}