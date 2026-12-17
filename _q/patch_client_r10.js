const fs = require('fs');
const CF = 'E:/安卓工程/tools/新系统客户端块.js';
let raw = fs.readFileSync(CF, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, c, label) { const n = b.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' :: ' + label + ' :: ' + a.slice(0, 60)); b = b.split(a).join(c); console.log('ok', label); }

rep("h += '<div class=\"dim\">' + (ap.仙元名 || '青提仙元') + '：原著年产 ' + (ap.原著年产 || '—') + ' · 本作日结 ' + ((ap.日产仙元 || []).join('~') || '—') + '/日 · 核心蛊 '",
    "h += '<div class=\"dim\">' + (ap.仙元名 || '青提仙元') + '：原著年产 ' + (ap.原著年产 || '—') + ' · 本作月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月（每 30 游戏天）· 核心蛊 '", 'renderAscend 步5 月结');
rep("      h += '<div class=\"dim\">seed ' + ap.seed + ' · ' + (ap.仙元名 || '青提仙元') + '日结 ' + ((ap.日产仙元 || []).join('~') || '—') + ' · ' + (ap.亩 || '—') + ' · 时光流速 1:' + (ap.时光流速 || '—') + '</div>';\n      h += '<div>仙元 <b>' + fmt(ap.仙元) + '</b> / ' + fmt(ap.仙元上限) + ' · 昨日 +' + (ap.账本 && ap.账本.昨日 || 0) + ' · 累计 ' + fmt(ap.账本 && ap.账本.累计) + '</div>';",
    "      h += '<div class=\"dim\">seed ' + ap.seed + ' · ' + (ap.仙元名 || '青提仙元') + '月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月 · ' + (ap.亩 || '—') + ' · 时光流速 1:' + (ap.时光流速 || '—') + '</div>';\n      h += '<div>仙元 <b>' + fmt(ap.仙元) + '</b> / ' + fmt(ap.仙元上限) + ' · 上月 +' + (ap.账本 && ap.账本.上月 || 0) + ' · 累计 ' + fmt(ap.账本 && ap.账本.累计) + ' · 仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗（1 石 = ' + (ap.仙元石比 || 1) + ' 仙元）</div>';", 'renderAscend 仙窍段');
rep("    h += '<div class=\"dim\">仙元 ' + fmt(ap.仙元) + '/' + fmt(ap.仙元上限) + ' · 昨日 +' + (ap.账本 && ap.账本.昨日 || 0) + ' · 位置 (' + ap.位置.行 + ',' + ap.位置.列 + ') · 地图在本地按 seed 生成并缓存</div>';",
    "    h += '<div class=\"dim\">仙元 ' + fmt(ap.仙元) + '/' + fmt(ap.仙元上限) + ' · 上月 +' + (ap.账本 && ap.账本.上月 || 0) + '（月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月，下次 ' + (ap.下次结算天 != null ? ap.下次结算天 : '—') + ' 日后）· 位置 (' + ap.位置.行 + ',' + ap.位置.列 + ')</div>';\n    h += '<div class=\"dim\">仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗 · 当前比例 1 颗仙元石 = ' + (ap.仙元石比 || 1) + ' 仙元（六转青提 1:1，转数越高比例越高；凝结与吸收同比例）· 地图在本地按 seed 生成并缓存</div>';", 'renderApex 顶部');
rep("    h += '<button class=\"b\" data-ap=\"mine\">挖矿（站矿脉格）</button>';",
    "    h += '<button class=\"b\" data-ap=\"mine\">挖矿（站矿脉格，每格一次性）</button>';\n    h += '<button class=\"b\" data-ap=\"condense\">凝结仙元石（' + (ap.仙元石比 || 1) + ' 仙元 → 1 石）</button>';\n    h += '<button class=\"b\" data-ap=\"absorb\">吸收仙元石（1 石 → ' + (ap.仙元石比 || 1) + ' 仙元）</button>';", 'renderApex 按钮');
rep("    else if (ap === 'mine') send({ type: 'aperture_action', op: 'mine' });",
    "    else if (ap === 'mine') send({ type: 'aperture_action', op: 'mine' });\n    else if (ap === 'condense') send({ type: 'aperture_action', op: 'condense', count: 1 });\n    else if (ap === 'absorb') send({ type: 'aperture_action', op: 'absorb', count: 1 });", 'click condense/absorb');
rep("m.aperture && m.aperture.仙元, m.aperture && m.aperture.灵田 && m.aperture.灵田.length, m.aperture && m.aperture.在窍内]);",
    "m.aperture && m.aperture.仙元, m.aperture && m.aperture.仙元石, m.aperture && m.aperture.灵田 && m.aperture.灵田.length, m.aperture && m.aperture.在窍内]);", 'sig 仙元石');
fs.writeFileSync(CF, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('client r10 written LF=' + lf + ' len=' + b.length);