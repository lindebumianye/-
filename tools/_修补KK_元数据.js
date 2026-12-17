const fs = require('fs');
const ROOT = 'E:/安卓工程';
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
const BAK = ROOT + '/.backup_豕熊永久力量_20261214';
fs.mkdirSync(BAK, { recursive: true });
function backup(file) {
  const dst = BAK + '/' + file.replace(ROOT + '/', '').replace(/\//g, '_');
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}
for (const f of ['蛊虫战斗表.json', 'runtime/蛊虫战斗表.json']) {
  const file = ROOT + '/' + f;
  const d = readJSON(file);
  const n = Object.keys(d['蛊虫'] || d).length;
  if (d.meta && d.meta.统计) {
    const old = d.meta.统计.条目;
    d.meta.统计.条目 = n;
    d.meta.统计.蛊虫战斗表 = d.meta.统计.蛊虫战斗表 || '蛊虫战斗表.json';
    console.log(f + ' meta.统计.条目 ' + old + ' → ' + n);
  }
  backup(file); saveJSON(file, d);
}
for (const f of ['修订图鉴数据.json', 'runtime/修订图鉴数据.json']) {
  const file = ROOT + '/' + f;
  const d = readJSON(file);
  const n = d['蛊虫'].length;
  const old = d['数量'];
  d['数量'] = n;
  console.log(f + ' 数量 ' + old + ' → ' + n);
  backup(file); saveJSON(file, d);
}
console.log('done');