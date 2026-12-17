// 钧斤族（十斤 / 一钧 / 十钧）—— 图鉴写的是「永久力量、用完就没了」，战斗表却是限时 buff，统一成 use_once
// 上限各自独立：十斤 +10/上限100、一钧 +30/上限300、十钧 +100/上限1000
// 用法：node tools\_修补II_钧斤族永久力量.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_钧斤族_20261214';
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

const LIST = {
  '十斤之力蛊': { 加: 10, 上限: 100, 转: 2 },
  '一钧之力蛊': { 加: 30, 上限: 300, 转: 3 },
  '十钧之力蛊': { 加: 100, 上限: 1000, 转: 4 }
};
function mk(nm) {
  const c = LIST[nm];
  return {
    状态: 'landed', 通道: 'use_once', enabled: true,
    启用钩子: 'server.gu_use → powerBonus',
    挂起原因: '',
    effects: [{ type: 'flavor', raw: '吞服后力量永久 +' + c.加 + '，累计上限 +' + c.上限 + '，蛊壳随即耗尽' }],
    数值: { 永久力量: c.加, 力量上限: c.上限 },
    真元: 0, 冷却: 0,
    已生效通道: ['server.gu_use']
  };
}

// 1) engine: GU_EQUIP 增三条 + GU_BATTLE 删三条
for (const f of ['engine.js', 'runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const EQ_KEY = 'GU_EQUIP = ';
  const ke = src.indexOf(EQ_KEY);
  const gse = src.indexOf('{', ke + EQ_KEY.length);
  const spe = braceSpan(src, gse);
  const EQ = JSON.parse(src.slice(gse, spe[1] + 1));
  const eq = [];
  for (const nm in LIST) { const isNew = !EQ[nm]; EQ[nm] = mk(nm); eq.push(nm + (isNew ? '新' : '覆')); }
  src = src.slice(0, gse) + JSON.stringify(EQ) + src.slice(spe[1] + 1);
  const B0 = '/* === GU_BATTLE_BEGIN ===', E0 = '/* === GU_BATTLE_END === */';
  const b0 = src.indexOf(B0), e0 = src.indexOf(E0);
  const block = src.slice(b0, e0);
  const gs0 = block.indexOf('{', block.indexOf('gu: {'));
  const sp0 = braceSpan(block, gs0);
  const BAT = JSON.parse(block.slice(gs0, sp0[1] + 1));
  const del = [];
  for (const nm in LIST) if (BAT[nm]) { delete BAT[nm]; del.push(nm); }
  src = src.slice(0, b0) + block.slice(0, gs0) + JSON.stringify(BAT) + block.slice(sp0[1] + 1) + src.slice(e0);
  console.log(f.padEnd(40) + ' EQ:' + eq.join(',') + ' | 删:' + (del.join(',') || '—') + ' | 余 ' + Object.keys(BAT).length);
  backup(file); if (WRITE) fs.writeFileSync(file, src, 'utf8');
}

// 2) server: 永久力量分支加「按蛊各自累计上限」
const A_USE = `      // ③ 永久力量型（棕熊本力蛊）：一次性吞服，力量永久 +N，不占战斗回合
      if (Number(gv.永久力量) > 0) {
        const add = Number(gv.永久力量) || 0;
        p.powerBonus = (Number(p.powerBonus) || 0) + add;
        done = true;
        recalcStats(p);
        log(p, '使用【' + gn + '】→ 力量永久 +' + add + '（累计 +' + p.powerBonus + '，现 ' + p.power + '）');
        client.send({ type: 'toast', ms: 4200,
          msg: '【' + gn + '】生效：力量永久 +' + add + '（累计 +' + p.powerBonus + '，现 ' + p.power + '）' });
      }`;
const B_USE = `      // ③ 永久力量型（棕熊本力 / 十斤·一钧·十钧之力）：一次性吞服，力量永久 +N，不占战斗回合
      if (Number(gv.永久力量) > 0) {
        const add = Number(gv.永久力量) || 0;
        const cap = Number(gv.力量上限) || 0;
        p.powerBonusBy = p.powerBonusBy || {};
        const cur = Number(p.powerBonusBy[gn]) || 0;
        if (cap > 0 && cur >= cap) { need(client, false, '【' + gn + '】这类蛊的力量成长已到上限 +' + cap + '，再吞也不会涨了'); break; }
        const real = cap > 0 ? Math.min(add, cap - cur) : add;
        p.powerBonusBy[gn] = cur + real;
        p.powerBonus = (Number(p.powerBonus) || 0) + real;
        done = true;
        recalcStats(p);
        const capTxt = cap > 0 ? '（此类累计 ' + p.powerBonusBy[gn] + '/' + cap + '）' : '';
        log(p, '使用【' + gn + '】→ 力量永久 +' + real + '，总计 +' + p.powerBonus + capTxt + '，现 ' + p.power + '）');
        client.send({ type: 'toast', ms: 4400,
          msg: '【' + gn + '】生效：力量永久 +' + real + capTxt + '，当前力量 ' + p.power });
      }`;
for (const f of ['server/index.js', 'runtime/server/index.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const hit = s.includes(A_USE);
  if (hit) s = s.replace(A_USE, B_USE);
  console.log(f.padEnd(40) + ' 永久力量上限分支: ' + hit);
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}

// 3) 战斗表删三条
for (const f of ['蛊虫战斗表.json', 'runtime/蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const g = doc['蛊虫'] || doc;
  const del = [];
  for (const nm in LIST) if (g[nm]) { delete g[nm]; del.push(nm); }
  console.log(f.padEnd(40) + ' 删 ' + (del.join(',') || '—') + ' | 余 ' + Object.keys(g).length);
  backup(file); if (WRITE) saveJSON(file, doc);
}

// 4) 图鉴：真元/冷却 归零 + 校订状态
function patch(x) {
  const c = LIST[x['名称']]; if (!c) return false;
  x['真元'] = 0; x['冷却'] = 0; x['effects'] = [];
  x['校订状态'] = '可用·消耗';
  x['机制陈述'] = '使用后消耗自身：力量永久 +' + c.加 + '，累计上限 +' + c.上限 + '（同类最多 ' + (c.上限 / c.加) + ' 只）；不占战斗回合，不耗真元';
  x['描述'] = (c.转 === 2 ? '十斤力气封在一层薄壳里。吞一只，筋骨就沉一分；吞十只，便是百斤。力量永久 +' + c.加 + '，最多叠到 +' + c.上限 + '——蛊壳一碎就没了，不占战斗回合。'
    : c.转 === 3 ? '一钧三十斤。这层壳里封的就是三十斤的力气，吞下去立刻化进筋骨。力量永久 +' + c.加 + '，最多叠到 +' + c.上限 + '；每吞一只就少一只，不占战斗回合。'
      : '十钧三百斤。吞下去连骨头都沉了，走路都带着响。力量永久 +' + c.加 + '，最多叠到 +' + c.上限 + '；蛊壳随之碎尽，不占战斗回合。');
  x['效果'] = '吞服后力量永久 +' + c.加 + '，累计上限 +' + c.上限;
  return true;
}
for (const f of ['修订图鉴数据.json', 'runtime/修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  let n = 0;
  for (const x of doc['蛊虫']) if (patch(x)) n++;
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
    for (const x of doc['蛊虫']) if (patch(x)) n++;
    console.log('runtime/修订图鉴数据.js'.padEnd(40) + ' 图鉴改 ' + n);
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(sp[1] + 1), 'utf8');
  }
}
console.log(WRITE ? '\n✅ 已写入。' : '\n【试运行】加 --write 写入。');