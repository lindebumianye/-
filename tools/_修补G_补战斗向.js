// 图鉴修补 G：把「只登记、未接战斗」但有明确战斗效果的战斗向蛊接进实战
//   ① 写进 蛊虫战斗表.json（服务端 / 图鉴 effects 权威源）
//   ② 同步 engine.js 的 GU_BATTLE 内置块（客户端战斗结算真正读的那份）
//   ③ 同步图鉴条目的机制陈述 / 状态 / 落地
// 用法：node tools\_修补G_补战斗向.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补G_20261214');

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

// ---------- 设计表：只补「原著有明确战斗效果 + 现有 effects 体系能承载」的条目 ----------
// 数值按现有转数档位对齐：1 转伤害 ~50/护盾 ~200/真元 50；2 转 ~210/360/60；3 转 ~950/70
const SPEC = [
  { 名称: '大力蛊', 转数: 2, 流派: '力道', 真元: 60, 冷却: 3, 持续: 1, 词条: ['增幅'],
    机制陈述: '力量提升一倍（力量+100%），持续五十个呼吸（计 1 回合），冷却3回合，消耗60点真元',
    effects: [{ type: 'buff', stat: '力量', delta: 100, unit: '%', target: 'self', raw: '力量+100%' }] },

  { 名称: '蛮力天牛蛊', 转数: 1, 流派: '力道', 真元: 50, 冷却: 2, 持续: 2, 词条: ['增幅'],
    机制陈述: '力量+20%，持续2回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '力量+20%' }] },

  { 名称: '龙丸蛐蛐蛊', 转数: 1, 流派: '力道', 真元: 50, 冷却: 2, 持续: 2, 词条: ['闪避'],
    机制陈述: '闪避+15%，持续2回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '闪避+15%' }] },

  { 名称: '黄骆天牛蛊', 转数: 1, 流派: '力道', 真元: 50, 冷却: 2, 持续: 3, 词条: ['增幅'],
    机制陈述: '赐予耐力：速度+6、闪避+6%，持续3回合（原著为「一刻钟」且无后遗症），冷却2回合，消耗50点真元',
    effects: [
      { type: 'buff', stat: '速度', delta: 6, unit: '点', target: 'self', raw: '速度+6' },
      { type: 'buff', stat: '闪避', delta: 6, unit: '%', target: 'self', raw: '闪避+6%' }] },

  { 名称: '白豕蛊', 转数: 1, 流派: '力道', 真元: 50, 冷却: 2, 持续: 3, 词条: ['增幅'],
    机制陈述: '改造身躯增长气力：力量+25%，持续3回合（原著为永久增力、每日限一刻钟，游戏内折成限时增幅），冷却2回合，消耗50点真元',
    effects: [{ type: 'buff', stat: '力量', delta: 25, unit: '%', target: 'self', raw: '力量+25%' }] },

  { 名称: '水光蛊', 转数: 1, 流派: '水道', 真元: 50, 冷却: 2, 持续: 2, 词条: ['增幅'],
    机制陈述: '水道伤害+10%，持续2回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'buff', stat: '水道伤害', delta: 10, unit: '%', target: 'self', raw: '水道伤害+10%' }] },

  { 名称: '一气金光虫', 转数: 1, 流派: '光道', 真元: 50, 冷却: 2, 持续: 2, 词条: ['护盾'],
    机制陈述: '为自身附加200点护盾，持续2回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'shield', target: 'self', value: 200, 减伤: 0, raw: '为自身附加200点护盾' }] },

  { 名称: '金光虫', 转数: 1, 流派: '光道', 真元: 50, 冷却: 1, 持续: null, 词条: ['伤害'],
    机制陈述: '对敌方单体造成60点光伤，冷却1回合，消耗50点真元',
    effects: [{ type: 'damage', target: 'enemy', value: 60, count: 1, school: '光道', raw: '对敌方单体造成60点光伤' }] },

  { 名称: '铜皮蛊', 转数: 1, 流派: '金道', 真元: 50, 冷却: 2, 持续: 3, 词条: ['减伤'],
    机制陈述: '浑身铜皮硬化，获得8%伤害减免，持续3回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'damage_reduce', value: 0.08, raw: '获得8%伤害减免' }] },

  { 名称: '肥甲虫', 转数: 1, 流派: '金道', 真元: 50, 冷却: 2, 持续: 3, 词条: ['减伤'],
    机制陈述: '甲壳肥厚，获得10%伤害减免，持续3回合，冷却2回合，消耗50点真元',
    effects: [{ type: 'damage_reduce', value: 0.1, raw: '获得10%伤害减免' }] },

  { 名称: '兽皮蛊', 转数: 1, 流派: '变化道', 真元: 50, 冷却: 2, 持续: 3, 词条: ['护盾', '减伤'],
    机制陈述: '兽皮覆体，获得120点护盾与8%伤害减免，持续3回合，冷却2回合，消耗50点真元',
    effects: [
      { type: 'shield', target: 'self', value: 120, 减伤: 0.08, raw: '获得120点护盾与8%伤害减免' }] },

  { 名称: '火衣蛊', 转数: 1, 流派: '火道', 真元: 50, 冷却: 2, 持续: 2, 词条: ['护盾', '反弹'],
    机制陈述: '火衣覆身，获得120点护盾并反弹受到伤害的15%，持续2回合，冷却2回合，消耗50点真元',
    effects: [
      { type: 'shield', target: 'self', value: 120, 减伤: 0, raw: '获得120点护盾' },
      { type: 'reflect', value: 0.15, raw: '反弹受到伤害的15%' }] },

  { 名称: '灵涎蛊', 转数: 1, 流派: '水道', 真元: 50, 冷却: 2, 持续: null, 词条: ['治疗'],
    机制陈述: '灵涎滋养，恢复自身最大生命12%，冷却2回合，消耗50点真元',
    effects: [{ type: 'heal_pct', value: 0.12, raw: '恢复自身最大生命12%' }] },

  { 名称: '一星半点蛊', 转数: 1, 流派: '星道', 真元: 50, 冷却: 1, 持续: null, 词条: ['伤害'],
    机制陈述: '对敌方单体造成55点星伤，冷却1回合，消耗50点真元',
    effects: [{ type: 'damage', target: 'enemy', value: 55, count: 1, school: '星道', raw: '对敌方单体造成55点星伤' }] },

  { 名称: '焦雷豆母蛊', 转数: 3, 流派: '雷道', 真元: 70, 冷却: 3, 持续: 2, 词条: ['伤害', '灼烧'],
    机制陈述: '对敌方全体造成800点雷伤并附加1层灼烧，冷却3回合，消耗70点真元',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 800, count: 1, school: '雷道', raw: '对敌方全体造成800点雷伤' },
      { type: 'status', name: '灼烧', layers: 1, raw: '附加1层灼烧' }] },

  { 名称: '月霓裳', 转数: 2, 流派: '月道', 真元: 60, 冷却: 2, 持续: 2, 词条: ['闪避', '护盾'],
    机制陈述: '月华作裳，闪避+12%并获得150点护盾，持续2回合，冷却2回合，消耗60点真元',
    effects: [
      { type: 'buff', stat: '闪避', delta: 12, unit: '%', target: 'self', raw: '闪避+12%' },
      { type: 'shield', target: 'self', value: 150, 减伤: 0, raw: '获得150点护盾' }] },

  { 名称: '爱别离', 转数: 2, 流派: '智道', 真元: 60, 冷却: 3, 持续: 2, 词条: ['控制'],
    机制陈述: '情志攻心，使敌方单体沉默 1 层（持续2回合），冷却3回合，消耗60点真元',
    effects: [{ type: 'status', name: '沉默', layers: 1, raw: '使敌方沉默' }] },

  { 名称: '驭犬蛊', 转数: 1, 流派: '奴道', 真元: 45, 冷却: 3, 持续: null, 词条: ['奴役'],
    机制陈述: '对敌方野兽尝试奴役（成功率加成 +5%）：目标血量越低成功率越高，满血必定失败；成功后该兽转为己方助战、数值保持原值，一只蛊只绑一只，野兽死亡或放生后可重新奴役。冷却3回合，消耗45点真元',
    effects: [{ type: 'tame', bonus: 0.05, allowBoss: false,
      raw: '奴役一只野兽（成功率加成 +5%）' }] }
];

// ---------- ① 蛊虫战斗表 ----------
function patchBattleJSON(file) {
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  let add = 0, upd = 0;
  for (const s of SPEC) {
    const entry = {
      legacy: false, 名称: s.名称, 转数: s.转数, 收录册: s.转数 <= 3 ? '一~三转' : '四~五转',
      流派: s.流派, 真元: s.真元, 冷却: s.冷却, 持续: s.持续, 消耗自身: false,
      词条: s.词条, 带月相词条: s.流派 === '月道',
      冒险层: [], 未解析片段: [], 机制陈述: s.机制陈述, effects: s.effects
    };
    if (g[s.名称]) { upd++; } else { add++; }
    g[s.名称] = entry;
  }
  if (doc['数量'] != null) doc['数量'] = Object.keys(g).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(28) + ' 新增 ' + add + ' / 覆盖 ' + upd + ' → 共 ' + Object.keys(g).length);
}

// ---------- ② engine.js 内置 GU_BATTLE.gu ----------
function patchBattleBlock(file) {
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
  for (const s of SPEC) {
    gu[s.名称] = {
      legacy: false, 名称: s.名称, 转数: s.转数, 收录册: s.转数 <= 3 ? '一~三转' : '四~五转',
      流派: s.流派, 真元: s.真元, 冷却: s.冷却, 持续: s.持续, 消耗自身: false,
      词条: s.词条, 带月相词条: s.流派 === '月道',
      冒险层: [], 未解析片段: [], 机制陈述: s.机制陈述, effects: s.effects
    };
  }
  const newBlock = block.slice(0, gs) + JSON.stringify(gu) + block.slice(ge + 1);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + newBlock + src.slice(e), 'utf8');
  console.log('  ' + rel(file).padEnd(28) + ' GU_BATTLE.gu ' + before + ' → ' + Object.keys(gu).length);
}

// ---------- ③ 图鉴 ----------
function fixCodex(arr) {
  const idx = {};
  arr.forEach((x, i) => { idx[x['名称']] = i; });
  let n = 0;
  for (const s of SPEC) {
    const x = arr[idx[s.名称]];
    if (!x) { console.log('      图鉴缺 ' + s.名称); continue; }
    x['描述'] = s.机制陈述;
    x['机制陈述'] = s.机制陈述;
    x['机制分句'] = [s.机制陈述];
    x['机制来源'] = '蛊虫战斗表 · 本轮补实现（原著效果 + 现有 effects 体系）';
    x['类别'] = '战斗向';
    x['状态'] = '可用·战斗';
    x['校订状态'] = '可用·战斗';
    x['落地'] = '战斗表 / engine 同源';
    x['简介'] = s.机制陈述.slice(0, 40);
    x['词条'] = (s.词条 || []).join('／');
    x['修订状态'] = { 状态: '可用·战斗', 类别: '战斗向', 落地: '战斗表 / engine 同源' };
    x['effects'] = s.effects;
    n++;
  }
  return n;
}
function patchCodexJSON(file) {
  const doc = readJSON(file);
  const n = fixCodex(doc['蛊虫']);
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(28) + ' 同步 ' + n + ' 条');
}
function patchCodexJS(file, varName) {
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
  const n = fixCodex(doc['蛊虫']);
  if (doc['数量'] != null) doc['数量'] = doc['蛊虫'].length;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(28) + ' 同步 ' + n + ' 条');
}

