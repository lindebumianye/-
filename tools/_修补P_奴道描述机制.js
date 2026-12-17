// 描述与机制 第 1 批：奴道 18 条
//   狼系 7（狼烟/狼吞/狼嚎/狼图/狼奔/狼顾/天青狼毛）
//   狗胆系 4（狗胆/包天/包山/包海）
//   驭兽系 6（驭犬/驭熊/驭狼/驭狐/御鹤/兽语）
//   兽力胎盘蛊 1（暂不可用）
// 口径：buff 只支持单体目标（target:'enemy' 打当前目标、其余进我方）；
//       群体 debuff 引擎未实现，故一律按单体写、描述也按单体写。
//       extra_action 引擎只赋值不消费，不使用。
// 用法：node tools\_修补P_奴道描述机制.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补P_奴道_20261214');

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

  // ===== 狼系：常山阴一脉，狼烟遮眼 / 狼吞收纳 / 狼嚎召群 =====
  狼烟蛊: {
    效果: '喷出一口狼烟遮天蔽日，对面看不清人，自己借烟藏形。',
    描述: '喷出一口狼烟，浓烟滚滚遮天蔽日，对面连人影都辨不清。目标命中 -45%、速度 -10，自身借烟藏形闪避 +30%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'buff', stat: '命中', delta: -45, unit: '%', target: 'enemy', raw: '目标命中 -45%' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' },
      { type: 'buff', stat: '闪避', delta: 30, unit: '%', target: 'self', raw: '自身闪避 +30%' }
    ]
  },
  狼吞蛊: {
    效果: '一口吞下缠身的伤与毒，咽进肚里。',
    描述: '狼吞虎咽，把缠身的伤、毒、杂气一并吞进肚里。为自身附加 4,800 点护盾与 15% 伤害减免，并净化自身至多 2 个减益；冷却 4 回合。〔原著为储物蛊，本作未开储物通道，此处按「吞纳」意象落成护盾与净化〕',
    effects: [
      { type: 'shield', target: 'self', value: 4800, 减伤: 0.15, raw: '附加 4,800 点护盾与 15% 伤害减免' },
      { type: 'cleanse', count: 2, target: 'self', raw: '净化自身至多 2 个减益' }
    ]
  },
  狼嚎蛊: {
    效果: '一声长嚎震四野，震得对面手软，还招来一头狼。',
    描述: '仰头一声长嚎，声浪滚过战场，目标心神一颤、手上发虚。目标攻击 -35%，同时召来一头狼助战（与自身同级、每回合结束行动），持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '攻击', delta: -35, unit: '%', target: 'enemy', raw: '目标攻击 -35%' },
      { type: 'summon', count: 1, kind: '狼', raw: '召来一头狼助战' }
    ]
  },
  狼图蛊: {
    效果: '摊开狼图，把对面破绽圈出来指给同伴看。',
    描述: '展开一幅狼图，皮毛上浮出敌阵轮廓，破绽处被红点圈住。标记目标弱点（其受到伤害 +25%），自身命中 +25%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'mark', value: 0.25, raw: '标记目标弱点，其受到伤害 +25%' },
      { type: 'buff', stat: '命中', delta: 25, unit: '%', target: 'self', raw: '自身命中 +25%' }
    ]
  },
  狼奔蛊: {
    效果: '一声令下狼群奔袭，快得只剩残影。',
    描述: '一声令下，狼群自侧翼奔袭，蹄声连成一片，身形快得只剩残影。自身速度 +35，持续 3 回合；速度决定出手频率，加得越狠跑得越勤。冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 35, unit: '点', target: 'self', raw: '自身速度 +35' }
    ]
  },
  狼顾蛊: {
    效果: '狼顾之相，背后长眼，谁打它就反咬谁。',
    描述: '施蛊后脖颈能拧过半圈，背后一有动静立刻回头。受击时反弹 40% 伤害（持续伤害不触发），自身闪避 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'reflect', value: 0.4, raw: '受击反弹 40% 伤害' },
      { type: 'buff', stat: '闪避', delta: 20, unit: '%', target: 'self', raw: '自身闪避 +20%' }
    ]
  },
  天青狼毛蛊: {
    效果: '天青狼毛自皮肉里钻出，毛针倒竖如铁甲。',
    描述: '一层天青色的狼毛自皮肉里钻出来，毛针倒竖，硬得能挡刀。获得 6,000 点护盾与 18% 伤害减免，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 6000, 减伤: 0.18, raw: '获得 6,000 点护盾与 18% 伤害减免' }
    ]
  },

  // ===== 狗胆系：胆气越包越大，包天 → 包山 → 包海 =====
  狗胆蛊: {
    效果: '吞一枚狗胆，胆气陡壮，什么都不怕。',
    描述: '一枚温热的狗胆下肚，胸口那股怯意当场散了。获得 1 层威慑免疫（遇定身/睡眠/沉默/麻痹/冻结/封印/失声时判定即消耗），自身伤害 +10%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' },
      { type: 'buff', stat: '伤害', delta: 10, unit: '%', target: 'self', raw: '自身伤害 +10%' }
    ]
  },
  狗胆包天蛊: {
    效果: '胆气大到能包住天，压都压不住。',
    描述: '胆气涨到极致，抬眼连天都不放在眼里。获得 1 层威慑免疫，自身伤害 +15%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' },
      { type: 'buff', stat: '伤害', delta: 15, unit: '%', target: 'self', raw: '自身伤害 +15%' }
    ]
  },
  狗胆包山蛊: {
    效果: '胆气大到能包住一座山。',
    描述: '一股胆气撑开，仿佛连山都能吞下。获得 1 层威慑免疫，自身伤害 +10%，持续 3 回合；冷却 3 回合。',
    effects: [
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' },
      { type: 'buff', stat: '伤害', delta: 10, unit: '%', target: 'self', raw: '自身伤害 +10%' }
    ]
  },
  狗胆包海蛊: {
    效果: '胆气大到能兜住一片海。',
    描述: '胆气如潮，连海都兜得住。获得 1 层威慑免疫，自身伤害 +10%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' },
      { type: 'buff', stat: '伤害', delta: 10, unit: '%', target: 'self', raw: '自身伤害 +10%' }
    ]
  },

  // ===== 驭兽系：野物收进阵位听用 =====
  驭犬蛊: {
    效果: '低喝一声，野狗便夹着尾巴伏在脚边。',
    描述: '低喝一声，野狗耳朵一贴，乖乖伏在脚边。对当前敌方野兽尝试奴役（成功率 +5%）：目标满血必定失败，血越少越易成；成功后该兽转为我方助战、数值保持原样，一只蛊只绑一只，阵位满则收不下；掷点失败本场此蛊进入长冷却。冷却 3 回合。',
    effects: [
      { type: 'tame', bonus: 0.05, allowBoss: false, raw: '对敌方野兽尝试奴役（+5%）' }
    ]
  },
  驭熊蛊: {
    效果: '一掌按在熊头顶，任它怎么挣都挣不开。',
    描述: '一掌按在熊头顶，任它怎么挣都挣不开，挣到最后便服了。对当前敌方野兽尝试奴役（成功率 +30%）：目标满血必定失败，血越少越易成；成功后该兽转为我方助战、数值保持原样，一只蛊只绑一只，阵位满则收不下。冷却 2 回合。',
    effects: [
      { type: 'tame', bonus: 0.30, allowBoss: false, raw: '对敌方野兽尝试奴役（+30%）' }
    ]
  },
  驭狼蛊: {
    效果: '与狼对视片刻，先移开眼的那头便认了主。',
    描述: '与狼对视，先移开眼的那头便低头认了主。对当前敌方野兽尝试奴役（成功率 +30%）：目标满血必定失败，血越少越易成；成功后该兽转为我方助战、数值保持原样，一只蛊只绑一只。冷却 5 回合。',
    effects: [
      { type: 'tame', bonus: 0.30, allowBoss: false, raw: '对敌方野兽尝试奴役（+30%）' }
    ]
  },
  驭狐蛊: {
    效果: '狐性最狡，要压住它得比它更精。',
    描述: '狐性狡诈，得先算准它要往哪跑。对当前敌方野兽尝试奴役（成功率 +25%）：目标满血必定失败，血越少越易成；成功后该兽转为我方助战、数值保持原样。冷却 5 回合。',
    effects: [
      { type: 'tame', bonus: 0.25, allowBoss: false, raw: '对敌方野兽尝试奴役（+25%）' }
    ]
  },
  御鹤蛊: {
    效果: '一声清啸，白鹤自云里落下替你挡刀叼人。',
    描述: '一声清啸，白鹤自云里落下，长颈一伸便去叼人。召来一只仙鹤助战（与自身同级、占 1 个友方位、每回合结束行动、可承伤），持续 3 回合；使用后本场消耗自身，不能再放。冷却 5 回合。',
    effects: [
      { type: 'summon', count: 1, kind: '仙鹤', raw: '召来一只仙鹤助战' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },
  兽语蛊: {
    效果: '听懂兽语，野物便肯替你出力。',
    描述: '耳中响起一片嘈杂兽语，听懂之后便能开口指挥。召来 1 个兽类单位助战（与自身同级、占 1 个友方位、每回合结束行动、可承伤），持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'summon', count: 1, kind: '兽', raw: '召来 1 个兽类单位助战' }
    ]
  },

  // ===== 兽力胎盘蛊 =====
  兽力胎盘蛊: {
    效果: '一枚血肉胎盘里养着兽力，未长成前强催会反噬。',
    描述: '一枚血肉胎盘里养着兽力，脉络还连着蛊师自身，尚未长成，强行催动会反噬。当前版本暂不可使用。',
    effects: []
  }
};

// ---------- 写图鉴 ----------
function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0;
  for (const nm in P) {
    const x = idx[nm]; if (!x) { console.log('    ! 图鉴缺 ' + nm); continue; }
    const p = P[nm];
    x['效果'] = p.效果;
    x['描述'] = p.描述;
    x['机制陈述'] = p.描述;
    x['简介'] = p.效果;
    n++;
  }
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 同步 ' + n + ' 条');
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
      console.log('  runtime\\修订图鉴数据.js'.padEnd(30) + ' 同步 ' + n + ' 条');
    }
  }
}

// ---------- 写战斗表 + engine ----------
function patchOne(g, nm) {
  const p = P[nm]; if (!p) return false;
  if (Array.isArray(p.effects)) g.effects = JSON.parse(JSON.stringify(p.effects));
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
  console.log('  ' + f.padEnd(30) + ' 改 ' + n + ' 条');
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