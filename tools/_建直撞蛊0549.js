// v0.5.49：补 直撞蛊（三转·力道）＋ 横冲蛊＋直撞蛊＋力道料 → 横冲直撞蛊
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');
const A = require(W + '自创蛊_算法.js');

/* ---------- 1. 图鉴补 直撞蛊 ---------- */
const codex = rd('修订图鉴数据.json');
const list = codex.蛊虫;
if (!list.some(g => g.名称 === '直撞蛊')) {
  const proto = list.find(g => g.名称 === '横冲蛊');
  const g = JSON.parse(JSON.stringify(proto));
  g.名称 = '直撞蛊';
  g.转数 = 3; g.转数原文 = '三转';
  g.流派 = '力道'; g.流派原文 = '力道';
  g.简介 = '直着捅过去，一线穿到底。';
  g.描述 = '直线突进，一线贯穿。对敌方单体造成 2,400 点伤害，无视 15% 减伤；并使自身力量 +15%，持续 2 回合；冷却 4 回合。';
  g.机制陈述 = g.描述;
  g.修订机制陈述 = '原著｜ 对敌方单体造成 2,400 点伤害，无视 15% 减伤，并使自身力量 +15% 持续 2 回合，冷却 4 回合 ｜ 与横冲蛊同源，取「直」不取「横」 ｜ 增幅：力量／贯穿';
  g.机制分句 = ['对敌方单体造成 2,400 点伤害，无视 15% 减伤', '自身力量 +15%，持续 2 回合', '冷却 4 回合'];
  g.形态考据 = ['直线突进，破阵穿甲'];
  g.机制来源 = '自拟（与横冲蛊成对，横冲直撞蛊的另一半）';
  g['出现次数'] = 1;
  g['校订状态'] = '可用·战斗';
  g['收录册'] = '战斗向';
  g['类别'] = '战斗向';
  g['状态'] = '可用·战斗';
  g['落地'] = '战斗表兜底（与横冲同模板）';
  g['效果'] = '直着捅过去，一线穿到底。';
  g['真元'] = 700;
  g['冷却'] = 4;
  g['effects'] = [
    { type: 'damage', target: 'enemy', value: 2400, raw: '造成 2,400 点伤害' },
    { type: 'pierce', target: 'enemy', value: 0.15, raw: '无视 15% 减伤' },
    { type: 'buff', stat: '力量', delta: 15, unit: '%', target: 'self', raw: '自身力量 +15%' }
  ];
  g['外观描述'] = '暗底之前是一只收势待发的小虫，头端削尖，通体一线笔直，光沿着脊线直贯到尾，像一支压着不发的短矢。';
  g['形态类别'] = '虫形';
  g['活性标记'] = '体表流光沿脊线单向流动，随呼吸明灭';
  g['来源等级'] = 'mid';
  list.splice(list.findIndex(x => x.名称 === '横冲蛊') + 1, 0, g);
  wr('修订图鉴数据.json', codex);
  console.log('· 图鉴补 直撞蛊（三转·力道）');
} else console.log('· 图鉴已有 直撞蛊');

/* ---------- 2. 原型：直撞蛊 + 横冲蛊 T 校正 ---------- */
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型;
if (!P['直撞蛊']) {
  P['直撞蛊'] = {
    名称: '直撞蛊', T: 3, E: { 力道: 5 }, 主元素: '力道', 主元素值: 5,
    必需元素: ['力道'], 元素需求数: 1, 复合元素蛊: false,
    F: 4.5, M: 3, R: 3.5, S: 2.5, 流派: '力道', 产物类别: '战斗蛊',
    可产出: true, 补录: true, 落地: '战斗表兜底',
    备注: 'v0.5.49 新建：与横冲蛊成对，用于横冲直撞蛊'
  };
  console.log('· 原型补 直撞蛊 T3 力道');
}
if (P['横冲蛊'] && Number(P['横冲蛊'].T) !== 3) {
  P['横冲蛊'].T = 3;
  P['横冲蛊']['六维校正'] = 'v0.5.49：原型原写 4 转，与图鉴三转不符，改为 3 转';
  console.log('· 横冲蛊原型 4 转 → 3 转（与图鉴对齐）');
}

