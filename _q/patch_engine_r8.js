/* r8：魂形态改为「使用一次性魂形蛊→魂魄记录（上限9）→按记录数给加成」
 * 改 engine.js（CRLF 保持）、蛊虫战斗表.json、魂魄.json(经生成器)。 */
const fs = require('fs');
const EF = 'E:/安卓工程/engine.js';
let raw = fs.readFileSync(EF, 'utf8');
const crlf = raw.includes('\r\n');
let e = crlf ? raw.replace(/\r\n/g, '\n') : raw;

function between(src, a, b, repl, label) {
  const i = src.indexOf(a); if (i < 0) throw new Error('anchor A missing: ' + label);
  const j = src.indexOf(b, i); if (j < 0) throw new Error('anchor B missing: ' + label);
  const out = src.slice(0, i) + repl + src.slice(j);
  console.log('patched', label, 'replaced', j - i, 'chars');
  return out;
}
const one = (src, a, repl, label) => {
  const n = src.split(a).length - 1; if (n !== 1) throw new Error('anchor count ' + n + ' for ' + label);
  console.log('patched', label); return src.split(a).join(repl);
};

/* ---------- 1) SOUL_SHAPES + soulFormState ---------- */
const NEW_BLOCK = `  /* 新系统·魂魄形态（2026-12-16 r8 口径）：魂形态蛊是一次性的——使用一只即消耗，记入 player.soulForms（上限 9 条）。
     每记录一只：对应加成 +1.5%；同一种魂形蛊记满 9 只（=全部 9 条都是它）触发「满额额外 +4.5%」，合计 +18%（13.5% + 4.5%）。
     混用不同魂形蛊：各按 1.5%×只数，无额外。加成对「对应流派蛊虫 / 该流派为核心的杀招 / 龙字蛊 / 兽类 / 属」均生效（杀招在 castKillmove 同口径）。 */
  const SOUL_FORM = { 每只: 0.015, 上限: 9, 满额只数: 9, 满额额外: 0.045 };
  const SOUL_SHAPES = {
    '狼魂蛊': { 蛊: '狼魂蛊', 形: '狼人魂', 类: '兽', 标: '狼', 兽类: '狼', 转: 3, 说明: '狼人魂：对狼类野兽伤害、奴役狼类成功率随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著：多只狼魂蛊可将百人魂凝成狼人魂，带狼之气息，狼王视若同类' },
    '虎魂蛊': { 蛊: '虎魂蛊', 形: '虎人魂', 类: '兽', 标: '虎', 兽类: '虎', 转: 3, 说明: '虎人魂：对虎类野兽伤害、奴役虎类成功率随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有虎魂蛊；效果按狼人魂类推（补全）' },
    '龙魂蛊': { 蛊: '龙魂蛊', 形: '龙魂', 类: '词', 标: '龙', 转: 3, 说明: '龙魂：蛊名带「龙」的蛊（龙力蛊/龙鳞蛊/龙行蛊等）伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）；核心蛊带「龙」的杀招同享｜原著：以龙魂蛊炼成龙魂，用龙力蛊、龙鳞蛊、龙行蛊时效果增强' },
    '冰魂蛊': { 蛊: '冰魂蛊', 形: '冰魂', 类: '流派', 标: '冰', 转: 4, 说明: '冰魂：冰道蛊虫、以及以冰道蛊为核心蛊的杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著：将魂魄炼成冰魂，日后用冰道蛊虫得大加成' },
    '月魂蛊': { 蛊: '月魂蛊', 形: '月魂', 类: '流派', 标: '月', 转: 4, 说明: '月魂：月道蛊虫、以及以月道蛊为核心蛊的杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有月魂蛊；与冰魂同理' },
    '梦魂蛊': { 蛊: '梦魂蛊', 形: '梦魂', 类: '流派', 标: '梦', 转: 4, 说明: '梦魂：梦道蛊虫、以及以梦道蛊为核心蛊的杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有梦魂蛊；与冰魂同理' },
    '风魂蛊': { 蛊: '风魂蛊', 形: '风魂', 类: '流派', 标: '风', 转: 4, 说明: '风魂：风道蛊虫、以及以风道蛊为核心蛊的杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著：风魂蛊与冰魂蛊同效' },
    '云魂蛊': { 蛊: '云魂蛊', 形: '云魂', 类: '流派', 标: '云', 转: 4, 说明: '云魂：云道蛊虫、以及以云道蛊为核心蛊的杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著：云魂蛊与冰魂蛊同效' },
    '马魂蛊': { 蛊: '马魂蛊', 形: '马魂', 类: '属', 标: '速度', 转: 4, 说明: '马魂：速度随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有马魂蛊；效果为补全' },
    '英魂蛊': { 蛊: '英魂蛊', 形: '英魂', 类: '属', 标: '伤害', 转: 4, 说明: '英魂：所有蛊与杀招伤害随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有英魂蛊；效果为补全' },
    '气魂蛊': { 蛊: '气魂蛊', 形: '气魂', 类: '属', 标: '真元', 转: 4, 说明: '气魂：真元上限随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有气魂蛊；效果为补全' },
    '体魂蛊': { 蛊: '体魂蛊', 形: '体魂', 类: '属', 标: '气血', 转: 4, 说明: '体魂：气血上限随铭刻数提升（每只 +1.5%，同类满 9 只 +18%）｜原著魂蛊名录有体魂蛊；效果为补全' }
  };
  function _fmtPctS(x) { return (Math.round(Number(x || 0) * 1000) / 10) + '%'; }
  /** 记录原样（只收表内魂形蛊，按上限截断） */
  function soulFormsOf(player) {
    const raw = (player && Array.isArray(player.soulForms)) ? player.soulForms : [];
    const out = [];
    for (const g of raw) { if (SOUL_SHAPES[g] && out.length < SOUL_FORM.上限) out.push(String(g)); }
    return out;
  }
  /** 魂魄上的魂形态铭刻状态：{ 已用, 上限, 每只, 满额只数, 满额额外, 满额总计, 记录:[{蛊,形,类,标,次数,满额,加成,文本}], 频道:{流派,兽,词,属}, 记录原样 } */
  function soulFormState(player) {
    const log = soulFormsOf(player);
    const order = [], cnt = {};
    for (const g of log) { if (!cnt[g]) order.push(g); cnt[g] = (cnt[g] || 0) + 1; }
    const 频道 = { 流派: {}, 兽: {}, 词: {}, 属: {} };
    const 记录 = [];
    for (const g of order) {
      const sh = SOUL_SHAPES[g], n = cnt[g];
      const 满额 = n >= SOUL_FORM.满额只数;
      const 加成 = Math.round((n * SOUL_FORM.每只 + (满额 ? SOUL_FORM.满额额外 : 0)) * 10000) / 10000;
      let 文本 = '';
      if (sh.类 === '流派') { 频道.流派[sh.标] = (频道.流派[sh.标] || 0) + 加成; 文本 = sh.标 + '道蛊虫与' + sh.标 + '道核心杀招伤害 +' + _fmtPctS(加成); }
      else if (sh.类 === '兽') { 频道.兽[sh.兽类] = (频道.兽[sh.兽类] || 0) + 加成; 文本 = '对' + sh.兽类 + '类野兽伤害、奴役' + sh.兽类 + '类成功率 +' + _fmtPctS(加成); }
      else if (sh.类 === '词') { 频道.词[sh.标] = (频道.词[sh.标] || 0) + 加成; 文本 = '名带「' + sh.标 + '」的蛊（含以其为核心的杀招）伤害 +' + _fmtPctS(加成); }
      else if (sh.类 === '属') { 频道.属[sh.标] = (频道.属[sh.标] || 0) + 加成; const nm = ({ 速度: '速度', 伤害: '全蛊与杀招伤害', 真元: '真元上限', 气血: '气血上限' })[sh.标] || sh.标; 文本 = nm + ' +' + _fmtPctS(加成); }
      记录.push({ 蛊: g, 形: sh.形, 类: sh.类, 标: sh.标, 次数: n, 满额, 加成, 文本 });
    }
    return { 已用: log.length, 上限: SOUL_FORM.上限, 每只: SOUL_FORM.每只, 满额只数: SOUL_FORM.满额只数, 满额额外: SOUL_FORM.满额额外,
      满额总计: Math.round((SOUL_FORM.满额只数 * SOUL_FORM.每只 + SOUL_FORM.满额额外) * 10000) / 10000,
      记录, 频道, 记录原样: log };
  }
  /** 词类（龙）对某个蛊名/核心蛊名的伤害倍率 */
  function soulFormWordMul(player, name) {
    const st = (player && player.soulFormState) || soulFormState(player);
    let b = 0; const nm = String(name || '');
    for (const k in st.频道.词) if (nm.indexOf(k) >= 0) b += st.频道.词[k];
    return 1 + b;
  }
  /** 兽类（狼/虎）对名含兽类的目标的伤害倍率 */
  function soulFormBeastMul(player, targetName) {
    const st = (player && player.soulFormState) || soulFormState(player);
    let b = 0; const nm = String(targetName || '');
    for (const k in st.频道.兽) if (nm.indexOf(k) >= 0) b += st.频道.兽[k];
    return 1 + b;
  }
  /** 兽类（狼/虎）对名含兽类的目标的奴役成功率加成（加数） */
  function soulFormBeastBonus(player, targetName) {
    const st = (player && player.soulFormState) || soulFormState(player);
    let b = 0; const nm = String(targetName || '');
    for (const k in st.频道.兽) if (nm.indexOf(k) >= 0) b += st.频道.兽[k];
    return b;
  }
  /** 兼容旧调用：返回「记录中第一只」的形态定义（不再读空窍 equipped） */
  function soulShapeOf(player) {
    const log = soulFormsOf(player);
    return log.length ? SOUL_SHAPES[log[0]] : null;
  }

`;
e = between(e, '  /* 新系统·魂魄形态（原著）：收入空窍即令魂魄呈现对应形态；同一时刻只取空窍顺序中第一只魂形蛊 */', '  /** 奴道门槛：', NEW_BLOCK, 'SOUL_SHAPES block');

