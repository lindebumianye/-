/* v0.5.55：补齐 32 处野外点位的生态（野怪 / 首领 / 兽王眼 / 掉落 / 战斗表现）
 * 数据源：tools/_设计新生态0555.js
 * 只改数据：历练点怪物表 / 材料总表 / 材料图鉴 / 材料获取方式 / 怪物战斗表现
 */
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(ROOT + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(ROOT + f, JSON.stringify(o, null, 1), 'utf8');
const CN = ['', '一', '二', '三', '四', '五'];
const NODES = require('./_设计新生态0555.js');

const TIER = s => Number(String(s).match(/([1-5])/)[1]);
const S = {
  1: { pHP: 380, pAtk: 22, pRed: 0, pSpd: 8, bHP: 800, bAtk: 36, bRed: 5, bSpd: 9 },
  2: { pHP: 780, pAtk: 61, pRed: 8, pSpd: 8, bHP: 1600, bAtk: 100, bRed: 10, bSpd: 9 },
  3: { pHP: 1930, pAtk: 170, pRed: 10, pSpd: 8, bHP: 4000, bAtk: 275, bRed: 12, bSpd: 10 },
  4: { pHP: 4100, pAtk: 470, pRed: 8, pSpd: 9, bHP: 8600, bAtk: 760, bRed: 10, bSpd: 10 },
  5: { pHP: 9900, pAtk: 1300, pRed: 10, pSpd: 10, bHP: 20800, bAtk: 2100, bRed: 12, bSpd: 11 }
};

const MD = rd('材料总表.json');
const M = MD.材料;
const D = rd('历练点怪物表.json');
const G = rd('材料图鉴.json');
const H = rd('材料获取方式.json');
const B = rd('怪物战斗表现.json');

/* ---------- 0. 校验掉落材料 ---------- */
let bad = 0;
for (const nd of NODES) {
  const T = TIER(nd.档);
  for (const [, , , drops] of nd.普通) for (const d of drops) {
    if (!M[d]) { console.log('✗ 材料不存在：' + nd.名 + ' / ' + d); bad++; }
    else if (Number(M[d].转数) > T) { console.log('✗ 越档掉落：' + nd.名 + '(T' + T + ') / ' + d + '(T' + M[d].转数 + ')'); bad++; }
  }
  for (const d of nd.首领.掉落) {
    if (d === '元石') continue;
    if (!M[d]) { console.log('✗ 材料不存在：' + nd.名 + ' 首领 / ' + d); bad++; }
    else if (Number(M[d].转数) > T) { console.log('✗ 越档掉落：' + nd.名 + '(T' + T + ') 首领 / ' + d + '(T' + M[d].转数 + ')'); bad++; }
  }
}
if (bad) { console.log('校验未过，先修设计表（' + bad + ' 处）'); process.exit(1); }
console.log('✓ 掉落校验通过：' + NODES.length + ' 点');

/* ---------- 1. 历练点 ---------- */
const have = new Set(D.历练点.map(x => x.名称));
let addP = 0;
for (const nd of NODES) {
  if (have.has(nd.名)) { console.log('· 已有点位，跳过 ' + nd.名); continue; }
  const T = TIER(nd.档), st = S[T];
  const pm = nd.普通.map(([n, t, traits, drops], i) => ({
    名称: n, HP: i ? st.pHP + 10 : st.pHP - 20, 攻: i ? st.pAtk + 1 : st.pAtk,
    减伤: st.pRed, 速: st.pSpd + i, 特点: t, 掉落: drops, 蛊虫掉落: null
  }));
  D.历练点.push({
    名称: nd.名, 原名: nd.名, 大区: nd.大区, 类型: nd.类, 推荐档位: nd.档,
    来源标注: '〔原著·南疆地理〕' + (nd.依据 || ''),
    地形: nd.地形, 普通怪: pm,
    首领: {
      名称: nd.首领.名, 首领特性名: nd.首领.特性名, HP: st.bHP, 攻: st.bAtk,
      减伤: st.bRed, 速: st.bSpd, 首领特性: nd.首领.特性,
      附带: nd.首领.附带, 掉落: nd.首领.掉落.concat([nd.首领.眼]), 蛊虫掉落: null
    },
    备注: nd.依据 + ' 掉落按玩家转数裁剪，首领必掉元石与兽王眼。',
    修订: 'v0.5.55 新增点位生态：档位取怪物数值档位中位。'
  });
  addP++;
}
console.log('历练点 +' + addP + ' → ' + D.历练点.length);

/* ---------- 2. 地点映射 ---------- */
const mapSet = new Set(D.地点映射.map(x => x.地图地点));
let addMap = 0;
const W = require(ROOT + 'tools/_引擎PLACES.json');
for (const nd of NODES) {
  if (mapSet.has(nd.名)) continue;
  D.地点映射.push({ 怪表点位: nd.名, 地图地点: nd.名, 依据: W[nd.名] ? '精确' : '待建', 已挂载: !!W[nd.名] });
  addMap++;
}
console.log('地点映射 +' + addMap);

/* ---------- 3. 兽王眼材料 ---------- */
const PIN = t => (t <= 2 ? '凡' : (t === 5 ? '珍' : '精'));
let addEye = 0;
for (const nd of NODES) {
  const T = TIER(nd.档), eye = nd.首领.眼, boss = nd.首领.名, p = nd.名;
  if (M[eye]) { console.log('· 兽王眼已存在 ' + eye); continue; }
  const ev = 3 + 2 * T;
  M[eye] = {
    名称: eye, 转数: T, 品相: '精', 分类: '兽材 / 首领', 主元素: nd.首领.派,
    E: { [nd.首领.派]: ev }, F: 4 + T, M: 3 + T, R: 3 + T, S: 2 + Math.min(3, T),
    T: T, 旧T: T, 可作材料: true, 仙材: false, 兽王眼: true, 首领: boss, 点位: p,
    来源: [{ 点位: p, 怪: boss, 怪级: '首领', 概率: 0.35 }],
    来源状态: '已落点',
    转数依据: '首领级专属掉落：兽王眼的档位跟首领转数一致（' + CN[T] + '转首领 → ' + CN[T] + '转材料）；v0.5.55 带上流派：' + nd.首领.派 + '（跟' + boss + '的路数走）',
    商铺: { 买价: 0, 卖价: 0, 常驻: false, 来源: '首领专属 · 不上架' },
    旧来源文案: '',
    获取文案: '【' + CN[T] + '转·精】掉落：' + p + '·' + boss + '（首领 · 35% · 同转以下才掉）；购买：无（首领专属，不上架）',
    元素档: '单流派'
  };
  if (G.材料) G.材料[eye] = {
    名称: eye, 分类: '兽材 / 首领', 出现次数: 1, 求证: '已核实',
    作用说明: boss + '的眼珠，' + nd.首领.派 + '气凝聚，可作' + nd.首领.派 + '属炼材，亦为九眼酒虫之料。',
    仙材: false, 亦见于分类: [], 获取方式: M[eye].获取文案
  };
  H.获取方式[eye] = M[eye].获取文案;
  addEye++;
}
console.log('兽王眼 +' + addEye + ' → 材料 ' + Object.keys(M).length);

/* ---------- 4. 材料总表统计 ---------- */
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; byS[m.来源状态] = (byS[m.来源状态] || 0) + 1; });
MD.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
MD.版本 = 'v0.5.55';
MD.口径 = Object.assign({}, MD.口径, {
  兽王眼: '每个首领一只「XX眼」，转数=该首领所在点位转数，流派跟首领；可用于九眼酒虫（任意九颗兽王眼）'
});
wr('材料总表.json', MD);
console.log('材料总表 ' + Object.keys(M).length + ' 条 · 转分布 ' + JSON.stringify(byT));

