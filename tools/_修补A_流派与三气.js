// 图鉴修补 A：拆三气仙蛊 → 天气/地气/人气仙蛊；爱生离 → 爱别离；补 24 条流派空位
// 用法：node tools\_修补A_流派与三气.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补A_20261214');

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

// ---------- 判定表 ----------
// 一）新增三只（八转气道），来源：最终干净版 txt 八转
const NEW3 = [
  { 名称: '天气仙蛊', 转数: 8, 流派: '气道', 外观: '苍绿色，好似蜻蜓，有八片浅蓝色的薄翼。' },
  { 名称: '地气仙蛊', 转数: 8, 流派: '气道', 外观: '土褐色，宛如蝴蝶，散发着氤氲之气。' },
  { 名称: '人气仙蛊', 转数: 8, 流派: '气道', 外观: '拇指大小，形如蜜蜂，散发着氤氲之气。' }
];
const DROP = ['三气仙蛊'];

// 二）改名
const RENAME = { 爱生离: '爱别离' };

// 三）流派补全（名称 → [流派, 依据, 置信度]）
const SCHOOL = {
  书虫: ['智道', '原著：吞食纸张类信息媒介、永久储存所记信息（记忆属智道）', '高'],
  藤讯蛊: ['信道', '名含「讯」，传讯类；原文缺失，按名推', '低'],
  饭袋草蛊: ['食道', '原著：草袋中生长米饭，供食用', '高'],
  黄骆天牛蛊: ['力道', '天牛系列，与蛮力天牛蛊同族；赐耐力、降体力消耗', '中'],
  酒囊花蛊: ['食道', '原著：花心分泌花蜜酒，供饮用', '高'],
  火衣蛊: ['火道', '名含「火衣」；原文缺失，按名推', '低'],
  金光虫: ['光道', '与一气金光虫同族（光道）', '中'],
  灵涎蛊: ['水道', '「涎」为灵液，效果为持续回复；原文缺失，按名推', '低'],
  熊力蛊: ['力道', '百科：熊力蛊是熊家的标志蛊虫（熊家力道）', '高'],
  一星半点蛊: ['星道', '名含「星」；原文缺失，按名推', '低'],
  肥甲虫: ['金道', '甲壳护体；原文缺失，按名推', '低'],
  大力蛊: ['力道', '增加一倍力量，持续五十个呼吸', '高'],
  月霓裳: ['月道', '名含「月」；与古月一族月系同源', '中'],
  爱别离: ['智道', '情志归智道（情道已并入智道）', '中'],
  纸鹤蛊: ['信道', '原文自载：信道，用于传递信息', '高'],
  驭犬蛊: ['奴道', '原文自载：奴道，奴役野兽类敌人', '高'],
  幡然蛊: ['炼道', '原文自载：炼道，可降蛊一转并返还材料', '高'],
  水光蛊: ['水道', '原文自载：水道，水道伤害+10%', '高'],
  一气金光虫: ['光道', '原文自载：光道，获得200点护盾', '高'],
  蛮力天牛蛊: ['力道', '原文自载：力道，力量提升20%', '高'],
  龙丸蛐蛐蛊: ['力道', '原文自载：力道（效果为提升闪避率，与力道不符，待核）', '中'],
  铜皮蛊: ['金道', '原文自载：金道，获得5%伤害减免', '高'],
  兽皮蛊: ['变化道', '原文自载：变化道，长出兽皮获得减伤', '高']
};
// 别名映射：旧名 → 新名后仍要能命中
const ALIAS = { 爱生离: '爱别离' };

function newEntry(n) {
  return {
    名称: n.名称, 转数: n.转数, 转数原文: '八转', 流派: n.流派,
    描述: '八转气道仙蛊，主司' + n.名称.replace('仙蛊', '') + '的凝炼与操控；原著未给出具体战斗数值，待补。',
    机制陈述: '八转气道仙蛊，主司' + n.名称.replace('仙蛊', '') + '的凝炼与操控；原著未给出具体战斗数值，待补。',
    修订机制陈述: '气道仙蛊 · 原文未载具体数值',
    机制分句: [], 形态考据: [n.外观], 机制来源: '最终干净版 txt 八转（外观）＋气道体系推证',
    冒险层: [], 出现次数: 1, 校订状态: '待考订',
    来源: '蛊真人_最终干净版_蛊名转数流派外观（八转）', 收录册: '仙蛊',
    简介: '八转气道仙蛊，主司' + n.名称.replace('仙蛊', '') + '的凝炼与操控',
    机制原文: '〔来源〕最终干净版 txt｜〔外观〕' + n.外观,
    词条: ['气道'], 类别: '仙蛊', 状态: '待考订', 落地: '未落地', 裁定: '',
    战斗段登记: '', 修订状态: '待补数值', 流派原文: '气道（八转）',
    外观描述: n.外观, 形态类别: '昆虫形', 活性标记: '仙蛊', 来源等级: '原著外观·效果待考'
  };
}

