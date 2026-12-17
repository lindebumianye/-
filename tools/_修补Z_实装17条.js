// 第 6 批：把 17 条「图鉴有、战斗表没有」的蛊实装，并重写描述
// 这批原本效果字段为空、描述是模板句 —— 属于「许诺了没实现的东西」
// 用法：node tools\_修补Z_实装17条.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴补实装17_20261214');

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
const money = z => ({ 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200 }[z]);

// { 名: [转数, 流派, 冷却, 效果句, 描述, effects] }
const P = {
  三步芳草蛊: { z: 1, p: '木道', cd: 1,
    效果: '三步之内踩过的草，草汁里都带着毒。',
    描述: '三步之内踩过的草，草汁里都带着毒，走一路烂一路。造成 124 点伤害，附加 1 层中毒；冷却 1 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' },
         { type: 'status', name: '中毒', layers: 1, target: 'enemy', raw: '附加 1 层中毒' }] },
  血瑰蛊: { z: 1, p: '血道', cd: 1,
    效果: '一朵血色玫瑰在掌心绽开，花瓣软，血是吸的。',
    描述: '一朵血色玫瑰在掌心绽开，花瓣割上去是软的，割开的口子里血却往回走。造成 124 点伤害，其中 30% 转化为自身生命；冷却 1 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' },
         { type: 'lifesteal', value: 0.3, raw: '伤害的 30% 转化为自身生命' }] },
  镇魔铁索蛊: { z: 1, p: '金道', cd: 1,
    效果: '一条铁索从袖里甩出，往脚踝上一缠。',
    描述: '一条铁索从袖里甩出去，先绊脚再缠腿，缠住了连魔也挣不开。造成 124 点伤害，目标速度 -10，持续 2 回合；冷却 1 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' },
         { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' }] },
  松针蛊: { z: 3, p: '木道', cd: 3,
    效果: '一蓬松针带着树脂扎出去，扎进肉里不透气。',
    描述: '一蓬松针带着树脂扎出去，扎进肉里不透气，伤口又闷又痒。对敌方全体各造成 950 点伤害，当前目标附加 1 层中毒；冷却 3 回合。',
    fx: [{ type: 'damage', target: 'enemy_all', value: 950, raw: '敌方全体各受 950 点伤害' },
         { type: 'status', name: '中毒', layers: 1, target: 'enemy', raw: '当前目标附加 1 层中毒' }] },
  豪夺蛊: { z: 3, p: '偷道', cd: 3,
    效果: '一手伸进去，连东西带力气一起拿。',
    描述: '一手伸进去，连东西带力气一起拿，拿完对方就虚了。造成 950 点伤害，目标攻击 -10%，持续 3 回合；冷却 3 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
         { type: 'buff', stat: '攻击', delta: -10, unit: '%', target: 'enemy', raw: '目标攻击 -10%' }] },
  定星蛊: { z: 5, p: '宇道', cd: 5,
    效果: '一颗星钉在原地，钉住方位，也钉住这一下的准头。',
    描述: '一颗星钉在原地，钉住的是方位，也是自己这一下的准头——星不动，手就不抖。造成 9,500 点伤害，自身命中 +20%，持续 3 回合；冷却 5 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
         { type: 'buff', stat: '命中', delta: 20, unit: '%', target: 'self', raw: '自身命中 +20%' }] },
  马到成功蛊: { z: 4, p: '运道', cd: 4,
    效果: '一拍马臀就走，走到哪成到哪。',
    描述: '一拍马臀就走，走到哪成到哪，运气站在这一边，出手就不偏。造成 2,850 点伤害，自身命中 +15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '命中', delta: 15, unit: '%', target: 'self', raw: '自身命中 +15%' }] },
  乐山乐水蛊: { z: 4, p: '智道', cd: 4,
    效果: '心里有山水，脚下就有退路。',
    描述: '智者乐水，仁者乐山。心里装着山水，脚下自然留得出退路。造成 2,850 点伤害，自身闪避 +15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '自身闪避 +15%' }] },
  合魂蛊: { z: 4, p: '魂道', cd: 4,
    效果: '两魂合一，撕下来的魂往自己身上补。',
    描述: '两魂合一，撕下来的那一片不散，顺着伤口往自己身上补。造成 2,850 点伤害，其中 20% 转化为自身生命；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'lifesteal', value: 0.2, raw: '伤害的 20% 转化为自身生命' }] },
  呕心婴泣蛊: { z: 4, p: '智道', cd: 4,
    效果: '一声婴儿啼哭从肚里传出来，听的人心乱。',
    描述: '一声婴儿啼哭从肚里传出来，不是耳朵听见的，是心里听见的，听的人手先乱了。造成 2,850 点伤害，目标命中 -15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '命中', delta: -15, unit: '%', target: 'enemy', raw: '目标命中 -15%' }] },
  将魂蛊: { z: 4, p: '魂道', cd: 4,
    效果: '将魂附在身上，胆气先长了三分。',
    描述: '将魂附在身上，胆气先长三分，手上的力道也跟着沉了。造成 2,850 点伤害，自身力量 +20%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }] },
  怨魂蛊: { z: 4, p: '魂道', cd: 4,
    效果: '一个怨魂贴上去，怨气钻进骨头缝。',
    描述: '一个怨魂贴上去就不下来，怨气钻进骨头缝里，越挣越紧。造成 2,850 点伤害，目标攻击 -15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '攻击', delta: -15, unit: '%', target: 'enemy', raw: '目标攻击 -15%' }] },
  蒙尘蛊: { z: 4, p: '土道', cd: 4,
    效果: '一层黄土扬起来，蒙住的是眼，也是心。',
    描述: '一层黄土扬起来，蒙住的不只是眼，还有心——看不清的人，刀也砍不准。造成 2,850 点伤害，目标命中 -15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '命中', delta: -15, unit: '%', target: 'enemy', raw: '目标命中 -15%' }] },
  虎吼蛊: { z: 4, p: '音道', cd: 4,
    效果: '一声虎吼，山林都震，腿先软了。',
    描述: '一声虎吼，山林都震，人还没挨着，腿先软了半截。造成 2,850 点伤害，目标速度 -10，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' }] },
  诗魂蛊: { z: 4, p: '魂道', cd: 4,
    效果: '诗有魂，念出来字字打在点上。',
    描述: '诗有魂。念出来不是给人听的，是往人身上打的，一字一下，字字落在点上。造成 2,850 点伤害，自身命中 +15%，持续 3 回合；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'buff', stat: '命中', delta: 15, unit: '%', target: 'self', raw: '自身命中 +15%' }] },
  紫烟蝉: { z: 5, p: '火道', cd: 5,
    效果: '一只紫烟蝉振翅，烟里带火，落在身上就烧。',
    描述: '一只紫烟蝉振翅，飞过的不是烟，是紫色的火。落在身上不熄，越拍越旺。造成 9,500 点伤害，附加 2 层灼烧；冷却 5 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
         { type: 'status', name: '灼烧', layers: 2, target: 'enemy', raw: '附加 2 层灼烧' }] },
  通天蛊: { z: 5, p: '宇道', cd: 5,
    效果: '一条路直通天上，脚下的距离被压短了。',
    描述: '一条路直通天上，脚下的距离被压短，抬手就到，退也退得开。造成 9,500 点伤害，自身速度 +10，持续 3 回合；冷却 5 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
         { type: 'buff', stat: '速度', delta: 10, unit: '点', target: 'self', raw: '自身速度 +10' }] }
};
const NAMES = Object.keys(P);
const 收录册 = z => (z <= 3 ? '一~三转' : '四~五转');
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** 从 effects 生成数值摘要（供「简介」与「机制原文」用） */
function 摘要(p) {
  const out = [];
  for (const f of p.fx) {
    if (f.type === 'damage') out.push((f.target === 'enemy_all' ? '对敌方全体造成 ' : '对敌方单体造成 ') + fmt(f.value) + ' 点伤害');
    else if (f.type === 'status') out.push((f.target === 'self' ? '自身获得 ' : '附加 ') + f.layers + ' 层' + f.name);
    else if (f.type === 'buff') out.push((f.target === 'self' ? '自身' : '目标') + f.stat + ' ' + (f.delta > 0 ? '+' : '') + f.delta + (f.unit || ''));
    else if (f.type === 'shield') out.push('获得 ' + fmt(f.value) + ' 点护盾');
    else if (f.type === 'lifesteal') out.push('伤害的 ' + Math.round(f.value * 100) + '% 转化为自身生命');
    else if (f.type === 'pierce') out.push('无视目标 ' + Math.round(f.value * 100) + '% 减伤');
    else if (f.type === 'consume') out.push('使用后消耗自身');
  }
  return out.join('，') + '，冷却 ' + p.cd + ' 回合，消耗 ' + fmt(money(p.z)) + ' 点真元';
}

// ---------- 1. 图鉴：改描述 + 补 effects ----------
function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0; const miss = [];
  for (const nm of NAMES) {
    const x = idx[nm]; if (!x) { miss.push(nm); continue; }
    const p = P[nm];
    x['效果'] = p.效果; x['描述'] = p.描述; x['机制陈述'] = p.描述; x['简介'] = p.效果;
    x['effects'] = JSON.parse(JSON.stringify(p.fx));
    x['真元'] = money(p.z); x['冷却'] = p.cd;
    x['落地'] = '已实装'; x['修订状态'] = '已校订';
    n++;
  }
  if (miss.length) console.log('    ! 图鉴缺 ' + miss.join('、'));
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 图鉴同步 ' + n + ' 条');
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
      console.log('  runtime\\修订图鉴数据.js'.padEnd(26) + ' 图鉴同步 ' + n + ' 条');
    }
  }
}