/* ---------- 5. 怪物战斗表现（新点 + 江滩旧点） ---------- */
/* 江滩 19 只：原文里几处机制引擎不认（束缚 / 每回合首次受击减伤 50% / 每回合回血 5%），
   按能真结算的口径改写特点，并同步回历练点表。key = 名称#普通 / 名称#首领（同名两职分开） */
const TWEAK = {
  '赤鳞鲛#普通': { 特点: '群游抢食，每回合结束召唤 1 只同族（场上最多 2 只）', traits: [{ type: 'summon', count: 1, kind: '赤鳞鲛', max: 2, raw: '每回合结束召唤 1 只同族（场上最多 2 只）' }] },
  '鱼龙#普通': { 特点: '半鱼半龙，冲撞带水浪，命中后目标速度 -2', traits: [{ type: 'speed_down', value: 2, raw: '命中后目标速度 -2' }] },
  '鱼龙#首领': { 特点: '掀起水墙，减伤 10%', traits: [{ type: 'damage_reduce', value: 0.1, raw: '减伤10%' }] },
  '碧鳞鱼#普通': { 特点: '成群游弋，闪避+15%', traits: [{ type: 'evade', value: 0.15, raw: '闪避+15%' }] },
  '水猿#普通': { 特点: '岸石间跳跃，先手偷袭', traits: [{ type: 'first_strike', raw: '抢先手' }] },
  '水蟒#普通': { 特点: '缠绕：命中后目标速度 -5', traits: [{ type: 'speed_down', value: 5, raw: '命中后目标速度 -5' }] },
  '河鳄#普通': { 特点: '潜伏突袭，首回合伤害 +30%', traits: [{ type: 'opening_bonus', value: 0.3, raw: '先手时额外造成 30% 伤害' }] },
  '鼍龙#普通': { 特点: '皮糙肉厚，减伤 15%', traits: [{ type: 'damage_reduce', value: 0.15, raw: '减伤15%' }] },
  '蛟龙幼体#普通': { 特点: '水箭穿击，攻击无视 20% 减伤', traits: [{ type: 'pierce', value: 0.2, raw: '攻击无视目标 20% 减伤' }] },
  '龙鱼#普通': { 特点: '长须探路，速度+8 且抢先手', traits: [{ type: 'speed_up', value: 8, raw: '自身速度+8' }, { type: 'first_strike', raw: '抢先手' }] },
  '老鼍龙#首领': { 特点: '半血后潜入淤泥，造成伤害的 15% 转化为生命', traits: [{ type: 'lifesteal', value: 0.15, raw: '造成伤害的 15% 转化为生命' }] },
  '碧甲龟#首领': { 特点: '每 3 回合获得 120 点护盾，并反击一次', traits: [{ type: 'shield_every', every: 3, value: 120, raw: '每 3 回合获得 120 点护盾' }, { type: 'reflect', value: 0.1, raw: '受击结算时反弹 10% 伤害' }] },
  '蛟龙幼体 · 巨#首领': { 特点: '每 3 回合掀起水浪，对敌方全体造成 40% 攻击力的伤害', traits: [{ type: 'aoe_ratio', ratio: 0.4, raw: '对敌方全体造成 40% 攻击力的伤害' }] },
  '蛟龙#首领': { 特点: '开场降下寒雾：我方全体命中 -10%，持续 3 回合', traits: [{ type: 'hit_down', value: 0.1, raw: '命中-10%' }] },
  '鼍龙#首领': { 特点: '每 2 回合一次双倍伤害的尾击', traits: [{ type: 'aoe', every: 2, raw: '每 2 回合对敌方全体造成 1 次' }, { type: 'atk_mul', mul: 1.3, raw: '对单体造成 1.3 倍攻击伤害' }] }
};

