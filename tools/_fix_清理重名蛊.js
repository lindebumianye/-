// 清理「重名/串名/非具体蛊」6 只：从 GUDOC、战斗表、engine(GU_BATTLE/GU_EQUIP/REFINE_RECIPES)、自创蛊、合炼配方表移除
// 用法：node tools\_fix_清理重名蛊.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const DEL = ['古月一族的月光蛊', '白家的溪流蛊', '白豕蛊和玉皮蛊', '传奇蛊', '大蜥屋蛊', '三转空仓蛊'];

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}
const rel = f => path.relative(ROOT, f);
const BAK = path.join(ROOT, '.backup_清理重名_20261214');
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

function delArray(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file), list = doc['蛊虫'];
  if (!Array.isArray(list)) { console.log('  非数组 ' + rel(file)); return; }
  const before = list.length;
  doc['蛊虫'] = list.filter(g => !DEL.includes(g && g['名称']));
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + doc['蛊虫'].length);
}
function delObject(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file), o = doc['蛊虫'];
  if (!o || typeof o !== 'object' || Array.isArray(o)) { console.log('  非对象 ' + rel(file)); return; }
  const before = Object.keys(o).length;
  for (const n of DEL) delete o[n];
  if (doc['数量'] != null) doc['数量'] = Object.keys(o).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + Object.keys(o).length);
}

console.log('=== ① 数据表 ===');
delArray(path.join(ROOT, '蛊虫图鉴.json')); delArray(path.join(RT, '蛊虫图鉴.json'));
delObject(path.join(ROOT, '蛊虫战斗表.json')); delObject(path.join(RT, '蛊虫战斗表.json'));

console.log('\n=== ② 自创蛊运行时 ===');
for (const f of [path.join(ROOT, 'server', '自创蛊_运行时.json'), path.join(RT, 'server', '自创蛊_运行时.json')]) {
  if (!fs.existsSync(f)) continue;
  const doc = readJSON(f);
  for (const field of ['原型', '投料视图']) {
    const o = doc[field]; if (!o) continue;
    const before = Object.keys(o).length; let n = 0;
    for (const k of DEL) if (o[k]) { delete o[k]; n++; }
    if (n) console.log('  ' + rel(f).padEnd(34) + ' ' + field + ' -' + n + ' → ' + Object.keys(o).length);
  }
  backup(f); saveJSON(f, doc);
}

console.log('\n=== ③ engine 内置块 ===');
function patchConst(file, constName, mutate) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'const ' + constName + ' = {';
  const i = src.indexOf(tag);
  if (i < 0) { console.log('  找不到 ' + constName + ' @' + rel(file)); return; }
  const gs = i + tag.length - 1;
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(src.slice(gs, ge + 1));
  const info = mutate(obj);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(obj) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(34) + ' ' + constName + ' ' + info);
}
const isDel = s => DEL.filter(x => String(s).includes(x));
function patchBattle(file) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const bMarker = '/* === GU_BATTLE_BEGIN ===', eMarker = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(bMarker), e = src.indexOf(eMarker);
  if (b < 0 || e < 0) { console.log('  找不到 GU_BATTLE 块 ' + rel(file)); return; }
  const block = src.slice(b, e);
  const gi = block.indexOf('  gu: {');
  const gs = block.indexOf('{', gi);
  let d = 0, ge = -1;
  for (let i = gs; i < block.length; i++) {
    const c = block[i];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
  }
  const gu = JSON.parse(block.slice(gs, ge + 1));
  const before = Object.keys(gu).length; let n = 0;
  for (const k of DEL) if (gu[k]) { delete gu[k]; n++; }
  const newBlock = block.slice(0, gs) + JSON.stringify(gu) + block.slice(ge + 1);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + newBlock + src.slice(e), 'utf8');
  console.log('  ' + rel(file).padEnd(34) + ' GU_BATTLE.gu ' + before + ' → ' + Object.keys(gu).length + '（删 ' + n + '）');
}
for (const f of [path.join(ROOT, 'engine.js'), path.join(RT, 'engine.js')]) {
  patchBattle(f);
  patchConst(f, 'GU_EQUIP', o => {
    const before = Object.keys(o).length; let n = 0;
    for (const k of DEL) if (o[k]) { delete o[k]; n++; }
    return before + ' → ' + Object.keys(o).length;
  });
  patchConst(f, 'REFINE_RECIPES', o => {
    let n = 0;
    for (const k of Object.keys(o)) {
      const p = o[k]; const used = isDel(JSON.stringify(p));
      if (!used.length || p['可合炼'] === 0 || p['停用'] === true) continue;
      p['可合炼'] = 0; p['停用'] = true; p['停用原因'] = '蛊已清理（重名/串名：' + used.join('、') + '）'; n++;
    }
    return '停用 ' + n;
  });
}

console.log('\n=== ④ 合炼配方表 ===');
for (const f of [path.join(ROOT, '合炼配方表.json'), path.join(RT, '合炼配方表.json')]) {
  if (!fs.existsSync(f)) continue;
  const doc = readJSON(f), P = doc['配方'];
  const list = Array.isArray(P) ? P : Object.values(P || {});
  let n = 0, ids = [];
  for (const p of list) {
    const used = isDel(JSON.stringify(p));
    if (!used.length || p['可合炼'] === 0 || p['停用'] === true) continue;
    p['可合炼'] = 0; p['停用'] = true; p['停用原因'] = '蛊已清理（重名/串名：' + used.join('、') + '）';
    n++; ids.push(p['编号'] || '?');
  }
  backup(f); saveJSON(f, doc);
  console.log('  ' + rel(f).padEnd(34) + ' 停用 ' + n + ' 条 ' + ids.join(','));
}
console.log('\n' + (WRITE ? '已写入' : '试运行（加 --write 才落盘）'));