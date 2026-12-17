// 收尾：
//  1) 暴力蛊 / 费力蛊 加代价，和霸力蛊区分开（原三条完全一样）
//  2) 横冲蛊 收录册 四~五转 → 一~三转（已降为三转）
// 用法：node tools\_修补W_力道收尾.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_力道收尾_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const P = {
  暴力蛊: {
    效果: '什么都不想，只剩蛮横，先砸了再说——砸开了自己也露着。',
    描述: '什么都不想，只剩一股蛮横，先砸了再说。对目标造成 2,850 点伤害，自身力量 +20%，但这一下把自己也敞开了，自身减伤 -15%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' },
      { type: 'buff', stat: '减伤', delta: -15, unit: '%', target: 'self', raw: '自身减伤 -15%' }
    ]
  },
  费力蛊: {
    效果: '把全身力气都灌进这一下，打完腿先软了。',
    描述: '把全身力气都灌进这一下，打完腿先软了，走位都慢半拍。对目标造成 2,850 点伤害，自身力量 +20%、速度 -10，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'self', raw: '自身速度 -10' }
    ]
  }
};

function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0;
  for (const nm in P) {
    const x = idx[nm]; if (!x) continue;
    x['效果'] = P[nm].效果; x['描述'] = P[nm].描述; x['机制陈述'] = P[nm].描述; x['简介'] = P[nm].效果;
    n++;
  }
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 改 ' + n + ' 条');
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
    if (i > 0) {
      const gs = src.indexOf('{', i);
      let d = 0, ge = -1;
      for (let k = gs; k < src.length; k++) {
        const c = src[k];
        if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
      }
      const doc = JSON.parse(src.slice(gs, ge + 1));
      const n = fixCodex(doc['蛊虫']);
      backup(file);
      if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
      console.log('  runtime\\修订图鉴数据.js'.padEnd(28) + ' 改 ' + n + ' 条');
    }
  }
}

function patchOne(g, nm) {
  const p = P[nm]; if (!p) return false;
  g.effects = JSON.parse(JSON.stringify(p.effects));
  g['机制陈述'] = p.描述;
  if (nm === '横冲蛊' || nm === '暴力蛊' || nm === '费力蛊') g['收录册'] = g['收录册'] === '四~五转' ? '一~三转' : g['收录册'];
  return true;
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (g && typeof g === 'object' && !Array.isArray(g) && patchOne(g, nm)) n++;
  }
  // 横冲蛊 单独修收录册
  if (doc['蛊虫']['横冲蛊']) doc['蛊虫']['横冲蛊']['收录册'] = '一~三转';
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 改 ' + n + ' 条');
}
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f); continue; }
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
  for (const nm in obj) {
    const g = obj[nm];
    if (g && typeof g === 'object' && patchOne(g, nm)) n++;
  }
  if (obj['横冲蛊']) obj['横冲蛊']['收录册'] = '一~三转';
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));