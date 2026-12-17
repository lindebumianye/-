// 修驭兽／奴隶一族：10 条统一进 GU_BATTLE（真元按锚点），拆掉 GU_PATCH 旧值注入，战斗表补齐
// 用法：node tools\_修补CC_驭兽一族.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_驭兽一族_20261214');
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
const ZY = { 1: 36, 2: 165, 3: 700, 4: 2800, 5: 11200 };

// [名, 转, 冷却, bonus, 抓首领, 效果句, 描述]
const SPEC = [
  ['驭兽蛊（一转）', 1, 3, 0.10, false,
    '一声短哨，林子里的畜生就竖起耳朵，腿先软了。',
    '一声短哨，林子里的畜生就竖起耳朵，腿先软了半截——它认得这声音。对敌方野兽尝试奴役（成功率加成 +10%）：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['驭兽蛊（二转）', 2, 3, 0.15, false,
    '哨声分出远近高下，哪一只是领头的，一听就知道。',
    '哨声里分得出远近高下，哪一只是领头的，一听就知道，往那一只身上压。对敌方野兽尝试奴役（成功率加成 +15%）：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['驭兽蛊（三转）', 3, 3, 0.20, false,
    '一哨压一片，群兽都低了头。',
    '一哨压一片，不是挑着看，是整片林子都低了头，谁也别想跑。对敌方野兽尝试奴役（成功率加成 +20%）：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['驭兽蛊', 4, 4, 0.25, false,
    '一声长啸，兽王也得回头。',
    '一声长啸，山林里回音荡了三遍，兽王也得回头看一眼——看了就晚了。对敌方野兽尝试奴役（成功率加成 +25%）：目标血量越低成功率越高，满血必定失败；冷却 4 回合。'],
  ['驭兽蛊（五转）', 5, 5, 0.30, false,
    '兽见了它先跪，跪完才想起自己是野兽。',
    '兽见了它先跪，跪完才想起自己是野兽——这时候已经晚了。对敌方野兽尝试奴役（成功率加成 +30%）：目标血量越低成功率越高，满血必定失败；冷却 5 回合。'],
  ['奴隶蛊（一转）', 1, 3, 0, true,
    '一根绳套，套住的就认了主。',
    '一根绳套甩出去，套住脖子的就认了主，挣得越狠勒得越紧。对敌方野兽（含首领）尝试奴役：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['奴隶蛊（二转）', 2, 3, 0, true,
    '绳索成环，扣上就解不开。',
    '绳索自己结成环，扣上去就解不开，越挣越紧，连吼声都变了。对敌方野兽（含首领）尝试奴役：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['奴隶蛊（三转）', 3, 3, 0, true,
    '环上带齿，齿尖朝里，只进不出。',
    '环上带齿，齿尖朝里，只进不出；越挣，齿就越是往肉里钻。对敌方野兽（含首领）尝试奴役：目标血量越低成功率越高，满血必定失败；冷却 3 回合。'],
  ['奴隶蛊（四转）', 4, 4, 0, true,
    '齿上带毒，毒一进血，连骨头都听话。',
    '齿上带毒，毒一进血，连骨头都听话了，叫它跪就跪，叫它咬谁就咬谁。对敌方野兽（含首领）尝试奴役：目标血量越低成功率越高，满血必定失败；冷却 4 回合。'],
  ['奴隶蛊', 5, 5, 0, true,
    '不管多凶的兽，脖子上都有这么一圈。',
    '不管多凶的兽，脖子上都有这么一圈——圈是它自己套上的，套上就不记得从前。对敌方野兽（含首领）尝试奴役：目标血量越低成功率越高，满血必定失败；冷却 5 回合。']
];
const NAMES = SPEC.map(x => x[0]);

function makeEntry([nm, z, cd, bonus, boss, 效果, 描述]) {
  return {
    legacy: false, '名称': nm, '转数': z, '收录册': z <= 3 ? '一~三转' : '四~五转',
    '流派': '奴道', '真元': ZY[z], '冷却': cd, '持续': null, '消耗自身': false,
    '词条': ['奴役'], '带月相词条': false, '未解析片段': [], '冒险层': [],
    '机制陈述': 描述, '简介': 效果, '效果': 效果, '描述': 描述,
    '机制原文': '〔来源〕原著｜〔战斗〕' + 效果 + '，冷却 ' + cd + ' 回合，消耗 ' + ZY[z] + ' 点真元',
    '分类词条': '奴役', '来源': '修订版CSV·战斗向', '修订版本': '2t', '数值合理化': true,
    'effects': [{ type: 'tame', bonus: bonus, allowBoss: boss,
      raw: '奴役一只野兽' + (bonus ? '（成功率加成 +' + Math.round(bonus * 100) + '%）' : '') + (boss ? '，首领亦可' : '') }],
    '转数原文': ['一', '二', '三', '四', '五'][z - 1] + '转'
  };
}

// ---- 1. engine：写 10 条进 GU_BATTLE + 拆 GU_PATCH 注入 ----
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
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
  for (const sp of SPEC) obj[sp[0]] = makeEntry(sp);
  src = src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e);
  // 拆 GU_PATCH 注入
  const A = src.indexOf('/* === GU_PATCH_V0412_BEGIN');
  const Bp = src.indexOf('/* === GU_PATCH_V0412_END === */');
  let cut = '未找到';
  if (A > 0 && Bp > A) {
    const end = Bp + '/* === GU_PATCH_V0412_END === */'.length;
    src = src.slice(0, A) +
      '/* 2026-12-14：奴役线 GU_TAME_SPEC 运行时注入段已拆除。\n' +
      '   10 条（驭兽蛊一~五转／奴隶蛊一~五转）已直接写入 GU_BATTLE 块，真元按锚点 36/165/700/2800/11200。\n' +
      '   原段用的是旧真元 50/60/70/100/150，会把锚点盖掉。 */' +
      src.slice(end);
    cut = '已拆除';
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src, 'utf8');
  console.log('  ' + f.padEnd(44) + ' GU_BATTLE +10 · GU_PATCH ' + cut + ' → 共 ' + Object.keys(obj).length);
}

// ---- 2. 战斗表 ----
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  for (const sp of SPEC) doc['蛊虫'][sp[0]] = makeEntry(sp);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' +10 → 共 ' + Object.keys(doc['蛊虫']).length);
}

// ---- 3. 图鉴：同步文案与 effects ----
function fixCodex(arr) {
  const idx = {}; arr.forEach(x => idx[x['名称']] = x);
  let n = 0; const miss = [];
  for (const sp of SPEC) {
    const x = idx[sp[0]]; if (!x) { miss.push(sp[0]); continue; }
    const e = makeEntry(sp);
    x['效果'] = e['效果']; x['描述'] = e['描述']; x['机制陈述'] = e['机制陈述']; x['简介'] = e['简介'];
    x['effects'] = e['effects']; x['真元'] = e['真元']; x['冷却'] = e['冷却'];
    x['机制原文'] = e['机制原文']; x['数值合理化'] = true;
    n++;
  }
  if (miss.length) console.log('    ! 图鉴缺 ' + miss.join('、'));
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(26) + ' 图鉴 ' + n + ' 条');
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
    const n = fixCodex(doc['蛊虫']);
    backup(file);
    if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
    console.log('  runtime\\修订图鉴数据.js'.padEnd(26) + ' 图鉴 ' + n + ' 条');
  }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));