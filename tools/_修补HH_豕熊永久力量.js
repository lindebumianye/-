// 白豕 / 黑豕 / 熊力 / 棕熊本力 —— 按原著改为「永久力量」
// 口径：豕系装备后每 2 游戏日 +1（上限 10＝一猪之力），白豕与黑豕可叠加、同名不叠；
//       熊力蛊每 3 游戏日 +1（上限 30＝一熊之力）；棕熊本力蛊吞服即永久 +30 并耗尽。
// 用法：node tools\_修补HH_豕熊永久力量.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_豕熊永久力量_20261214';
fs.mkdirSync(BAK, { recursive: true });
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}
function braceSpan(s, open) {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { i++; while (i < s.length && !(s[i] === '"' && s[i - 1] !== '\\')) i++; continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return [open, i]; }
  }
  return null;
}

// ================= 文案 =================
const TXT = {
  '白豕蛊': {
    效果: '装备后每 2 个游戏日力量 +1，最高 +10（一猪之力）',
    描述: '白豕的蛮肉最是敦实。把它养在空窍里，力气不靠一场架的爆发，而是一日一日往骨里长——每 2 个游戏日力量永久 +1，长到 +10 为止，也就是一猪之力。白豕与黑豕各算各的，可以一起养；两只白豕却只按一只算。不占战斗回合，也不耗真元。',
    机制陈述: '装备后每 2 游戏日力量永久 +1，上限 +10（一猪之力）；与黑豕蛊可叠加，同名不叠；不占战斗回合，不耗真元'
  },
  '黑豕蛊': {
    效果: '装备后每 2 个游戏日力量 +1，最高 +10（一猪之力）',
    描述: '黑豕比白豕更能熬。它长力不快，却长得稳，日子久了那份蛮劲就沉在筋骨里——每 2 个游戏日力量永久 +1，长到 +10 为止，也就是一猪之力。黑豕与白豕各算各的，可以一起养；两只黑豕却只按一只算。不占战斗回合，也不耗真元。',
    机制陈述: '装备后每 2 游戏日力量永久 +1，上限 +10（一猪之力）；与白豕蛊可叠加，同名不叠；不占战斗回合，不耗真元'
  },
  '熊力蛊': {
    效果: '装备后每 3 个游戏日力量 +1，最高 +30（一熊之力）',
    描述: '熊力不像猪力那样来得快，是熬出来的。养在空窍里，每 3 个游戏日力量永久 +1，慢，可长到 +30 才止——一猪之力只到十，一熊之力是三十。它比豕蛊慢，也比豕蛊长得高。不占战斗回合，也不耗真元。',
    机制陈述: '装备后每 3 游戏日力量永久 +1，上限 +30（一熊之力）；比豕系慢、上限更高；不占战斗回合，不耗真元'
  },
  '棕熊本力蛊': {
    效果: '吞服后力量永久 +30，蛊壳随即耗尽',
    描述: '棕熊一掌拍碎石头，那份本力就封在这层薄壳里。吞下去，蛮劲立刻化进筋骨，壳也跟着碎了——力量永久 +30，这只蛊就没了。它不占战斗回合，不长养，是一锤子的买卖。',
    机制陈述: '使用后消耗自身：力量永久 +30（不占战斗回合，不耗真元）；同一只蛊只能用一次，多只可叠加'
  }
};
const EQ_PATCH = {
  '白豕蛊': { 数值: { 力量: 1, 每游戏天: 1, 间隔: 2, 上限: 10 }, raw: '装备后每 2 游戏日力量 +1，累计上限 +10（一猪之力）' },
  '黑豕蛊': { 数值: { 力量: 1, 每游戏天: 1, 间隔: 2, 上限: 10 }, raw: '装备后每 2 游戏日力量 +1，累计上限 +10（一猪之力）' },
  '熊力蛊': { 数值: { 力量: 1, 每游戏天: 1, 间隔: 3, 上限: 30 }, raw: '装备后每 3 游戏日力量 +1，累计上限 +30（一熊之力）' }
};
const EQ_NEW = {
  '熊力蛊': { 状态: 'landed', 通道: 'equip_passive', enabled: true,
    启用钩子: 'equipPassiveOf(names, worldDays, equipSince)', 挂起原因: '',
    effects: [{ type: 'flavor', raw: '装备后每 3 游戏日力量 +1，累计上限 +30（一熊之力）' }],
    数值: { 力量: 1, 每游戏天: 1, 间隔: 3, 上限: 30 }, 真元: 0, 冷却: 0, 已生效通道: ['equipPassiveOf.grow'] },
  '棕熊本力蛊': { 状态: 'landed', 通道: 'use_once', enabled: true,
    启用钩子: 'server.gu_use → powerBonus', 挂起原因: '',
    effects: [{ type: 'flavor', raw: '吞服后力量永久 +30，蛊壳随即耗尽' }],
    数值: { 永久力量: 30 }, 真元: 0, 冷却: 0, 已生效通道: ['server.gu_use'] }
};
const DEL_BATTLE = ['白豕蛊', '熊力蛊', '棕熊本力蛊'];

