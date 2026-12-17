// v0.5.33 书虫：抄录成功合炼 → 「手抄配方·X」可交易
// 用法：node tools\_修补NN_书虫配方.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_书虫配方_20261214';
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
const adapt = (tpl, s) => s.includes('\r\n') ? tpl.replace(/\n/g, '\r\n') : tpl;
function braceSpan(s, open) {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { i++; while (i < s.length && !(s[i] === '"' && s[i - 1] !== '\\')) i++; continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return [open, i]; }
  }
  return null;
}

// ===== 1) server =====
const A_SETTLE = `    if (ok) {
      const name = craftUniqueName(p, String(r.产物));
      registerCraftGu(p, name, r, j.recipe);`;
const B_SETTLE = `    if (ok) {
      const name = craftUniqueName(p, String(r.产物));
      registerCraftGu(p, name, r, j.recipe);
      /* v0.5.33 书虫：记下这次成功合炼的投入与产物，供书虫抄录（只记最近一次） */
      p.lastCraft = {
        名称: j.名称 || name, 产物: name, 原产物: r.产物, 模式: j.mode || 'refine',
        投入: (j.items || []).map(x => ({ 名称: String(x.名称 || x.name || ''), 数量: Number(x.数量 || 1) || 1 })),
        结果: r.结果 || '', 匹配度: r.匹配度 != null ? r.匹配度 : null,
        日: Math.max(1, (j.untilDays || 0) - (j.fromDays || 0)), 记于第: WORLD.days
      };`;

const A_USE = `      // ③ 永久力量型（棕熊本力 / 十斤·一钧·十钧之力）：一次性吞服，力量永久 +N，不占战斗回合`;
const B_USE = `      // ③b 书虫：抄录最近一次成功合炼 → 手抄配方（可交易）
      if (Number(gv.记录配方) > 0) {
        const lc = p.lastCraft;
        if (!need(client, lc && lc.产物, '没有可抄的合炼：先用玉盘合炼成功一次，再来喂书虫')) break;
        const nm = '手抄配方·' + String(lc.产物).replace(/^变异·/, '');
        p.recipeScrolls = p.recipeScrolls || {};
        if (!need(client, !p.recipeScrolls[nm], '【' + nm + '】已经抄过了，同一份配方只抄一份')) break;
        p.recipeScrolls[nm] = { 产物: lc.原产物 || lc.产物, 投入: lc.投入 || [],
          结果: lc.结果 || '', 日: lc.日 || 1, 抄录者: p.nick, 抄录日: WORLD.days };
        p.inventory = p.inventory || {};
        p.inventory[nm] = (Number(p.inventory[nm]) || 0) + 1;
        done = true;
        log(p, '书虫抄成【' + nm + '】· 可交易、可挂摊');
        client.send({ type: 'toast', ms: 5200,
          msg: '书虫记下了这次合炼：【' + nm + '】已放进背包，可交易给别的蛊师' });
      }
      // ③ 永久力量型（棕熊本力 / 十斤·一钧·十钧之力）：一次性吞服，力量永久 +N，不占战斗回合`;

const A_ITEM = `      const _isItem = !!ITEM_ALL[_name0] || String(msg.kind || '') === '物品';`;
const B_ITEM = `      const _isItem = !!ITEM_ALL[_name0] || String(msg.kind || '') === '物品' || /^手抄配方·/.test(_name0);`;

