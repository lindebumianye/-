// 0616e：本命蛊服务端补丁（把 LF 规范化后打补丁，再还原原 EOL）
// 用法：node tools/_补本命蛊_server0616.js <目标文件> [--crlf|--lf]
const fs = require('fs');
const file = process.argv[2];
const eolArg = process.argv[3] || '';
let raw = fs.readFileSync(file, 'utf8');
const hadCRLF = /\r\n/.test(raw);
let s = raw.replace(/\r\n/g, '\n');
const origLen = s.length;
const log = [];

function repOnce(name, from, to) {
  const c = s.split(from).length - 1;
  if (c !== 1) throw new Error('[' + name + '] 锚点出现 ' + c + ' 次（应为 1）：' + JSON.stringify(from.slice(0, 80)));
  s = s.replace(from, () => to);
  log.push(name);
}
function repBlock(name, startMark, endMark, to) {
  const i = s.indexOf(startMark);
  if (i < 0 || s.indexOf(startMark, i + 1) >= 0) throw new Error('[' + name + '] 区间起点缺失/不唯一');
  const j = s.indexOf(endMark, i + startMark.length);
  if (j < 0) throw new Error('[' + name + '] 区间终点缺失');
  s = s.slice(0, i) + to + s.slice(j + endMark.length);
  log.push(name);
}
function replaceBetween(name, startMark, endMark, newText) {
  const i = s.indexOf(startMark);
  if (i < 0) throw new Error('[' + name + '] 找不到起点');
  if (s.indexOf(startMark, i + 1) >= 0) throw new Error('[' + name + '] 起点不唯一');
  const j = s.indexOf(endMark, i + startMark.length);
  if (j < 0) throw new Error('[' + name + '] 找不到终点');
  s = s.slice(0, i) + newText + s.slice(j);
  log.push(name);
}

/* ---------- 1. craftPool：不再把本命蛊标 可作材料:false ---------- */
repOnce('craftPool',
`  if (p.benming && out[p.benming])
    out[p.benming] = Object.assign({}, out[p.benming], { 可作材料: false });
  return out;
}`,
`  // v0.5.59：本命蛊可以作合炼主/副材料（不再标 可作材料:false）；投入本命蛊成功率 +10%，失败完好归还
  return out;
}`);

/* ---------- 2. craftCheckItems：允许 {名称,数量:1,本命:true} 条目；同名副本+本命合计校验 ---------- */
replaceBetween('craftCheckItems', 'function craftCheckItems(p, items) {', 'function craftDeduct(p, used) {',
`function craftCheckItems(p, items) {
  const pool = craftPool(p), used = [], seen = {}; let total = 0;
  const need = {};   // v0.5.59：同名条目合计校验（普通副本 + 本命蛊 各算各的份数）
  for (const it of (Array.isArray(items) ? items : [])) {
    const n = String((it && (it.名称 || it.name)) || '').slice(0, 40);
    const isBm = !!(it && it.本命);
    let q = Math.max(1, Math.min(8, parseInt((it && (it.数量 || it.qty)) || 1, 10) || 1));
    if (isBm) q = 1;   // 本命蛊全场只有一只，固定 1 份
    const key = isBm ? (n + '\\u0001本命') : n;
    if (!n || seen[key]) return { ok: false, reason: '投料重复或名称为空' };
    seen[key] = 1; total += q;
    if (total > 10) return { ok: false, reason: '玉盘一次最多投 10 份' };
    const m = pool[n];
    if (!m) return { ok: false, reason: '【' + n + '】未登记 6 维向量，不能投入' };
    if (m['可作材料'] === false) return { ok: false, reason: '【' + n + '】禁投（不可使用向）' };
    if (isBm && p.benming !== n) return { ok: false, reason: '【' + n + '】不是本命蛊，不能按本命蛊投料' };
    if (m.__kind === '蛊' && n !== '废蛊' && E.GU_SKILLS[n] &&
        !(p.refinedGu || []).includes(n) && !(p.customGu || {})[n])
      return { ok: false, reason: '【' + n + '】尚未炼化，不能参与合炼' };
    need[n] = (need[n] || 0) + q;
    used.push(isBm ? { 名称: n, 数量: 1, 本命: true } : { 名称: n, 数量: q });
  }
  if (!used.length) return { ok: false, reason: '玉盘是空的' };
  // v1.4：投料份数下限（按份数算，同一种投多份也计份）
  if (total < CRAFT_MIN_QTY)
    return { ok: false, reason: '玉盘至少要投 ' + CRAFT_MIN_QTY + ' 份材料（当前 ' + total + ' 份）' };
  for (const n of Object.keys(need)) {
    const own = Number((p.inventory || {})[n] || 0) +
      (p.bag || []).filter(x => x === n).length +
      (p.equipped || []).filter(x => x === n).length +
      Number((p.guStock || {})[n] || 0);
    if (own < need[n]) return { ok: false, reason: '【' + n + '】持有 ' + own + '，不足 ' + need[n] };
  }
  return { ok: true, used };
}
`);

