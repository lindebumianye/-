// 探形：只看每个库的顶层结构与条数，不做判断
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const files = ['蛊虫战斗表.json', '蛊虫加强表.json', '合炼配方表.json', '掉落表.json', '材料图鉴.json',
  '材料获取方式.json', '怪物战斗表现.json', '历练点怪物表.json', '蛊虫空窍效果表.json', '不可使用蛊虫表.json',
  '2r数据.json', 'server/自创蛊_运行时.json'];
for (const f of files) {
  try {
    const d = rd(f);
    const top = Object.keys(d);
    const desc = top.map(k => {
      const v = d[k];
      if (Array.isArray(v)) return k + ':[]' + v.length;
      if (v && typeof v === 'object') return k + ':{}' + Object.keys(v).length;
      return k + ':' + typeof v;
    });
    console.log('### ' + f + '\n  ' + desc.join('  '));
    // 每个数组/对象的第一条，便于看字段
    for (const k of top) {
      const v = d[k];
      let one = null;
      if (Array.isArray(v) && v.length) one = v[0];
      else if (v && typeof v === 'object' && Object.keys(v).length) one = v[Object.keys(v)[0]];
      if (one && typeof one === 'object') {
        const s = JSON.stringify(one);
        console.log('  · ' + k + '[0] ' + s.slice(0, 220));
      }
      if (top.indexOf(k) >= 4) break;
    }
  } catch (e) { console.log('### ' + f + ' 读取失败：' + e.message); }
}