// ---------- 通用处理 ----------
function patchArray(file, arrKey, mutate) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const list = doc[arrKey];
  if (!Array.isArray(list)) return;
  const before = list.length;
  const out = mutate(list);
  doc[arrKey] = out;
  if (doc['数量'] != null) doc['数量'] = out.length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(38) + ' ' + before + ' → ' + out.length);
}
function patchDict(file, arrKey, mutate) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const o = doc[arrKey];
  if (!o || typeof o !== 'object' || Array.isArray(o)) return;
  const before = Object.keys(o).length;
  const out = mutate(o);
  doc[arrKey] = out;
  if (doc['数量'] != null) doc['数量'] = Object.keys(out).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(38) + ' ' + before + ' → ' + Object.keys(out).length);
}

function mutateArray(list) {
  return list
    .filter(x => x && !DROP.includes(x['名称']))
    .map(x => {
      if (!x) return x;
      const nm = ALIAS[x['名称']] || x['名称'];
      if (SCHOOL[nm]) x['流派'] = SCHOOL[nm][0];
      if (ALIAS[x['名称']]) {
        x['名称'] = nm;
        if (x['蛊名']) x['蛊名'] = nm;
      }
      return x;
    })
    .concat(NEW3.map(newEntry));
}
function mutateDict(o) {
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (DROP.includes(k) || (v && DROP.includes(v['名称']))) continue;
    const nm = ALIAS[k] || k;
    if (v && typeof v === 'object') {
      if (v['名称'] === k) v['名称'] = nm;
      if (v['蛊名'] === k) v['蛊名'] = nm;
      if (SCHOOL[nm]) v['流派'] = SCHOOL[nm][0];
    }
    out[nm] = v;
  }
  for (const n of NEW3) {
    out[n.名称] = {
      名称: n.名称, 转数: n.转数, 收录册: '仙蛊', 流派: n.流派,
      机制陈述: '八转气道仙蛊，主司' + n.名称.replace('仙蛊', '') + '的凝炼与操控；原著未给出具体战斗数值，待补。',
      简介: '八转气道仙蛊', 机制原文: '〔来源〕最终干净版 txt｜〔外观〕' + n.外观,
      来源: '最终干净版 txt（八转）', 分类词条: '增幅', 词条: [], 带月相词条: false
    };
  }
  return out;
}

console.log('=== ① 修订图鉴数据.json（根 / runtime）===');
for (const f of [path.join(ROOT, '修订图鉴数据.json'), path.join(RT, '修订图鉴数据.json')])
  patchArray(f, '蛊虫', mutateArray);

console.log('\n=== ② 蛊虫图鉴.json ===');
for (const f of [path.join(ROOT, '蛊虫图鉴.json'), path.join(RT, '蛊虫图鉴.json')])
  patchArray(f, '蛊虫', mutateArray);

console.log('\n=== ③ 修订蛊虫收录表.json ===');
for (const f of [path.join(ROOT, '修订蛊虫收录表.json'), path.join(RT, '修订蛊虫收录表.json')])
  patchDict(f, '蛊虫', mutateDict);

console.log('\n=== ④ 蛊虫战斗表.json ===');
for (const f of [path.join(ROOT, '蛊虫战斗表.json'), path.join(RT, '蛊虫战斗表.json')])
  patchDict(f, '蛊虫', mutateDict);

console.log('\n=== ⑤ 蛊虫加强表 / 四至五转 / 非战斗向（数组）===');
for (const f of [path.join(ROOT, '蛊虫加强表.json'), path.join(RT, '蛊虫加强表.json'),
                 path.join(ROOT, '四至五转蛊虫表.json'), path.join(RT, '四至五转蛊虫表.json')])
  patchArray(f, '蛊虫', mutateArray);

console.log('\n=== ⑥ 单机 js（修订图鉴数据.js / 图鉴数据.js）===');
function patchJs(file, varName) {
  if (!fs.existsSync(file)) return;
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
  doc['蛊虫'] = mutateArray(doc['蛊虫']);
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(38) + ' ' + before + ' → ' + doc['蛊虫'].length);
}
for (const f of [path.join(ROOT, '修订图鉴数据.js'), path.join(RT, '修订图鉴数据.js')]) patchJs(f, 'GU_REV_CODEX');
for (const f of [path.join(ROOT, '图鉴数据.js'), path.join(RT, '图鉴数据.js')]) patchJs(f, 'GU_DATA');

console.log('\n=== ⑦ engine.js 内置块 ===');
function patchBattleBlock(file) {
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
  const before = Object.keys(gu).length;
  const out = mutateDict(gu);
  const newBlock = block.slice(0, gs) + JSON.stringify(out) + block.slice(ge + 1);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + newBlock + src.slice(e), 'utf8');
  console.log('  ' + rel(file).padEnd(38) + ' GU_BATTLE.gu ' + before + ' → ' + Object.keys(out).length);
}
function patchConst(file, constName, mutate) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'const ' + constName + ' = {';
  const i = src.indexOf(tag);
  if (i < 0) return;
  const gs = i + tag.length - 1;
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(src.slice(gs, ge + 1));
  const before = Object.keys(obj).length;
  for (const k of [...DROP, ...Object.keys(RENAME)]) delete obj[k];
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(obj) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(38) + ' ' + constName + ' ' + before + ' → ' + Object.keys(obj).length);
}
for (const f of [path.join(ROOT, 'engine.js'), path.join(RT, 'engine.js')]) {
  patchBattleBlock(f);
  patchConst(f, 'GU_EQUIP', null);
}

console.log('\n' + (WRITE ? '已写入' : '试运行（加 --write 才落盘）'));