const A_SEEN = `    for (const n of (names || [])) {
      /* 阶段2v：F05 按实际效果落地`;
const B_SEEN = `    const _seenGrow = new Set();   /* 同名只算一只：两只一样的蛊不叠加 */
    for (const n of (names || [])) {
      if (_seenGrow.has(n)) continue;
      _seenGrow.add(n);
      /* 阶段2v：F05 按实际效果落地`;
const A_GROW = `        const cap = Number(_e2v.数值.上限) || 0;
        const since = Number((equipSince || {})[n]);`;
const B_GROW = `        const cap = Number(_e2v.数值.上限) || 0;
        const every = Math.max(1, Math.floor(Number(_e2v.数值.间隔) || 1));   /* 每 N 游戏日 +per */
        const since = Number((equipSince || {})[n]);`;
const A_CALC = `        const grow = Math.min(cap, Math.floor(days) * per);`;
const B_CALC = `        const grow = Math.min(cap, Math.floor(days / every) * per);`;
const A_LOG = `          out.add += grow;\r\n          out.growAdd += grow;`;
const B_LOG = `          out.add += grow;\r\n          out.growAdd += grow;\r\n          out.logs.push('【' + n + '】养成：装备 ' + days + ' 日 ÷ 每 ' + every + ' 日 = 力量 +' + grow + '（上限 ' + cap + '）');`;