for (const f of ['server/index.js', 'runtime/server/index.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const a = s.includes(adapt(A_SETTLE, s)), b = s.includes(adapt(A_USE, s)), c = s.includes(adapt(A_ITEM, s));
  if (a) s = s.replace(adapt(A_SETTLE, s), adapt(B_SETTLE, s));
  if (b) s = s.replace(adapt(A_USE, s), adapt(B_USE, s));
  if (c) s = s.replace(adapt(A_ITEM, s), adapt(B_ITEM, s));
  console.log(f.padEnd(42) + ' 记lastCraft=' + a + ' 书虫抄录=' + b + ' 可挂摊=' + c);
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}

// ===== 2) engine: GU_EQUIP 加书虫 =====
const BOOKWORM = {
  状态: 'landed', 通道: 'use_once', enabled: true,
  启用钩子: 'server.gu_use → p.recipeScrolls', 挂起原因: '',
  effects: [{ type: 'flavor', raw: '抄录最近一次成功合炼，生成「手抄配方」，可交易' }],
  数值: { 记录配方: 1 }, 真元: 0, 冷却: 0, 已生效通道: ['server.gu_use']
};
for (const f of ['engine.js', 'runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const EQ_KEY = 'GU_EQUIP = ';
  const ke = s.indexOf(EQ_KEY);
  const gse = s.indexOf('{', ke + EQ_KEY.length);
  const spe = braceSpan(s, gse);
  const EQ = JSON.parse(s.slice(gse, spe[1] + 1));
  const had = !!EQ['书虫'];
  EQ['书虫'] = BOOKWORM;
  s = s.slice(0, gse) + JSON.stringify(EQ) + s.slice(spe[1] + 1);
  console.log(f.padEnd(42) + ' GU_EQUIP 书虫 ' + (had ? '覆盖' : '新增'));
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}

// ===== 3) 图鉴 4 条 =====
const CODEX = {
  '书虫': {
    效果: '抄录最近一次成功合炼，生成可交易的「手抄配方」',
    描述: '书虫吃纸。把一次合炼的来龙去脉喂给它——投了什么蛊、配了什么料、成了什么——它会把这桩事嚼碎、压成一张薄薄的抄本，压在你眉心。抄本上写得清清楚楚：什么配什么，出什么。抄本可以递给别的蛊师，也可以挂到摊上卖。同一份配方只抄一次，抄过再喂它也不肯再嚼。',
    机制陈述: '消耗自身：抄录最近一次成功合炼的投入与产物 → 生成「手抄配方·X」放入背包（可交易 / 可挂摊）；同一产物只能抄一份',
    校订状态: '可用·消耗', 真元: 0, 冷却: 0, effects: []
  },
  '纸鹤蛊': {
    效果: '世界频道免费发言 50 条用完后，每发一条消耗一只',
    描述: '一只纸鹤就是一句话。大世界频道人人先有五十句白说的份儿，说完了还想说，就得放一只纸鹤出去——鹤翅一振，话就传遍了整片南疆。没有纸鹤，嗓门再大也传不出去。不占战斗回合，不耗真元。',
    机制陈述: '世界频道每人免费 50 条，之后每发一条消耗一只；不占战斗回合，不耗真元',
    校订状态: '可用·消耗', 真元: 0, 冷却: 0, effects: []
  },
  '幡然蛊': {
    效果: '与一只蛊同投玉盘 → 拆出低一转的蛊 + 一半材料',
    描述: '幡然，是回头的意思。把一只蛊和幡然蛊一起丢进玉盘，那只蛊就被拆回它当初的模样——变回低一转的蛊，配料也退回一半，另一半随着幡然一起化了。它只认有据可查的蛊：当初是怎么炼出来的，就怎么拆回去；没头没尾的野蛊，它拆不动。玉盘里放两只就能开拆，不必凑三种料。',
    机制陈述: '拆解：玉盘内「待拆蛊 + 幡然蛊」共两只即可（不受三种材料门槛限制）→ 返还该蛊配方里的低一转蛊 + 50% 材料（取偶数位）；无配方记录的蛊不可拆',
    校订状态: '可用·消耗', 真元: 0, 冷却: 0, effects: []
  },
  '浪子蛊': {
    效果: '与一只蛊同投玉盘 → 拆出低一转的蛊 + 全部材料',
    描述: '浪子回头，连本带利都带回来了。把一只蛊和浪子蛊一起丢进玉盘，那只蛊散回原形——低一转的蛊回来了，当初投进去的配料一样不少，全数退回。幡然只退一半，浪子一分不留全给你，代价是它自己要贵得多。同样只认有据可查的蛊，没配方的野蛊拆不动。两只就能开拆。',
    机制陈述: '拆解：玉盘内「待拆蛊 + 浪子蛊」共两只即可（不受三种材料门槛限制）→ 返还该蛊配方里的低一转蛊 + 100% 材料；无配方记录的蛊不可拆',
    校订状态: '可用·消耗', 真元: 0, 冷却: 0, effects: []
  }
};
for (const f of ['修订图鉴数据.json', 'runtime/修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  let n = 0, added = 0;
  for (const nm in CODEX) {
    const c = CODEX[nm];
    const x = doc['蛊虫'].find(i => i['名称'] === nm);
    if (x) {
      Object.assign(x, { 效果: c.效果, 描述: c.描述, 机制陈述: c.机制陈述, 校订状态: c.校订状态, 真元: 0, 冷却: 0, effects: [] });
      n++;
    } else if (nm === '浪子蛊') {
      doc['蛊虫'].push({
        名称: '浪子蛊', 转数: 2, 转数原文: '二转', 流派: '炼道',
        描述: c.描述, 机制陈述: c.机制陈述, 效果: c.效果, 校订状态: c.校订状态,
        真元: 0, 冷却: 0, effects: [], 词条: [], 冒险层: [],
        简介: '浪子回头，连本带利都带回来。', 来源: '用户口径·v0.5.33 新增',
        收录册: '二转', 出现次数: 0
      });
      added++;
    }
  }
  doc['数量'] = doc['蛊虫'].length;
  console.log(f.padEnd(42) + ' 改 ' + n + ' 新增 ' + added + ' | 共 ' + doc['蛊虫'].length);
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
    let n = 0, added = 0;
    for (const nm in CODEX) {
      const c = CODEX[nm];
      const x = doc['蛊虫'].find(k => k['名称'] === nm);
      if (x) { Object.assign(x, { 效果: c.效果, 描述: c.描述, 机制陈述: c.机制陈述, 校订状态: c.校订状态, 真元: 0, 冷却: 0, effects: [] }); n++; }
      else if (nm === '浪子蛊') { doc['蛊虫'].push({ 名称: '浪子蛊', 转数: 2, 转数原文: '二转', 流派: '炼道', 描述: c.描述, 机制陈述: c.机制陈述, 效果: c.效果, 校订状态: c.校订状态, 真元: 0, 冷却: 0, effects: [], 词条: [], 冒险层: [], 简介: '浪子回头，连本带利都带回来。', 来源: '用户口径·v0.5.33 新增', 收录册: '二转', 出现次数: 0 }); added++; }
    }
    doc['数量'] = doc['蛊虫'].length;
    console.log('runtime/修订图鉴数据.js'.padEnd(42) + ' 改 ' + n + ' 新增 ' + added + ' | 共 ' + doc['蛊虫'].length);
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(sp[1] + 1), 'utf8');
  }
}
console.log(WRITE ? '\n✅ 已写入。' : '\n【试运行】加 --write 写入。');