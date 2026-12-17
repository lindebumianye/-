// 图鉴修补 D：多转系列（驭兽蛊 1~5 / 奴隶蛊 1~5 / 书虫 1~3）标注转数范围
//   + 补齐 8 条缺失的奴役线图鉴条目 + 把驭兽/奴隶蛊的效果改回原著「奴役」本义
// 用法：node tools\_修补D_多转标注.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补D_20261214');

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

// ---------- 奴役线真值（与 engine.js GU_PATCH_V0412 / GU_TAME_SPEC 完全一致）----------
// [名称, 转数, 真元, 冷却, 成功率加成, 能否抓首领]
const TAME_SPEC = [
  ['驭兽蛊（一转）', 1, 50, 3, 0.10, false], ['驭兽蛊（二转）', 2, 60, 3, 0.15, false],
  ['驭兽蛊（三转）', 3, 70, 3, 0.20, false], ['驭兽蛊', 4, 100, 4, 0.25, false],
  ['驭兽蛊（五转）', 5, 150, 5, 0.30, false],
  ['奴隶蛊（一转）', 1, 40, 3, 0, true], ['奴隶蛊（二转）', 2, 50, 3, 0, true],
  ['奴隶蛊（三转）', 3, 60, 3, 0, true], ['奴隶蛊（四转）', 4, 80, 4, 0, true],
  ['奴隶蛊', 5, 120, 5, 0, true]
];
const SERIES_OF = n => n.startsWith('驭兽') ? '驭兽蛊' : '奴隶蛊';
const MEMBERS = {
  驭兽蛊: ['驭兽蛊（一转）', '驭兽蛊（二转）', '驭兽蛊（三转）', '驭兽蛊', '驭兽蛊（五转）'],
  奴隶蛊: ['奴隶蛊（一转）', '奴隶蛊（二转）', '奴隶蛊（三转）', '奴隶蛊（四转）', '奴隶蛊']
};
const ZC = ['一', '二', '三', '四', '五'];

function tameText(z, zy, cd, bonus, boss) {
  return '对敌方野兽' + (boss ? '（含首领）' : '') + '尝试奴役' +
    (bonus ? '（成功率加成 +' + Math.round(bonus * 100) + '%）' : '（无额外加成，真元更低）') +
    '：目标血量越低成功率越高，满血必定失败；成功后该兽转为己方助战、数值保持原值，' +
    '一只蛊只绑一只，野兽死亡或放生后可重新奴役。冷却' + cd + '回合，消耗' + zy + '点真元';
}
function tameShort(z, zy, cd, bonus, boss) {
  return '奴役一只野兽' + (boss ? '（首领亦可）' : '') +
    (bonus ? '，成功率 +' + Math.round(bonus * 100) + '%' : '') +
    '；冷却' + cd + '回合，消耗' + zy + '点真元';
}
const APPEAR = {
  驭兽蛊: '暗底之前是一团与「驭兽」意象相合、收拢不散的形体，内光柔和，沿轮廓极缓流转；边缘光点缓慢流转，整团不散不晃，只以极缓节律明灭，整体收得极紧，像被拢住的一缕活气。',
  奴隶蛊: '暗底之前是一只与「奴隶」意象相合、收足不动的小虫，内光柔和，沿轮廓极缓流转；体表微光随呼吸一收一放，足肢收拢不动，静静悬于暗底之前，像一件有呼吸的活物。'
};