/* ---------- 3. 选料：横冲 + 直撞 + 2~3 份力道/骨料 ---------- */
const pool = Object.assign({}, M, P);
const tp = P['横冲直撞蛊'];
const gu = [{ 名称: '横冲蛊', 数量: 1 }, { 名称: '直撞蛊', 数量: 1 }];
const MD = rd('材料总表.json').材料;
const mats = Object.keys(MD).filter(n => {
  const m = MD[n];
  const tier = Number(m['转数']) || 0;
  return m['主元素'] === '力道' && tier >= 1 && tier <= 3 && !!M[n];
});
function evalSet(names) {
  const items = gu.concat(names.map(n => ({ 名称: n, 数量: 1 })));
  const V = A.calcPoolVector(items, pool, {});
  if (!V) return null;
  const gate = A.elementGate(V, tp, {});
  if (!gate['通过']) return null;
  if (V['主元素'] !== '力') return null; // 横冲直撞必须是力道主导
  // 目标按投料定档后的匹配度
  const T = JSON.parse(JSON.stringify(tp));
  T.F = V.F; T.M = V.M; T.R = V.R; T.S = V.S;
  T['主元素'] = V['主元素']; T['主元素值'] = V['主元素值'];
  const need = (tp['必需元素'] || []).slice();
  if (need.indexOf(V['主元素']) < 0) need.push(V['主元素']);
  T['必需元素'] = need.filter(e => e && e !== '通用');
  const raw = 1 - A.vectorDistance(V, T) / A.D_MAX;
  const eff = A.effectiveMatch(raw, A.elementGate(V, T, {}), {});
  return { names, V, eff, raw };
}
let best = null;
for (let i = 0; i < mats.length; i++) {
  for (let j = i + 1; j < mats.length; j++) {
    for (let k = j + 1; k < mats.length; k++) {
      const r = evalSet([mats[i], mats[j], mats[k]]);
      if (r && (!best || r.eff > best.eff)) best = r;
    }
  }
}
console.log('选料结果：' + (best ? best.names.join('＋') + ' eff=' + best.eff.toFixed(3) : '无可行组合'));

if (best) {
  const id = 'HL145';
  rt.配方[id] = {
    编号: id, 来源分组: '基线·明写链', 所属树: '—', 层级: '考据／规则基线',
    配方名: '横冲蛊＋直撞蛊→横冲直撞蛊',
    输入蛊虫原文: '横冲蛊×1（三转·力道）＋直撞蛊×1（三转·力道）',
    输入蛊虫解析: [
      { n: '横冲蛊', q: 1, 泛称: false, 转数原文: '三转' },
      { n: '直撞蛊', q: 1, 泛称: false, 转数原文: '三转' }
    ],
    输入材料原文: best.names.join('＋'),
    输入材料: best.names,
    新增材料: [],
    输出蛊虫: '横冲直撞蛊', 输出标记: '[已有／回填]', 输出转数: 4, 输出转数原文: '四转',
    流派: '力道',
    效果短语: '横冲加直撞，一条道撞穿；力道伤害与破防同时拉满',
    成功率: 0.91, 真元成本: 400, 游戏日: 5, 元石成本: 200,
    失败后果: '参与蛊受伤／死亡',
    挂靠点位: '南疆·力道传承',
    来源类型: '原著（横冲蛊／直撞蛊并炼）',
    置信度: '高', 产物状态: '可用', 核对状态: '通过',
    输入核对: '两只三转力道蛊都在原型库',
    转数核对: '一致',
    补链说明: '—', 挂点修订: '—', 核对说明: 'v0.5.49 新建固定配方，六维按投料对齐，成功率 91%',
    备注: '横冲直撞蛊 = 横冲蛊 + 直撞蛊 + 力道料；基数校验见 基数校验 字段',
    可合炼: true, 不可合炼原因: '',
    基数校验: { 阈值: 0.85, 加成: 0, 粗配系数: 0.6, 口径: '精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折' }
  };
  // 目标蛊六维按投料定档
  const V = best.V;
  const r1 = x => Math.round(x * 10) / 10;
  tp.F = r1(V.F); tp.M = r1(V.M); tp.R = r1(V.R); tp.S = r1(V.S);
  tp['主元素'] = V['主元素']; tp['主元素值'] = r1(V['主元素值']);
  const need = (tp['必需元素'] || []).slice();
  if (need.indexOf(V['主元素']) < 0) need.push(V['主元素']);
  tp['必需元素'] = need.filter(e => e && e !== '通用');
  tp['基数依据'] = 'v0.5.49 按 HL145 投料定档（横冲蛊＋直撞蛊＋' + best.names.join('＋') + '）';
  wr('server/自创蛊_运行时.json', rt);
  console.log('· 新建 HL145，目标六维 ' + JSON.stringify({ F: tp.F, M: tp.M, R: tp.R, S: tp.S, 主: tp['主元素'] }));
} else {
  wr('server/自创蛊_运行时.json', rt);
}

/* 文案：给玩家看的输入材料原文 */
console.log('直撞蛊 原型 T=' + P['直撞蛊'].T + ' 横冲蛊 原型 T=' + P['横冲蛊'].T);