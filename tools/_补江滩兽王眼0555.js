/* v0.5.55：江滩九点的首领也补「兽王眼」（同种多地出现取最低档） */
const fs = require('fs');
const ROOT = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(ROOT + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(ROOT + f, JSON.stringify(o, null, 1), 'utf8');
const CN = ['', '一', '二', '三', '四', '五'];
const TIER = s => Number(String(s).match(/([1-5])/)[1]);

const MD = rd('材料总表.json'), M = MD.材料;
const D = rd('历练点怪物表.json');
const G = rd('材料图鉴.json'), H = rd('材料获取方式.json');

const EYE = { '鼍龙': '鼍龙眼', '鱼龙': '鱼龙眼', '老鼍龙': '老鼍龙眼', '碧甲龟': '碧甲龟眼', '蛟龙幼体 · 巨': '蛟龙幼体眼', '蛟龙': '蛟龙眼' };
const PAIL = { '鼍龙': '水', '鱼龙': '水', '老鼍龙': '土', '碧甲龟': '木', '蛟龙幼体 · 巨': '水', '蛟龙': '水' };

const JN = D.历练点.filter(p => p.类型 === '江滩' && p.首领);
const minT = {};
for (const p of JN) {
  const t = TIER(p.推荐档位), n = p.首领.名称;
  if (!minT[n] || t < minT[n].t) minT[n] = { t, point: p.名称 };
}
let add = 0, drop = 0;
for (const p of JN) {
  const boss = p.首领.名称, eye = EYE[boss];
  if (!eye) { console.log('✗ 未配眼名 ' + boss); continue; }
  const T = minT[boss].t, first = minT[boss].point, pai = PAIL[boss];
  if (!M[eye]) {
    const ev = 3 + 2 * T;
    M[eye] = {
      名称: eye, 转数: T, 品相: '精', 分类: '兽材 / 首领', 主元素: pai,
      E: { [pai]: ev }, F: 4 + T, M: 3 + T, R: 3 + T, S: 2 + Math.min(3, T),
      T: T, 旧T: T, 可作材料: true, 仙材: false, 兽王眼: true, 首领: boss, 点位: first,
      来源: (() => { const a = []; for (const q of JN) if (q.首领.名称 === boss) a.push({ 点位: q.名称, 怪: boss, 怪级: '首领', 概率: 0.35 }); return a; })(),
      来源状态: '已落点',
      转数依据: '首领级专属掉落：兽王眼档位跟首领走；同名首领跨多档时取最低档（' + first + ' · ' + CN[T] + '转）；流派：' + pai,
      商铺: { 买价: 0, 卖价: 0, 常驻: false, 来源: '首领专属 · 不上架' },
      旧来源文案: '',
      获取文案: '【' + CN[T] + '转·精】掉落：' + first + '·' + boss + '（首领 · 35% · 同转以下才掉）；购买：无（首领专属，不上架）',
      元素档: '单流派'
    };
    G.材料[eye] = {
      名称: eye, 分类: '兽材 / 首领', 出现次数: 1, 求证: '已核实',
      作用说明: boss + '的眼珠，' + pai + '气凝聚，可作' + pai + '属炼材，亦为九眼酒虫之料。',
      仙材: false, 亦见于分类: [], 获取方式: M[eye].获取文案
    };
    H.获取方式[eye] = M[eye].获取文案;
    add++;
  }
  p.首领.掉落 = p.首领.掉落 || [];
  if (!p.首领.掉落.includes(eye)) { p.首领.掉落.push(eye); drop++; }
}
const byT = {}, byR = {}, byS = {};
Object.values(M).forEach(m => { byT[m.转数] = (byT[m.转数] || 0) + 1; byR[m.品相] = (byR[m.品相] || 0) + 1; byS[m.来源状态] = (byS[m.来源状态] || 0) + 1; });
MD.统计 = { 总数: Object.keys(M).length, 转数: byT, 品相: byR, 来源状态: byS, 证据冲突数: 0 };
wr('材料总表.json', MD); wr('材料图鉴.json', G); wr('材料获取方式.json', H); wr('历练点怪物表.json', D);
console.log('江滩兽王眼 +' + add + '，首领掉落补眼 ' + drop + '，材料 ' + Object.keys(M).length);