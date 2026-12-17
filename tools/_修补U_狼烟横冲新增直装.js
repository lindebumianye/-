// 1) 狼烟蛊 → 恢复型（原著为恢复，此前误做成减益）
// 2) 横冲蛊 4 转 → 3 转（真元/冷却/伤害/减速同步降档）
// 3) 新增 直装蛊（力道三转，力量 +50 点）
// 用法：node tools\_修补U_狼烟横冲新增直装.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_狼烟横冲直装_20261214');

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

const WOLF_SMOKE = {
  效果: '燃起一柱狼烟，烟里的药气能把伤处合上。',
  描述: '燃起一柱狼烟，烟里混着族中秘药的辛辣气，吸进去伤处便一寸寸合上。恢复自身 9,500 点生命；冷却 5 回合。',
  机制陈述: '燃起一柱狼烟，烟里混着族中秘药的辛辣气，吸进去伤处便一寸寸合上。恢复自身 9,500 点生命；冷却 5 回合。',
  简介: '燃起一柱狼烟，烟里的药气能把伤处合上。',
  effects: [{ type: 'heal', target: 'self', value: 9500, raw: '恢复自身 9,500 点生命' }],
  词条: '恢复',
  分类词条: '恢复'
};

const HENG_CHONG = {
  转数: 3,
  转数原文: '三转',
  真元: 700,
  冷却: 3,
  真元说明: '本转 700 点 · 满真元可放约 12 次',
  效果: '横着撞过去，挡路的都得飞。',
  描述: '横着撞过去，挡路的都得飞，撞上的人脚下先乱了。造成 950 点伤害，目标速度 -8，持续 3 回合；冷却 3 回合。',
  机制陈述: '横着撞过去，挡路的都得飞，撞上的人脚下先乱了。造成 950 点伤害，目标速度 -8，持续 3 回合；冷却 3 回合。',
  简介: '横着撞过去，挡路的都得飞。',
  effects: [
    { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
    { type: 'buff', stat: '速度', delta: -8, unit: '点', target: 'enemy', raw: '目标速度 -8' }
  ]
};

const ZHI_ZHUANG = {
  名称: '直装蛊', 转数: 3, 转数原文: '三转', 流派: '力道',
  描述: '把蛮力直接装进筋骨里，不化虚影、不借外物，抬手就沉。力量 +50，持续 3 回合；冷却 3 回合。',
  机制陈述: '把蛮力直接装进筋骨里，不化虚影、不借外物，抬手就沉。力量 +50，持续 3 回合；冷却 3 回合。',
  修订机制陈述: '〔来源〕本次新增｜〔战斗〕力量 +50，持续 3 回合，冷却 3 回合，消耗 700 点真元',
  机制分句: ['把蛮力直接装进筋骨里'],
  形态考据: [],
  机制来源: '本次新增 · 力道三转',
  冒险层: [],
  出现次数: 0,
  校订状态: '可用·战斗',
  来源: '本次新增（力道补位）',
  收录册: '战斗向',
  简介: '把蛮力直接装进筋骨里，不走虚影那一套。',
  机制原文: '〔来源〕本次新增｜〔战斗〕力量 +50，持续 3 回合，冷却 3 回合，消耗 700 点真元 ｜ 〔词条〕增幅：力量／速度／伤害／真元上限等纯数值提升',
  词条: '增幅',
  类别: '战斗向',
  状态: '可用·战斗',
  落地: '战斗表 / engine 同源',
  裁定: null,
  战斗段登记: null,
  修订状态: { 状态: '可用·战斗', 类别: '战斗向', 落地: '战斗表 / engine 同源' },
  流派原文: '力道',
  外观描述: '暗底之前是一只形如短楔、收足不动的小虫，内光沉凝不散，沿轮廓极缓流转；体表微光随呼吸一收一放，像一件有呼吸的活物。',
  形态类别: '虫形',
  活性标记: '有机呼吸感：体表微光随腹节一收一放，整体轻轻起伏',
  来源等级: 'low',
  真元: 700,
  真元说明: '本转 700 点 · 满真元可放约 12 次',
  效果: '把蛮力直接装进筋骨里，不走虚影那一套。',
  effects: [{ type: 'buff', stat: '力量', delta: 50, unit: '点', target: 'self', raw: '力量 +50' }]
};

const ZHI_BATTLE = Object.assign({}, ZHI_ZHUANG, {
  冷却: 3, 持续: 3, 消耗自身: false, 带月相词条: false,
  分类词条: '增幅', 词条: [], 数值合理化: false, 修订版本: '新增',
  未解析片段: []
});
delete ZHI_BATTLE.修订状态;

function applyCodex(x, patch) {
  for (const k in patch) if (k !== 'effects') x[k] = patch[k];
}
function applyRuntime(g, patch) {
  for (const k in patch) g[k] = JSON.parse(JSON.stringify(patch[k]));
}

// ---------- 1. 图鉴 ----------
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const arr = doc['蛊虫'];
  const idx = {}; arr.forEach(x => idx[x['名称']] = x);
  let n = 0;
  if (idx['狼烟蛊']) { applyCodex(idx['狼烟蛊'], WOLF_SMOKE); n++; }
  if (idx['横冲蛊']) { applyCodex(idx['横冲蛊'], HENG_CHONG); n++; }
  if (!idx['直装蛊']) { arr.push(JSON.parse(JSON.stringify(ZHI_ZHUANG))); n++; console.log('  + 直装蛊 已加入图鉴'); }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 处理 ' + n + ' 条，图鉴共 ' + arr.length + ' 条');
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
      const arr = doc['蛊虫'];
      const idx = {}; arr.forEach(x => idx[x['名称']] = x);
      if (idx['狼烟蛊']) applyCodex(idx['狼烟蛊'], WOLF_SMOKE);
      if (idx['横冲蛊']) applyCodex(idx['横冲蛊'], HENG_CHONG);
      if (!idx['直装蛊']) arr.push(JSON.parse(JSON.stringify(ZHI_ZHUANG)));
      backup(file);
      if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
      console.log('  runtime\\修订图鉴数据.js'.padEnd(28) + ' 图鉴共 ' + arr.length + ' 条');
    }
  }
}

