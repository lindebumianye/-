// 图鉴字段补齐：467 条「效果」为空、628 条缺「冷却」
// 用法：node tools\_修补GG_图鉴字段.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴字段补齐_20261214');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const gu = loadGu(path.join(ROOT, 'engine.js'));

// 特殊条目：描述第一句不适合当「效果」的，手写
const MANUAL = {
  白银舍利蛊: '服一枚，小境界直接往上提一格；连用三枚能到本转巅峰。',
  黄金舍利蛊: '服一枚，小境界直接往上提一格；连用三枚能到本转巅峰。',
  瓦舍利蛊: '服一枚，小境界直接往上提一格。',
  黑豕蛊: '黑豕最能熬，养久了力气自己往里长。',
  多胎蛊: '让下一次召唤或奴役多带上一只，用一次就消。',
  安胎蛊: '给身怀六甲的人垫一层护，胎气不散，邪祟不近。',
  死胎蛊: '把未成形的东西化成怨，缠上谁谁就治不好伤。'
};

const DIGIT = /[0-9０-９]/;
function pickEffect(x) {
  const nm = x['名称'];
  if (MANUAL[nm]) return MANUAL[nm];
  const d = String(x['描述'] || x['机制陈述'] || '').trim();
  if (d) {
    const first = d.split(/[。；]/)[0];
    if (first && !DIGIT.test(first) && first.length <= 46) return first + '。';
    // 第一句带数字，试着用「简介」里的文学句
  }
  const j = String(x['简介'] || '').trim();
  if (j && !DIGIT.test(j.split(/[。；]/)[0]) && j.length <= 46) return j;
  // 兜底：取描述开头，去掉数值尾巴
  if (d) {
    const t = d.split(/[。；]/)[0].replace(/[，,]?\s*[0-9][0-9,]*\s*点.*$/, '');
    if (t) return t.length > 40 ? t.slice(0, 40) + '…' : t + '。';
  }
  return '';
}
function pickCd(x) {
  const g = gu[x['名称']];
  if (g && g['冷却'] != null) return g['冷却'];
  const d = String(x['描述'] || x['机制陈述'] || '');
  const m = d.match(/冷却\s*([0-9]+)\s*回合/);
  if (m) return Number(m[1]);
  if (/无冷却/.test(d)) return 0;
  if (/被动/.test(d)) return 0;
  const z = x['转数'] || 1;
  return Math.min(5, Math.max(1, z));
}

function fix(arr) {
  let nE = 0, nC = 0;
  for (const x of arr) {
    if (!String(x['效果'] || '').trim()) {
      const e = pickEffect(x);
      if (e) { x['效果'] = e; nE++; }
    }
    if (x['冷却'] === undefined || x['冷却'] === null) {
      x['冷却'] = pickCd(x); nC++;
    }
  }
  return { nE, nC };
}

for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const r = fix(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 效果 +' + r.nE + ' · 冷却 +' + r.nC);
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
    const gs = src.indexOf('{', i);
    let d = 0, ge = -1;
    for (let k = gs; k < src.length; k++) {
      const c = src[k];
      if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
    }
    const doc = JSON.parse(src.slice(gs, ge + 1)); const r = fix(doc['蛊虫']);
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
    console.log('  runtime\\修订图鉴数据.js'.padEnd(26) + ' 效果 +' + r.nE + ' · 冷却 +' + r.nC);
  }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));