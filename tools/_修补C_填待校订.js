// 修补C：15 条「作用原文未给出 · 待校订」补成有内容（能引原文的引原文，无原文的标推证）
// 用法：node tools\_修补C_填待校订.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补C_20261214');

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

// 名称 -> [效果正文, 依据, 置信度]
const FILL = {
  书虫: ['吞食纸张类信息媒介，永久储存媒介中记载的信息；调动真元灌入后化作白光汇入眉心，如反复背诵般清晰记住，书虫不失则记忆永存。',
    '原著·抖音百科「书虫」词条', '高'],
  饭袋草蛊: ['草类天然蛊虫，灌注真元即可生长；长成后草袋中会长出香喷喷的米饭，可供食用。',
    '原著·花酒行者传承', '高'],
  酒囊花蛊: ['草类天然蛊虫，灌注真元即可生长；长成后花心中会分泌出花蜜酒，可供饮用。',
    '原著·抖音百科「蛊」词条', '高'],
  白豕蛊: ['改造蛊师身躯，从根本上永久增长气力（一点一滴、日积月累）；蛊虫死亡后，已增长的力量仍留在蛊师身上。每日使用限一刻钟，超时则痛楚渐剧，强行催动可致痛死。',
    '原著·抖音百科「白豕蛊」词条', '高'],
  大力蛊: ['令蛊师增加一倍力量，持续五十个呼吸。',
    '原著·二转力道蛊', '高'],
  熊力蛊: ['增加30点力量，持续5回合。熊力蛊是熊家的标志蛊虫（类比古月一族月光蛊、白家溪流蛊）。',
    '工程手册＋原著「熊家标志蛊」', '高'],
  藤讯蛊: ['〔原著未载〕按信道定位为传讯类蛊虫：以藤蔓为载体传递讯息，可用于远距离通信。（推证）',
    '名称＋信道体系推证', '低'],
  火衣蛊: ['〔原著未载〕按火道定位为护体类蛊虫：以火焰覆身形成火衣，兼具护体与灼敌之效。（推证）',
    '名称＋火道体系推证', '低'],
  金光虫: ['〔原著未载〕与一气金光虫同族，按光道定位为光盾／光伤类蛊虫。（推证）',
    '同族类推（一气金光虫=光道护盾）', '中'],
  一星半点蛊: ['〔原著未载〕按星道定位为微量星力增幅类蛊虫：增益虽小但可叠加累积。（推证）',
    '名称＋星道体系推证', '低'],
  肥甲虫: ['〔原著未载〕按金道定位为甲壳防御类蛊虫：以肥厚甲壳承受伤害。（推证）',
    '名称＋金道体系推证', '低'],
  月霓裳: ['〔原著未载〕按月道定位为月华护体／幻化类蛊虫：月光凝作霓裳覆身。（推证）',
    '名称＋月道体系推证', '低'],
  爱别离: ['〔原著未载〕按智道（情志）定位为心神类蛊虫：以「爱别离」之苦动人心神。（推证）',
    '佛家八苦命名＋情志归智道', '低'],
  白莲巨蚕蛊: ['〔原著未载〕按魂道定位为魂力类蛊虫：白莲为形、巨蚕为体，主魂力温养。（推证）',
    '名称＋魂道体系推证', '低'],
  灵光一闪蛊: ['〔原著未载〕按智道定位为灵感／顿悟类蛊虫：临机触发灵光，助益判断与推演。（推证）',
    '名称＋智道体系推证', '低'],
  焦雷豆母蛊: ['〔原著未载〕按风道（雷属风雷一系）定位为雷豆类蛊虫：结豆引爆，范围雷击。（推证）',
    '名称＋风道体系推证', '低']
};
const MARK = '待校订';