/* ---------- 3. settleCraftJobs：本命蛊失败完好归还 / 成功已被炼入产物 ---------- */
replaceBetween('settleCraftJobs', 'function settleCraftJobs(p) {', 'const teamInvites = new Map();',
`/** v0.5.59：本命蛊合炼未成 → 整只完好归还（不损失、不损伤，也不参与 50% 返还） */
function returnBenmingGu(p, j) {
  if (!j || !j.本命投入 || !j.本命名称) return false;
  const nm = j.本命名称;
  const cap = E.qiaoSlots(p.zhuan, p.xiao);
  p.bag = p.bag || [];
  if (p.bag.length < cap) p.bag.push(nm);
  else { p.guStock = p.guStock || {}; p.guStock[nm] = (p.guStock[nm] || 0) + 1; }
  if (!p.benming) p.benming = nm;
  log(p, '本命蛊【' + nm + '】完好归还，不损失不损伤' + (p.benming === nm ? '（仍为本命蛊）' : ''));
  return true;
}
function settleCraftJobs(p) {
  if (!p.craftJobs || !p.craftJobs.length) return;
  const left = [];
  for (const j of p.craftJobs) {
    if (WORLD.days < (j.untilDays || 0)) { left.push(j); continue; }
    const r = j.result || {}, V = r.材料池 || { S: 0 };
    const ok = ['完美匹配', '变异产出', '隐藏原型', '成功'].includes(r.结果) && !!r.产物;
    if (ok) {
      const name = craftUniqueName(p, String(r.产物));
      registerCraftGu(p, name, r, j.recipe);
      /* v0.5.33 书虫：记下这次成功合炼的投入与产物，供书虫抄录（只记最近一次） */
      p.lastCraft = {
        名称: j.名称 || name, 产物: name, 原产物: r.产物, 模式: j.mode || 'refine',
        投入: (j.items || []).map(x => ({ 名称: String(x.名称 || x.name || ''), 数量: Number(x.数量 || 1) || 1 })),
        结果: r.结果 || '', 匹配度: r.匹配度 != null ? r.匹配度 : null,
        日: Math.max(1, (j.untilDays || 0) - (j.fromDays || 0)), 记于第: WORLD.days
      };
      log(p, '玉盘炼制成功【' + name + '】· ' + r.结果 + ' · 已收入蛊虫袋（可装空窍 / 战斗 / 回炉）' +
        (j.本命投入 && j.本命名称 ? '；本命蛊【' + j.本命名称 + '】已炼入产物，本命蛊位空出（可再炼化一只蛊成为本命蛊）' : ''));
    } else if (r.结果 === '炸蛊') {
      const dmg = Math.max(1, Math.round(p.hpMax * 0.15));
      p.hp = Math.max(1, p.hp - dmg);
      returnBenmingGu(p, j);
      log(p, '炸蛊！反噬 ' + dmg + ' 气血 · 材料全损');
    } else if (r.结果 === '废蛊' || Number(V.S || 0) >= 3) {
      p.inventory = p.inventory || {};
      p.inventory['废蛊'] = Number(p.inventory['废蛊'] || 0) + 1;
      returnBenmingGu(p, j);
      log(p, '炼蛊失败 → 得到【废蛊】×1（低质材料，可再投入玉盘）· 材料全损');
    } else {
      const pool = craftPool(p);
      returnBenmingGu(p, j);
      for (const it of (j.items || [])) {
        if (it.本命) continue;   // v0.5.59：本命蛊已整只完好归还，不再参与 50% 返还
        const back = Math.max(1, Math.ceil(Number(it.数量 || 1) / 2));
        const m = pool[it.名称] || {};
        if (m.__kind === '蛊' && it.名称 !== '废蛊') {
          for (let k = 0; k < back; k++) (p.bag = p.bag || []).push(it.名称);
        } else {
          p.inventory = p.inventory || {};
          p.inventory[it.名称] = Number(p.inventory[it.名称] || 0) + back;
        }
      }
      log(p, '炼蛊失败 · 按自创蛊想法 §7.1 返还 50% 投入（无产物）');
    }
    p.lastCraftResult = Object.assign({ id: j.id }, r);
  }
  p.craftJobs = left;
}

`);

