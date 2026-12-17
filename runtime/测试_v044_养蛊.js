// v0.4.4 养蛊 / 真元软限制 · 纯逻辑回归
// 做法：从 server/index.js 里截出 CARE 代码块，在 vm 里用桩替换 E / CRAFT / log 后跑真实函数，
// 保证测的是仓库里那一份实现，不是复制品。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'index.js'), 'utf8');
const A = SRC.indexOf('// ===== v0.4.4：养蛊');
const B = SRC.indexOf('function settleCraftJobs(p)');
if (A < 0 || B < 0 || B < A) { console.error('FAIL 无法定位 CARE 代码块'); process.exit(1); }
const BLOCK = SRC.slice(A, B);

const CRAFT = JSON.parse(fs.readFileSync(path.join(__dirname, 'server', '自创蛊_运行时.json'), 'utf8'));
const logs = [];
// 桩：技能表只有四只，转数覆盖 1~3
const GU = {
  '月光蛊': { 转数: 1, 真元: 40, 伤害: 80 },
  '溪流蛊': { 转数: 1, 真元: 40, 伤害: 90 },
  '二转测试蛊': { 转数: 2, 真元: 60, 伤害: 210 },
  '三转测试蛊': { 转数: 3, 真元: 70, 伤害: 950 }
};
const E = {
  GU_SKILLS: GU,
  guRankOf: n => (GU[n] && GU[n].转数) || 1,
  guDamaged: () => false
};
const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '调参.json'), 'utf8'));
const ctx = { E, CRAFT, TUNING, console, Date, Math, Number, String, Object, Array, JSON, log: (p, s) => logs.push(s) };
vm.createContext(ctx);
vm.runInContext(BLOCK, ctx);

const { CARE, careMatch, careOf, careView, careCastPatch, feedGu, foodRank, foodTier, guZyCost, guDimsOf, matDimsOf, ownedGuOf } = ctx;

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? ' → ' + extra : '')); } };

console.log('== 1. 真元成本 = 蛊表真元（v0.4.13 起不再走转数曲线）==');
ok(guZyCost('月光蛊') === Number(GU['月光蛊'].真元), '一转蛊成本 = 蛊表 ' + GU['月光蛊'].真元, guZyCost('月光蛊'));
ok(guZyCost('二转测试蛊') === Number(GU['二转测试蛊'].真元), '二转蛊成本 = 蛊表 ' + GU['二转测试蛊'].真元, guZyCost('二转测试蛊'));
ok(guZyCost('三转测试蛊') === Number(GU['三转测试蛊'].真元), '三转蛊成本 = 蛊表 ' + GU['三转测试蛊'].真元, guZyCost('三转测试蛊'));
const cost1 = guZyCost('月光蛊'), cost3 = guZyCost('三转测试蛊');
for (const zy of [500, 600, 700]) {
  const n1 = Math.floor(zy / cost1), n3 = Math.floor(zy / cost3);
  ok(n1 >= 8 && n3 >= 5,
    '真元 ' + zy + ' 时：一转可放 ' + n1 + ' 次 / 三转可放 ' + n3 + ' 次（同一量级，不再有天壤之别）');
}

console.log('== 2. 释放时补丁（成本跟蛊表走 + 虚弱 15%）==');
const p1 = { accountId: 'T1', bag: ['月光蛊', '二转测试蛊'], refinedGu: ['月光蛊', '二转测试蛊'], inventory: {}, customGu: {}, zhuan: 1 };
const restore = careCastPatch(p1, ['月光蛊', '二转测试蛊']);
ok(GU['月光蛊'].真元 === Number(GU['月光蛊'].真元) && guZyCost('二转测试蛊') === Number(GU['二转测试蛊'].真元),
  '释放期成本仍等于蛊表真元（不再被转数曲线顶掉）');
ok(GU['月光蛊'].伤害 === 80, '饱食充足时不掉伤害');
restore();
ok(GU['月光蛊'].真元 === 40 && GU['二转测试蛊'].真元 === 60, '释放后技能表还原（不污染别人）', GU['月光蛊'].真元 + '/' + GU['二转测试蛊'].真元);

const p2 = { accountId: 'T2', bag: ['月光蛊'], refinedGu: ['月光蛊'], inventory: {}, customGu: {}, guCare: { '月光蛊': { 饱食: 10, 成长: 0, ts: Date.now(), day: 0, 计数: {} } } };
const r2 = careCastPatch(p2, ['月光蛊']);
ok(GU['月光蛊'].伤害 === 68, '饱食<30 → 伤害 −15%（80→68）', GU['月光蛊'].伤害);
r2();
ok(GU['月光蛊'].伤害 === 80, '还原伤害');

console.log('== 3. 饱食惰性衰减 ==');
const p3 = { inventory: {}, guCare: { '月光蛊': { 饱食: 100, 成长: 0, ts: Date.now() - 5 * 3600000, day: 0, 计数: {} } } };
ok(Math.abs(careOf(p3, '月光蛊').饱食 - 90) < 0.2, '5 小时不喂 → 100 掉到 90', careOf(p3, '月光蛊').饱食);
const p3b = { guCare: { '月光蛊': { 饱食: 3, 成长: 0, ts: Date.now() - 100 * 3600000 } } };
ok(careOf(p3b, '月光蛊').饱食 === 0, '衰减不会变负');

