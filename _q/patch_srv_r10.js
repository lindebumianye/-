const fs = require('fs');
const F = 'E:/安卓工程/server/index.js';
let raw = fs.readFileSync(F, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, c, label) { const n = b.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' :: ' + label + ' :: ' + a.slice(0, 70)); b = b.split(a).join(c); console.log('ok', label); }

/* A. 默认字段 */
rep("    ascend: null, aperture: null, xianyuan: 0, xianyuanMax: 0\n  };",
    "    ascend: null, aperture: null, xianyuan: 0, xianyuanMax: 0, xianyuanStone: 0\n  };", 'newPlayer 默认 xianyuanStone');
rep("      xianyuan: p.xianyuan || 0, xianyuanMax: p.xianyuanMax || 0,\n      stones: p.stones,",
    "      xianyuan: p.xianyuan || 0, xianyuanMax: p.xianyuanMax || 0, xianyuanStone: p.xianyuanStone || 0,\n      stones: p.stones,", '快照 xianyuanStone');

/* B. 测试时钟覆盖（仅压测冒烟用 env，线上不设） */
rep("CFG.REAL_SEC_PER_DAY = V03.YEAR_SEC / CFG.DAYS_PER_YEAR;   // ≈39.45 秒/天",
    "CFG.REAL_SEC_PER_DAY = V03.YEAR_SEC / CFG.DAYS_PER_YEAR;   // ≈39.45 秒/天\n// r10：测试专用时钟覆盖（仅压测冒烟脚本设置 QM_TEST_SEC_PER_DAY，线上不设此环境变量则不生效）\nif (process.env.QM_TEST_SEC_PER_DAY) { const _spd = Number(process.env.QM_TEST_SEC_PER_DAY); if (_spd > 0) CFG.REAL_SEC_PER_DAY = _spd; }", '测试时钟 env');

/* C. 换算比函数 + apertureView */
rep("/** 仙窍品级容量（仙元池上限） */",
    "/** 仙元石换算比（r10）：1 颗仙元石 = N 颗本转仙元；六转青提 1:1，转数越高比例越高（七转 1:2、八转 1:4、九转 1:8）；凝结/吸收同比例 */\nfunction xyStoneRatioOf(p) { const m = (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 }; const z = Math.max(6, Math.min(9, (p && p.zhuan) || 6)); return Number(m[['六转', '七转', '八转', '九转'][z - 6]]) || 1; }\n/** 仙窍品级容量（仙元池上限） */", 'xyStoneRatioOf');

rep("    日产仙元: a.日产仙元 || g.日产仙元 || [10, 13],\n    仙元: p.xianyuan || 0, 仙元上限: p.xianyuanMax || 0,",
    "    月产仙元: a.月产仙元 || g.月产仙元 || [1, 2], 结算周期天: 30, 下次结算天: Math.max(0, 30 * (Math.floor(_day / 30) + 1) - _day),\n    仙元: p.xianyuan || 0, 仙元上限: p.xianyuanMax || 0,\n    仙元石: p.xianyuanStone || 0, 仙元石比: xyStoneRatioOf(p), 仙元石比表: (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 },", 'apertureView 月产/仙元石');
rep("    建筑: a.建筑 || [], 已挖: a.已挖 || [], 账本: a.账本 || { 仙元: 0, 昨日: 0, 累计: 0 },",
    "    建筑: a.建筑 || [], 已挖: a.已挖 || [], 账本: { 仙元: (a.账本 && a.账本.仙元) || 0, 上月: (a.账本 && (a.账本.上月 != null ? a.账本.上月 : a.账本.昨日)) || 0, 累计: (a.账本 && a.账本.累计) || 0 },", 'apertureView 账本');

/* D. apertureInit */
rep("  const g = (APERTURE_DOC.品级 || {})[品级] || (APERTURE_DOC.品级 || {}).小 || { 行: 24, 列: 32, 日产仙元: [10, 13], 初始仙元: 5 };",
    "  const g = (APERTURE_DOC.品级 || {})[品级] || (APERTURE_DOC.品级 || {}).小 || { 行: 24, 列: 32, 月产仙元: [1, 2], 初始仙元: 3 };", 'apertureInit fallback');