/* ---------- 4. gu_craft：记下本命蛊投料 ---------- */
repOnce('gu_craft-check',
`      const used = chk.used, pool = craftPool(p);
      let res = null, days = 1, costZy = 80, costStone = 20, jobName = '自创蛊';`,
`      const used = chk.used, pool = craftPool(p);
      const _bmItem = used.find(x => x.本命) || null;   // v0.5.59：本命蛊投料
      const _bmUsed = _bmItem ? _bmItem.名称 : null;
      let res = null, days = 1, costZy = 80, costStone = 20, jobName = '自创蛊';`);
repOnce('gu_craft-deduct',
`      p.zhenyuan -= costZy; p.stones -= costStone;
      craftDeduct(p, used);
      p.craftJobs = p.craftJobs || [];
      const jid = 'C' + crypto.randomBytes(6).toString('hex');
      p.craftJobs.push({ id: jid, 名称: jobName, mode, items: used,
        recipe: rec ? { 输出蛊虫: rec.输出蛊虫, 输出转数: rec.输出转数 } : null,
        result: res, fromDays: WORLD.days, untilDays: WORLD.days + days });
      log(p, '玉盘投入 ' + used.length + ' 种 · ' + jobName + ' · 需 ' + days +
        ' 游戏天（结果已由服务端裁定，到期入库）');`,
`      p.zhenyuan -= costZy; p.stones -= costStone;
      craftDeduct(p, used);
      if (_bmUsed && p.benming === _bmUsed) p.benming = null;   // 本命蛊已入炉：成功炼入产物，失败由 settleCraftJobs 完好归还并复名
      p.craftJobs = p.craftJobs || [];
      const jid = 'C' + crypto.randomBytes(6).toString('hex');
      p.craftJobs.push({ id: jid, 名称: jobName, mode, items: used,
        recipe: rec ? { 输出蛊虫: rec.输出蛊虫, 输出转数: rec.输出转数 } : null,
        本命投入: !!_bmUsed, 本命名称: _bmUsed,
        result: res, fromDays: WORLD.days, untilDays: WORLD.days + days });
      log(p, '玉盘投入 ' + used.length + ' 种 · ' + jobName + ' · 需 ' + days +
        ' 游戏天（结果已由服务端裁定，到期入库）' +
        (_bmUsed ? ' · 含本命蛊【' + _bmUsed + '】：成功率 +10%，失败时本命蛊完好归还' : ''));`);

