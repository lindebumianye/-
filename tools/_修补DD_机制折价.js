// 机制折价：按「机制折价表.json」重算每条带伤害的蛊，同步描述数字
// 系数与预算全部读自 机制折价表.json —— 改表 → 跑本脚本 = 全库重排
// 用法：node tools\_修补DD_机制折价.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_机制折价_20261214');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8'); const t = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (t ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// ===== 读权威表 =====
const T = readJSON(path.join(ROOT, '机制折价表.json'));
const FLOOR = Number(T['伤害下限']) || 0.5;
const CAP = Number(T['伤害上限']) || 1.6;
const BUDGET = {};
for (const k of Object.keys(T['预算'])) {
  if (/^\d+$/.test(k)) BUDGET[k] = { 单体: Number(T['预算'][k]['单体']), 群体: Number(T['预算'][k]['群体']) };
}
const RULES = T['折价'].map(r => ({
  type: r.match.type,
  name: r.match.name || null,
  stat: r.match.stat || null,
  按: r['按'],
  系数: Number(r['系数']),
  依据: r['依据'] || ''
}));
const hitRule = (type, name, stat) => RULES.find(r => {
  if (r.type !== type) return false;
  if (r.name && name != null) return r.name.includes('*') || r.name.includes(name);
  if (r.stat && stat != null) return r.stat.includes('*') || r.stat.includes(stat);
  return !r.name && !r.stat;
});

/** 折价比（占预算） */
function mechRatio(g, B) {
  const fx = g.effects || [];
  let r = 0;
  for (const f of fx) {
    if (f.type === 'damage') continue;
    const rule = hitRule(f.type, f.name, f.stat);
    if (!rule) continue;
    const v = Number(f.value != null ? f.value : (Math.abs(f.delta) || 0)) || 0;
    const L = f.layers || 1;
    switch (rule['按']) {
      case '每层': r += rule['系数'] * L; break;
      case '面值÷预算': r += (v / B) * rule['系数']; break;
      case '比例': r += v * rule['系数']; break;
      case '比例×3': r += v * B * rule['系数']; break;
      case '百分比': r += (v / 100) * rule['系数']; break;
      case '点/10': r += (v / 10) * rule['系数']; break;
      case '次': r += rule['系数']; break;
      default: break;
    }
  }
  return r;
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

function targetDmg(g) {
  const z = g['转数'] || 0;
  if (!z || !BUDGET[z]) return null;
  const dm = (g.effects || []).filter(f => f.type === 'damage');
  if (!dm.length) return null;
  const aoe = dm.some(f => f.target === 'enemy_all');
  const B = aoe ? BUDGET[z]['群体'] : BUDGET[z]['单体'];
  const r = mechRatio(g, B);
  return Math.round(B * Math.max(FLOOR, Math.min(CAP, 1 - r)));
}

function applyDmg(g, newTotal) {
  const dm = (g.effects || []).filter(f => f.type === 'damage');
  if (!dm.length) return false;
  const old = dm.reduce((a, f) => a + (f.value || 0), 0);
  if (old === newTotal) return false;
  if (dm.length === 1) dm[0].value = newTotal;
  else {
    let acc = 0;
    dm.forEach((f, i) => {
      if (i === dm.length - 1) f.value = Math.max(1, newTotal - acc);
      else { const v = Math.max(1, Math.round(newTotal * (f.value || 0) / old)); f.value = v; acc += v; }
    });
  }
  for (const f of dm) if (f.raw) f.raw = f.raw.replace(/[\d,]{2,}(?=\s*点)/, fmt(f.value));
  return true;
}
function fixText(t, newV) {
  if (!t) return t;
  const s = String(t);
  const re = /((?:造成|各受|受)\s*)([\d,]{2,})(\s*点(?:[\u4e00-\u9fa5]{0,3}伤))/;
  if (!re.test(s)) return s;
  return s.replace(re, (m, a, b, c) => a + fmt(newV) + c);
}

// ===== 主流程 =====
const gu0 = loadGu(path.join(ROOT, 'engine.js'));
const plan = [];
for (const nm in gu0) {
  const t = targetDmg(gu0[nm]);
  if (t == null) continue;
  const now = (gu0[nm].effects || []).filter(f => f.type === 'damage').reduce((a, f) => a + (f.value || 0), 0);
  const z = gu0[nm]['转数'];
  const aoe = (gu0[nm].effects || []).some(f => f.type === 'damage' && f.target === 'enemy_all');
  const B = aoe ? BUDGET[z]['群体'] : BUDGET[z]['单体'];
  if (Math.abs(now - t) <= Math.max(6, B * 0.03)) continue;
  plan.push({ nm, z, aoe, now, to: t });
}
console.log('折价表 v' + (T.meta['版本'] || '?') + ' · 预算 ' + Object.keys(BUDGET).length + ' 档 · 规则 ' + RULES.length + ' 条');
console.log('待调 ' + plan.length + ' 条' + (plan.length ? '：' + plan.slice(0, 6).map(p => p.nm + ' ' + p.now + '→' + p.to).join('、') : '（已是最新，幂等）'));

const PLAN = {}; plan.forEach(p => PLAN[p.nm] = p.to);
if (!plan.length) { console.log('无需改动。'); process.exit(0); }

for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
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
  for (const nm in obj) if (PLAN[nm] != null && applyDmg(obj[nm], PLAN[nm])) {
    for (const k2 of ['机制陈述', '描述', '简介']) if (obj[nm][k2]) obj[nm][k2] = fixText(obj[nm][k2], PLAN[nm]);
    n++;
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (PLAN[nm] != null && applyDmg(g, PLAN[nm])) {
      for (const k2 of ['机制陈述', '描述', '简介']) if (g[k2]) g[k2] = fixText(g[k2], PLAN[nm]);
      n++;
    }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const x of doc['蛊虫']) {
    const nm = x['名称'];
    if (PLAN[nm] != null && applyDmg(x, PLAN[nm])) {
      for (const k2 of ['机制陈述', '描述', '简介', '效果']) if (x[k2]) x[k2] = fixText(x[k2], PLAN[nm]);
      n++;
    }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(44) + ' 改 ' + n);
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
    const doc = JSON.parse(src.slice(gs, ge + 1)); let n = 0;
    for (const x of doc['蛊虫']) {
      const nm = x['名称'];
      if (PLAN[nm] != null && applyDmg(x, PLAN[nm])) {
        for (const k2 of ['机制陈述', '描述', '简介', '效果']) if (x[k2]) x[k2] = fixText(x[k2], PLAN[nm]);
        n++;
      }
    }
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
    console.log('  runtime\\修订图鉴数据.js'.padEnd(44) + ' 改 ' + n);
  }
}
console.log(WRITE ? '已写入。' : '【试运行】加 --write 才落盘');