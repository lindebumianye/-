// 图鉴修补 I：收尾 6 条「有名字没效果」
//   熊力蛊   —— 描述写明「+30 力量 5 回合」，但 effects 只有 flavor 兜底 → 补真实结算
//   黑豕蛊   —— 引擎 GU_EQUIP 里是 landed（每游戏天+2 力量，上限 10），只是图鉴没写 → 回填
//   青丝蛊   —— 引擎战斗表实为「速度-15 + 命中+10%」，图鉴只写了一半 → 回填
//   三气仙蛊 —— 八转气道仙蛊，只有元数据没有数值 → 按八转档位补（对标宝光蛊 255000/真元500/CD8）
// 用法：node tools\_修补I_收尾6条.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补I_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : ''), 'utf8');
}
const rel = f => path.relative(ROOT, f);
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// ---- 1. 熊力蛊：真实战斗效果 ----
const XIONGLI = {
  转数: 1, 流派: '力道', 真元: 30, 冷却: 5, 持续: 5, 消耗自身: false,
  词条: [], 带月相词条: false,
  effects: [{ type: 'buff', stat: '力量', delta: 30, unit: '点', target: 'self', raw: '力量 +30，持续 5 回合' }]
};
const XIONGLI_TEXT = '战斗中使自身力量 +30 点，持续 5 回合，消耗 30 点真元，冷却 5 回合。';

// ---- 2. 三气仙蛊：八转气道 ----
const SANQI = {
  天气仙蛊: {
    effects: [
      { type: 'damage', target: 'enemy_all', value: 200000, count: 1, school: '气', raw: '对敌方全体造成 200,000 点气道伤害' },
      { type: 'buff', stat: '速度', delta: 40, unit: '点', target: 'self', raw: '自身速度 +40' }
    ],
    文本: '八转气道仙蛊，主司天气。引天风为刃，对敌方全体造成 200,000 点气道伤害，并使自身速度 +40。'
  },
  地气仙蛊: {
    effects: [
      { type: 'shield', target: 'self', value: 250000, 减伤: 0.20, raw: '为自身附加 250,000 点护盾与 20% 伤害减免' }
    ],
    文本: '八转气道仙蛊，主司地气。聚地脉厚土为壁，为自身附加 250,000 点护盾与 20% 伤害减免。'
  },
  人气仙蛊: {
    effects: [
      { type: 'buff', stat: '全属性', delta: 40, unit: '%', target: 'self', raw: '全属性 +40%' },
      { type: 'heal', target: 'ally_all', value: 120000, raw: '为友方全体恢复 120,000 点生命' }
    ],
    文本: '八转气道仙蛊，主司人气。纳众生念力入体，友方全体恢复 120,000 点生命，自身全属性 +40%。'
  }
};

// ---- 3. 图鉴效果文本 ----
function fixCodex(arr) {
  const idx = {}; arr.forEach((x, i) => { idx[x['名称']] = i; });
  let n = 0;
  const put = (nm, obj) => {
    const x = arr[idx[nm]]; if (!x) { console.log('    ! 图鉴缺 ' + nm); return; }
    Object.assign(x, obj); n++;
  };
  put('熊力蛊', {
    状态: '可用·战斗', 校订状态: '可用·战斗', 类别: '战斗向',
    效果: XIONGLI_TEXT,
    落地: '战斗表 / engine 同源',
    修订状态: { 状态: '可用·战斗', 类别: '战斗向', 落地: '战斗表 / engine 同源' }
  });
  put('黑豕蛊', {
    状态: '可用·被动', 校订状态: '可用·被动', 类别: '空窍被动',
    效果: '收入空窍后持续长养：每游戏天 +2 点力量，累计上限 +10 点。',
    落地: 'GU_EQUIP.equip_passive → equipPassiveOf.grow（按装备天数结算）',
    修订状态: { 状态: '可用·被动', 类别: '空窍被动', 落地: 'GU_EQUIP.equip_passive' }
  });
  put('青丝蛊', {
    状态: '可用·战斗', 校订状态: '可用·战斗', 类别: '战斗向',
    效果: '战斗中使目标速度降低 15 点，持续 2 回合，同时自身命中 +10%，消耗 50 点真元，冷却 4 回合。',
    落地: '战斗表 / engine 同源',
    修订状态: { 状态: '可用·战斗', 类别: '战斗向', 落地: '战斗表 / engine 同源' }
  });
  for (const nm in SANQI) {
    put(nm, {
      状态: '可用·战斗', 校订状态: '可用·战斗', 类别: '战斗向',
      效果: SANQI[nm].文本,
      真元: 500, 冷却: 8, 持续: 3,
      落地: '战斗表 / engine 同源',
      修订状态: { 状态: '可用·战斗', 类别: '战斗向', 落地: '战斗表 / engine 同源' }
    });
  }
  return n;
}
function patchCodexJSON(file) {
  const doc = readJSON(file);
  const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(24) + ' 同步 ' + n + ' 条');
}
function patchCodexJS(file, varName) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const i = src.indexOf('window.' + varName + ' = '); if (i < 0) return;
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const n = fixCodex(doc['蛊虫']);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(24) + ' 同步 ' + n + ' 条');
}

