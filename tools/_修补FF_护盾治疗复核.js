// 护盾/治疗数值复核：只调偏离同转中位 >25% 的极端值
// 口径见 设定_蛊虫数值与图鉴标准.md 第 3.2 节
// 用法：node tools\_修补FF_护盾治疗复核.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_护盾治疗复核_20261214');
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
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 蛊名 → { 类型, 原值, 新值, 说明 }
const FIX = {
  泥蛊: { t: 'shield', to: 186, why: '1 转纯盾蛊：80 → 186（1 转中位 186，原值只有 0.65 次攻击）' },
  背甲蛊: { t: 'shield', to: 186, why: '同泥蛊' },
  兽皮蛊: { t: 'shield', to: 186, why: '1 转纯盾蛊：120 → 186' },
  光栅蛊: { t: 'shield', to: 1200, why: '3 转基础盾：800 低于同转中位 1600' },
  土墙蛊: { t: 'shield', to: 1800, why: '3 转高级盾：2000 是玩家血量的 2 倍，压到与金背狼皮同档' },
  炎胄蛊: { t: 'shield', to: 1800, why: '同上' },
  肋骨盾蛊: { t: 'shield', to: 1800, why: '同上' },
  飞骨盾蛊: { t: 'shield', to: 1800, why: '同上' },
  箫蛊: { t: 'heal', to: 855, why: '3 转治疗：600 是 0.63 倍预算，提到 0.9 倍' },
  酒阵蛊: { t: 'heal', to: 216, why: '2 转治疗：180 是 0.75 倍预算，提到 0.9 倍' },
  月霓裳: { t: 'shield', to: 300, why: '2 转附盾（主效果是闪避）：150 太薄' }
};

function patchFx(fx, nm) {
  const p = FIX[nm]; if (!p) return false;
  let hit = false;
  for (const f of (fx || [])) {
    if (f.type !== p.t) continue;
    if (f.value === p.to) continue;
    f.value = p.to;
    // raw 同步
    if (f.raw) f.raw = f.raw.replace(/[\d,]{2,}(?=\s*点)/, fmt(p.to));
    hit = true;
  }
  return hit;
}
/** 文案里的「X 点护盾 / 恢复 X 点生命」替换 */
function fixText(t, p) {
  if (!t) return t;
  const s = String(t);
  if (p.t === 'shield') {
    return s.replace(/([\d,]{2,})(\s*点护盾)/, (m, a, c) => fmt(p.to) + c)
            .replace(/(护盾\s*[+＋]\s*)([\d,]{2,})/, (m, a, b) => a + fmt(p.to));
  }
  return s.replace(/((?:恢复|治疗|回复)\s*)([\d,]{2,})(\s*点生命)/, (m, a, b, c) => a + fmt(p.to) + c);
}

// 1) engine
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  const block = src.slice(b, e);
  const gs = block.indexOf('{', block.indexOf('gu: {'));
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(block.slice(gs, ge + 1));
  let n = 0;
  for (const nm in obj) if (patchFx(obj[nm].effects, nm)) {
    for (const k2 of ['机制陈述', '描述', '简介']) if (obj[nm][k2]) obj[nm][k2] = fixText(obj[nm][k2], FIX[nm]);
    n++;
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
}
// 2) 战斗表
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) if (patchFx(doc['蛊虫'][nm].effects, nm)) {
    for (const k2 of ['机制陈述', '描述', '简介']) if (doc['蛊虫'][nm][k2]) doc['蛊虫'][nm][k2] = fixText(doc['蛊虫'][nm][k2], FIX[nm]);
    n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
}
// 3) 图鉴
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const x of doc['蛊虫']) if (patchFx(x.effects, x['名称'])) {
    for (const k2 of ['机制陈述', '描述', '简介', '效果']) if (x[k2]) x[k2] = fixText(x[k2], FIX[x['名称']]);
    n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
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
    const doc = JSON.parse(src.slice(gs, ge + 1)); let n = 0;
    for (const x of doc['蛊虫']) if (patchFx(x.effects, x['名称'])) {
      for (const k2 of ['机制陈述', '描述', '简介', '效果']) if (x[k2]) x[k2] = fixText(x[k2], FIX[x['名称']]);
      n++;
    }
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
    console.log('  runtime\\修订图鉴数据.js'.padEnd(44) + ' 改 ' + n);
  }
}
console.log('\n调整清单：');
for (const nm in FIX) {
  const g = loadGu(path.join(ROOT, 'engine.js'))[nm];
  const cur = g ? (g.effects || []).find(f => f.type === FIX[nm].t) : null;
  console.log('  ' + nm.padEnd(10) + ' ' + FIX[nm].t + ' ' + (cur ? cur.value : '?') + ' → ' + FIX[nm].to + '   ' + FIX[nm].why);
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));