/* ---------- 2) recalcUnit ---------- */
const R2 = `    if (player) {   // 新系统·魂形态（r8）：按魂魄铭刻的魂形态记录折算加成（流派→schoolMul；属→dmg/spdPct/zyPct/maxPct）
      const _st = soulFormState(player);
      player.soulFormState = _st;
      for (const _k in _st.频道.流派) school[_k] = (school[_k] || 0) + _st.频道.流派[_k];
      const _su = _st.频道.属;
      if (_su.伤害) dmg += _su.伤害;
      if (_su.速度) spdPct += _su.速度;
      if (_su.真元) zyPct += _su.真元;
      if (_su.气血) maxPct += _su.气血;
    }
`;
{
  const a = '    if (player) {   // 新系统·魂形态：收入空窍的魂形蛊令魂魄呈现对应形态（只取第一只）';
  const b = '    u.speed = Math.max(1, Math.round((spd + b.speed * allPct) * (1 + spdPct)));';
  e = between(e, a, b, R2, 'recalcUnit');
}

/* ---------- 3) applyGuEffects 词类（龙） ---------- */
const R3 = `          { const _wm = soulFormWordMul(player, q.word || n);   // 魂形态·词类（龙魂）：蛊名带「龙」的蛊 / 核心为龙字蛊的杀招加伤
            if (_wm > 1) dmgMul *= _wm; }
`;
{
  const a = '          { const _shL = player && (player.soulShape !== undefined ? player.soulShape : soulShapeOf(player));   // 魂形态·龙魂：名带「龙」的蛊加伤';
  const b = '          for (let i = 0; i < reps; i++)\n            total += hitE(q.value, { pierce, lifesteal, trueHit, school: _sch2, aoe, mul: dmgMul });';
  const i = e.indexOf(a); if (i < 0) throw new Error('anchor applyGuEffects');
  const j = e.indexOf(b, i); if (j < 0) throw new Error('anchor applyGuEffects B');
  e = e.slice(0, i) + R3 + e.slice(j);
  console.log('patched applyGuEffects 词');
}