rep("  p.aperture = { 品级, seed, 行: g.行, 列: g.列, 日产仙元: g.日产仙元 || [10, 13],\n    位置: { 行: Math.floor(g.行 / 2), 列: Math.floor(g.列 / 2) },\n    建筑: [], 已挖: [], 账本: { 仙元: 0, 昨日: 0, 累计: 0 }, 灵田: [], 兽栏: [], 起: day, 核心蛊: [], 劫: { 地灾: 0, 天劫: 0 } };\n  p.xianyuan = Math.max(Number(p.xianyuan) || 0, g.初始仙元 || 5);\n  p.xianyuanMax = xyCapOf(p);",
    "  p.aperture = { 品级, seed, 行: g.行, 列: g.列, 月产仙元: g.月产仙元 || [1, 2],\n    位置: { 行: Math.floor(g.行 / 2), 列: Math.floor(g.列 / 2) },\n    建筑: [], 已挖: [], 账本: { 仙元: 0, 上月: 0, 累计: 0 }, 灵田: [], 兽栏: [], 起: day, 核心蛊: [], 劫: { 地灾: 0, 天劫: 0 }, 上次结算月: Math.floor(day / 30) };\n  p.xianyuan = Math.max(Number(p.xianyuan) || 0, g.初始仙元 || 3);\n  p.xianyuanStone = Math.max(0, Math.floor(Number(p.xianyuanStone) || 0));\n  p.xianyuanMax = xyCapOf(p);", 'apertureInit 对象');

/* E. apertureDaily → 月结 */
const i0 = b.indexOf('/** 仙窍日结（worldTick 调）：按品级区间 + seed 当日复算，不信客户端上报 */');
const i1 = b.indexOf('function apertureEnter(p) {');
if (i0 < 0 || i1 < 0) throw new Error('apertureDaily anchors');
const NEW_M = `/** 仙窍月结（r10，worldTick 调）：每 30 游戏天结算一次，按品级区间 + seed 当月复算，不信客户端上报
 *  月产 1~5 颗（仙元极稀有）：小 1–2 / 中 2–3 / 上 3–4 / 特等 4–5；不再是日结 */
function apertureDaily(p) {
  const a = p.aperture; if (!a) return;
  const day = Math.floor(WORLD.days || 0);
  const month = Math.floor(day / 30);
  if (a.上次结算月 == null && a.上次结算 != null) { a.上次结算月 = Math.floor(Number(a.上次结算) / 30); delete a.上次结算; }
  if (a.上次结算月 == null) a.上次结算月 = month;
  if (a.上次结算月 >= month) return;
  const from = Math.max(a.上次结算月, month - 120);   // 离线跨多月逐月补结，最多 120 月
  const g = (APERTURE_DOC.品级 || {})[a.品级] || {}; const rg = g.月产仙元 || a.月产仙元 || [1, 2];
  let total = 0, last = 0;
  a.账本 = a.账本 || { 仙元: 0, 上月: 0, 累计: 0 };
  for (let m = from + 1; m <= month; m++) {
    const h = apexHash(a.seed, m, 3);
    let gain = Math.round(rg[0] + (rg[1] - rg[0]) * h);
    gain = Math.max(1, Math.min(5, gain));
    total += gain; last = gain;
  }
  a.账本.上月 = last; a.账本.仙元 = (a.账本.仙元 || 0) + total; a.账本.累计 = (a.账本.累计 || 0) + total;
  p.xianyuanMax = xyCapOf(p);
  p.xianyuan = Math.min(p.xianyuanMax, (p.xianyuan || 0) + total);
  a.上次结算月 = month;
  log(p, '仙窍月结（第 ' + (month + 1) + ' 月）：+ ' + total + ' 仙元（' + (g.名 || a.品级) + ' 月产 ' + rg[0] + '~' + rg[1] + '，账本累计 ' + a.账本.累计 + '）');
}
`;
b = b.slice(0, i0) + NEW_M + b.slice(i1);
console.log('ok apertureDaily → 月结');

