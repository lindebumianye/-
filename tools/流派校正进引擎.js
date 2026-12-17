// 把 流派校正 的结果写进 engine.js 的 GU_BATTLE.gu（只改 转数 / 流派，其余字段与紧凑格式原样保留）
// 之所以不跑 建蛊虫战斗表.py --mob-only：那个 compact 只留 12 个字段，会把 简介/机制原文/分类词条/来源 等丢掉。
// 用法：node tools\流派校正进引擎.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');

const calib = new Map(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'runtime', '修订图鉴数据_流派校正.json'), 'utf8'))['蛊虫'].map(g => [g['名称'], g])
);
const battleDoc = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫战斗表.json'), 'utf8'));
const battle = battleDoc['蛊虫'] || {};

function patchEngine(file) {
  const src = fs.readFileSync(file, 'utf8');
  const bMarker = '/* === GU_BATTLE_BEGIN ===';
  const eMarker = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(bMarker);
  const e = src.indexOf(eMarker);
  if (b < 0 || e < 0) throw new Error('找不到 GU_BATTLE 块：' + file);
  const block = src.slice(b, e);
  const gi = block.indexOf('  gu: {');
  if (gi < 0) throw new Error('找不到 gu: 起点');
  const gs = block.indexOf('{', gi);
  let d = 0, ge = -1;
  for (let i = gs; i < block.length; i++) {
    const c = block[i];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
  }
  if (ge < 0) throw new Error('gu 对象未闭合');
  const gu = JSON.parse(block.slice(gs, ge + 1));

  let dz = 0, ds = 0, n = 0;
  for (const k of Object.keys(gu)) {
    const g = gu[k];
    const a = calib.get(g['名称'] || k);
    const bt = battle[g['名称'] || k];
    const wantZ = a ? Number(a['转数']) : (bt ? Number(bt['转数']) : null);
    const wantS = a && a['流派'] ? a['流派'] : (bt ? bt['流派'] : null);
    if (wantZ != null && Number(g['转数']) !== wantZ) { g['转数'] = wantZ; dz++; }
    if (wantS && g['流派'] !== wantS) { g['流派'] = wantS; ds++; }
    n++;
  }
  const newGu = JSON.stringify(gu);
  const newBlock = block.slice(0, gs) + newGu + block.slice(ge + 1);
  const out = src.slice(0, b) + newBlock + src.slice(e);
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
  console.log(`${path.relative(ROOT, file).padEnd(40)} 蛊 ${n}  转数改 ${dz}  流派改 ${ds}  块长 ${block.length} → ${newBlock.length}`);
}

const TARGETS = [
  'engine.js',
  'runtime/engine.js',
];
for (const t of TARGETS) {
  const p = path.join(ROOT, t);
  if (fs.existsSync(p)) patchEngine(p); else console.log('  -- 缺文件 ' + p);
}
console.log(WRITE ? '已写入' : '试运行（加 --write 才落盘）');