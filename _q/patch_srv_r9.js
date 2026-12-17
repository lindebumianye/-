const fs = require('fs');
const SF = 'E:/安卓工程/server/index.js';
let raw = fs.readFileSync(SF, 'utf8');
const lf = !raw.includes('\r\n');
let s = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label + ' :: ' + a.slice(0, 60)); s = s.split(a).join(b); console.log('ok', label); }

/* ---------- A. 魂形蛊：可顶替不可撤回 ---------- */
rep(`      p.soulForms = Array.isArray(p.soulForms) ? p.soulForms.slice(0, 9) : [];
      if (!need(client, p.soulForms.length < 9, '魂魄已铭刻 9 道魂形态（上限 9 只）：不能再使用魂形态蛊')) break;
      // 一次性：从背包移除一只；若曾炼化也一并移除（图鉴收录不动）
      const bi = p.bag.indexOf(gn); if (bi >= 0) p.bag.splice(bi, 1);
      if (Array.isArray(p.refinedGu)) { const ri = p.refinedGu.indexOf(gn); if (ri >= 0) p.refinedGu.splice(ri, 1); }
      p.soulForms.push(gn);
      const st = E.soulFormState(p);
      const rec = (st.记录.find(x => x.蛊 === gn)) || { 文本: '', 加成: 0.015, 次数: 1, 满额: false };
      log(p, '使用【' + gn + '】（一次性）→ 魂魄铭刻魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : ''));
      client.send({ type: 'toast', ms: 4600, msg: '【' + gn + '】已使用：魂形态【' + sh.形 + '】铭刻 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : '') });`,
`      /* r9：魂形态铭刻可以被【顶替】但绝不【撤回】——没有任何移除铭刻的入口；满 9 条后只能用新魂形蛊顶替旧的一条 */
      p.soulForms = Array.isArray(p.soulForms) ? p.soulForms.slice(0, 9) : [];
      const _full = p.soulForms.length >= 9;
      let _repIdx = -1, _oldGu = '';
      if (_full) {
        const rp = msg.replace;
        if (!need(client, rp != null && Number.isInteger(Number(rp)) && Number(rp) >= 0 && Number(rp) < 9, '魂魄已铭刻 9 条（上限 9）：不可撤回，只能用新魂形蛊顶替——请选择要顶替的一条（replace=0~8）')) break;
        _repIdx = Number(rp); _oldGu = p.soulForms[_repIdx];
        if (!need(client, _oldGu !== gn, '第 ' + (_repIdx + 1) + ' 条本来就是【' + gn + '】，顶替无意义（换一条顶替，或换一只魂形蛊）')) break;
      }
      // 一次性：从背包移除一只；若曾炼化也一并移除（图鉴收录不动）
      const bi = p.bag.indexOf(gn); if (bi >= 0) p.bag.splice(bi, 1);
      if (Array.isArray(p.refinedGu)) { const ri = p.refinedGu.indexOf(gn); if (ri >= 0) p.refinedGu.splice(ri, 1); }
      if (_full) p.soulForms[_repIdx] = gn; else p.soulForms.push(gn);
      const st = E.soulFormState(p);
      const rec = (st.记录.find(x => x.蛊 === gn)) || { 文本: '', 加成: 0.015, 次数: 1, 满额: false };
      const _oldSh = (E.SOUL_SHAPES && E.SOUL_SHAPES[_oldGu] && E.SOUL_SHAPES[_oldGu].形) || _oldGu;
      log(p, _full
        ? ('用【' + gn + '】（一次性）顶替第 ' + (_repIdx + 1) + ' 条铭刻【' + _oldSh + '】→ 现为魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : ''))
        : ('使用【' + gn + '】（一次性）→ 魂魄铭刻魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : '')));
      client.send({ type: 'toast', ms: 4600, msg: _full
        ? ('【' + gn + '】已顶替第 ' + (_repIdx + 1) + ' 条【' + _oldSh + '】：魂形态 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : ''))
        : ('【' + gn + '】已使用：魂形态【' + sh.形 + '】铭刻 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : '')) });`, 'A soul_form_use 顶替');