// ================= 1) engine =================
for (const f of ['engine.js', 'runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const rep = {};
  const tryRep = (k, a, b) => { if (src.includes(a)) { src = src.split(a).join(b); rep[k] = 1; } else rep[k] = 0; };
  tryRep('seen', A_SEEN, B_SEEN);
  tryRep('每一日', A_GROW, B_GROW);
  tryRep('整除', A_CALC, B_CALC);
  let logHit = 0;
  if (src.includes(A_LOG)) { src = src.split(A_LOG).join(B_LOG); logHit = 1; }
  else if (src.includes(`          out.add += grow;\n          out.growAdd += grow;`)) {
    src = src.split(`          out.add += grow;\n          out.growAdd += grow;`)
      .join(`          out.add += grow;\n          out.growAdd += grow;\n          out.logs.push('【' + n + '】养成：装备 ' + days + ' 日 ÷ 每 ' + every + ' 日 = 力量 +' + grow + '（上限 ' + cap + '）');`);
    logHit = 1;
  }
  rep.log = logHit;
  // GU_EQUIP
  const EQ_KEY = 'GU_EQUIP = ';
  const ke = src.indexOf(EQ_KEY);
  const gse = src.indexOf('{', ke + EQ_KEY.length);
  const spe = braceSpan(src, gse);
  const EQ = JSON.parse(src.slice(gse, spe[1] + 1));
  const eqc = [];
  for (const nm in EQ_PATCH) {
    if (!EQ[nm]) continue;
    EQ[nm].数值 = EQ_PATCH[nm].数值;
    EQ[nm].通道 = 'equip_passive'; EQ[nm].状态 = 'landed';
    EQ[nm].effects = [{ type: 'flavor', raw: EQ_PATCH[nm].raw }];
    EQ[nm].真元 = 0; EQ[nm].冷却 = 0;
    eqc.push(nm);
  }
  for (const nm in EQ_NEW) { const isNew = !EQ[nm]; EQ[nm] = EQ_NEW[nm]; eqc.push(nm + (isNew ? '新' : '覆')); }
  src = src.slice(0, gse) + JSON.stringify(EQ) + src.slice(spe[1] + 1);
  // GU_BATTLE
  const B0 = '/* === GU_BATTLE_BEGIN ===', E0 = '/* === GU_BATTLE_END === */';
  const b0 = src.indexOf(B0), e0 = src.indexOf(E0);
  const block = src.slice(b0, e0);
  const gs0 = block.indexOf('{', block.indexOf('gu: {'));
  const sp0 = braceSpan(block, gs0);
  const BAT = JSON.parse(block.slice(gs0, sp0[1] + 1));
  const del = [];
  for (const nm of DEL_BATTLE) if (BAT[nm]) { delete BAT[nm]; del.push(nm); }
  src = src.slice(0, b0) + block.slice(0, gs0) + JSON.stringify(BAT) + block.slice(sp0[1] + 1) + src.slice(e0);
  console.log(f.padEnd(40) + ' seen=' + rep.seen + ' 间隔=' + rep['每一日'] + ' 整除=' + rep['整除'] + ' 日志=' + rep.log +
    ' | EQ:' + eqc.join(',') + ' | 删:' + (del.join(',') || '—') + ' | 余 ' + Object.keys(BAT).length);
  backup(file); if (WRITE) fs.writeFileSync(file, src, 'utf8');
}

// ================= 2) server =================
const A_POW = `  p.power = s.power + Math.round(_pas.growAdd || 0);`;
const B_POW = `  /* 棕熊本力：永久力量（powerBonus）单独累加，不随转数重算被覆盖 */
  p.power = s.power + Math.round(_pas.growAdd || 0) + (Number(p.powerBonus) || 0);`;
const A_USE = `      if (!need(client, done, '【' + gn + '】没有可结算的效果')) break;`;
const B_USE = `      // ③ 永久力量型（棕熊本力蛊）：一次性吞服，力量永久 +N，不占战斗回合
      if (Number(gv.永久力量) > 0) {
        const add = Number(gv.永久力量) || 0;
        p.powerBonus = (Number(p.powerBonus) || 0) + add;
        done = true;
        recalcStats(p);
        log(p, '使用【' + gn + '】→ 力量永久 +' + add + '（累计 +' + p.powerBonus + '，现 ' + p.power + '）');
        client.send({ type: 'toast', ms: 4200,
          msg: '【' + gn + '】生效：力量永久 +' + add + '（累计 +' + p.powerBonus + '，现 ' + p.power + '）' });
      }
      if (!need(client, done, '【' + gn + '】没有可结算的效果')) break;`;
for (const f of ['server/index.js', 'runtime/server/index.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const a = s.includes(A_POW), b = s.includes(A_USE);
  if (a) s = s.replace(A_POW, B_POW);
  if (b) s = s.replace(A_USE, B_USE);
  console.log(f.padEnd(40) + ' powerBonus=' + a + ' gu_use=' + b);
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}

// ================= 3) 战斗表删 3 条 =================
for (const f of ['蛊虫战斗表.json', 'runtime/蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const g = doc['蛊虫'] || doc;
  const del = [];
  for (const nm of DEL_BATTLE) if (g[nm]) { delete g[nm]; del.push(nm); }
  console.log(f.padEnd(40) + ' 删 ' + (del.join(',') || '—') + ' | 余 ' + Object.keys(g).length);
  backup(file); if (WRITE) saveJSON(file, doc);
}

// ================= 4) 图鉴 4 条 =================
function patchCodex(x) {
  const t = TXT[x['名称']]; if (!t) return false;
  x['效果'] = t.效果; x['描述'] = t.描述; x['机制陈述'] = t.机制陈述;
  x['effects'] = [];
  x['真元'] = 0; x['冷却'] = 0;
  x['校订状态'] = (x['名称'] === '棕熊本力蛊') ? '可用·消耗' : '可用·养成';
  return true;
}
for (const f of ['修订图鉴数据.json', 'runtime/修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  let n = 0;
  for (const x of doc['蛊虫']) if (patchCodex(x)) n++;
  console.log(f.padEnd(40) + ' 图鉴改 ' + n);
  backup(file); if (WRITE) saveJSON(file, doc);
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
    const gs = src.indexOf('{', i);
    const sp = braceSpan(src, gs);
    const doc = JSON.parse(src.slice(gs, sp[1] + 1));
    let n = 0;
    for (const x of doc['蛊虫']) if (patchCodex(x)) n++;
    console.log('runtime/修订图鉴数据.js'.padEnd(40) + ' 图鉴改 ' + n);
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(sp[1] + 1), 'utf8');
  }
}
// ================= 5) 加强表 =================
{
  const file = path.join(ROOT, '蛊虫加强表.json');
  const doc = readJSON(file);
  const arr = doc['蛊虫'] || doc['条目'] || [];
  const hit = (Array.isArray(arr) ? arr : Object.values(arr)).filter(x => TXT[x['名称'] || x['蛊名']]);
  console.log('加强表命中: ' + (hit.map(x => x['名称'] || x['蛊名']).join('、') || '无'));
}
console.log(WRITE ? '\n✅ 已写入。' : '\n【试运行】加 --write 写入。');