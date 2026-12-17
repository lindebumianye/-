const fs = require('fs');
const F = 'E:/安卓工程/server/自创蛊_运行时.json';
const RT = JSON.parse(fs.readFileSync(F, 'utf8'));
let n = 0;
for (const k of Object.keys(RT['原型'])) if (RT['原型'][k]['__原定档']) { delete RT['原型'][k]['__原定档']; n++; }
fs.writeFileSync(F, JSON.stringify(RT, null, 1), 'utf8');
console.log('清掉 __原定档 ' + n + ' 处');
/* 顺带出一份固定配方基数表 */
const R = RT['配方'], lines = [];
lines.push('# 固定配方基数表（v0.5.50）', '');
lines.push('口径：配方输入齐备 → 走固定路径；再按投料换算的「基数」与目标蛊比对，只比 **形态 F / 方式 M / 品阶 R / 规模 S + 主元素名称**（转数由配方锁死、元素浓度按回炉 0.4 计权后必然摊薄，均不参与比对）。');
lines.push('');
lines.push('- 精配 ≥ 0.85 → 基准成功率；0.70~0.85 → 九折；< 0.70 → 六折（粗配降档）');
lines.push('- 成功率档位：1~2 转 95% / 3 转 93% / 4 转 91% / 5 转 90%');
lines.push('');
lines.push('| 编号 | 配方 | 目标蛊 | 转数 | 成功率 | 投料（蛊＋料） |');
lines.push('|---|---|---|---|---|---|');
let k = 0;
for (const id of Object.keys(R).sort()) {
  const r = R[id];
  if (!r['基数校验']) continue;
  k++;
  const gus = (r['输入蛊虫解析'] || []).filter(x => !x['泛称']).map(x => x.n + (parseInt(x.q || 1, 10) > 1 ? '×' + x.q : ''));
  const mats = (r['输入材料'] || []).slice();
  const cats = (r['输入类别'] || []).map(c => '任意' + c['数量'] + '份' + c['类别']);
  lines.push('| ' + id + ' | ' + r['配方名'] + ' | ' + r['输出蛊虫'] + ' | ' + r['输出转数'] + ' | ' + Math.round(Number(r['成功率']) * 100) + '% | ' + gus.concat(mats, cats).join('＋') + ' |');
}
lines.push('', '合计 ' + k + ' 条带基数校验的固定配方。');
fs.writeFileSync('E:/安卓工程/固定配方基数表.md', lines.join('\n') + '\n', 'utf8');
console.log('固定配方基数表.md 已重写，' + k + ' 条');