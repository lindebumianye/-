/* 建野怪分级：给 74 只怪补 转数 + 阶级（普通/精英/首领），点位补 建议转数
 * 数据源：历练点怪物表（点位档位 / 普通怪 / 首领）+ 怪物战斗表现（HP/攻/traits）
 * 用法：node tools\_建野怪分级.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

const PLACES = rd('历练点怪物表.json');
const MOBS = rd('怪物战斗表现.json').怪物;

const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5 };
function tierOf(s) {
  s = String(s || '');
  let m = s.match(/^(\d)转/); if (m) return Number(m[1]);
  m = s.match(/^([一二三四五])转/); if (m) return CN[m[1]];
  return 0;
}
const GRADE_NAME = { 1: '一转', 2: '二转', 3: '三转', 4: '四转', 5: '五转' };

const out = { 点位: {}, 怪物: {} };
const stats = { 转数: {}, 阶级: {}, 重名: [] };
const dup = {};

/* ===== 新系统：兽群 / 兽王阶（与 tools/_建新系统表.js 的 兽群表 同源，兽王阶.json 为口径真源） ===== */
let 兽王阶表 = null;
try { 兽王阶表 = rd('兽王阶.json'); } catch (e) { 兽王阶表 = null; }
const 兽群表 = {
  山脚草甸: '百兽王', 东南群山: '百兽王', 人烟山脉: '百兽王',
  狗熊岭: '百兽王', 大瀑布: '百兽王', 黑棘林: '百兽王', 刺猬岭: '百兽王', 铁鳞坡: '百兽王', 白骨山: '百兽王', 江湾: '百兽王', 江口: '百兽王',
  黄金山: '千兽王', 狮子岭: '千兽王', 猴群石林: '千兽王', 豺狼领地: '千兽王', 赤炎坡: '千兽王', 三叉山: '千兽王', 铁牙山: '千兽王', 碧湾: '千兽王', 黄口: '千兽王',
  玄冥山: '万兽王', 雷流山: '万兽王', 紫幽山: '万兽王', 深水: '万兽王', 百兽山: '万兽王',
  悲风山脉: '兽皇', 深潭: '兽皇'
};
const 阶Of = k => (兽王阶表 ? 兽王阶表.阶次.find(x => x.阶 === k) : null) || { 阶: k, 阶号: 0, 群规模: 0, 从属王数: 0, 魂魄: 1 };
const 兽群统计 = { 点位数: 0, 按阶: {} };

PLACES.历练点.forEach(p => {
  const t = tierOf(p.推荐档位);
  const list = (p.普通怪 || []).map(m => ({
    名: m.名称, hp: Number(m.HP) || 0, atk: Number(m.攻) || 0,
    减伤: Number(m.减伤) || 0, 速: Number(m.速) || 0, 级: '普通'
  }));
  if (p.首领) list.push({
    名: p.首领.名称, hp: Number(p.首领.HP) || 0, atk: Number(p.首领.攻) || 0,
    减伤: Number(p.首领.减伤) || 0, 速: Number(p.首领.速) || 0, 级: '首领'
  });
  // 精英：每点普通怪里 HP 明显更高的一只（≥ 次高 ×1.15，避免两只差不多也硬分精英）
  let eliteName = '';
  const normals = list.filter(x => x.级 === '普通').sort((a, b) => b.hp - a.hp);
  if (normals.length >= 2 && normals[0].hp >= normals[1].hp * 1.15) eliteName = normals[0].名;
  list.forEach(x => {
    const cls = x.级 === '首领' ? '首领' : (x.名 === eliteName ? '精英' : '普通');
    if (dup[x.名]) {
      if (dup[x.名] !== t) stats.重名.push(x.名 + '：' + dup[x.名] + '转 vs ' + t + '转');
      const prev = out.怪物[x.名];
      if (prev) {
        prev['多点位'] = prev['多点位'] || [prev.点位];
        if (!prev['多点位'].includes(p.名称)) prev['多点位'].push(p.名称);
        if (t < prev.转数) { prev.转数 = t; prev.显示名 = GRADE_NAME[t] + '·' + prev.阶级 + ' ' + x.名; }
        return;
      }
    }
    dup[x.名] = dup[x.名] ? Math.min(dup[x.名], t) : t;
    out.怪物[x.名] = {
      名称: x.名, 转数: t, 阶级: cls, 点位: p.名称,
      显示名: GRADE_NAME[t] + '·' + cls + ' ' + x.名,
      HP: x.hp, 攻: x.atk, 减伤: x.减伤, 速: x.速
    };
    stats.转数[t] = (stats.转数[t] || 0) + 1;
    stats.阶级[cls] = (stats.阶级[cls] || 0) + 1;
  });
  out.点位[p.名称] = {
    名称: p.名称, 转数: t, 建议: '建议' + GRADE_NAME[t], 大区: p.大区, 类型: p.类型,
    普通怪: list.filter(x => x.级 === '普通').map(x => x.名),
    首领: p.首领 ? p.首领.名称 : ''
  };
  // 新系统：兽群（只挂 20~30 个真兽群点，采集点/遗迹/禁地不挂）
  const sk = 兽群表[p.名称];
  if (sk && p.首领 && p.类型 !== '采集点') {
    const si = 阶Of(sk);
    out.点位[p.名称].兽群 = { 阶: sk, 阶号: si.阶号, 王名: p.首领.名称, 从属王数: si.从属王数 || 0, 规模: si.群规模 || 0, 魂魄: si.魂魄 || 1 };
    兽群统计.点位数++; 兽群统计.按阶[sk] = (兽群统计.按阶[sk] || 0) + 1;
    if (out.怪物[p.首领.名称]) { out.怪物[p.首领.名称].兽王阶 = sk; out.怪物[p.首领.名称].魂魄 = si.魂魄 || 1; }
  }
});

