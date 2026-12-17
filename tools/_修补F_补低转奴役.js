// 图鉴修补 F：把多转奴役蛊的一至三转档补进「一至三转旧图鉴」（GU_DATA）
//   目的：掉落池 GU_LIST / 开窍礼盒 / 20% 掉蛊池按转数分组（GU_BY_Z）时才拿得到对应档
// 用法：node tools\_修补F_补低转奴役.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补F_20261214');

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

const ZC = ['一', '二', '三', '四', '五'];
// [名称, 转数, 真元, 冷却, 成功率加成, 能否抓首领]
const ADD = [
  ['驭兽蛊（一转）', 1, 50, 3, 0.10, false], ['驭兽蛊（二转）', 2, 60, 3, 0.15, false],
  ['驭兽蛊（三转）', 3, 70, 3, 0.20, false],
  ['奴隶蛊（一转）', 1, 40, 3, 0, true], ['奴隶蛊（二转）', 2, 50, 3, 0, true],
  ['奴隶蛊（三转）', 3, 60, 3, 0, true]
];
const MEMBERS = {
  驭兽蛊: ['驭兽蛊（一转）', '驭兽蛊（二转）', '驭兽蛊（三转）', '驭兽蛊', '驭兽蛊（五转）'],
  奴隶蛊: ['奴隶蛊（一转）', '奴隶蛊（二转）', '奴隶蛊（三转）', '奴隶蛊（四转）', '奴隶蛊']
};
const APPEAR = {
  驭兽蛊: '暗底之前是一团与「驭兽」意象相合、收拢不散的形体，内光柔和，沿轮廓极缓流转；边缘光点缓慢流转，整团不散不晃，只以极缓节律明灭，整体收得极紧，像被拢住的一缕活气。',
  奴隶蛊: '暗底之前是一只与「奴隶」意象相合、收足不动的小虫，内光柔和，沿轮廓极缓流转；体表微光随呼吸一收一放，足肢收拢不动，静静悬于暗底之前，像一件有呼吸的活物。'
};

function text(z, zy, cd, bonus, boss) {
  return '对敌方野兽' + (boss ? '（含首领）' : '') + '尝试奴役' +
    (bonus ? '（成功率加成 +' + Math.round(bonus * 100) + '%）' : '（无额外加成，真元更低）') +
    '：目标血量越低成功率越高，满血必定失败；成功后该兽转为己方助战、数值保持原值，' +
    '一只蛊只绑一只，野兽死亡或放生后可重新奴役。冷却' + cd + '回合，消耗' + zy + '点真元';
}

function build() {
  return ADD.map(([nm, z, zy, cd, bonus, boss]) => {
    const ser = nm.startsWith('驭兽') ? '驭兽蛊' : '奴隶蛊';
    const t = text(z, zy, cd, bonus, boss);
    return {
      '名称': nm, '转数': z, '流派': '奴道', '流派原文': '奴道',
      '出现次数': 1, '类别': '战斗向',
      '描述原文': t, '机制摘要': t,
      '校订状态': '已补·原著',
      '来源': 'engine.js GU_PATCH_V0412 奴役线（v0.4.12）',
      '机制陈述': t,
      '描述呈现口径': '纯机制效果陈述（只做减法，不新增数值）',
      '机制来源': 'engine.js GU_PATCH_V0412 奴役线 · 运行时实现',
      '机制分句': ['奴役：野兽转己方助战，一只蛊只绑一只'],
      '形态考据': ['奴道·奴役野兽类；' + (boss ? '奴隶蛊连首领亦可抓，真元更低' : '驭兽蛊只抓普通野怪，成功率有额外加成')],
      '冒险层': ['随从：奴役所得野兽跨场景携带，下一场战斗上阵'],
      '外观描述': APPEAR[ser],
      '转数范围': '1~5', '系列': ser, '同系列转档': MEMBERS[ser].slice()
    };
  });
}

function patchJSON(file) {
  if (!fs.existsSync(file)) { console.log('缺 ' + rel(file)); return; }
  const doc = readJSON(file);
  const arr = doc['蛊虫'];
  const have = new Set(arr.map(x => x['名称']));
  const add = build().filter(x => !have.has(x['名称']));
  arr.push(...add);
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(30) + ' ' + (arr.length - add.length) + ' → ' + arr.length + '（新增 ' + add.length + '）');
  add.forEach(x => console.log('      · ' + x['名称'] + '（' + x['转数'] + ' 转）'));
}

function patchJS(file, varName) {
  if (!fs.existsSync(file)) { console.log('缺 ' + rel(file)); return; }
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'window.' + varName + ' = ';
  const i = src.indexOf(tag);
  if (i < 0) { console.log('找不到 ' + varName + ' @' + rel(file)); return; }
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const arr = doc['蛊虫'];
  const have = new Set(arr.map(x => x['名称']));
  const add = build().filter(x => !have.has(x['名称']));
  arr.push(...add);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(30) + ' → ' + arr.length + '（新增 ' + add.length + '）');
}

console.log('=== 一至三转旧图鉴：补多转奴役蛊低转档 ===');
patchJSON(path.join(ROOT, '蛊虫图鉴.json'));
patchJSON(path.join(RT, '蛊虫图鉴.json'));
patchJS(path.join(RT, '图鉴数据.js'), 'GU_DATA');
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));