// ---------- 2. 收录表 ----------
for (const f of ['修订蛊虫收录表.json', 'runtime\\修订蛊虫收录表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const map = doc['蛊虫'];
  if (map['狼烟蛊']) {
    map['狼烟蛊']['战斗效果'] = '恢复自身 9,500 点生命；冷却 5 回合';
    map['狼烟蛊']['简介'] = WOLF_SMOKE.效果;
    map['狼烟蛊']['词条'] = '恢复';
  }
  if (map['横冲蛊']) {
    map['横冲蛊']['转数原文'] = '三转';
    map['横冲蛊']['战斗效果'] = '造成 950 点伤害，目标速度 -8，持续 3 回合；冷却 3 回合';
    map['横冲蛊']['简介'] = HENG_CHONG.效果;
  }
  if (!map['直装蛊']) {
    map['直装蛊'] = {
      蛊名: '直装蛊', 类别: '战斗向', 转数原文: '三转', 流派: '力道', 词条: '增幅',
      简介: ZHI_ZHUANG.效果, 机制原文: ZHI_ZHUANG.机制原文,
      战斗效果: '力量 +50，持续 3 回合；冷却 3 回合', 来源: '本次新增',
      备注: '力道三转补位', 状态: '可用·战斗', 落地: '战斗表 / engine 同源',
      流派原文: '力道', 名称: '直装蛊'
    };
    console.log('  + 直装蛊 已加入收录表');
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 收录表共 ' + Object.keys(map).length + ' 条');
}

// ---------- 3. 战斗表 ----------
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file);
  const map = doc['蛊虫'];
  if (map['狼烟蛊']) applyRuntime(map['狼烟蛊'], WOLF_SMOKE);
  if (map['横冲蛊']) applyRuntime(map['横冲蛊'], HENG_CHONG);
  if (!map['直装蛊']) map['直装蛊'] = JSON.parse(JSON.stringify(ZHI_BATTLE));
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 战斗表共 ' + Object.keys(map).length + ' 条');
}

// ---------- 4. engine ----------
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
  if (obj['狼烟蛊']) applyRuntime(obj['狼烟蛊'], WOLF_SMOKE);
  if (obj['横冲蛊']) applyRuntime(obj['横冲蛊'], HENG_CHONG);
  if (!obj['直装蛊']) obj['直装蛊'] = JSON.parse(JSON.stringify(ZHI_BATTLE));
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' engine 共 ' + Object.keys(obj).length + ' 条');
}

console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));