/* ---------- B. 升仙辅助函数（r9 细化） ---------- */
rep(`function ascendPrecheck(p) {`,
`/* ===== r9 升仙细化（照原著）：纳气平衡 / 品级评分 / 福地信息 ===== */
/** 纳气带宽：5 + floor(人气/40)（人气越高，三气可容忍的差距越大） */
function ascendBandOf(人气) { return 5 + Math.floor((Number(人气) || 0) / 40); }
/** 三气极差 */
function ascendSpreadOf(a) { const n = (a && a.纳气) || {}; const vs = [n.天气 || 0, n.地气 || 0, n.人气 || 0]; return Math.max.apply(null, vs) - Math.min.apply(null, vs); }
/** 三气均量（「融合的天地人三气越多，福地越高等」） */
function ascendAvgOf(a) { const n = (a && a.纳气) || {}; return ((n.天气 || 0) + (n.地气 || 0) + (n.人气 || 0)) / 3; }
/** 平衡：三气都 ≥ 50 且极差 ≤ 带宽（之后即可放蛊） */
function ascendBalancedOf(a, bw) { const n = (a && a.纳气) || {}; const vs = [n.天气 || 0, n.地气 || 0, n.人气 || 0]; return Math.min.apply(null, vs) >= 50 && (Math.max.apply(null, vs) - Math.min.apply(null, vs)) <= bw; }
/** 品级评分 v2：0.30×人气/阈值 + 0.15×魂魄档/4 + 0.15×资质(seaRatio 归一) + 0.40×纳气均量/100；十绝体直判特等 */
function ascendGradeOf(p, avg) {
  const rq = renqiOf(p), th = (ASCEND_DOC.前置 || {}).人气阈值 || 110;
  const st = E.soulTier(soulOf(p));
  const zz = E.clamp((((Number(p.seaRatio) || 0.5) - 0.3) / 0.5), 0, 1);
  const score = 0.30 * Math.min(1, rq / th) + 0.15 * Math.min(1, st / 4) + 0.15 * zz + 0.40 * Math.min(1, (Number(avg) || 0) / 100);
  const J = ASCEND_DOC.品级判定 || {};
  const T = { 特等: (J.特等 && J.特等.分 && J.特等.分[0]) || 0.75, 上: (J.上 && J.上.分 && J.上.分[0]) || 0.55, 中: (J.中 && J.中.分 && J.中.分[0]) || 0.36 };
  let 品级 = score >= T.特等 ? '特等' : score >= T.上 ? '上' : score >= T.中 ? '中' : '小';
  if (String(p.physique || '').indexOf('十绝') >= 0) 品级 = '特等';
  return { 品级, 分: Math.round(score * 1000) / 1000 };
}
function ascendPrecheck(p) {`, 'B 辅助函数');

/* ---------- C. ascendView：附带 平衡/极差/均量/预估 ---------- */
rep(`  const a = p.ascend;
  return { 步: a.步, 纳气: a.纳气 || null, 带宽: a.带宽 || 0, 品级: a.品级 || '', 师法: a.师法 || '',
    完成: (a.步 || 1) >= 5, 人气: renqiOf(p), 前置: (a.步 || 1) === 1 ? ascendPrecheck(p) : null };`,
`  const a = p.ascend;
  const _avg = ascendAvgOf(a), _sp = ascendSpreadOf(a), _bw = a.带宽 || ascendBandOf(renqiOf(p));
  const _v = { 步: a.步, 纳气: a.纳气 || null, 带宽: _bw, 品级: a.品级 || '', 师法: a.师法 || '',
    完成: (a.步 || 1) >= 5, 人气: renqiOf(p), 前置: (a.步 || 1) === 1 ? ascendPrecheck(p) : null };
  if ((a.步 || 0) === 2 || (a.步 || 0) === 3) { _v.极差 = _sp; _v.均量 = Math.round(_avg * 10) / 10; _v.可放蛊 = (_bw ? ascendBalancedOf(a, _bw) : false); _v.预估 = ascendGradeOf(p, _avg).品级; }
  return _v;`, 'C ascendView');

