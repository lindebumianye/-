// 把「GUDOC（蛊虫图鉴.json）有、图鉴主列表没有」的非重名蛊补录进图鉴主列表 + 收录表
// 排除：与图鉴已有蛊重名/同转异名/串名/非具体蛊（见 SKIP 注释）
// 用法：node tools\_fix_补录图鉴外蛊.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');

const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const zhuanOf = n => (CN[Number(n) - 1] || String(n)) + '转';
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}

// 视为重的/非具体蛊，不补录
const SKIP = new Map([
  ['古月一族的月光蛊', '与「月光蛊」重名（家族前缀变体）'],
  ['白家的溪流蛊', '与「溪流蛊」重名（家族前缀变体）'],
  ['白豕蛊和玉皮蛊', '两个蛊名串成一条（白豕蛊 / 玉皮蛊 均已在图鉴）'],
  ['三转空仓蛊', '与「空仓蛊」同转异名（带转数前缀）'],
  ['大蜥屋蛊', '与「蜥屋蛊」同转异名（加「大」字变体）'],
  ['传奇蛊', '自述为稀有度称谓、非具体蛊虫'],
]);

function deriveSchool(text) {
  const m = String(text || '').match(/^([\u4e00-\u9fa5]{1,4}道)[，,]/);
  return m ? m[1] : null;
}

function buildRev(g, mech) {
  const school = g['流派'] || deriveSchool(mech);
  return {
    '名称': g['名称'],
    '转数': g['转数'],
    '转数原文': zhuanOf(g['转数']),
    '流派': school,
    '描述': mech,
    '机制陈述': mech,
    '修订机制陈述': mech,
    '机制分句': [mech],
    '形态考据': g['形态考据'] || [],
    '机制来源': '蛊虫图鉴补录（原文未给出数值）',
    '冒险层': g['冒险层'] || [],
    '出现次数': g['出现次数'] || 0,
    '校订状态': '待校订',
    '来源': g['来源'] || '蛊虫图鉴.json 补录',
    '收录册': '待校订',
    '简介': mech,
    '机制原文': '〔来源〕' + (g['来源'] || '蛊虫图鉴.json 补录') + '｜〔正文〕' + mech,
    '词条': null,
    '类别': '待校订',
    '状态': '待校订',
    '落地': '图鉴登记 · 未接战斗',
    '裁定': null,
    '战斗段登记': null,
    '修订状态': { '状态': '待校订', '类别': '待校订', '落地': '图鉴登记 · 未接战斗' },
    '流派原文': g['流派原文'] && g['流派原文'] !== '未明确' ? g['流派原文'] : (school || '未明确'),
    '外观描述': '',
    '形态类别': '待定',
    '活性标记': '',
    '来源等级': 'low',
  };
}
function buildRec(g, mech) {
  const school = g['流派'] || deriveSchool(mech);
  return {
    '蛊名': g['名称'],
    '类别': '待校订',
    '转数原文': zhuanOf(g['转数']),
    '流派': school,
    '词条': null,
    '简介': mech,
    '机制原文': '〔来源〕' + (g['来源'] || '蛊虫图鉴.json 补录') + '｜〔正文〕' + mech,
    '战斗效果': null,
    '来源': g['来源'] || '蛊虫图鉴.json 补录',
    '备注': '图鉴外蛊补录：机制原文未给出，未接战斗，待校订',
    '状态': '待校订',
    '落地': '图鉴登记 · 未接战斗',
    '流派原文': g['流派原文'] && g['流派原文'] !== '未明确' ? g['流派原文'] : (school || '未明确'),
  };
}

const gudoc = readJSON(path.join(ROOT, '蛊虫图鉴.json'))['蛊虫'];
const revDoc = readJSON(path.join(ROOT, '修订图鉴数据.json'));
const exist = new Set(revDoc['蛊虫'].map(x => x['名称']));

const plan = [], skipped = [];
for (const g of gudoc) {
  const n = g['名称'];
  if (exist.has(n)) continue;
  if (SKIP.has(n)) { skipped.push(n + '（' + SKIP.get(n) + '）'); continue; }
  const mech = String(g['机制陈述'] || g['机制摘要'] || '').trim() || '作用原文未给出 · 待校订';
  plan.push({ g, mech });
}
console.log('待补录 ' + plan.length + ' 只：');
plan.forEach((p, i) => console.log('  ' + String(i + 1).padStart(2) + ' ' + p.g['名称'] + ' | ' + zhuanOf(p.g['转数']) + ' | 流派=' + (p.g['流派'] || deriveSchool(p.mech) || '未明确')));
console.log('跳过的重名/非具体蛊 ' + skipped.length + ' 只：');
skipped.forEach(s => console.log('  - ' + s));

// 写图鉴主列表
for (const dir of [ROOT, RT]) {
  const f = path.join(dir, '修订图鉴数据.json');
  const doc = readJSON(f);
  const have = new Set(doc['蛊虫'].map(x => x['名称']));
  let add = 0;
  for (const p of plan) if (!have.has(p.g['名称'])) { doc['蛊虫'].push(buildRev(p.g, p.mech)); add++; }
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  saveJSON(f, doc);
  console.log((dir === ROOT ? '修订图鉴数据.json' : 'runtime\\修订图鉴数据.json').padEnd(34) + ' +' + add + ' → ' + doc['蛊虫'].length);
}
// 写收录表
for (const dir of [ROOT, RT]) {
  const f = path.join(dir, '修订蛊虫收录表.json');
  const doc = readJSON(f);
  const o = doc['蛊虫'] || {};
  let add = 0;
  for (const p of plan) if (!o[p.g['名称']]) { o[p.g['名称']] = buildRec(p.g, p.mech); add++; }
  doc['蛊虫'] = o;
  if (doc['数量'] != null) doc['数量'] = Object.keys(o).length;
  saveJSON(f, doc);
  console.log((dir === ROOT ? '修订蛊虫收录表.json' : 'runtime\\修订蛊虫收录表.json').padEnd(34) + ' +' + add + ' → ' + Object.keys(o).length);
}
console.log(WRITE ? '已写入' : '试运行（加 --write 才落盘）');