const byName = {};   // 名称 → 表现条目
function put(name, point, type, mp, bossName, key) {
  const tw = key && TWEAK[key];
  const traits = tw ? tw.traits : (mp.traits || []);
  const raw = tw ? tw.特点 : (mp.原特点 || mp.特点 || '');
  const e = {
    名称: name, 点位: point, 类型: type,
    HP: mp.HP, 攻: mp.攻, 减伤: mp.减伤, 速: mp.速,
    traits: JSON.parse(JSON.stringify(traits)),
    原文: raw, 未解析片段: []
  };
  if (bossName) e.首领特性名 = bossName;
  byName[name] = e;
}

/* 5a. 先补设计表的 96 只 */
for (const nd of NODES) {
  const T = TIER(nd.档), st = S[T];
  nd.普通.forEach(([n, t, traits, drops], i) => {
    put(n, nd.名, '普通', { HP: i ? st.pHP + 10 : st.pHP - 20, 攻: i ? st.pAtk + 1 : st.pAtk, 减伤: st.pRed, 速: st.pSpd + i, traits, 原特点: t });
  });
  put(nd.首领.名, nd.名, '首领', {
    HP: st.bHP, 攻: st.bAtk, 减伤: st.bRed, 速: st.bSpd,
    traits: (nd.首领.traits || []).concat(nd.首领.traits2 || []),
    原特点: nd.首领.特性 + ' ／ ' + nd.首领.附带
  }, nd.首领.特性名);
}

