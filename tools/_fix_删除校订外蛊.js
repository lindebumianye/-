// 删除「校订外蛊」：图鉴有、流派校订文件（626 条）未收录的 12 只重名/不该出现的蛊
// 覆盖：修订图鉴数据 · 修订蛊虫收录表 · 蛊虫战斗表 · 蛊虫图鉴(GUDOC) · 四至五转蛊虫表 ·
//       server\自创蛊_运行时(原型/投料) · engine.js GU_BATTLE.gu · 合炼配方表(引用它的配方停用)
// 用法：node tools\_fix_删除校订外蛊.js [--write]   干跑只打印
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');

const DEL = ['草人蛊', '火炉蛊', '豕蛊', '黑白豕蛊', '冰刃蛊', '阴阳二云蛊', '五大飞僵蛊', '僵尸蛊',
  '萍踪浪迹蛊／浪迹江湖蛊', '镇', '一心二用蛊', '多胎蛊'];
const DELSET = new Set(DEL);

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}
const rel = f => path.relative(ROOT, f);
const BAK = path.join(ROOT, '.backup_删蛊_20261213');
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// ① 数组型表（蛊虫 = [{名称,...}]）
function delFromArray(file) {
  if (!fs.existsSync(file)) { console.log('  缺文件 ' + rel(file)); return 0; }
  const doc = readJSON(file), list = doc['蛊虫'];
  if (!Array.isArray(list)) { console.log('  非数组，跳过 ' + rel(file)); return 0; }
  const before = list.length;
  doc['蛊虫'] = list.filter(g => !DELSET.has(g && g['名称']));
  const n = before - doc['蛊虫'].length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + doc['蛊虫'].length + '（删 ' + n + '）');
  return n;
}
// ② 对象型表（蛊虫 = {名称:{...}}）
function delFromObject(file) {
  if (!fs.existsSync(file)) { console.log('  缺文件 ' + rel(file)); return 0; }
  const doc = readJSON(file), obj = doc['蛊虫'];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { console.log('  非对象，跳过 ' + rel(file)); return 0; }
  const before = Object.keys(obj).length;
  for (const n of DEL) delete obj[n];
  const after = Object.keys(obj).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + after + '（删 ' + (before - after) + '）');
  return before - after;
}

console.log('=== ① 图鉴主列表 / 收录表 / 战斗表 / GUDOC / 四至五转 ===');
for (const f of ['修订图鉴数据.json', '修订蛊虫收录表.json', '蛊虫图鉴.json', '四至五转蛊虫表.json']) {
  delFromArray(path.join(ROOT, f));
  delFromArray(path.join(RT, f));
}
delFromObject(path.join(ROOT, '蛊虫战斗表.json'));
delFromObject(path.join(RT, '蛊虫战斗表.json'));
delFromObject(path.join(ROOT, '修订蛊虫收录表.json'));
delFromObject(path.join(RT, '修订蛊虫收录表.json'));

console.log('\n=== ② 自创蛊运行时（原型 / 投料视图） ===');
function delCraft(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  for (const field of ['原型', '投料视图']) {
    const o = doc[field]; if (!o) continue;
    let n = 0;
    for (const k of DEL) if (o[k]) { delete o[k]; n++; }
    doc[field + '_删蛊数'] = undefined;
    if (n) console.log('  ' + rel(file).padEnd(34) + ' ' + field + ' 删 ' + n + '，剩 ' + Object.keys(o).length);
  }
  backup(file); saveJSON(file, doc);
}
delCraft(path.join(ROOT, 'server', '自创蛊_运行时.json'));
delCraft(path.join(RT, 'server', '自创蛊_运行时.json'));

console.log('\n=== ③ engine.js GU_BATTLE.gu ===');
function patchEngine(file) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const bMarker = '/* === GU_BATTLE_BEGIN ===', eMarker = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(bMarker), e = src.indexOf(eMarker);
  if (b < 0 || e < 0) { console.log('  找不到块 ' + rel(file)); return; }
  const block = src.slice(b, e);
  const gi = block.indexOf('  gu: {');
  if (gi < 0) { console.log('  找不到 gu: ' + rel(file)); return; }
  const gs = block.indexOf('{', gi);
  let d = 0, ge = -1;
  for (let i = gs; i < block.length; i++) {
    const c = block[i];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
  }
  const gu = JSON.parse(block.slice(gs, ge + 1));
  const before = Object.keys(gu).length;
  for (const k of DEL) delete gu[k];
  const after = Object.keys(gu).length;
  const newBlock = block.slice(0, gs) + JSON.stringify(gu) + block.slice(ge + 1);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + newBlock + src.slice(e), 'utf8');
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + after + '（删 ' + (before - after) + '）  块长 ' + block.length + ' → ' + newBlock.length);
}
patchEngine(path.join(ROOT, 'engine.js'));
patchEngine(path.join(RT, 'engine.js'));

console.log('\n=== ④ 合炼配方表：引用已删蛊的配方停用 ===');
function disableRecipes(file) {
  if (!fs.existsSync(file)) { console.log('  缺文件 ' + rel(file)); return; }
  const doc = readJSON(file), P = doc['配方'];
  const list = Array.isArray(P) ? P : Object.values(P || {});
  let n = 0, ids = [];
  for (const p of list) {
    const s = JSON.stringify(p);
    const used = DEL.filter(x => s.includes(x));
    if (!used.length) continue;
    if (p['可合炼'] === 0 || p['停用'] === true) continue;
    p['可合炼'] = 0; p['停用'] = true;
    p['停用原因'] = '蛊已删除（校订外：' + used.join('、') + '）';
    n++; ids.push(p['编号'] || p['名称'] || '?');
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' 停用 ' + n + ' 条：' + ids.join(','));
}
disableRecipes(path.join(ROOT, '合炼配方表.json'));
disableRecipes(path.join(RT, '合炼配方表.json'));

console.log('\n=== ⑤ engine.js 内置 GU_EQUIP / REFINE_RECIPES ===');
function patchConst(file, constName, mutate) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'const ' + constName + ' = {';
  const i = src.indexOf(tag);
  if (i < 0) { console.log('  找不到 const ' + constName + ' @' + rel(file)); return; }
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
for (const f of [path.join(ROOT, 'engine.js'), path.join(RT, 'engine.js')]) {
  patchConst(f, 'GU_EQUIP', o => {
    const before = Object.keys(o).length; let n = 0;
    for (const k of DEL) if (o[k]) { delete o[k]; n++; }
    return before + ' → ' + Object.keys(o).length + '（删 ' + n + '）';
  });
  patchConst(f, 'REFINE_RECIPES', o => {
    let n = 0;
    for (const k of Object.keys(o)) {
      const p = o[k]; const used = isDel(JSON.stringify(p));
      if (!used.length || p['可合炼'] === 0 || p['停用'] === true) continue;
      p['可合炼'] = 0; p['停用'] = true; p['停用原因'] = '蛊已删除（校订外：' + used.join('、') + '）'; n++;
    }
    return '停用 ' + n + ' 条';
  });
}

console.log('\n' + (WRITE ? '已写入' : '试运行（加 --write 才落盘）'));