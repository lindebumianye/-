// 描述与机制 第 4 批：金道 11 条 + 火道 7 条
// 原文全是「对敌方单体造成 X 点伤害」模板句，按刀剑 / 火的形态各给一个辨识点。
// 用法：node tools\_修补X_金火描述机制.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补X_金火_20261214');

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

const P = {
  // ============ 金道 ============
  金针蛊: {
    效果: '细如牛毛，专挑甲缝往里钻。',
    描述: '一蓬金针细如牛毛，出手时听不见声，专挑甲缝往里钻。造成 240 点伤害，无视目标 30% 减伤；冷却 2 回合。',
    effects: [
      { type: 'pierce', value: 0.3, raw: '无视目标 30% 减伤' },
      { type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }
    ]
  },
  刀光蛊: {
    效果: '一刀劈出，光比刀先到。',
    描述: '一刀劈出，光比刀先到，看见光的时候人已经挨了。造成 1,300 点伤害，无视目标 25% 减伤；冷却 3 回合。',
    effects: [
      { type: 'pierce', value: 0.25, raw: '无视目标 25% 减伤' },
      { type: 'damage', target: 'enemy', value: 1300, raw: '造成 1,300 点伤害' }
    ]
  },
  刀气蛊: {
    效果: '刀没到，刀气先横扫一片。',
    描述: '刀还没落下，刀气已经横扫出去，站成一排的都躲不开。对敌方全体各造成 950 点伤害，无视目标 20% 减伤；冷却 3 回合。',
    effects: [
      { type: 'pierce', value: 0.2, raw: '无视目标 20% 减伤' },
      { type: 'damage', target: 'enemy_all', value: 950, raw: '敌方全体各受 950 点伤害' }
    ]
  },
  剑影蛊: {
    效果: '剑未出鞘，影先到了咽喉。',
    描述: '剑还在鞘里，影子已经刺到咽喉，眼睛跟不上这一下。造成 1,300 点伤害，自身命中 +20%，持续 3 回合；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 1300, raw: '造成 1,300 点伤害' },
      { type: 'buff', stat: '命中', delta: 20, unit: '%', target: 'self', raw: '自身命中 +20%' }
    ]
  },
  剑气蛊: {
    效果: '一道剑气离手，透甲而过。',
    描述: '一道剑气离手，细得看不见，甲片挡不住，只留一个小孔。造成 2,850 点伤害，无视目标 15% 减伤；冷却 4 回合。',
    effects: [
      { type: 'pierce', value: 0.15, raw: '无视目标 15% 减伤' },
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' }
    ]
  },
  多重剑影蛊: {
    效果: '一剑化七影，分不清哪道是真的。',
    描述: '一剑化七影，七道影子同时刺来，分不清哪道是真的，挡错一下就漏了。造成 2,850 点伤害，目标命中 -15%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '命中', delta: -15, unit: '%', target: 'enemy', raw: '目标命中 -15%' }
    ]
  },
  金龙蛊: {
    效果: '金气凝成一条龙，直撞过去。',
    描述: '金气凝成一条龙，鳞甲俱全，直撞过去，撞上的东西都缺一块。造成 2,850 点伤害，无视目标 25% 减伤；冷却 4 回合。',
    effects: [
      { type: 'pierce', value: 0.25, raw: '无视目标 25% 减伤' },
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' }
    ]
  },
  万箭穿心蛊: {
    效果: '万箭齐发，天上黑了一片。',
    描述: '万箭齐发，天上黑了一片，箭头上都带着锈毒。对敌方全体各造成 8,000 点伤害，并对当前目标叠 2 层中毒；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' },
      { type: 'status', name: '中毒', layers: 2, target: 'enemy', raw: '当前目标叠 2 层中毒' }
    ]
  },
  剑鞘蛊: {
    效果: '剑藏在鞘里，拔出来那一瞬最快。',
    描述: '剑藏在鞘里不出，等的就是拔出来那一瞬——那一下最快，也最透。造成 9,500 点伤害，无视目标 30% 减伤；冷却 5 回合。',
    effects: [
      { type: 'pierce', value: 0.3, raw: '无视目标 30% 减伤' },
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' }
    ]
  },
  铁柜蛊: {
    效果: '把身子练成一只铁柜，撞过去。',
    描述: '把身子练成一只铁柜，四四方方，撞过去连墙都塌。造成 9,500 点伤害，自身力量 +20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  铁钩银划蛊: {
    效果: '铁钩一勾，银划一划，两下连着来。',
    描述: '铁钩先勾住，银划跟着划开，两下连着来，被勾住的人跑不掉。造成 9,500 点伤害，目标速度 -15，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '速度', delta: -15, unit: '点', target: 'enemy', raw: '目标速度 -15' }
    ]
  },

  // ============ 火道 ============
  油龙蛊: {
    效果: '一条油龙先泼过去，火一点就整片烧起来。',
    描述: '一条油龙先泼过去，油沾上就甩不掉，火一点整片烧起来，比单烧更旺。造成 3,135 点伤害，附加 1 层灼烧；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 3135, raw: '造成 3,135 点伤害' },
      { type: 'status', name: '灼烧', layers: 1, target: 'enemy', raw: '附加 1 层灼烧' }
    ]
  },
  火人蛊: {
    效果: '整个人烧起来，扑上去抱住就不撒手。',
    描述: '整个人烧起来，皮肉都是火，扑上去抱住就不撒手，自己也跟着烫。造成 2,850 点伤害，附加 2 层灼烧，自身伤害 +10%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'status', name: '灼烧', layers: 2, target: 'enemy', raw: '附加 2 层灼烧' },
      { type: 'buff', stat: '伤害', delta: 10, unit: '%', target: 'self', raw: '自身伤害 +10%' }
    ]
  },
  火爪蛊: {
    效果: '五指化爪，抓下去连皮带火烧。',
    描述: '五指化爪，抓下去的地方连皮带肉一起烧起来，火苗顺着伤口往里钻。对敌方全体各造成 2,400 点伤害，并对当前目标附加 2 层灼烧；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 2400, raw: '敌方全体各受 2,400 点伤害' },
      { type: 'status', name: '灼烧', layers: 2, target: 'enemy', raw: '当前目标附加 2 层灼烧' }
    ]
  },
  火龙蛊: {
    效果: '一条火龙盘身而上，张口就吞。',
    描述: '一条火龙盘身而上，张口就吞，吞进去的东西在肚子里烧。造成 2,850 点伤害，附加 3 层灼烧；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'status', name: '灼烧', layers: 3, target: 'enemy', raw: '附加 3 层灼烧' }
    ]
  },
  五窍火塔蛊: {
    效果: '五窍齐开，像一座火塔喷出五道火。',
    描述: '五窍齐开，人像一座火塔，五道火同时喷出，落到哪儿烧到哪儿。造成 9,500 点伤害，附加 5 层灼烧；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'status', name: '灼烧', layers: 5, target: 'enemy', raw: '附加 5 层灼烧' }
    ]
  },
  火冒三丈蛊: {
    效果: '怒气冲上来，头顶真的冒了三丈火。',
    描述: '怒气冲上来，头顶真的冒出三丈高的火，越气火越旺，出手也越重。造成 9,500 点伤害，自身伤害 +20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '伤害', delta: 20, unit: '%', target: 'self', raw: '自身伤害 +20%' }
    ]
  },
  火蛟蛊: {
    效果: '一条火蛟破地而出，绕着场子烧一圈。',
    描述: '一条火蛟破地而出，绕着场子烧一圈，退得慢的都沾上。对敌方全体各造成 8,000 点伤害，并对当前目标附加 3 层灼烧；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' },
      { type: 'status', name: '灼烧', layers: 3, target: 'enemy', raw: '当前目标附加 3 层灼烧' }
    ]
  }
};

function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0; const miss = [];
  for (const nm in P) {
    const x = idx[nm]; if (!x) { miss.push(nm); continue; }
    x['效果'] = P[nm].效果; x['描述'] = P[nm].描述; x['机制陈述'] = P[nm].描述; x['简介'] = P[nm].效果;
    n++;
  }
  if (miss.length) console.log('    ! 图鉴缺 ' + miss.join('、'));
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 同步 ' + n + ' 条');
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
      console.log('  runtime\\修订图鉴数据.js'.padEnd(28) + ' 同步 ' + n + ' 条');
    }
  }
}

function patchOne(g, nm) {
  const p = P[nm]; if (!p) return false;
  if (Array.isArray(p.effects) && p.effects.length) g.effects = JSON.parse(JSON.stringify(p.effects));
  g['机制陈述'] = p.描述;
  return true;
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (g && typeof g === 'object' && !Array.isArray(g) && patchOne(g, nm)) n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 改 ' + n + ' 条');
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
  let n = 0;
  for (const nm in obj) {
    const g = obj[nm];
    if (g && typeof g === 'object' && patchOne(g, nm)) n++;
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));