/* 5b. 江滩 19 只（含跨点多档：首次登记；重名以最先进表的点位为准） */
let fixText = 0;
for (const p of D.历练点.filter(x => x.类型 === '江滩')) {
  for (const m of p.普通怪) {
    const tw = TWEAK[m.名称 + '#普通'];
    if (tw && m.特点 !== tw.特点) { m.特点 = tw.特点; fixText++; }
    if (!byName[m.名称]) put(m.名称, p.名称, '普通', { HP: m.HP, 攻: m.攻, 减伤: m.减伤, 速: m.速, 原特点: m.特点 }, null, m.名称 + '#普通');
  }
  if (p.首领) {
    const tw = TWEAK[p.首领.名称 + '#首领'];
    if (tw && p.首领.首领特性 !== tw.特点) { p.首领.首领特性 = tw.特点; fixText++; }
    if (!byName[p.首领.名称]) put(p.首领.名称, p.名称, '首领', {
      HP: p.首领.HP, 攻: p.首领.攻, 减伤: p.首领.减伤, 速: p.首领.速,
      traits: tw ? tw.traits : [], 原特点: p.首领.首领特性 + ' ／ ' + p.首领.附带
    }, p.首领.首领特性名, p.首领.名称 + '#首领');
  }
}
console.log('特点文案对齐 ' + fixText + ' 处');

let newB = 0;
for (const n of Object.keys(byName)) if (!B.怪物[n]) newB++;
Object.assign(B.怪物, byName);
B.meta = Object.assign({}, B.meta, {
  标题: '南疆 · 野怪战斗表现表', 来源: '历练点怪物表.json 的 特点 / 首领特性 / 附带',
  历练点: D.历练点.length, 怪物: Object.keys(B.怪物).length,
  编译traits: Object.values(B.怪物).reduce((a, x) => a + (x.traits || []).length, 0)
});
wr('怪物战斗表现.json', B);
console.log('怪物战斗表现 +' + newB + ' → ' + Object.keys(B.怪物).length + ' 只 / traits ' + B.meta.编译traits);

/* ---------- 6. meta 统计 ---------- */
const cnt = { 普通怪: 0, 首领: 0 };
D.历练点.forEach(x => { cnt.普通怪 += (x.普通怪 || []).length; cnt.首领 += x.首领 ? 1 : 0; });
D.meta.统计.历练点 = D.历练点.length;
D.meta.统计.普通怪 = cnt.普通怪;
D.meta.统计.首领 = cnt.首领;
D.meta.统计.已挂载地图地点 = D.地点映射.filter(x => x.已挂载).length;
const mappedNames = new Set(D.地点映射.filter(x => x.已挂载).map(x => x.地图地点));
D['地图未挂怪表的地点'] = (D['地图未挂怪表的地点'] || []).filter(n => !mappedNames.has(n));
wr('历练点怪物表.json', D);
wr('材料图鉴.json', G);
wr('材料获取方式.json', H);
console.log('历练点 ' + D.历练点.length + ' / 普通怪 ' + cnt.普通怪 + ' / 首领 ' + cnt.首领 + ' / 已挂载 ' + D.meta.统计.已挂载地图地点);
console.log('仍未挂怪表：' + (D['地图未挂怪表的地点'] || []).join('、'));