/* ---------- 5. settleRefineJobs：本命蛊失败完好归还、其余走 30/60/10 ---------- */
repOnce('settleRefineJobs-success',
`    if (rng() < (j.率 || 0)) {
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 → 合炼变异率；变异产物额外属性加成 */`,
`    if (rng() < (j.率 || 0)) {
      if (j.本命投入 && j.本命名称) {
        if (p.benming === j.本命名称) p.benming = null;
        log(p, '本命蛊【' + j.本命名称 + '】已炼入【' + j.输出 + '】，本命蛊位空出（可再炼化一只蛊成为本命蛊）');
      }
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 → 合炼变异率；变异产物额外属性加成 */`);
repBlock('settleRefineJobs-fail', '    // 阶段3a：本命蛊合炼失败绝不死亡', "      log(p, '合炼失败【' + j.名称 + '】· 30% 参与蛊死亡，不返还；材料不返还');\n    }",
`    /* v0.5.59：本命蛊合炼失败绝不损失 —— 整只完好归还（不损伤、不死亡）并恢复本命蛊身份；
       其余参与蛊沿用 2u 的 30% 死亡 / 60% 损伤 / 10% 完好；材料一律不返还。
       新系统·魂魄是成长属性：合炼失败不扣魂魄（2026-12-16 口径） */
    const outcome = E.refineFailure(rng);
    const inputs = (j.投入蛊 || []).slice();
    const bm = (j.本命投入 && j.本命名称) ? j.本命名称 : null;
    const giveBack = n => {
      p.bag = p.bag || [];
      if (p.bag.length < cap) p.bag.push(n);
      else { p.guStock = p.guStock || {}; p.guStock[n] = (p.guStock[n] || 0) + 1; }
    };
    if (bm) {
      const bi = inputs.indexOf(bm);
      if (bi >= 0) inputs.splice(bi, 1);          // 其中 1 只是本命蛊 → 单独完好归还
      giveBack(bm);
      if (!p.benming) p.benming = bm;
      log(p, '合炼失败【' + j.名称 + '】· 本命蛊【' + bm + '】完好无损归还（不损失、不损伤）' + (p.benming === bm ? '，仍为本命蛊' : ''));
    }
    if (outcome === 'intact') {
      inputs.forEach(giveBack);
      log(p, '合炼失败【' + j.名称 + '】· 10% 蛊完好无损，参与蛊已返还；材料不返还');
    } else if (outcome === 'damaged') {
      p.damagedGu = p.damagedGu || {};
      const until = WORLD.days + E.U2.FAIL.damageDays;
      inputs.forEach(n => {
        if (bm && n === bm) { giveBack(n); return; }   // 同名普通副本不连带标记损伤（damagedGu 按名字记，会误伤已归还的本命蛊）
        giveBack(n); p.damagedGu[n] = until;
        (p.equipped = p.equipped || []).length && (p.equipped = p.equipped.filter(x => x !== n));
      });
      log(p, '合炼失败【' + j.名称 + '】· 60% 参与蛊损伤（' + E.U2.FAIL.damageDays +
        ' 游戏天内效果不生效 / 不可使用 / 不可继续合炼）；材料不返还');
    } else {
      log(p, '合炼失败【' + j.名称 + '】· 30% 参与蛊死亡，不返还；材料不返还');
    }`);

