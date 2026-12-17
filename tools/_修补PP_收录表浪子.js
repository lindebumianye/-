const fs = require('fs');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
for (const f of ['修订蛊虫收录表.json', 'runtime/修订蛊虫收录表.json']) {
  const file = ROOT + '/' + f;
  const raw = fs.readFileSync(file, 'utf8');
  const doc = JSON.parse(raw.replace(/^\uFEFF/, ''));
  const g = doc['蛊虫'];
  if (!g || typeof g !== 'object') { console.log(f + ' 无蛊虫对象'); continue; }
  if (g['浪子蛊']) { console.log(f + ' 已有'); continue; }
  g['浪子蛊'] = {
    '蛊名': '浪子蛊', '类别': '非战斗向', '转数原文': '二转', '流派': '炼道',
    '词条': '拆解', '简介': '浪子回头，连本带利都带回来。',
    '机制原文': '〔来源〕用户口径 v0.5.33｜〔玩法〕与一只蛊同投玉盘拆解：返还低一转的蛊 + 100% 材料（幡然蛊只退 50%）；无配方记录的蛊不可拆；两只即可开拆，不受三种材料门槛限制',
    '来源': '用户口径·v0.5.33 新增', '校订状态': '可用·消耗'
  };
  const n = Object.keys(g).length;
  if (doc['统计']) doc['统计']['合计'] = n;
  console.log(f + ' 加浪子蛊 → ' + n);
  if (WRITE) {
    const t = /\n$/.test(raw);
    fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(doc, null, 2) + (t ? '\n' : ''), 'utf8');
  }
}
console.log(WRITE ? '已写入' : '【试运行】');