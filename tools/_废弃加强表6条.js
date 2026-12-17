// 废弃加强表 6 条孤例（engine 与图鉴都没有的旧名）+ 抽查 4 条蛊
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const DEAD = ['多胎蛊', '草人蛊', '火炉蛊', '黑白豕蛊', '豕蛊', '冰刃蛊'];

const file = path.join(ROOT, '蛊虫加强表.json');
const raw = fs.readFileSync(file, 'utf8');
const doc = JSON.parse(raw.replace(/^\uFEFF/, ''));
const before = doc['蛊虫'].length;
const kept = doc['蛊虫'].filter(x => !DEAD.includes(x['名称']));
const gone = doc['蛊虫'].filter(x => DEAD.includes(x['名称'])).map(x => x['名称']);
doc['蛊虫'] = kept;
doc.meta['解析条目'] = kept.length;
doc.meta['废弃记录'] = (doc.meta['废弃记录'] || []).concat([{
  日期: '2026-12-14',
  条目: gone,
  原因: 'engine 与图鉴均无对应蛊虫；「黑白豕蛊」「豕蛊」为白豕蛊／黑豕蛊拆分前的旧合并名，其余为未实装的旧名'
}]);
console.log('加强表 ' + before + ' → ' + kept.length + '（废弃 ' + gone.length + ' 条：' + gone.join('、') + '）');
if (WRITE) {
  const bak = path.join(ROOT, '.backup_加强表废弃_20261214');
  if (!fs.existsSync(bak)) fs.mkdirSync(bak, { recursive: true });
  fs.copyFileSync(file, path.join(bak, '蛊虫加强表.json'));
  fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(doc, null, 2) + (/\n$/.test(raw) ? '\n' : ''), 'utf8');
  console.log('已写入。');
} else console.log('【试运行】加 --write 才落盘');