// 图鉴修补 K：按《设定_蛊虫数值与图鉴标准.md》重算真元
//   c(n) = 该转真元池 / 14  →  1转36 2转79 3转173 4转380 5转837 6转1841 7转4049 8转8908
//   图鉴补 真元说明：本转 X（约14次）｜越一转 2X（约3次）｜越两转 3X（放不出）
// 用法：node tools\_修补K_真元重算.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补K_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : ''), 'utf8');
}
const rel = f => path.relative(ROOT, f);
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// 标准表
const C = { 1: 36, 2: 79, 3: 173, 4: 380, 5: 837, 6: 1841, 7: 4049, 8: 8908 };
const ZY = { 1: 500, 2: 1100, 3: 2420, 4: 5324, 5: 11713, 6: 25768, 7: 56690, 8: 124718 };

function zyNote(zhuan) {
  const c = C[zhuan]; if (!c) return '';
  const own = (ZY[zhuan] / c).toFixed(1).replace(/\.0$/, '');
  const p1 = c * 2, p2 = c * 3;
  const n1 = (ZY[zhuan] / p1).toFixed(1);
  return '本转 ' + c + '（约 ' + own + ' 次）｜越一转 ' + p1 + '（约 ' + n1 + ' 次）｜越两转 ' + p2 + '（真元不足，放不出）';
}

// ---- ① 战斗表 ----
function patchBattle(file) {
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  const hit = {};
  for (const nm in g) {
    const x = g[nm]; if (!x || typeof x !== 'object') continue;
    const z = Number(x['转数']) || 0;
    if (!C[z]) continue;
    // 消耗类 / 纯被动 不收真元
    const isConsume = /消耗/.test(x['收录册'] || '') || (x.effects || []).some(e => e.type === 'consume');
    const selfCost = (x.effects || []).some(e => e.type === 'consume' && /使用后消耗自身/.test(e.raw || ''));
    if (selfCost) { x['真元'] = 0; hit['消耗类'] = (hit['消耗类'] || 0) + 1; continue; }
    const old = x['真元'];
    x['真元'] = C[z];
    hit[z] = (hit[z] || 0) + 1;
    if (old !== C[z]) hit['改动'] = (hit['改动'] || 0) + 1;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(24) + ' ' + JSON.stringify(hit));
  return hit;
}

// ---- ② 图鉴：真元 + 真元说明 ----
function fixCodex(arr) {
  let n = 0;
  for (const x of arr) {
    const z = Number(x['转数']) || 0;
    if (!C[z]) continue;
    const st = x['状态'] || '';
    if (!/战斗/.test(st)) {
      // 非战斗蛊：真元 0，说明写清「不进战斗」
      x['真元'] = 0;
      x['真元说明'] = '非战斗向，不消耗真元';
      n++; continue;
    }
    x['真元'] = C[z];
    x['真元说明'] = zyNote(z);
    n++;
  }
  return n;
}
function patchCodexJSON(file) {
  const doc = readJSON(file);
  const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(24) + ' 同步 ' + n + ' 条');
}
function patchCodexJS(file, varName) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf('window.' + varName + ' = '); if (i < 0) return;
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const n = fixCodex(doc['蛊虫']);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(24) + ' 同步 ' + n + ' 条');
}

console.log('=== ① 战斗表真元重算 ===');
patchBattle(path.join(ROOT, '蛊虫战斗表.json'));
patchBattle(path.join(RT, '蛊虫战斗表.json'));
console.log('=== ② 图鉴真元与说明 ===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'));
patchCodexJSON(path.join(RT, '修订图鉴数据.json'));
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));