const fs = require('fs');
const F = 'E:/压测/服_新系统/server/smoke-new-sys.js';
let s = fs.readFileSync(F, 'utf8');
function rep(a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label); s = s.split(a).join(b); console.log('ok', label); }

/* mkPlayer 加 狼魂蛊（用于顶替测试）与 soulForms */
rep("bag: ['驭兽蛊', '小魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊'], equipped: ['驭兽蛊'],",
    "bag: ['驭兽蛊', '小魂蛊', '狼魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊'], equipped: ['驭兽蛊'],", 'mkPlayer bag 加狼魂蛊');

/* 替掉原「已铭刻 9 条再使用被拦」→ r9 顶替流程 */
rep(`  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  chk(/上限 9/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9 && cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 2, '已铭刻 9 条再使用被拦：背包不扣、记录不加', cl.errs().slice(-1)[0]);`,
`  // ②r9 满 9 条：不指定顶替 → 拦；指定 replace=0 用狼魂蛊顶替第 1 条 → 成功；不可撤回（无撤回意图）
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  chk(/不可撤回/.test(cl.newErr()) && /顶替/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9 && cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 2, '已满 9 条再使用且未指定顶替 → 被拦：不可撤回、只能顶替；背包不扣', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊', replace: 0 }); await sleep(350);
  let sfR = (cl.snap() && cl.snap().player.soul.魂形态) || {};
  let rIce = (sfR.记录 || []).find(x => x.蛊 === '冰魂蛊') || {}, rWolf = (sfR.记录 || []).find(x => x.蛊 === '狼魂蛊') || {};
  chk(sfR.已用 === 9 && rIce.次数 === 8 && rIce.满额 === false && Math.abs(rIce.加成 - 0.12) < 1e-9 && rWolf.次数 === 1 && Math.abs(rWolf.加成 - 0.015) < 1e-9 && sfR.记录原样[0] === '狼魂蛊' && cl.snap().player.bag.filter(n => n === '狼魂蛊').length === 0, '满 9 条用【狼魂蛊】顶替第 1 条：冰魂 9→8（+12%，满额失效）、狼魂 +1 条（+1.5%），狼魂蛊从背包消耗', JSON.stringify({ 冰: rIce, 狼: rWolf, err: cl.errs().slice(-1)[0] }));
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊' }); await sleep(250);
  chk(/背包里没有/.test(cl.newErr()), '顶替用的魂形蛊不在背包 → 被拦', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊', replace: 1 }); await sleep(250);
  chk(/本来就是/.test(cl.newErr()), '用同一种魂形蛊顶替自己 → 被拦（顶替无意义）', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_remove', index: 0 }); await sleep(250);
  chk(/未知意图/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9, '不存在「撤回魂形态」意图（soul_form_remove 未知意图，铭刻仍 9 条）', cl.errs().slice(-1)[0]);`, 'r9 顶替测试段');

/* 升仙前快照断言：纳气提示字与新字段 */
rep("  chk(s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.ok === true, '升仙前置满足（人气 ' + (s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.人气) + '）', JSON.stringify(s.player.ascend && s.player.ascend.前置));",
`  chk(s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.ok === true, '升仙前置满足（人气 ' + (s.player.ascend && s.player.ascend.前置 && s.player.ascend.前置.人气) + '）', JSON.stringify(s.player.ascend && s.player.ascend.前置));
  const _srvTxt = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
  chk(/人气过重 → 自爆/.test(_srvTxt) && /天气过多 → 消融成空/.test(_srvTxt) && /地气过浓 → 化石窒息/.test(_srvTxt), '纳气失衡三类文案（原著：自爆 / 消融成空 / 化石窒息）已入服务端');
  chk(/ascendBalancedOf\\(a, bw\\)/.test(_srvTxt) && /ascendGradeOf\\(p, avg\\)/.test(_srvTxt), '纳气平衡条件（三气≥50 且极差≤带宽）与品级评分 v2 已入服务端');`, '服务端静态断言');

/* 纳气过程中检查 步2 的极差/均量/预估字段 */
rep("    const g = ['天气', '地气', '人气'].sort((x, y) => a.纳气[x] - a.纳气[y])[0];",
`    if (!globalThis.__sawMid) { const _vv = s.player.ascend; if (_vv && _vv.步 === 2 && _vv.极差 != null && _vv.均量 != null && _vv.预估) { globalThis.__sawMid = true; chk(['小', '中', '上', '特等'].includes(_vv.预估) && _vv.可放蛊 === false, '纳气中快照带 极差/均量/预估品级（当前预估：' + _vv.预估 + '福地）'); } }
    const g = ['天气', '地气', '人气'].sort((x, y) => a.纳气[x] - a.纳气[y])[0];`, '纳气中快照字段');

