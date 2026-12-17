const fs = require('fs');
const F = 'E:/安卓工程/server/index.js';
let raw = fs.readFileSync(F, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, c, label) { const n = b.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' :: ' + label); b = b.split(a).join(c); console.log('ok', label); }

rep("/** 仙元石换算比（r10）：1 颗仙元石 = N 颗本转仙元；六转青提 1:1，转数越高比例越高（七转 1:2、八转 1:4、九转 1:8）；凝结/吸收同比例 */",
    "/** 仙元石换算比（r10，口径订正）：每 1 颗本转仙元可凝结 N 颗仙元石；六转 1 青提仙元 = 1 仙元石（1:1），七转 1 红枣仙元 = 2 仙元石（即 1 石 = 0.5 颗七转仙元），八转 1 = 4 石（0.25 颗），九转 1 = 8 石（0.125 颗）；凝结/吸收同比例 */", '比例注释');

rep(`      if (op === 'condense') {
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
      }`,
`      if (op === 'condense') {
        // count = 消耗的本转仙元颗数（默认 1）→ 得 count×ratio 颗仙元石（六转 1 仙元 → 1 石；七转 1 仙元 → 2 石）
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        const grant = n * ratio;
        if (!need(client, (p.xianyuan || 0) >= n, '仙元不足：凝结需 ' + n + ' 颗本转仙元（当前 ' + (p.xianyuan || 0) + '）')) break;
        p.xianyuan -= n; p.xianyuanStone = (p.xianyuanStone || 0) + grant;
        log(p, '仙元凝结：-' + n + ' 仙元 → 仙元石 +' + grant + '（' + (p.zhuan || 6) + ' 转比例 1 颗本转仙元 = ' + ratio + ' 颗仙元石）');
        savePlayer(p); push(p); break;
      }
      if (op === 'absorb') {
        // count = 换回的本转仙元颗数（默认 1）← 耗 count×ratio 颗仙元石（六转 1 石 → 1 仙元；七转 2 石 → 1 仙元）
        const ratio = xyStoneRatioOf(p);
        const n = Math.max(1, Math.min(99, Math.floor(Number(msg.count) || 1)));
        const cost = n * ratio;
        if (!need(client, (p.xianyuanStone || 0) >= cost, '仙元石不足（有 ' + (p.xianyuanStone || 0) + '，吸收 ' + n + ' 颗本转仙元需 ' + cost + ' 颗仙元石）')) break;
        p.xianyuanMax = xyCapOf(p);
        if (!need(client, (p.xianyuan || 0) + n <= p.xianyuanMax, '仙元池放不下：吸收 ' + n + ' 颗需 ' + n + ' 空间（当前 ' + (p.xianyuan || 0) + '/' + p.xianyuanMax + '）')) break;
        p.xianyuanStone -= cost; p.xianyuan = (p.xianyuan || 0) + n;
        log(p, '吸收仙元石：-' + cost + ' 石 → 仙元 +' + n + '（' + (p.zhuan || 6) + ' 转比例 ' + ratio + ' 颗仙元石 = 1 颗本转仙元）');
        savePlayer(p); push(p); break;
      }`, 'condense/absorb 方向订正');

rep("    仙元石: p.xianyuanStone || 0, 仙元石比: xyStoneRatioOf(p), 仙元石比表: (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 },",
    "    仙元石: p.xianyuanStone || 0, 仙元石比: xyStoneRatioOf(p), 仙元石比单位: '每 1 颗本转仙元可凝结的仙元石颗数', 仙元石比表: (ASCEND_DOC.仙元 || {}).仙元石比 || { 六转: 1, 七转: 2, 八转: 4, 九转: 8 },", 'view 仙元石比单位');
fs.writeFileSync(F, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('server r10b written');