console.log('== 4. 喂食：喜食 / 能吃 / 拒食 / 档位 ==');
const p4 = { accountId: 'T4', bag: ['月光蛊'], refinedGu: ['月光蛊'], customGu: {}, inventory: { '月光': 5, '竹露': 5, '冰心': 5, '七种香料': 5 } };
const like = foodRank(p4, '月光蛊')[0].材料;
p4.inventory[like] = 5;
p4.guCare = { '月光蛊': { 饱食: 0, 成长: 0, ts: Date.now(), day: 0, 计数: {} } };
const rl = feedGu(p4, '月光蛊', like);
ok(rl.ok && rl.食性 === '喜食' && rl.饱食 === 40 && rl.成长 === 3, '第 1 名材料 → 喜食 +40 饱食 +3 成长', JSON.stringify(rl));
ok(p4.inventory[like] === 4, '材料扣 1 份');
const rank = foodRank(p4, '月光蛊');
const okMat = rank[10] && rank[10].材料;
p4.inventory[okMat] = (p4.inventory[okMat] || 0) + 2;
const ro = feedGu(p4, '月光蛊', okMat);
ok(ro.ok && ro.食性 === '能吃' && ro.成长 === 4, '第 11 名材料 → 能吃 +25 饱食 +1 成长', JSON.stringify(ro));
const rej = rank.find((r, i) => foodTier(i, r.匹配) === '拒食');
if (rej) {
  p4.inventory[rej.材料] = (p4.inventory[rej.材料] || 0) + 2;
  const had = p4.inventory[rej.材料];
  const rr = feedGu(p4, '月光蛊', rej.材料);
  ok(!rr.ok && p4.inventory[rej.材料] === had, '食谱外材料 → 拒食且不扣材料', rr.msg);
}
const bad = feedGu(p4, '月光蛊', '不存在的材料XYZ');
ok(!bad.ok, '非材料直接拒绝：' + bad.msg);

const p5 = { accountId: 'T5', bag: ['三转测试蛊'], refinedGu: ['三转测试蛊'], customGu: {}, inventory: { '月光': 9 } };
const r5 = feedGu(p5, '三转测试蛊', '月光');
ok(!r5.ok, '三转蛊喂一转材料 → 拒食（档位差太远）：' + r5.msg);

console.log('== 5. 每日次数 / 成长上限 ==');
const p6 = { accountId: 'T6', bag: ['月光蛊'], refinedGu: ['月光蛊'], customGu: {}, inventory: { [like]: 20 } };
let last = null;
for (let i = 0; i < 9; i++) { p6.guCare = p6.guCare || {}; careOf(p6, '月光蛊').饱食 = 0; last = feedGu(p6, '月光蛊', like); }
ok(!last.ok && /吃腻/.test(last.msg), '同种材料第 9 次被拦：' + last.msg);
const p7 = { accountId: 'T7', bag: ['月光蛊'], refinedGu: ['月光蛊'], customGu: {}, inventory: { [like]: 99 } };
p7.guCare = { '月光蛊': { 饱食: 0, 成长: 100, ts: Date.now(), day: 0, 计数: {} } };
const r7 = feedGu(p7, '月光蛊', like);
ok(r7.ok && r7.成长 === 100 && r7.上限 === 100, '一转成长上限 100，满了只顶饱', JSON.stringify(r7));
const p8 = { accountId: 'T8', bag: ['月光蛊'], refinedGu: ['月光蛊'], customGu: {}, inventory: { [like]: 99 } };
p8.guCare = { '月光蛊': { 饱食: 100, 成长: 100, ts: Date.now(), day: 0, 计数: {} } };
ok(!feedGu(p8, '月光蛊', like).ok, '饱食满 + 成长满 → 拒绝空喂');

console.log('== 6. careView（客户端详情卡数据） ==');
const p9 = { accountId: 'T9', bag: ['月光蛊', '二转测试蛊'], refinedGu: ['月光蛊'], customGu: {}, inventory: { '月光': 2 } };
const cv = careView(p9);
ok(cv['月光蛊'] && cv['二转测试蛊'], '空窍内外的蛊都进详情');
ok(cv['月光蛊'].喜食.length === 3 && cv['月光蛊'].喜食[0].材料 === '月光', '喜食前 3 名', JSON.stringify(cv['月光蛊'].喜食));
ok(cv['月光蛊'].真元 === Number(GU['月光蛊'].真元) && cv['二转测试蛊'].真元 === Number(GU['二转测试蛊'].真元),
  '详情卡直接给真元成本，且与蛊表一致', cv['月光蛊'].真元 + '/' + cv['二转测试蛊'].真元);
ok(cv['月光蛊'].转数 === 1 && cv['月光蛊'].上限 === 100, '转数与成长上限对齐');

console.log('== 7. 六维匹配口径 ==');
const g = guDimsOf({ customGu: {} }, '月光蛊');
const same = careMatch(g, matDimsOf('月光'));
ok(same > 0.9, '同主元素材料匹配 >0.9：' + same);
ok(Object.keys(CRAFT.材料).length === 187, '材料表 187 条，未新增材料');

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);