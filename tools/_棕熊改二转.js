// 棕熊本力蛊：四转 → 二转（用户定档）。同步图鉴 / 收录表 / 四至五转表。
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const read = f => JSON.parse(fs.readFileSync(ROOT + '/' + f, 'utf8').replace(/^\uFEFF/, ''));
const write = (f, o) => fs.writeFileSync(ROOT + '/' + f, JSON.stringify(o, null, 2) + '\n', 'utf8');
const NAME = '棕熊本力蛊';
const 落地 = 'engine GU_EQUIP use_once（server.gu_use → 永久力量 +30，用后消耗）';

/* 1. 修订图鉴数据 */
const C = read('修订图鉴数据.json');
const arr = Array.isArray(C.蛊虫) ? C.蛊虫 : Object.values(C.蛊虫);
const g = arr.find(x => x.名称 === NAME);
if (!g) throw new Error('图鉴里没找到 ' + NAME);
g.转数 = 2;
g.转数原文 = '二转';
g.收录册 = '一~三转';
g.真元 = 0;
g.真元说明 = '吞服即用，不占战斗回合，不消耗真元';
g.冷却 = 0;
g.类别 = '非战斗向';
g.状态 = '可用·非战斗';
g.校订状态 = '可用·非战斗';
g.落地 = 落地;
g.机制来源 = '原著 · 消耗类，永久增加一熊之力（考据补标·高）';
g.修订状态 = { 状态: '可用·非战斗', 类别: '非战斗向', 落地 };
write('修订图鉴数据.json', C);
console.log('图鉴：转数 4 → ' + g.转数 + '，收录册 ' + g.收录册);

/* 2. 修订蛊虫收录表 */
const L = read('修订蛊虫收录表.json');
const lg = L.蛊虫[NAME];
if (!lg) throw new Error('收录表里没找到 ' + NAME);
lg.转数原文 = '二转';
lg.类别 = '非战斗向';
lg.状态 = '可用·非战斗';
lg.落地 = 落地;
lg.词条 = '增幅';
lg.简介 = '使用后永久力量 +30，用后消耗自身，不占战斗回合，不消耗真元';
lg.战斗效果 = '永久力量 +30（用后蛊壳耗尽）';
lg.机制原文 = '〔来源〕原著｜〔消耗〕消耗类，永久增加一熊之力 ｜ 〔落地〕+30 永久力量，用后消耗自身，不占回合、不耗真元 ｜ 〔词条〕增幅：永久力量';
lg.备注 = '转数由四转下调为二转（用户定档）；效果按原著「永久增加一熊之力」实现为 +30 永久力量';
write('修订蛊虫收录表.json', L);
console.log('收录表：转数原文 → ' + lg.转数原文);

/* 3. 四至五转蛊虫表：二转的蛊不该留在 4~5 转册里 */
const D = read('四至五转蛊虫表.json');
const before = D.蛊虫.length;
D.蛊虫 = D.蛊虫.filter(x => x && x.名称 !== NAME);
write('四至五转蛊虫表.json', D);
console.log('四至五转表：' + before + ' → ' + D.蛊虫.length + '（移出 ' + NAME + '）');

/* 4. 回显 */
const C2 = read('修订图鉴数据.json');
const a2 = Array.isArray(C2.蛊虫) ? C2.蛊虫 : Object.values(C2.蛊虫);
const by = {}; a2.forEach(x => { const z = Number(x.转数) || 0; by[z] = (by[z] || 0) + 1; });
console.log('图鉴总数 ' + a2.length + '，按转数 ' + JSON.stringify(by));