/* ---------- D1. 纳气 handler ---------- */
rep(`        const a = p.ascend; const add = 1 + randInt(3);
        a.纳气[gas] = Math.min(100, a.纳气[gas] + add);
        const bw = a.带宽 || 5, lo = 45 - bw, hi = 55 + bw;
        const g3 = ['天气', '地气', '人气'].map(k => k + ' ' + a.纳气[k]).join(' / ');
        log(p, '纳气·' + gas + ' +' + add + ' → ' + g3);
        // 失衡：任一气超界 100 或 三气极差 > 40 → 被同化（重伤 + 35% 身死，重来）
        const vs = ['天气', '地气', '人气'].map(k => a.纳气[k]);
        if (Math.max.apply(null, vs) >= 100 || (Math.max.apply(null, vs) - Math.min.apply(null, vs)) > 42) {
          p.hp = 0; p.koPending = true; p.koUntilDays = (WORLD.days || 0) + (CFG.KO_DAYS || 1); p.fight = null; p.waitingAction = false;
          let died = false;
          if (rng() < 0.35) { died = true; p.deadPardon = true; p.stones = Math.max(0, Math.round((p.stones || 0) * 0.9)); }
          a.纳气 = { 天气: 0, 地气: 0, 人气: 0 };
          log(p, '💥 三气失衡！你被天地之气同化冲垮（重伤' + (died ? '，地府走了一遭，掉 10% 元石后醒来' : '') + '），三气清零，纳气重来');
        } else if (vs.every(v => v >= lo && v <= hi)) {
          a.步 = 3;
          log(p, '✅ 三气平衡（各落在 ' + lo + '~' + hi + '）！可以【放蛊】凝仙窍了');
        }
        savePlayer(p); push(p); break;`,
`        const a = p.ascend; const add = 1 + randInt(3);
        a.纳气[gas] = Math.min(100, a.纳气[gas] + add);
        const bw = a.带宽 || ascendBandOf(renqiOf(p));
        const g3 = ['天气', '地气', '人气'].map(k => k + ' ' + a.纳气[k]).join(' / ');
        log(p, '纳气·' + gas + ' +' + add + ' → ' + g3);
        // r9 照原著：失衡三类——人气稍重→自爆；天气稍多→消融成空；地气稍浓→化石窒息
        const vs = ['天气', '地气', '人气'].map(k => a.纳气[k]);
        const mx = Math.max.apply(null, vs), mn = Math.min.apply(null, vs);
        if (mx >= 100 || (mx - mn) > 42) {
          const dom = ['人气', '天气', '地气'].find(k => a.纳气[k] === mx) || '人气';
          const kind = dom === '人气' ? '人气过重 → 自爆' : dom === '天气' ? '天气过多 → 消融成空' : '地气过浓 → 化石窒息';
          p.hp = 0; p.koPending = true; p.koUntilDays = (WORLD.days || 0) + (CFG.KO_DAYS || 1); p.fight = null; p.waitingAction = false;
          let died = false;
          if (rng() < 0.35) { died = true; p.deadPardon = true; p.stones = Math.max(0, Math.round((p.stones || 0) * 0.9)); }
          a.纳气 = { 天气: 0, 地气: 0, 人气: 0 };
          log(p, '💥 三气失衡·' + kind + '！（重伤' + (died ? '，地府走了一遭，掉 10% 元石后醒来' : '') + '），三气清零，纳气重来');
        } else if (ascendBalancedOf(a, bw)) {
          a.步 = 3;
          log(p, '✅ 三气平衡（三气均 ≥ 50 且极差 ≤ 带宽 ' + bw + '）！可以【放蛊】凝仙窍了（当前预估：' + ascendGradeOf(p, ascendAvgOf(a)).品级 + '福地）');
        }
        savePlayer(p); push(p); break;`, 'D1 纳气');

