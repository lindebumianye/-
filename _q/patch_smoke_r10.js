const fs = require('fs');
const F = 'E:/压测/服_新系统/server/smoke-new-sys.js';
let s = fs.readFileSync(F, 'utf8');
function rep(a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' :: ' + label); s = s.split(a).join(b); console.log('ok', label); }

rep("env: Object.assign({}, process.env, { PORT: String(PORT), DB })",
    "env: Object.assign({}, process.env, { PORT: String(PORT), DB, QM_TEST_SEC_PER_DAY: '1' })", '测试时钟 env');

rep(`    chk(/今日已挖过/.test(cl.newErr()), '同一格矿脉每日只能挖一次');`,
`    chk(/已采尽/.test(cl.newErr()), '同一格矿脉采尽后不可再挖（r10 一次性）');
    // ⑥b 仙元石（r10）：六转 1:1 凝结/吸收、双向同比例、校验拦截
    const xyB = (cl.snap() && cl.snap().player.xianyuan) || 0;
    chk(cl.snap().player.aperture.仙元石比 === 1 && cl.snap().player.aperture.仙元石 === 0 && Array.isArray(cl.snap().player.aperture.月产仙元) && cl.snap().player.aperture.账本 && cl.snap().player.aperture.账本.上月 != null, '仙窍快照带 月产仙元/仙元石/仙元石比(六转 1:1)/账本.上月');
    cl.send({ type: 'aperture_action', op: 'condense', count: 2 });
    s = await cl.till(x => x.player.xianyuanStone === 2, 3000);
    chk(!!s && s.player.xianyuan === xyB - 2 && /仙元凝结/.test(cl.logs().slice(-2).join('|')), '凝结仙元石：消耗 2 仙元 → 仙元石 +2（六转 1:1）', cl.newErr());
    cl.send({ type: 'aperture_action', op: 'absorb', count: 1 });
    s = await cl.till(x => x.player.xianyuanStone === 1, 3000);
    chk(!!s && s.player.xianyuan === xyB - 1 && /吸收仙元石/.test(cl.logs().slice(-2).join('|')), '吸收仙元石：仙元石 -1 → 仙元 +1（六转 1:1）', cl.newErr());
    cl.send({ type: 'aperture_action', op: 'condense', count: 999 }); await sleep(250);
    chk(/仙元不足/.test(cl.newErr()), '凝结 999 颗 → 仙元不足被拦');
    cl.send({ type: 'aperture_action', op: 'absorb', count: 5 }); await sleep(250);
    chk(/仙元石不足/.test(cl.newErr()), '吸收 5 颗（只有 1 颗）→ 仙元石不足被拦');
    // ⑥c 月结（r10）：测试时钟 1 秒 = 1 游戏天，等跨过 30 天月界 → 账本 +1 次，增量在品级月产区间且 ≤5
    const _g = (AP.品级 || {})[s.player.aperture.品级] || {}; const _rg = _g.月产仙元 || [1, 2];
    const _acc0 = s.player.aperture.账本.累计, _xyA = s.player.xianyuan, _capA = s.player.xianyuanMax;
    s = await cl.till(x => x.player.aperture.账本.累计 > _acc0, 40000);
    const _d = s ? (s.player.aperture.账本.累计 - _acc0) : 0;
    chk(!!s && _d >= _rg[0] && _d <= _rg[1] && _d <= 5 && s.player.aperture.账本.上月 === _d && s.player.xianyuan === Math.min(_capA, _xyA + _d) && /仙窍月结/.test(cl.logs().slice(-3).join('|')), '仙元月结（' + s.player.aperture.品级 + '福地）：跨 30 游戏天 +' + _d + ' 仙元（区间 ' + _rg.join('~') + '，≤5，原著年产口径不按日发）', s ? cl.logs().slice(-2).join('|') : 'timeout');
    chk(s && s.player.aperture.下次结算天 >= 0 && s.player.aperture.下次结算天 <= 30, '下次月结倒计时字段存在（' + (s && s.player.aperture.下次结算天) + ' 日）');`, '仙元石 + 月结测试');

fs.writeFileSync(F, s, 'utf8');
console.log('smoke r10 patched');