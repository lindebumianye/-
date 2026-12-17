// 清效果空壳：蛊虫图鉴 / 修订图鉴 的机制摘要、描述原文等从战斗表 + 四至五转表回填
// 用法：node tools\_修补B_清效果空壳.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补B_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}
const rel = f => path.relative(ROOT, f);
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// ---- 汇总"权威效果"索引：战斗表 > 四至五转表 > 加强表 ----
const bat = readJSON(path.join(ROOT, '蛊虫战斗表.json'))['蛊虫'];
const g45 = readJSON(path.join(ROOT, '四至五转蛊虫表.json'))['蛊虫'];
const bst = readJSON(path.join(ROOT, '蛊虫加强表.json'))['蛊虫'];

const EFFECT = {};   // 名称 -> {机制陈述, 机制原文, 简介, 来源}
for (const x of g45) {
  if (!x || !x['名称']) continue;
  const eff = x['战斗'] || '';
  if (!eff) continue;
  EFFECT[x['名称']] = {
    机制陈述: eff,
    机制原文: '〔来源〕四至五转蛊虫表｜〔战斗〕' + eff + (x['原文'] ? '｜〔原文〕' + x['原文'] : ''),
    简介: eff, 来源: '四至五转蛊虫表 · 战斗原文'
  };
}
for (const [k, v] of Object.entries(bat)) {
  if (!v) continue;
  if (!v['机制陈述']) continue;
  EFFECT[k] = {
    机制陈述: v['机制陈述'],
    机制原文: v['机制原文'] || ('〔来源〕蛊虫战斗表｜〔战斗〕' + v['机制陈述']),
    简介: v['简介'] || v['机制陈述'], 来源: v['来源'] || '蛊虫战斗表'
  };
}
for (const x of bst) {
  if (!x || !x['名称'] || !x['效果原文']) continue;
  if (EFFECT[x['名称']]) continue;
  EFFECT[x['名称']] = {
    机制陈述: x['效果原文'], 机制原文: '〔来源〕蛊虫加强表｜〔效果〕' + x['效果原文'],
    简介: x['效果原文'], 来源: '蛊虫加强表'
  };
}
console.log('权威效果索引:', Object.keys(EFFECT).length, '条');

// ---- 回填 ----
let stat = { 机制摘要: 0, 描述原文: 0, 机制陈述: 0, 描述: 0, 形态考据: 0, 失败: [] };

function fillArr(list, mode) {
  for (const x of list) {
    if (!x || !x['名称']) continue;
    const e = EFFECT[x['名称']];
    if (!e) continue;
    // 蛊虫图鉴
    if (x['机制摘要'] !== undefined && !x['机制摘要']) { x['机制摘要'] = e.机制陈述; stat.机制摘要++; }
    if (x['描述原文'] !== undefined && !x['描述原文']) { x['描述原文'] = e.机制陈述; stat.描述原文++; }
    // 通用：机制陈述空
    if (x['机制陈述'] !== undefined && !x['机制陈述']) { x['机制陈述'] = e.机制陈述; stat.机制陈述++; }
    // 修订图鉴：描述/简介空
    if (x['描述'] !== undefined && !x['描述']) { x['描述'] = e.机制陈述; stat.描述++; }
  }
  // 第二遍：仍然空的记录下来
  // 第二遍：用自身已有的机制陈述兜底（补录蛊在战斗表里没有）
  for (const x of list) {
    if (!x) continue;
    const self = x['机制陈述'] || x['简介'] || '';
    if (!self) continue;
    if (x['机制摘要'] !== undefined && !x['机制摘要']) { x['机制摘要'] = self; stat.机制摘要++; }
    if (x['描述原文'] !== undefined && !x['描述原文']) { x['描述原文'] = self; stat.描述原文++; }
  }
  if (mode === 'gui') {
    for (const x of list) {
      if (!x) continue;
      const stillEmpty = (x['机制摘要'] !== undefined && !x['机制摘要']) || (x['描述原文'] !== undefined && !x['描述原文']);
      if (stillEmpty) stat.失败.push(x['名称']);
    }
  }
  return list;
}

function patchArray(file, arrKey, mode) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const list = doc[arrKey];
  if (!Array.isArray(list)) return;
  const cnt = k => list.filter(x => x && x[k] !== undefined && !x[k]).length;
  const before = { 机制摘要: cnt('机制摘要'), 描述原文: cnt('描述原文') };
  fillArr(list, mode);
  const after = { 机制摘要: cnt('机制摘要'), 描述原文: cnt('描述原文') };
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(32) + ' 机制摘要空 ' + before.机制摘要 + '→' + after.机制摘要 +
              '  描述原文空 ' + before.描述原文 + '→' + after.描述原文);
}

console.log('\n=== 蛊虫图鉴 ===');
for (const f of [path.join(ROOT, '蛊虫图鉴.json'), path.join(RT, '蛊虫图鉴.json')])
  patchArray(f, '蛊虫', 'gui');

console.log('\n=== 修订图鉴数据 ===');
for (const f of [path.join(ROOT, '修订图鉴数据.json'), path.join(RT, '修订图鉴数据.json')])
  patchArray(f, '蛊虫', 'rev');

console.log('\n=== 统计 ===');
console.log('  机制摘要回填', stat.机制摘要, '｜描述原文回填', stat.描述原文, '｜机制陈述回填', stat.机制陈述, '｜描述回填', stat.描述);
if (stat.失败.length) console.log('  仍空（无权威源）', stat.失败.length, '条：' + stat.失败.slice(0, 40).join('、'));
console.log('\n' + (WRITE ? '已写入' : '试运行（加 --write 才落盘）'));