// ---- 4. 战斗表 ----
function patchBattleTable(file) {
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  if (!g['熊力蛊']) { console.log('    ! 战斗表缺熊力蛊'); }
  else Object.assign(g['熊力蛊'], XIONGLI);
  for (const nm in SANQI) {
    g[nm] = Object.assign(g[nm] || { 名称: nm, 转数: 8, 收录册: '仙蛊', 流派: '气道' }, {
      转数: 8, 流派: '气道', 真元: 500, 冷却: 8, 持续: 3, 消耗自身: false,
      词条: [], 带月相词条: false, effects: SANQI[nm].effects
    });
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(24) + ' 熊力蛊 + 三气仙蛊 ×3');
}

// ---- 5. engine.js 的 GU_BATTLE 内置块 ----
function patchBattleBlock(file) {
  if (!fs.existsSync(file)) return;
  let src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===';
  const E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('    ! 找不到 GU_BATTLE 块'); return; }
  const block = src.slice(b, e);
  const gk = block.indexOf('gu: {');
  if (gk < 0) { console.log('    ! 块里找不到 gu:{'); return; }
  const gs = block.indexOf('{', gk);
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(block.slice(gs, ge + 1));
  const before = Object.keys(obj).length;
  if (obj['熊力蛊']) Object.assign(obj['熊力蛊'], XIONGLI);
  for (const nm in SANQI) {
    obj[nm] = Object.assign(obj[nm] || { 名称: nm, 转数: 8, 收录册: '仙蛊', 流派: '气道' }, {
      转数: 8, 流派: '气道', 真元: 500, 冷却: 8, 持续: 3, 消耗自身: false,
      词条: [], 带月相词条: false, effects: SANQI[nm].effects
    });
  }
  backup(file);
  if (WRITE) {
    src = src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e);
    fs.writeFileSync(file, src, 'utf8');
  }
  console.log('  ' + rel(file).padEnd(24) + ' GU_BATTLE.gu ' + before + ' → ' + Object.keys(obj).length);
}

// ---- 6. 收录表状态 ----
function patchReg(file) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const g = doc['蛊虫'] || doc;
  let n = 0;
  const setSt = (nm, st) => {
    if (!g[nm]) return;
    if (typeof g[nm] === 'object') { g[nm]['状态'] = st; n++; }
  };
  setSt('熊力蛊', '可用·战斗');
  setSt('青丝蛊', '可用·战斗');
  setSt('黑豕蛊', '可用·被动');
  for (const nm in SANQI) setSt(nm, '可用·战斗');
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(24) + ' 同步 ' + n + ' 条');
}

console.log('=== ① 修订图鉴数据 ===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'));
patchCodexJSON(path.join(RT, '修订图鉴数据.json'));
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
console.log('=== ② 战斗表 ===');
patchBattleTable(path.join(ROOT, '蛊虫战斗表.json'));
patchBattleTable(path.join(RT, '蛊虫战斗表.json'));
console.log('=== ③ engine.js ===');
patchBattleBlock(path.join(ROOT, 'engine.js'));
patchBattleBlock(path.join(RT, 'engine.js'));
patchBattleBlock(path.join(ROOT, 'app', 'src', 'main', 'assets', 'engine.js'));
patchBattleBlock(path.join(RT, 'android', 'app', 'src', 'main', 'assets', 'engine.js'));
console.log('=== ④ 收录表 ===');
patchReg(path.join(ROOT, '修订蛊虫收录表.json'));
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));