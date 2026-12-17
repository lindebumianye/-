const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
const file = ROOT + '/蛊虫加强表.json';
const b = readJSON(file);
const arr = b['蛊虫'];
const PATCH = {
  '十斤之力蛊': { 加: 10, 上限: 100 },
  '一钧之力蛊': { 加: 30, 上限: 300 }
};
let n = 0;
for (const x of arr) {
  const p = PATCH[x['名称']]; if (!p) continue;
  x['冷却回合'] = 0;
  x['effects'] = [];
  x['对齐状态'] = '已对齐引擎（use_once · 力量永久 +' + p.加 + '，上限 +' + p.上限 + '）';
  x['效果原文'] = x['效果原文'];
  n++;
}
console.log('加强表改 ' + n + ' 条');
if (WRITE) {
  const bak = ROOT + '/.backup_钧斤族_20261214/蛊虫加强表.json';
  fs.mkdirSync(path.dirname(bak), { recursive: true });
  if (!fs.existsSync(bak)) fs.copyFileSync(file, bak);
  saveJSON(file, b);
  console.log('已写入。');
}

// 孤儿名单
const d = readJSON(ROOT + '/修订图鉴数据.json');
const tool = require(ROOT + '/tools/_guReader.js');
const gu = tool.loadGu(ROOT + '/engine.js');
const s = fs.readFileSync(ROOT + '/engine.js', 'utf8');
const EQ = JSON.parse(s.slice(s.indexOf('{', s.indexOf('GU_EQUIP = ') + 11), s.indexOf('};', s.indexOf('GU_EQUIP = ')) + 1));
const missing = d['蛊虫'].filter(x => !gu[x['名称']] && !EQ[x['名称']]);
console.log('\n=== 图鉴有、引擎两处都无（' + missing.length + ' 条）===');
for (const x of missing) console.log('  ' + String(x['名称']).padEnd(14) + x['转数'] + '转 ' + String(x['流派']).padEnd(5) + ' | ' + String(x['描述']).slice(0, 80));