// ---------- ① 修订图鉴数据（根 / runtime 双份 + runtime js）----------
function fixCodexArray(arr) {
  const idx = {};
  arr.forEach((x, i) => { idx[x['名称']] = i; });
  const log = [];

  // 1. 已有条目：驭兽蛊(4转) / 奴隶蛊(5转) → 改真效果 + 加范围
  for (const [nm, z, zy, cd, bonus, boss] of TAME_SPEC) {
    const x = arr[idx[nm]];
    if (!x) continue;
    const ser = SERIES_OF(nm);
    const range = [1, 5];
    x['转数范围'] = range[0] + '~' + range[1];
    x['系列'] = ser;
    x['同系列转档'] = MEMBERS[ser].slice();
    const txt = tameText(z, zy, cd, bonus, boss);
    x['描述'] = txt;
    x['机制陈述'] = txt;
    x['机制分句'] = [tameShort(z, zy, cd, bonus, boss),
      '奴役：野兽转己方助战，一只蛊只绑一只'];
    x['机制来源'] = 'engine.js GU_PATCH_V0412 奴役线 · 运行时实现（原著奴道本义）';
    x['形态考据'] = ['奴道·奴役野兽类；' + (boss ? '奴隶蛊连首领亦可抓' : '驭兽蛊只抓普通野怪，成功率有额外加成')];
    x['冒险层'] = ['随从：奴役所得野兽跨场景携带，下一场战斗上阵'];
    x['简介'] = tameShort(z, zy, cd, bonus, boss);
    x['机制原文'] = '〔来源〕原著·奴道｜〔战斗〕' + txt + ' ｜ 〔词条〕奴役';
    x['词条'] = '奴役';
    x['落地'] = 'engine 运行时注入（v0.4.12 奴役线）';
    x['修订状态'] = { 状态: '可用·战斗', 类别: '战斗向', 落地: 'engine 运行时注入（v0.4.12 奴役线）' };
    log.push('改真效果 ' + nm);
  }

  // 2. 书虫：1~3 转形态（百科明载「突破了书虫一转的桎梏，发展出了二转、三转的蛊方」）
  if (arr[idx['书虫']]) {
    arr[idx['书虫']]['转数范围'] = '1~3';
    arr[idx['书虫']]['系列'] = '书虫';
    arr[idx['书虫']]['同系列转档'] = ['书虫'];
    log.push('标注范围 书虫 1~3');
  }

  // 3. 补 8 条缺失奴役蛊
  const ADD = TAME_SPEC.filter(t => !arr[idx[t[0]]]);
  for (const [nm, z, zy, cd, bonus, boss] of ADD) {
    const ser = SERIES_OF(nm);
    const txt = tameText(z, zy, cd, bonus, boss);
    const item = {
      '名称': nm, '转数': z, '转数原文': ZC[z - 1] + '转', '流派': '奴道',
      '描述': txt, '机制陈述': txt,
      '修订机制陈述': '原著｜ ' + txt + ' ｜  奴役：野兽转己方助战',
      '机制分句': [tameShort(z, zy, cd, bonus, boss), '奴役：野兽转己方助战，一只蛊只绑一只'],
      '形态考据': ['奴道·奴役野兽类；' + (boss ? '奴隶蛊连首领亦可抓，真元更低' : '驭兽蛊只抓普通野怪，成功率有额外加成')],
      '机制来源': 'engine.js GU_PATCH_V0412 奴役线 · 运行时实现（原著奴道本义）',
      '冒险层': ['随从：奴役所得野兽跨场景携带，下一场战斗上阵'],
      '出现次数': 1, '校订状态': '可用·战斗', '来源': 'engine 奴役线（v0.4.12）',
      '收录册': '战斗向', '简介': tameShort(z, zy, cd, bonus, boss),
      '机制原文': '〔来源〕原著·奴道｜〔战斗〕' + txt + ' ｜ 〔词条〕奴役',
      '词条': '奴役', '类别': '战斗向', '状态': '可用·战斗',
      '落地': 'engine 运行时注入（v0.4.12 奴役线）',
      '裁定': null, '战斗段登记': null,
      '修订状态': { 状态: '可用·战斗', 类别: '战斗向', 落地: 'engine 运行时注入（v0.4.12 奴役线）' },
      '流派原文': '奴道', '外观描述': APPEAR[ser],
      '形态类别': '虫形', '活性标记': '有机呼吸感：甲缝与体表微光随腹节一收一放，整体轻轻起伏',
      '来源等级': 'high',
      '转数范围': '1~5', '系列': ser, '同系列转档': MEMBERS[ser].slice()
    };
    arr.push(item);
    idx[nm] = arr.length - 1;
    log.push('新增 ' + nm);
  }
  return { arr, log };
}