/* ---------- 4) hitOne 兽类 ---------- */
const R4 = `      // 新系统·魂形态·兽类（狼人魂/虎人魂，r8）：按魂魄铭刻记录，对名中含兽类字的野兽（含兽王）加伤
      { const _bm = soulFormBeastMul(player, tgt.name);
        if (_bm > 1) val = Math.round(val * _bm); }
`;
{
  const a = '      // 新系统·魂形态·兽魂（狼人魂/虎人魂）：对名中含标字的野兽（含兽王）伤害加成';
  const b = '      // 新系统·魂魄：魂道蛊走「魂档差」公式（不吃护甲/减伤）；Δ=攻方魂档−守方魂档';
  e = between(e, a, b, R4, 'hitOne 兽');
}

/* ---------- 5) tryTame 兽类驭兽 ---------- */
const R5 = `    // 新系统·魂形态·兽类（r8）：魂魄铭刻的狼/虎形态 → 奴役同类野兽成功率 +加成（每只 1.5%，满 9 只 +18%）
    { const _bh = soulFormBeastBonus(player, target.name);
      if (_bh > 0) chance = Math.min(0.95, chance + _bh); }
`;
{
  const a = '    // 新系统·魂形态·兽魂（狼人魂/虎人魂）：奴役同类野兽成功率 +驭兽';
  const b = '    const roll = rng();';
  e = between(e, a, b, R5, 'tryTame 兽');
}

/* ---------- 6) exports ---------- */
e = one(e, 'tameSoulCheck, beastTick, SOUL_TIERS, SOUL_SHAPES, soulShapeOf,',
  'tameSoulCheck, beastTick, SOUL_TIERS, SOUL_SHAPES, SOUL_FORM, soulShapeOf, soulFormsOf, soulFormState, soulFormWordMul, soulFormBeastMul, soulFormBeastBonus,', 'exports');

/* 残留检查 */
for (const bad of ['soulShape.加成', '_sh.加成', '_shL', '_shp', '_shT', 'player.soulShape !== undefined']) {
  if (e.indexOf(bad) >= 0) console.log('WARN residue:', bad, '@L' + e.slice(0, e.indexOf(bad)).split('\n').length);
}
fs.writeFileSync(EF, crlf ? e.replace(/\n/g, '\r\n') : e);
console.log('engine.js written; CRLF=' + crlf + ' len=' + e.length);