// ---------- 2. 战斗表 / engine：新增条目 ----------
function makeEntry(nm) {
  const p = P[nm], z = p.z, cd = p.cd;
  return {
    '名称': nm, '转数': z, '收录册': 收录册(z), '流派': p.p,
    '机制陈述': p.描述, '简介': 摘要(p),
    '机制原文': '〔来源〕原著｜〔战斗〕' + 摘要(p) + ' ｜ 〔本作改写〕' + p.效果,
    '分类词条': '', '来源': '修订版CSV·图鉴补实装', '修订版本': '2t',
    '数值合理化': true,
    '真元': money(z), '冷却': cd, '持续': null, '消耗自身': false,
    '词条': [], '带月相词条': false,
    'effects': JSON.parse(JSON.stringify(p.fx)),
    '未解析片段': [], '转数原文': ['一', '二', '三', '四', '五'][z - 1] + '转'
  };
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  let add = 0, upd = 0;
  for (const nm of NAMES) {
    if (doc['蛊虫'][nm]) { doc['蛊虫'][nm] = makeEntry(nm); upd++; }
    else { doc['蛊虫'][nm] = makeEntry(nm); add++; }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 战斗表 +' + add + ' / 改 ' + upd + ' → 共 ' + Object.keys(doc['蛊虫']).length);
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
  let add = 0;
  for (const nm of NAMES) { obj[nm] = makeEntry(nm); add++; }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' engine ' + add + ' 条 → 共 ' + Object.keys(obj).length);
}

// ---------- 3. 收录表 ----------
for (const f of ['修订蛊虫收录表.json', 'runtime\\修订蛊虫收录表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const box = doc['蛊虫'] || doc;
  let n = 0;
  for (const nm of NAMES) { if (box[nm]) { box[nm]['转数'] = P[nm].z; if (box[nm]['收录册'] !== undefined) box[nm]['收录册'] = 收录册(P[nm].z); n++; } }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 收录表校 ' + n + ' 条');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));