function patchCodexJSON(file) {
  if (!fs.existsSync(file)) { console.log('  缺 ' + rel(file)); return; }
  const doc = readJSON(file);
  const before = doc['蛊虫'].length;
  const { arr, log } = fixCodexArray(doc['蛊虫']);
  doc['蛊虫'] = arr;
  if (doc['数量'] != null) doc['数量'] = arr.length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + arr.length + '（' + log.length + ' 项动作）');
  log.forEach(t => console.log('      · ' + t));
}

function patchCodexJS(file, varName) {
  if (!fs.existsSync(file)) { console.log('  缺 ' + rel(file)); return; }
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'window.' + varName + ' = ';
  const i = src.indexOf(tag);
  if (i < 0) { console.log('  找不到 ' + varName + ' @' + rel(file)); return; }
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const before = doc['蛊虫'].length;
  const { arr } = fixCodexArray(doc['蛊虫']);
  doc['蛊虫'] = arr;
  if (doc['数量'] != null) doc['数量'] = arr.length;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + arr.length);
}

// ---------- ② 修订蛊虫收录表（dict，键=蛊名）----------
function patchIndexJSON(file) {
  if (!fs.existsSync(file)) { console.log('  缺 ' + rel(file)); return; }
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  const before = Object.keys(g).length;
  for (const [nm, z, zy, cd, bonus, boss] of TAME_SPEC) {
    const ser = SERIES_OF(nm);
    const txt = tameText(z, zy, cd, bonus, boss);
    const base = g[nm] || {};
    g[nm] = Object.assign({}, base, {
      '蛊名': nm, '名称': nm, '类别': '战斗向', '转数原文': ZC[z - 1] + '转', '流派': '奴道',
      '词条': '奴役', '简介': tameShort(z, zy, cd, bonus, boss),
      '机制原文': '〔来源〕原著·奴道｜〔战斗〕' + txt + ' ｜ 〔词条〕奴役',
      '战斗效果': txt, '来源': '原著', '备注': '奴道·奴役野兽，engine v0.4.12 奴役线实现',
      '状态': '可用·战斗', '落地': 'engine 运行时注入（v0.4.12 奴役线）', '流派原文': '奴道',
      '转数范围': '1~5', '系列': ser, '同系列转档': MEMBERS[ser].slice()
    });
  }
  if (g['书虫']) {
    g['书虫']['转数范围'] = '1~3'; g['书虫']['系列'] = '书虫'; g['书虫']['同系列转档'] = ['书虫'];
  }
  if (doc['数量'] != null) doc['数量'] = Object.keys(g).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' ' + before + ' → ' + Object.keys(g).length);
}

// ---------- ③ 四至五转蛊虫表（array）----------
function patch45JSON(file) {
  if (!fs.existsSync(file)) { console.log('  缺 ' + rel(file)); return; }
  const doc = readJSON(file);
  const arr = doc['蛊虫'];
  const map = {};
  arr.forEach(x => { map[x['名称']] = x; });
  let n = 0;
  for (const [nm, z, zy, cd, bonus, boss] of TAME_SPEC) {
    const x = map[nm];
    if (!x) continue;
    x['战斗'] = tameText(z, zy, cd, bonus, boss);
    x['原文'] = '奴道·奴役野兽类；' + (boss ? '奴隶蛊连首领亦可抓' : '驭兽蛊只抓普通野怪，成功率有额外加成');
    x['冒险'] = '随从：奴役所得野兽跨场景携带，下一场战斗上阵';
    x['转数范围'] = '1~5'; x['系列'] = SERIES_OF(nm);
    n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(34) + ' 改 ' + n + ' 条');
}

console.log('=== ① 修订单图鉴（根 / runtime）===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'));
patchCodexJSON(path.join(RT, '修订图鉴数据.json'));
console.log('=== ② runtime 图鉴 js ===');
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
console.log('=== ③ 修订蛊虫收录表 ===');
patchIndexJSON(path.join(ROOT, '修订蛊虫收录表.json'));
patchIndexJSON(path.join(RT, '修订蛊虫收录表.json'));
console.log('=== ④ 四至五转蛊虫表 ===');
patch45JSON(path.join(ROOT, '四至五转蛊虫表.json'));
patch45JSON(path.join(RT, '四至五转蛊虫表.json'));
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));