/* F. 放蛊日志 */
rep("本作日结 ' + p.aperture.日产仙元.join('~') + '）。你已踏入 六转·初阶",
    "本作月结 ' + p.aperture.月产仙元.join('~') + ' 颗/月）。你已踏入 六转·初阶", '放蛊日志 月结');

/* G. mine 一次性 + condense/absorb */
rep("        const pos = p.aperturePos || a.位置; const key = pos.行 + ',' + pos.列 + ':' + Math.floor(WORLD.days || 0);\n        const mineList = apexLayout(a.seed, a.行, a.列).矿;\n        if (!need(client, mineList.some(x => x.行 === pos.行 && x.列 === pos.列), '这里不是仙元矿脉（要站到矿脉格上才能挖）')) break;\n        if (!need(client, !(a.已挖 || []).includes(key), '这格矿脉今日已挖过，明日再来')) break;\n        a.已挖 = (a.已挖 || []).concat(key).slice(-400);",
    "        const pos = p.aperturePos || a.位置; const key = pos.行 + ',' + pos.列;\n        const mineList = apexLayout(a.seed, a.行, a.列).矿;\n        if (!need(client, mineList.some(x => x.行 === pos.行 && x.列 === pos.列), '这里不是仙元矿脉（要站到矿脉格上才能挖）')) break;\n        if (!need(client, !(a.已挖 || []).includes(key), '这格矿脉已采尽（矿脉每格一次性，不再生）')) break;\n        a.已挖 = (a.已挖 || []).concat(key).slice(-400);", 'mine 一次性');
rep("      if (op === 'build') {\n        if (!need(client, !!p.inAperture, '须先入仙窍')) break;",
    `      if (op === 'condense') {
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        const cost = n * ratio;
        if (!need(client, (p.xianyuan || 0) >= cost, '仙元不足：凝结 ' + n + ' 颗仙元石需 ' + cost + ' 仙元（当前 ' + (p.xianyuan || 0) + '）')) break;
        p.xianyuan -= cost; p.xianyuanStone = (p.xianyuanStone || 0) + n;
        log(p, '仙元凝结：-' + cost + ' 仙元 → 仙元石 +' + n + '（' + (p.zhuan || 6) + ' 转比例 1 石 = ' + ratio + ' 仙元）');
        savePlayer(p); push(p); break;
      }
      if (op === 'absorb') {
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        if (!need(client, (p.xianyuanStone || 0) >= n, '仙元石不足（有 ' + (p.xianyuanStone || 0) + '，需 ' + n + '）')) break;
        p.xianyuanMax = xyCapOf(p);
        const add = n * ratio;
        if (!need(client, (p.xianyuan || 0) + add <= p.xianyuanMax, '仙元池放不下：吸收 ' + n + ' 颗需 ' + add + ' 空间（当前 ' + (p.xianyuan || 0) + '/' + p.xianyuanMax + '）')) break;
        p.xianyuanStone -= n; p.xianyuan = (p.xianyuan || 0) + add;
        log(p, '吸收仙元石：-' + n + ' 石 → 仙元 +' + add + '（' + (p.zhuan || 6) + ' 转比例 1 石 = ' + ratio + ' 仙元）');
        savePlayer(p); push(p); break;
      }
      if (op === 'build') {
        if (!need(client, !!p.inAperture, '须先入仙窍')) break;`, 'condense/absorb');

/* H. tick 注释 */
rep("apertureDaily(p);   // 新系统·仙窍：日结产仙元（服务端复算）",
    "apertureDaily(p);   // 新系统·仙窍：月结产仙元（每 30 游戏天，服务端复算；r10 改为月结 1~5 颗）", 'tick 注释');

fs.writeFileSync(F, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('server r10 written LF=' + lf + ' len=' + b.length);