let hit = 0, files = 0;
function fillFields(x) {
  const f = FILL[x['名称']];
  if (!f) return false;
  let ch = false;
  for (const k of ['机制摘要', '描述原文', '机制陈述', '描述', '简介', '修订机制陈述']) {
    if (x[k] !== undefined && String(x[k]).includes(MARK)) { x[k] = f[0]; ch = true; }
  }
  if (x['机制原文'] !== undefined && String(x['机制原文']).includes(MARK)) {
    x['机制原文'] = '〔来源〕' + f[1] + '｜〔正文〕' + f[0];
    ch = true;
  }
  if (x['形态考据'] !== undefined && Array.isArray(x['形态考据']) && !x['形态考据'].length) {
    x['形态考据'] = ['依据：' + f[1] + '（置信 ' + f[2] + '）'];
    ch = true;
  }
  if (x['校订状态'] === MARK || x['校订状态'] === '待校订') x['校订状态'] = (f[2] === '高' ? '已补·原著' : '已补·推证');
  if (ch) hit++;
  return ch;
}

function patchArray(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file), list = doc['蛊虫'];
  if (!Array.isArray(list)) return;
  let n = 0;
  for (const x of list) if (x && fillFields(x)) n++;
  if (n) { backup(file); saveJSON(file, doc); files++; }
  console.log('  ' + rel(file).padEnd(36) + ' 补 ' + n + ' 条');
}
function patchDict(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file), o = doc['蛊虫'];
  if (!o || typeof o !== 'object' || Array.isArray(o)) return;
  let n = 0;
  for (const [k, v] of Object.entries(o)) {
    if (!v || typeof v !== 'object') continue;
    if (!v['名称']) v['名称'] = k;
    if (fillFields(v)) n++;
  }
  if (n) { backup(file); saveJSON(file, doc); files++; }
  console.log('  ' + rel(file).padEnd(36) + ' 补 ' + n + ' 条');
}

console.log('=== 数据表 ===');
for (const f of [path.join(ROOT, '蛊虫图鉴.json'), path.join(RT, '蛊虫图鉴.json')]) patchArray(f);
for (const f of [path.join(ROOT, '修订图鉴数据.json'), path.join(RT, '修订图鉴数据.json')]) patchArray(f);
for (const f of [path.join(ROOT, '修订蛊虫收录表.json'), path.join(RT, '修订蛊虫收录表.json')]) patchDict(f);
for (const f of [path.join(ROOT, '蛊虫战斗表.json'), path.join(RT, '蛊虫战斗表.json')]) patchDict(f);

console.log('\n=== engine.js GU_BATTLE ===');
function patchBattleBlock(file) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const b = src.indexOf('/* === GU_BATTLE_BEGIN ==='), e = src.indexOf('/* === GU_BATTLE_END === */');
  if (b < 0 || e < 0) return;
  const block = src.slice(b, e);
  const gi = block.indexOf('  gu: {'), gs = block.indexOf('{', gi);
  let d = 0, ge = -1;
  for (let i = gs; i < block.length; i++) { const c = block[i]; if (c === '{') d++; else if (c === '}') { d--; if (!d) { ge = i; break; } } }
  const gu = JSON.parse(block.slice(gs, ge + 1));
  let n = 0;
  for (const [k, v] of Object.entries(gu)) { if (!v || typeof v !== 'object') continue; if (!v['名称']) v['名称'] = k; if (fillFields(v)) n++; }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(gu) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + rel(file).padEnd(36) + ' 补 ' + n + ' 条');
}
for (const f of [path.join(ROOT, 'engine.js'), path.join(RT, 'engine.js')]) patchBattleBlock(f);

console.log('\n=== 单机 js ===');
function patchJs(file, varName) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf('window.' + varName + ' = ');
  if (i < 0) return;
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) { ge = k; break; } } }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  let n = 0;
  for (const x of doc['蛊虫']) if (x && fillFields(x)) n++;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(36) + ' 补 ' + n + ' 条');
}
patchJs(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
patchJs(path.join(RT, '图鉴数据.js'), 'GU_DATA');

console.log('\n合计触及 ' + hit + ' 条，' + files + ' 个文件');
console.log(WRITE ? '已写入' : '试运行（加 --write 才落盘）');