/* ---------- D2. 放蛊 handler ---------- */
rep(`        const a = p.ascend;
        if (!need(client, !!p.benming, '放蛊须有本命蛊')) break;
        // 品级判定：0.4×人气/阈值 + 0.25×魂魄档/4 + 0.35×资质(0.5)
        const rq = renqiOf(p), th = (ASCEND_DOC.前置 || {}).人气阈值 || 110;
        const st = E.soulTier(soulOf(p));
        const score = Math.min(1, 0.4 * Math.min(1, rq / th) + 0.25 * Math.min(1, st / 4) + 0.35 * 0.5);
        const J = ASCEND_DOC.品级判定 || { 小: { 分: [0, 0.24] }, 中: { 分: [0.24, 0.5] }, 上: { 分: [0.5, 0.78] }, 特等: { 分: [0.78, 1.01] } };
        const 品级 = score >= (J.特等.分[0]) ? '特等' : score >= J.上.分[0] ? '上' : score >= J.中.分[0] ? '中' : '小';
        p.zhuan = 6; p.xiao = 0; p.exp = 0; p.expNeed = E.nextExpNeed(6, 0);
        apertureInit(p, 品级);
        a.步 = 4; a.品级 = 品级;
        recalcStats(p);
        log(p, '🌌【放蛊】本命蛊【' + p.benming + '】投入三色气团 → 仙窍凝成！判定：' + ((APERTURE_DOC.品级 || {})[品级] || {}).名 || 品级 + '（评分 ' + score.toFixed(2) + '，人气 ' + rq + ' / 魂魄档 ' + st + '）');
        log(p, '你已踏入 六转·初阶：真元化作仙元（上限 ' + p.xianyuanMax + '），六转以下蛊免真元，六转蛊每次耗 1 仙元；仙窍 ' + p.aperture.行 + '×' + p.aperture.列 + '，日产仙元 ' + p.aperture.日产仙元.join('~'));`,
`        const a = p.ascend;
        if (!need(client, !!p.benming, '放蛊须有本命蛊')) break;
        /* r9：放蛊 = 本命蛊先投 + 可选核心蛊 0~2 只后投（稳住仙窍）；核心蛊从背包取出、记入仙窍.核心蛊 */
        const cores = Array.isArray(msg.cores) ? msg.cores.map(String).filter(function (x) { return !!x; }) : [];
        if (!need(client, cores.length <= 2, '核心蛊最多再投 2 只（本命蛊先投，核心蛊后投）')) break;
        if (!need(client, new Set(cores).size === cores.length, '核心蛊不可重复')) break;
        if (!need(client, !cores.includes(p.benming), '本命蛊已先投，不能再作为核心蛊')) break;
        if (!need(client, cores.every(function (n) { return (p.bag || []).includes(n); }), '核心蛊须在背包里：' + cores.join('、'))) break;
        // 品级判定 v2：0.30×人气/阈值 + 0.15×魂魄档/4 + 0.15×资质 + 0.40×纳气均量/100；十绝体直判特等
        const rq = renqiOf(p), st = E.soulTier(soulOf(p));
        const avg = ascendAvgOf(a);
        const gr = ascendGradeOf(p, avg); const 品级 = gr.品级; const score = gr.分;
        p.zhuan = 6; p.xiao = 0; p.exp = 0; p.expNeed = E.nextExpNeed(6, 0);
        apertureInit(p, 品级);
        a.步 = 4; a.品级 = 品级;
        for (const cn of cores) { const ci = (p.bag || []).indexOf(cn); if (ci >= 0) p.bag.splice(ci, 1); }
        p.aperture.核心蛊 = cores.slice();
        recalcStats(p);
        const _g = ((APERTURE_DOC.品级 || {})[品级] || {});
        log(p, '🌌【放蛊】本命蛊【' + p.benming + '】投入混元三色气团 → 凡窍已碎、仙窍生成！' + (cores.length ? ('续投核心蛊 ' + cores.map(function (x) { return '【' + x + '】'; }).join('') + ' 稳住仙窍。') : '') + '判定：' + (_g.名 || 品级) + '（评分 ' + score + '，人气 ' + rq + ' / 魂魄档 ' + st + ' / 纳气均量 ' + Math.round(avg) + '）');
        log(p, '仙窍扩张到' + (_g.亩 || '') + '，引动' + (_g.光阴支流 || '光阴支流') + '，时光流速 1:' + (_g.时光流速 || '—') + '；产' + (_g.仙元名 || '青提仙元') + '（原著年产 ' + (_g.原著年产 || '—') + '，本作日结 ' + p.aperture.日产仙元.join('~') + '）。你已踏入 六转·初阶：真元化作青提仙元（上限 ' + p.xianyuanMax + '），六转以下蛊免真元，六转蛊每次耗 1 仙元');`, 'D2 放蛊');

/* ---------- E. apertureView 增加福地/灾劫信息 ---------- */
rep(`  return { 品级: a.品级, 名: g.名 || a.品级, seed: a.seed || 0, 行: a.行 || g.行, 列: a.列 || g.列,
    亩: g.亩 || '', 日产仙元: a.日产仙元 || g.日产仙元 || [10, 13],`,
`  const _day = Math.floor(WORLD.days || 0), _start = a.起 != null ? a.起 : _day, _el = Math.max(0, _day - _start);
  return { 品级: a.品级, 名: g.名 || a.品级, seed: a.seed || 0, 行: a.行 || g.行, 列: a.列 || g.列,
    亩: g.亩 || '', 光阴支流: g.光阴支流 || '', 时光流速: g.时光流速 || 0, 时光流速口径: g.时光流速口径 || '', 仙元名: g.仙元名 || '青提仙元', 原著年产: g.原著年产 || '',
    核心蛊: a.核心蛊 || [],
    灾劫: { 转: p.zhuan || 6, 已渡: a.劫 || { 地灾: 0, 天劫: 0 }, 距地灾天: Math.max(0, 3650 - (_el % 3650)), 距天劫天: Math.max(0, 36500 - (_el % 36500)), 规则: (ASCEND_DOC.灾劫 || {}) },
    日产仙元: a.日产仙元 || g.日产仙元 || [10, 13],`, 'E apertureView');

/* ---------- F. apertureInit 增加 核心蛊/劫 ---------- */
rep(`    建筑: [], 已挖: [], 账本: { 仙元: 0, 昨日: 0, 累计: 0 }, 灵田: [], 兽栏: [], 起: day };`,
`    建筑: [], 已挖: [], 账本: { 仙元: 0, 昨日: 0, 累计: 0 }, 灵田: [], 兽栏: [], 起: day, 核心蛊: [], 劫: { 地灾: 0, 天劫: 0 } };`, 'F apertureInit');

fs.writeFileSync(SF, lf ? s : s.replace(/\n/g, '\r\n'));
console.log('server r9 written len=' + s.length);