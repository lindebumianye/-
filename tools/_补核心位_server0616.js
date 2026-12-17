// 0616n：服务端补丁 —— 杀招核心位文案（去掉「核心蛊」称谓）+ 去掉放蛊「核心蛊」设定
// 用法：node tools/_补核心位_server0616.js <index.js 路径> [--online]
//   --online：线上 v0.5.58 基线（无升仙/放蛊/新系统），只打 3 处杀招文案 + 1 处注释
const fs = require('fs');
const file = process.argv[2];
const online = process.argv.includes('--online');
let raw = fs.readFileSync(file, 'utf8');
const hadCRLF = /\r\n/.test(raw);
let s = raw.replace(/\r\n/g, '\n');
const log = [];

function rep(name, from, to) {
  const c = s.split(from).length - 1;
  if (c !== 1) throw new Error('[' + name + '] 锚点出现 ' + c + ' 次（应为 1）：' + JSON.stringify(from.slice(0, 100)));
  s = s.replace(from, () => to);
  log.push(name);
}

function delLine(name, sub) {
  const re = new RegExp('^[ \\t]*' + sub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\n', 'gm');
  const m = s.match(re);
  if (!m || m.length !== 1) throw new Error('[' + name + '] 整行锚点出现 ' + (m ? m.length : 0) + ' 次（应为 1）：' + JSON.stringify(sub));
  s = s.replace(re, '');
  log.push(name);
}

/* ---------- 一、杀招文案：核心蛊 → 核心位 ---------- */
rep('说明',
`        说明: '阶段3i：二转解锁推演；核心蛊+至少2辅助蛊可推演（1 游戏天）；完成命名后收录，战斗中可释放' });`,
`        说明: '阶段3i：二转解锁推演；核心位 1 只 + 至少 2 只辅助蛊可推演（1 游戏天）；完成命名后收录，战斗中可释放' });`);

rep('deduce-msg',
`      if (!need(client, slots[0] && aux.length >= 2, '需放入核心蛊 + 至少 2 个辅助蛊才能推演')) break;`,
`      if (!need(client, slots[0] && aux.length >= 2, '需在核心位放入 1 只蛊 + 至少 2 只辅助蛊才能推演')) break;`);

rep('comment-3h',
`// 3h：杀招推演槽位老档兜底（核心蛊 1 + 辅助蛊 9）`,
`// 3h：杀招推演槽位老档兜底（核心位 1 + 辅助蛊 9）`);

if (online) {
  if (s.indexOf('核心蛊') >= 0) throw new Error('online 版仍残留「核心蛊」：' + s.slice(Math.max(0, s.indexOf('核心蛊') - 40), s.indexOf('核心蛊') + 20));
  fs.writeFileSync(file, hadCRLF ? s.replace(/\n/g, '\r\n') : s, 'utf8');
  console.log('OK', log.length, '处 →', file, hadCRLF ? '(CRLF)' : '(LF)');
  process.exit(0);
}

/* ---------- 二、本地新系统注释：核心蛊 → 核心位 ---------- */
rep('c-soul1',
`/* 新系统·魂魄赋能：核心蛊为魂道蛊 → 该杀招按魂伤结算（吃双方魂档差加伤/减伤） */`,
`/* 新系统·魂魄赋能：核心位为魂道蛊 → 该杀招按魂伤结算（吃双方魂档差加伤/减伤） */`);

rep('c-soul2',
`/* 新系统·魂魄赋能（2026-12-16）：杀招核心蛊为魂道蛊 → 主伤害按魂伤结算——`,
`/* 新系统·魂魄赋能（2026-12-16）：杀招核心位为魂道蛊 → 主伤害按魂伤结算——`);

rep('c-r8a',
`核心蛊流派决定吃哪一道的流派加成（如核心蛊为冰道蛊`,
`核心位流派决定吃哪一道的流派加成（如核心位为冰道蛊`);

rep('c-r8a2',
`核心蛊名带「龙」→ 吃龙魂；`,
`核心位蛊名带「龙」→ 吃龙魂；`);

rep('c-r8b',
`// r8：非魂道核心杀招 → 同口径吃「核心流派」魂形态加成 + 龙魂（核心蛊带龙）+`,
`// r8：非魂道核心杀招 → 同口径吃「核心流派」魂形态加成 + 龙魂（核心位带龙）+`);

/* ---------- 三、去掉放蛊「核心蛊」设定 ---------- */
delLine('apertureView', '核心蛊: a.核心蛊 || [],');

rep('apertureInit',
`灵田: [], 兽栏: [], 起: day, 核心蛊: [], 劫: { 地灾: 0, 天劫: 0 }`,
`灵田: [], 兽栏: [], 起: day, 劫: { 地灾: 0, 天劫: 0 }`);

rep('fanggu-cores',
`        /* r9：放蛊 = 本命蛊先投 + 可选核心蛊 0~2 只后投（稳住仙窍）；核心蛊从背包取出、记入仙窍.核心蛊 */
        const cores = Array.isArray(msg.cores) ? msg.cores.map(String).filter(function (x) { return !!x; }) : [];
        if (!need(client, cores.length <= 2, '核心蛊最多再投 2 只（本命蛊先投，核心蛊后投）')) break;
        if (!need(client, new Set(cores).size === cores.length, '核心蛊不可重复')) break;
        if (!need(client, !cores.includes(p.benming), '本命蛊已先投，不能再作为核心蛊')) break;
        if (!need(client, cores.every(function (n) { return (p.bag || []).includes(n); }), '核心蛊须在背包里：' + cores.join('、'))) break;
`,
`        /* 放蛊 = 本命蛊投入混元三色气团凝仙窍（只投本命蛊，不再往窍里另放蛊；旧客户端若仍发来 msg.cores 一律忽略，不扣背包） */
`);

rep('fanggu-apply',
`        for (const cn of cores) { const ci = (p.bag || []).indexOf(cn); if (ci >= 0) p.bag.splice(ci, 1); }
        p.aperture.核心蛊 = cores.slice();
        recalcStats(p);`,
`        recalcStats(p);`);

rep('fanggu-log',
` + (cores.length ? ('续投核心蛊 ' + cores.map(function (x) { return '【' + x + '】'; }).join('') + ' 稳住仙窍。') : '') + '判定：'`,
` + '判定：'`);

if (s.indexOf('核心蛊') >= 0) {
  const k = s.indexOf('核心蛊');
  throw new Error('仍残留「核心蛊」@' + k + '：' + JSON.stringify(s.slice(Math.max(0, k - 60), k + 30)));
}
fs.writeFileSync(file, hadCRLF ? s.replace(/\n/g, '\r\n') : s, 'utf8');
console.log('OK', log.length, '处 →', file, hadCRLF ? '(CRLF)' : '(LF)');