/* ---------- 6. refine_start：本命蛊参与 → 成功率 +10%，并记录 本命投入 ---------- */
repOnce('refine_start',
`      // 扣蛊（从空窍袋里按数量移除）/ 扣材料 / 扣元石与真元
      const r = chk.recipe;
      for (const x of (r.输入 || [])) {
        let left = x.q;
        p.bag = (p.bag || []).filter(n => {
          if (n === x.n && left > 0) { left--; return false; }
          return true;
        });
      }
      for (const m of (r.材料 || [])) p.inventory[m] = Math.max(0, (p.inventory[m] || 0) - 1);
      p.stones -= chk.costStone;
      p.zhenyuan = Math.max(0, p.zhenyuan - chk.costZy);
      p.refineJobs = p.refineJobs || [];
      const inputs = [];
      for (const x of (r.输入 || [])) for (let i = 0; i < (x.q || 1); i++) inputs.push(x.n);
      p.refineJobs.push({ id, 名称: r.配方名, 输出: r.输出, 率: chk.rate,
        变异率: adv.mutateBonus || 0, 变异品质: adv.mutateQuality || 0,
        失败: r.失败, 投入蛊: inputs, untilDays: WORLD.days + (chk.days || 1) });
      ch1Of(p).craftTry = true;
      log(p, '开始合炼【' + r.配方名 + '】· 成功率 ' + Math.round(chk.rate * 100) +
        '%（含炼蛊加成）· 需 ' + (chk.days || 1) + ' 游戏天');`,
`      // 扣蛊（从空窍袋里按数量移除）/ 扣材料 / 扣元石与真元
      const r = chk.recipe;
      /* v0.5.59：本命蛊投料 —— 普通副本先抵；普通不够、必须动用本命蛊时记为本命投入：
         成功率 +10 个百分点；成功则炼入产物（本命蛊位空出），失败本命蛊完好归还（不损不伤） */
      const _bm = p.benming || null;
      let _bmUsed = null;
      if (_bm && (r.输入 || []).some(x => x.n === _bm)) {
        const _needQ = (r.输入 || []).filter(x => x.n === _bm).reduce((a, x) => a + (Number(x.q) || 1), 0);
        const _ownAll = (p.bag || []).filter(n => n === _bm).length + (p.equipped || []).filter(n => n === _bm).length +
          Number((p.guStock || {})[_bm] || 0) + Number((p.inventory || {})[_bm] || 0);
        if (_ownAll >= 1 && (_ownAll - 1) < _needQ) _bmUsed = _bm;
      }
      const _rate = Math.min(1, Number(chk.rate || 0) + (_bmUsed ? 0.10 : 0));
      for (const x of (r.输入 || [])) {
        let left = x.q;
        p.bag = (p.bag || []).filter(n => {
          if (n === x.n && left > 0) { left--; return false; }
          return true;
        });
      }
      for (const m of (r.材料 || [])) p.inventory[m] = Math.max(0, (p.inventory[m] || 0) - 1);
      p.stones -= chk.costStone;
      p.zhenyuan = Math.max(0, p.zhenyuan - chk.costZy);
      if (_bmUsed && p.benming === _bmUsed) p.benming = null;   // 本命蛊已入炉（失败由 settleRefineJobs 原样归还并复名）
      p.refineJobs = p.refineJobs || [];
      const inputs = [];
      for (const x of (r.输入 || [])) for (let i = 0; i < (x.q || 1); i++) inputs.push(x.n);
      p.refineJobs.push({ id, 名称: r.配方名, 输出: r.输出, 率: _rate,
        变异率: adv.mutateBonus || 0, 变异品质: adv.mutateQuality || 0,
        失败: r.失败, 投入蛊: inputs, 本命投入: !!_bmUsed, 本命名称: _bmUsed,
        untilDays: WORLD.days + (chk.days || 1) });
      ch1Of(p).craftTry = true;
      log(p, '开始合炼【' + r.配方名 + '】· 成功率 ' + Math.round(_rate * 100) +
        '%（含炼蛊加成' + (_bmUsed ? '；含本命蛊【' + _bmUsed + '】+10%，失败不损失' : '') + '）· 需 ' + (chk.days || 1) + ' 游戏天');`);

/* ---------- 输出 ---------- */
const wantCRLF = eolArg === '--crlf' ? true : (eolArg === '--lf' ? false : hadCRLF);
let out = wantCRLF ? s.replace(/\n/g, '\r\n') : s;
fs.writeFileSync(file, out, 'utf8');
console.log('OK ' + log.length + ' 处 → ' + file + '  (chars ' + origLen + ' → ' + s.length + ', EOL ' + (wantCRLF ? 'CRLF' : 'LF') + ')');