// ---------- ④ 收录表 ----------
function patchIndexJSON(file) {
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  let n = 0;
  for (const s of SPEC) {
    const base = g[s.名称] || {};
    g[s.名称] = Object.assign({}, base, {
      '蛊名': s.名称, '名称': s.名称, '类别': '战斗向', '转数原文': ['一', '二', '三', '四', '五'][s.转数 - 1] + '转',
      '流派': s.流派, '词条': (s.词条 || []).join('／'), '简介': s.机制陈述.slice(0, 40),
      '机制原文': '〔来源〕原著｜〔战斗〕' + s.机制陈述,
      '战斗效果': s.机制陈述, '来源': '原著', '备注': '本轮补实现：战斗表 / engine 同源',
      '状态': '可用·战斗', '落地': '战斗表 / engine 同源', '流派原文': s.流派
    });
    n++;
  }
  if (doc['数量'] != null) doc['数量'] = Object.keys(g).length;
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(28) + ' 同步 ' + n + ' 条 → 共 ' + Object.keys(g).length);
}

console.log('=== ① 蛊虫战斗表 ===');
patchBattleJSON(path.join(ROOT, '蛊虫战斗表.json'));
patchBattleJSON(path.join(RT, '蛊虫战斗表.json'));
console.log('=== ② engine.js 内置块 ===');
patchBattleBlock(path.join(ROOT, 'engine.js'));
patchBattleBlock(path.join(RT, 'engine.js'));
console.log('=== ③ 修订图鉴数据 ===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'));
patchCodexJSON(path.join(RT, '修订图鉴数据.json'));
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
console.log('=== ④ 修订蛊虫收录表 ===');
patchIndexJSON(path.join(ROOT, '修订蛊虫收录表.json'));
patchIndexJSON(path.join(RT, '修订蛊虫收录表.json'));
console.log('\n共 ' + SPEC.length + ' 条：' + SPEC.map(s => s.名称).join('、'));
console.log(WRITE ? '已写入。' : '【试运行】加 --write 才落盘');