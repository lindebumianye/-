// 图鉴修补 E：① 舍利蛊五档按原著重写（人道·天然蛊，同转可连用至巅峰）
//              ② 图鉴与战斗表效果不一致的条目，以引擎实际结算为准回写
// 用法：node tools\_修补E_舍利与同步.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补E_20261214');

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

// ---------- ① 舍利蛊（原著：人道·天然蛊虫，不能人为炼制；一只升一个小境界，同转可连用至巅峰）----------
const SARI = [
  ['青铜舍利蛊', 1, '青铜', 40], ['赤铁舍利蛊', 2, '赤铁', 55], ['白银舍利蛊', 3, '白银', 70],
  ['黄金舍利蛊', 4, '黄金', 100], ['紫晶舍利蛊', 5, '紫晶', 150]
];
const ZC = ['一', '二', '三', '四', '五'];
const COLOR = { 青铜: '青铜色', 赤铁: '赤铁色（淡红）', 白银: '银白色', 黄金: '金黄色', 紫晶: '紫水晶色' };

function sariText(z, zy) {
  return '人道·消耗类天然蛊虫，不能人为炼制（一切配方均不产出，只能野外／秘境掉落）。' +
    '仅限 ' + z + ' 转蛊师使用：立即提升一个小境界（小阶），原本积累的经验不消耗、无副作用；' +
    '同一转数可连续使用，直至该转巅峰（连用三只即由初期直达巅峰）——每只舍利蛊只能用一次，' +
    '用后消耗自身，无冷却，消耗 ' + zy + ' 点真元；' + z + ' 转巅峰时不能使用' +
    '（舍利蛊只升小阶、不升转，升转仍需自行突破）。';
}

// ---------- ② 图鉴效果与战斗表不一致的条目（以引擎实际结算为准）----------
// 名称 -> 需要在图鉴里改成战斗表的「机制陈述」
const SYNC_FROM_BATTLE = ['吞火蛊', '毒花蛊', '水牢蛊', '疗光蛊', '青丝蛊', '狼烟蛊', '狼吞蛊'];

function fixCodex(arr, btMap) {
  const idx = {};
  arr.forEach((x, i) => { idx[x['名称']] = i; });
  const log = [];

  // ① 舍利蛊
  for (const [nm, z, col, zy] of SARI) {
    const x = arr[idx[nm]];
    if (!x) { log.push('缺 ' + nm); continue; }
    const txt = sariText(z, zy);
    x['描述'] = txt;
    x['机制陈述'] = txt;
    x['机制分句'] = [
      '仅限 ' + z + ' 转使用，立即提升一个小境界（小阶），原本经验不消耗、无副作用',
      '同转可连续使用至该转巅峰（连用三只即由初期到巅峰），每只用一次、用后消耗自身',
      '只升小阶、不升转；' + z + ' 转巅峰时不能使用',
      '天然蛊虫，不能人为炼制，只能野外／秘境掉落'
    ];
    x['机制来源'] = '原著·百科｜舍利蛊系列（人道，消耗类，提升小境界）';
    x['形态考据'] = [
      '原著：圆球形，只有拇指大小，通体' + COLOR[col] + '，表面细密如舍利子',
      '舍利蛊的颜色与蛊师真源颜色对应：青铜／赤铁／白银／黄金／紫晶'
    ];
    x['外观描述'] = '圆球形，只有拇指大小，通体' + COLOR[col] + '，光芒内敛不散，' +
      '表面有细密如舍利子的纹路，静静悬于暗底之前，随呼吸极缓明灭。';
    x['词条'] = '修为提升';
    x['简介'] = z + ' 转·提升一个小境界（可连用至巅峰，只升小阶不升转）';
    x['机制原文'] = '〔来源〕原著·人道｜〔效果〕' + txt + ' ｜ 〔词条〕修为提升';
    if (x['修订状态']) x['修订状态'].状态 = '可用·消耗';
    x['状态'] = '可用·消耗';
    log.push('重写舍利蛊 ' + nm);
  }

  // ② 同步战斗表效果
  for (const nm of SYNC_FROM_BATTLE) {
    const x = arr[idx[nm]];
    if (!x) { log.push('缺 ' + nm); continue; }
    const b = btMap[nm];
    if (!b || !b['机制陈述']) { log.push('战斗表无 ' + nm); continue; }
    const txt = String(b['机制陈述']);
    if (x['机制陈述'] === txt) continue;
    x['描述'] = txt;
    x['机制陈述'] = txt;
    x['机制分句'] = [txt];
    x['机制来源'] = '蛊虫战斗表 · 引擎实际结算（图鉴已对齐）';
    log.push('对齐战斗表 ' + nm);
  }
  return log;
}

function patchCodexJSON(file, btMap) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const before = doc['蛊虫'].length;
  const log = fixCodex(doc['蛊虫'], btMap);
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(32) + ' ' + before + ' 条 · ' + log.length + ' 项动作');
  log.forEach(t => console.log('      · ' + t));
}
function patchCodexJS(file, varName, btMap) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'window.' + varName + ' = ';
  const i = src.indexOf(tag);
  if (i < 0) return;
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const log = fixCodex(doc['蛊虫'], btMap);
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(32) + ' ' + log.length + ' 项动作');
}

const bt = readJSON(path.join(ROOT, '蛊虫战斗表.json'))['蛊虫'];

console.log('=== ① 修订图鉴数据 ===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'), bt);
patchCodexJSON(path.join(RT, '修订图鉴数据.json'), bt);
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX', bt);
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));