/* 放蛊：核心蛊校验 + 选择 2 只核心蛊 */
rep(`    // ⑤ 放蛊 → 六转
    cl.send({ type: 'ascend_step', op: '放蛊' });
    s = await cl.till(x => x.player.zhuan === 6, 3000);`,
`    // ⑤ 放蛊（r9）：核心蛊最多 2 只、须在背包；本命蛊先投 + 2 只核心蛊后投
    chk(!!s && s.player.ascend.可放蛊 === true && s.player.ascend.预估 && s.player.ascend.均量 >= 50, '三气平衡后可放蛊：预估 ' + s.player.ascend.预估 + '福地（均量 ' + s.player.ascend.均量 + '）');
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['小魂蛊', '冰魂蛊', '狼魂蛊'] }); await sleep(300);
    chk(/最多再投 2 只/.test(cl.newErr()), '放蛊核心蛊超过 2 只 → 被拦', cl.errs().slice(-1)[0]);
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['不存在的蛊'] }); await sleep(250);
    chk(/须在背包里/.test(cl.newErr()), '核心蛊不在背包 → 被拦', cl.errs().slice(-1)[0]);
    cl.send({ type: 'ascend_step', op: '放蛊', cores: ['小魂蛊', '冰魂蛊'] });
    s = await cl.till(x => x.player.zhuan === 6, 3000);`, '放蛊核心蛊测试');

/* 放蛊成功后的断言补充：核心蛊入仙窍、福地新字段 */
rep("    chk(s.player.aperture.行 === g.行 && s.player.aperture.列 === g.列, '仙窍尺寸按品级：' + s.player.aperture.品级 + ' → ' + g.行 + '×' + g.列);",
`    chk(s.player.aperture.行 === g.行 && s.player.aperture.列 === g.列, '仙窍尺寸按品级：' + s.player.aperture.品级 + ' → ' + g.行 + '×' + g.列);
    chk(JSON.stringify(s.player.aperture.核心蛊) === JSON.stringify(['小魂蛊', '冰魂蛊']) && !s.player.bag.includes('小魂蛊') && s.player.bag.filter(n => n === '冰魂蛊').length === 1, '核心蛊 2 只已投入仙窍（记入 核心蛊、从背包取出）', JSON.stringify({ c: s.player.aperture.核心蛊, bag: s.player.bag }));
    chk(s.player.aperture.光阴支流 === g.光阴支流 && s.player.aperture.时光流速 === g.时光流速 && s.player.aperture.仙元名 === '青提仙元' && s.player.aperture.原著年产 === g.原著年产, '福地详情：' + s.player.aperture.光阴支流 + ' · 时光流速 1:' + s.player.aperture.时光流速 + ' · 青提仙元（原著年产 ' + s.player.aperture.原著年产 + '）');
    chk(s.player.aperture.灾劫 && s.player.aperture.灾劫.转 === 6 && /10 年/.test(s.player.aperture.灾劫.规则.六转.地灾 || '') && /100 年/.test(s.player.aperture.灾劫.规则.六转.天劫 || '') && s.player.aperture.灾劫.距地灾天 > 0 && typeof s.player.aperture.灾劫.距天劫天 === 'number', '灾劫进度：六转 地灾每10年/天劫每100年，距下次地灾 ' + s.player.aperture.灾劫.距地灾天 + ' 日');
    chk(/放蛊.*本命蛊【驭兽蛊】投入|凡窍已碎、仙窍生成/.test(cl.logs().slice(-8).join('|')), '放蛊日志：本命蛊先投 + 核心蛊稳窍', cl.logs().slice(-3).join('|'));`, '放蛊成功断言补充');

/* 原 升仙后魂形态 9/9 断言：顶替后冰魂 8 只 + 狼魂 1 只，加成 12% + 1.5% */
rep("    chk(!!s && s.player.soul.魂形态 && s.player.soul.魂形态.已用 === 9 && Math.abs(s.player.soul.魂形态.记录[0].加成 - 0.18) < 1e-9, '升仙（碎窍/纳气/放蛊）后魂魄魂形态记录原样保留：9/9、+18%');",
`    chk(!!s && s.player.soul.魂形态 && s.player.soul.魂形态.已用 === 9 && (s.player.soul.魂形态.记录 || []).find(x => x.蛊 === '冰魂蛊').次数 === 8 && (s.player.soul.魂形态.记录 || []).find(x => x.蛊 === '狼魂蛊').次数 === 1, '升仙（碎窍/纳气/放蛊）后魂魄魂形态记录原样保留：9/9（冰魂×8 + 狼魂×1，顶替结果保留）');`, '升仙后魂形态断言');

fs.writeFileSync(F, s, 'utf8');
console.log('smoke r9 written len=' + s.length);