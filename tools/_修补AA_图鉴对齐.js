// 收尾 A：图鉴 effects 全量对齐 engine + 修 6 条「说有没做」的功能蛊 + 净水/酒阵补回血
// 用法：node tools\_修补AA_图鉴对齐.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴对齐_20261214');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');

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

// ---- 需要动 effects 的条目 ----
// 6 条 flavor 功能蛊：本来是「战斗层无数值」，但描述里许诺了吸血/封印/冻结/沉默/睡眠 → 实装
const NEW = {
  血芳蛊: {
    效果: '血芳的藤先开花再吸血，花是香的，血是往外流的。',
    描述: '血芳的藤先开花再吸血，花是香的，血却是往外流的；花汁沾上皮肤还会烂。造成 240 点伤害，其中 20% 转化为自身生命，附加 1 层中毒；冷却 2 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' },
         { type: 'lifesteal', value: 0.2, raw: '伤害的 20% 转化为自身生命' },
         { type: 'status', name: '中毒', layers: 1, target: 'enemy', raw: '附加 1 层中毒' }]
  },
  泽魂蛊: {
    效果: '万魂归泽，水面浮起的每张脸都在找宿主。',
    描述: '万魂归泽，水面浮起的每一张脸都在找自己的宿主，找着就把人的蛊按住不放。造成 2,850 点伤害，附加 1 层封印；冷却 4 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
         { type: 'status', name: '封印', layers: 1, target: 'enemy', raw: '附加 1 层封印' }]
  },
  冰炭栅蛊: {
    效果: '半是冰半是炭，冷热一块儿上身。',
    描述: '一道栅栏半是冰半是炭，冻住的还没化开，就又烧起来了。造成 950 点伤害，附加 1 层冻结、1 层灼烧；冷却 3 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
         { type: 'status', name: '冻结', layers: 1, target: 'enemy', raw: '附加 1 层冻结' },
         { type: 'status', name: '灼烧', layers: 1, target: 'enemy', raw: '附加 1 层灼烧' }]
  },
  风酒吼蛊: {
    效果: '一口酒气跟着吼声喷出去，闻到的都说不出话。',
    描述: '一口酒气跟着吼声喷出去，酒是烈的，吼是闷的，闻到的都说不出话。对敌方全体各造成 950 点伤害，当前目标附加 1 层沉默；冷却 3 回合。',
    fx: [{ type: 'damage', target: 'enemy_all', value: 950, raw: '敌方全体各受 950 点伤害' },
         { type: 'status', name: '沉默', layers: 1, target: 'enemy', raw: '当前目标附加 1 层沉默' }]
  },
  星泽魂蛊: {
    效果: '星轨牵着一片泽水，把人的蛊一个个点住。',
    描述: '星轨牵着一片泽水，水面上一个个名字浮起来，浮起来就被点住。造成 9,500 点伤害，附加 1 层封印；冷却 5 回合。',
    fx: [{ type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
         { type: 'status', name: '封印', layers: 1, target: 'enemy', raw: '附加 1 层封印' }]
  },
  醉月蛊: {
    效果: '月满的时候酒香也满，闻到的人就躺下了。',
    描述: '月满，酒香也满，整片场子都浸在里头，闻到的人一个一个躺下。对敌方全体各造成 8,000 点伤害，当前目标附加 1 层睡眠；冷却 5 回合。',
    fx: [{ type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' },
         { type: 'status', name: '睡眠', layers: 1, target: 'enemy', raw: '当前目标附加 1 层睡眠' }]
  },
  // 2 条描述许诺了回血但 effects 没有
  净水蛊: {
    fx: [{ type: 'cleanse', count: 2, target: 'self', raw: '净化自身 2 个减益' },
         { type: 'heal', target: 'self', value: 180, raw: '恢复 180 点生命' }]
  },
  酒阵蛊: {
    fx: [{ type: 'buff', stat: '伤害', delta: 5, unit: '%', target: 'self', raw: '伤害 +5%' },
         { type: 'heal', target: 'self', value: 180, raw: '恢复 180 点生命' }]
  }
};
// 措辞修正（不改 effects）
const WORD = {
  蓄力蛊: '蹲身蓄势，当回合不动，把攒下的气力一次砸出去——这一下比寻常三转蛊重得多，但空出来的这一回合就是代价。结算 950 点伤害；使用当回合跳过行动；冷却 3 回合（真延迟爆发尚未实装，当前为当回合结算）。'
};

const gu = loadGu(path.join(ROOT, 'engine.js'));
const 变名 = Object.keys(NEW).filter(n => NEW[n].fx);

// ---- 1. engine / 战斗表：改 effects ----
function patchEntry(g, nm) {
  const p = NEW[nm];
  if (!p || !p.fx) return false;
  g.effects = JSON.parse(JSON.stringify(p.fx));
  if (p.描述) g['机制陈述'] = p.描述;
  if (p.效果) g['简介'] = p.效果;
  g['来源'] = (g['来源'] || '') + '·功能蛊转战斗';
  return true;
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) if (doc['蛊虫'][nm] && typeof doc['蛊虫'][nm] === 'object' && patchEntry(doc['蛊虫'][nm], nm)) n++;
  for (const nm of 变名) if (!doc['蛊虫'][nm]) { console.log('    ! 战斗表缺 ' + nm); }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 改 ' + n + ' 条');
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
  for (const nm in obj) if (obj[nm] && typeof obj[nm] === 'object' && patchEntry(obj[nm], nm)) n++;
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}

// ---- 2. 图鉴：effects 全量对齐 engine + 文案 ----
const gNow = loadGu(path.join(ROOT, 'engine.js'));
function fixCodex(arr) {
  let same = 0, fill = 0, word = 0;
  for (const x of arr) {
    const nm = x['名称'], g = gNow[nm];
    if (WORD[nm]) { x['描述'] = WORD[nm]; x['机制陈述'] = WORD[nm]; word++; }
    if (!g) continue;
    if (NEW[nm]) { if (NEW[nm].描述) { x['描述'] = NEW[nm].描述; x['机制陈述'] = NEW[nm].描述; } if (NEW[nm].效果) { x['效果'] = NEW[nm].效果; x['简介'] = NEW[nm].效果; } }
    const a = JSON.stringify(x['effects'] || []), b2 = JSON.stringify(g.effects || []);
    if (a !== b2) { x['effects'] = JSON.parse(JSON.stringify(g.effects || [])); fill++; } else same++;
  }
  console.log('    effects 对齐 ' + fill + ' · 已一致 ' + same + ' · 措辞 ' + word);
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); fixCodex(doc['蛊虫']); backup(file); saveJSON(file, doc);
  console.log('  ' + f);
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
    fixCodex(doc['蛊虫']); backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
    console.log('  runtime\\修订图鉴数据.js');
  }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));