/* 固定条目：青茅山竹林遭遇战（engine CFG.BOAR / CFG.BOAR_KING，不在历练点怪物表里）
 * 2026-12-16：野猪 / 野猪王 之前没进分级、战斗里不显示转数 —— 竹林是一转区，补 一转·普通 / 一转·首领 */
const 固定点位 = [
  { 名称: '竹林', 转数: 1, 大区: '青茅山 · 山寨竹林', 类型: '危险地格', 普通怪: ['野猪'], 首领: '野猪王' }
];
const 固定怪 = [
  { 名称: '野猪', 转数: 1, 阶级: '普通', 点位: '竹林', HP: 300, 攻: 40, 减伤: 0, 速: 8 },
  { 名称: '野猪王', 转数: 1, 阶级: '首领', 点位: '竹林', HP: 500, 攻: 60, 减伤: 0, 速: 12 }
];
固定点位.forEach(p => {
  if (!out.点位[p.名称]) out.点位[p.名称] = { 名称: p.名称, 转数: p.转数, 建议: '建议' + GRADE_NAME[p.转数], 大区: p.大区, 类型: p.类型, 普通怪: p.普通怪, 首领: p.首领 };
});
固定怪.forEach(x => {
  if (out.怪物[x.名称]) return;
  out.怪物[x.名称] = { 名称: x.名称, 转数: x.转数, 阶级: x.阶级, 点位: x.点位, 显示名: GRADE_NAME[x.转数] + '·' + x.阶级 + ' ' + x.名称, HP: x.HP, 攻: x.攻, 减伤: x.减伤, 速: x.速 };
});
const 固定怪名 = new Set(固定怪.map(x => x.名称));
/* 统计按最终 怪物 表实数重算（重名怪取低转后，insert 时的计数会残留在原转数上） */
{ const _zs = {}, _js = {};
  Object.values(out.怪物).forEach(m => { _zs[m.转数] = (_zs[m.转数] || 0) + 1; _js[m.阶级] = (_js[m.阶级] || 0) + 1; });
  stats.转数 = _zs; stats.阶级 = _js; }

/* 战斗表现里有、历练点里没有的（理论上 0） */
const missing = Object.keys(MOBS).filter(n => !out.怪物[n]);
/* 历练点有、战斗表现里没有的（竹林野猪走 engine 写死的 CFG，不挂战斗表现，不计入） */
const noFight = Object.keys(out.怪物).filter(n => !MOBS[n] && !固定怪名.has(n));

const doc = {
  版本: '3b',
  说明: '野怪分级唯一真源：转数 1~5 + 阶级（普通/精英/首领）+ 显示名 + 兽群（兽王阶）。由 tools/_建野怪分级.js 生成。',
  口径: {
    转数: '取所属历练点的推荐档位（1转档→1 … 5转档→5）',
    阶级: '首领=点位首领；精英=该点普通怪里 HP 最高的一只（且该点至少 2 只普通怪）；其余普通',
    显示名: '「三转·首领 金甲犀王」，战斗界面名字前缀用这个',
    重名: '同名怪出现在多个点位时取最低转数，差异记入 统计.重名差异',
    兽群: '只挂野外/历练点/江滩的 27 个真兽群点（采集点/禁地/遗迹不挂）；阶次数值以 兽王阶.json 为准'
  },
  统计: {
    怪数: Object.keys(out.怪物).length, 点位数: Object.keys(out.点位).length,
    按转数: stats.转数, 按阶级: stats.阶级, 重名差异: stats.重名, 缺战斗表现: noFight,
    兽群: 兽群统计
  },
  点位: out.点位,
  怪物: out.怪物
};

console.log('怪数:', doc.统计.怪数, ' 点位数:', doc.统计.点位数);
console.log('按转数:', JSON.stringify(stats.转数));
console.log('按阶级:', JSON.stringify(stats.阶级));
console.log('重名差异:', stats.重名.length ? stats.重名.join('；') : '（无）');
console.log('缺战斗表现:', noFight.length ? noFight.join('、') : '（无）');
console.log('战斗表现多出:', missing.length ? missing.join('、') : '（无）');
console.log('\n点位分级预览:');
Object.values(out.点位).slice(0, 25).forEach(p => console.log('  ' + p.建议 + ' | ' + p.名称 + ' | 普通:' + p.普通怪.join('/') + ' | 首领:' + p.首领));

if (WRITE) {
  fs.writeFileSync(path.join(ROOT, '野怪分级.json'), JSON.stringify(doc, null, 2) + '\n', 'utf8');
  console.log('\n已写出 野怪分级.json');
} else console.log('\n（未写盘，加 --write 落盘）');