// 修 D03_2V 后置覆盖：7 条被旧数值吃掉的蛊 + 删除覆盖段（让 GU_BATTLE 成为唯一真值源）
// 用法：node tools\_修补BB_拆D03覆盖.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_拆D03覆盖_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const FIX = {
  星辉叠影蛊: {
    转数: 2, 真元: 165, 冷却: 2,
    效果: '星辉在影子里叠成两层，叠出来的那一下落在身上，还会留个印子。',
    描述: '一团星辉钻进影子里，叠了两层才出来，叠出来的那一下不看躲不躲——落在身上，落下的地方就留个印子。造成 240 点星伤，必定命中（无视闪避），并标记目标：其受到伤害 +8%，持续 3 回合；冷却 2 回合。',
    fx: [
      { type: 'damage', target: 'enemy', value: 240, count: 1, school: '星', raw: '对敌方单体造成 240 点星伤' },
      { type: 'pierce', value: 0, true_hit: true, raw: '必定命中（无视闪避）' },
      { type: 'mark', value: 0.08, 持续: 3, raw: '标记目标：受到伤害 +8%，持续 3 回合' }
    ]
  },
  月芒蛊: {
    转数: 2, 真元: 165, 冷却: 2,
    效果: '月芒细而利，像一根拉直的银线。',
    描述: '月芒细而利，像一根拉直的银线，扫过去无声无息。造成 240 点伤害，随当日月相涨落；冷却 2 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 240, count: 1, school: '月', raw: '对敌方单体造成 240 点伤害（受月相影响）' }],
    月相: true
  },
  青鬃蛊: {
    转数: 2, 真元: 165, 冷却: 2,
    效果: '鬃毛一夜转青，硬得能扎手，人往那一站就像多了层壳。',
    描述: '鬃毛一夜转青，硬得能扎手，人往那一站就像凭空多了层壳——只是这层壳长在身上，脱不下来，也叠不上第二层。获得 10% 伤害减免（本场战斗内一直有效）；冷却 2 回合。',
    fx: [
      { type: 'damage_reduce', value: 0.1, raw: '10% 伤害减免' },
      { type: 'passive', raw: '变化形态（不与其它变身类叠加）' }
    ]
  },
  血月凝蛊: {
    转数: 3, 真元: 700, 冷却: 3,
    效果: '血月的光凝成一线，扎进去就不出来。',
    描述: '血月的光凝成一线，扎进去就不出来，血顺着光往回走。造成 950 点伤害，其中 30% 转化为自身生命，随当日月相涨落；冷却 3 回合。',
    fx: [
      { type: 'damage', target: 'enemy', value: 950, count: 1, school: '月', raw: '对敌方单体造成 950 点伤害（受月相影响）' },
      { type: 'lifesteal', value: 0.3, raw: '伤害的 30% 转化为自身生命' }
    ],
    月相: true
  },
  钢皮蛊: {
    转数: 3, 真元: 0, 冷却: 0,
    效果: '皮不是皮，是一层钢，从披上那刻起就一直在。',
    描述: '皮不是皮，是一层钢。不催不发，也不耗真元，从披上的那一刻起就一直在。伤害减免 +15%（本场战斗常驻）；无真元消耗、无冷却。',
    fx: [
      { type: 'damage_reduce', value: 0.15, raw: '被动：获得 15% 伤害减免，一直持续' },
      { type: 'passive', raw: '常驻被动（同名不叠加，可与主动护盾同时生效）' }
    ]
  },
  萍踪浪迹蛊: {
    转数: 5, 真元: 11200, 冷却: 5,
    效果: '萍浮在水上，随浪走，不留影也不留痕。',
    描述: '萍浮在水上，随浪走，不留影也不留痕，脚底下轻得像踩不到东西。自身速度 +30、闪避 +20%，持续 3 回合；冷却 5 回合。',
    fx: [
      { type: 'buff', stat: '速度', delta: 30, unit: '点', target: 'self', raw: '自身速度 +30' },
      { type: 'buff', stat: '闪避', delta: 20, unit: '%', target: 'self', raw: '自身闪避 +20%' }
    ]
  },
  浪迹江湖蛊: {
    转数: 5, 真元: 11200, 冷却: 5,
    效果: '走了半辈子江湖，脚比脑子先知道路好不好走。',
    描述: '走了半辈子江湖，哪条路滑、哪条路窄，脚比脑子先知道。自身速度 +25、命中 +26%、闪避 +16%，持续 3 回合；冷却 5 回合。',
    fx: [
      { type: 'buff', stat: '速度', delta: 25, unit: '点', target: 'self', raw: '自身速度 +25' },
      { type: 'buff', stat: '命中', delta: 26, unit: '%', target: 'self', raw: '自身命中 +26%' },
      { type: 'buff', stat: '闪避', delta: 16, unit: '%', target: 'self', raw: '自身闪避 +16%' }
    ]
  }
};
const NAMES = Object.keys(FIX);

function patch(g) {
  const nm = g['名称'], p = FIX[nm];
  if (!p) return false;
  if (p.转数) g['转数'] = p.转数;
  g['真元'] = p.真元; g['冷却'] = p.冷却;
  g['effects'] = JSON.parse(JSON.stringify(p.fx));
  g['机制陈述'] = p.描述; g['简介'] = p.效果;
  g['效果'] = p.效果; g['描述'] = p.描述;
  if (p.月相 !== undefined) g['带月相词条'] = p.月相;
  g['机制原文'] = '〔来源〕原著／原创｜〔战斗〕' + p.效果 + '，冷却 ' + p.冷却 + ' 回合，消耗 ' + p.真元 + ' 点真元 ｜ 〔本作改写〕' + p.描述;
  g['数值合理化'] = true;
  return true;
}

// ---- 1. 战斗表 ----
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) if (patch(doc['蛊虫'][nm])) n++;
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 改 ' + n + ' 条');
}

// ---- 2. engine：改 7 条 + 删 D03_2V 覆盖段 ----
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f + ' 无块'); continue; }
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
  for (const nm in obj) if (patch(obj[nm])) n++;
  const n1 = src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e);
  src = n1;
  // 删 D03_2V 覆盖段
  const A = src.indexOf('  /** 2v · D03：');
  const Bp = src.indexOf('  /** 把写明战斗效果的 F05 蛊并入 GU_SKILLS');
  let cut = '未找到 D03 段';
  if (A > 0 && Bp > A) {
    src = src.slice(0, A) +
      '  /* 2026-12-14：原 D03_2V 运行时覆盖段已拆除。\n' +
      '     该段把星辉叠影/月芒/青鬃/血月凝/钢皮/萍踪浪迹/浪迹江湖 7 条的旧真元(60/70/150)与旧伤害(210)\n' +
      '     盖回 GU_BATTLE，导致锚点体系在这 7 条上失效。现已把最新值直接并入 GU_BATTLE 块，此处不再覆盖。 */\n\n' +
      src.slice(Bp);
    cut = '已拆除（' + (Bp - A) + ' 字符）';
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src, 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条 · D03 覆盖段 ' + cut);
}

// ---- 3. 图鉴 ----
function fixCodex(arr) {
  let n = 0;
  for (const x of arr) if (patch(x)) n++;
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 改 ' + n + ' 条');
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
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
    console.log('  runtime\\修订图鉴数据.js'.padEnd(26) + ' 改 ' + n + ' 条');
  }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));