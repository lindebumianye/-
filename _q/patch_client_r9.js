const fs = require('fs');
const CF = 'E:/安卓工程/tools/新系统客户端块.js';
let raw = fs.readFileSync(CF, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, c, label) { const n = b.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label + ' :: ' + a.slice(0, 60)); b = b.split(a).join(c); console.log('ok', label); }

/* ---------- 1. renderSoul 顶替 UI ---------- */
rep(`    if (sf.记录 && sf.记录.length) {
      h += '<div style="margin-top:5px">' + sf.记录.map(function (r) {
        return '<div>' + (r.满额 ? '★ ' : '') + '<b>' + r.形 + '</b>（' + r.蛊 + '）×' + r.次数 + ' → ' + r.文本 + (r.满额 ? ' <span style="color:#81c784">[满额 9/9：13.5%+4.5%=18%]</span>' : '') + '</div>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">尚未铭刻魂形态：在下方使用魂形态蛊即可获得对应加成。</div>';
    var bagF = sf.背包 || [];
    if (bagF.length) {
      h += '<div class="row">' + bagF.map(function (x) {
        return '<button class="b" data-form="' + x.蛊 + '"' + (used >= cap ? ' disabled' : '') + '>用 ' + x.蛊 + '（余 ' + x.余 + '·' + x.形 + '）</button>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">背包里没有魂形态蛊（狼魂蛊 / 冰魂蛊 / 虎魂蛊 … 共 12 种）。</div>';`,
`    var pick = NS.pickForm || '', isFull = used >= cap;
    if (isFull && pick && !(sf.背包 || []).some(function (x) { return x.蛊 === pick; })) { pick = NS.pickForm = ''; }
    if (sf.记录 && sf.记录.length) {
      h += '<div style="margin-top:5px">' + sf.记录.map(function (r, i) {
        var tip = (isFull && pick && r.蛊 !== pick) ? ' <button class="b" data-form="' + pick + '" data-replace="' + i + '">用 ' + pick + ' 顶替第 ' + (i + 1) + ' 条</button>' : '';
        return '<div>' + (r.满额 ? '★ ' : '') + '<b>' + r.形 + '</b>（' + r.蛊 + '）×' + r.次数 + ' → ' + r.文本 + (r.满额 ? ' <span style="color:#81c784">[满额 9/9：13.5%+4.5%=18%]</span>' : '') + tip + '</div>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">尚未铭刻魂形态：在下方使用魂形态蛊即可获得对应加成。</div>';
    if (isFull) h += '<div style="color:#ffb74d;margin-top:4px">铭刻已满 9/9：不可撤回，只能用新魂形蛊【顶替】旧的一条。<br>第 1 步点要用的新魂形蛊；第 2 步点上面对应记录后的「顶替第 N 条」。</div>';
    var bagF = sf.背包 || [];
    if (bagF.length) {
      h += '<div class="row">' + bagF.map(function (x) {
        if (isFull) return '<button class="b" data-pick="' + x.蛊 + '"' + (pick === x.蛊 ? ' style="border-color:#ffb74d;color:#ffb74d"' : '') + '>' + (pick === x.蛊 ? '✔ ' : '选 ') + x.蛊 + ' 去顶替（余 ' + x.余 + '·' + x.形 + '）</button>';
        return '<button class="b" data-form="' + x.蛊 + '">用 ' + x.蛊 + '（余 ' + x.余 + '·' + x.形 + '）</button>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">背包里没有魂形态蛊（狼魂蛊 / 冰魂蛊 / 虎魂蛊 … 共 12 种）。</div>';`, 'renderSoul 顶替');

/* ---------- 2. renderAscend 整体重写 ---------- */
const a0 = b.indexOf('  function renderAscend() {');
const z0 = b.indexOf('  /* ---------- 视图：仙窍');
if (a0 < 0 || z0 < 0) throw new Error('renderAscend anchors');
const NEW_ASC = `  function renderAscend() {
    var m = me(), a = m.ascend, ap = m.aperture;
    var h = '';
    h += '<div class="sec"><h4>升仙（五转巅峰 → 六转）</h4>';
    if (!a) h += '<div class="dim">（快照未带升仙数据）</div>';
    else if (a.步 === 0) {
      var pre = a.前置 || {};
      h += '<div>人气 <b>' + fmt(a.人气) + '</b> / ' + ((pre && pre.人气阈值) || 110) + '</div>';
      if (pre.miss && pre.miss.length) h += '<div style="color:#ffb74d">未满：' + pre.miss.join('；') + '</div>';
      else h += '<div style="color:#9ccc65">前置已满，可【碎窍】</div>';
      h += '<div class="dim">升仙三步（原著）：碎窍（不可逆）→ 纳气（天地人三气平衡）→ 放蛊（本命蛊 + 核心蛊入三色气团凝仙窍）→ 师法自然（向天地问道一次）</div>';
      h += '<div class="row"><button class="b" data-act="suixiao" style="border-color:#c62828;color:#ff8a80">碎窍（不可逆：真元清零、空窍清空）</button></div>';
    } else if (a.步 === 2) {
      var g = a.纳气 || {}, bw = a.带宽 || 5;
      h += '<div>纳气配平：三气都 <b>≥ 50</b> 且极差 <b>≤ 带宽 ' + bw + '</b> 即平衡，可放蛊</div>';
      ['天气', '地气', '人气'].forEach(function (k) {
        h += '<div>' + k + bar(g[k], k === '天气' ? '#81d4fa' : k === '地气' ? '#a1887f' : '#ffb74d') + ' <b>' + (g[k] || 0) + '</b>/100 <button class="b" data-gas="' + k + '">纳' + k + '（+1~3）</button></div>';
      });
      h += '<div class="dim">极差 ' + (a.极差 != null ? a.极差 : '—') + ' · 均量 ' + (a.均量 != null ? a.均量 : '—') + ' · 现在放蛊预估：<b>' + (a.预估 || '—') + '福地</b>（三气纳得越多，福地越高等）</div>';
      h += '<div class="dim" style="color:#ffb74d">失衡三类（原著）：人气过重 → 自爆；天气过多 → 消融成空；地气过浓 → 化石窒息。任一气到 100 或极差 > 42 即失衡：重伤 + 35% 身死，三气清零重来</div>';
    } else if (a.步 === 3) {
      var cp = NS.corePick || [];
      h += '<div style="color:#9ccc65">三气平衡！可【放蛊】凝仙窍 · 预估 <b>' + (a.预估 || '—') + '福地</b>（人气 ' + fmt(a.人气) + ' · 纳气均量 ' + (a.均量 != null ? a.均量 : '—') + '）</div>';
      var cand = (m.bag || []).filter(function (n) { return n && n !== m.benming; }).slice(0, 36);
      h += '<div class="dim">放蛊（原著）：先把本命蛊【' + (m.benming || '无') + '】投入三色气团，再投核心蛊稳住仙窍（可选 0~2 只，从背包取出，记入仙窍·镇窍核心蛊）</div>';
      if (cand.length) h += '<div class="row" style="margin-top:4px">' + cand.map(function (n) {
        var on = cp.indexOf(n) >= 0;
        return '<button class="b" data-core="' + n + '"' + (on ? ' style="border-color:#81c784;color:#81c784"' : '') + '>' + (on ? '✔ ' : '+ ') + n + '</button>';
      }).join('') + '</div>';
      h += '<div class="dim">已选核心蛊：' + (cp.length ? cp.join('、') : '（不选也可放蛊）') + '</div>';
      h += '<div class="row"><button class="b" data-act="fanggu" style="border-color:#7e57c2">放蛊（本命蛊：' + (m.benming || '无') + (cp.length ? ' + 核心蛊 ' + cp.join('、') : '') + '）</button></div>';
    } else if (a.步 === 4) {
      h += '<div style="color:#9ccc65">仙窍已成：' + (a.品级 || '') + '福地 · 师法自然——向天地问道，一生仅此一次，选定不可改</div><div class="row">';
      h += '<button class="b" data-sf="感悟">问道·流派感悟（全蛊伤永久 +5%）</button><button class="b" data-sf="配方">问道·失传配方（得一只失传蛊）</button><button class="b" data-sf="秘境">问道·秘境坐标（元石 +200）</button></div>';
    } else {
      h += '<div style="color:#9ccc65">✅ 已升仙：六转 · ' + ((ap && ap.名) || '') + ' · 师法：' + (a.师法 || '—') + '</div>';
      if (ap) {
        h += '<div class="dim">' + (ap.亩 || '') + ' · 引动' + (ap.光阴支流 || '光阴支流') + ' · 时光流速 1:' + (ap.时光流速 || '—') + '（' + (ap.时光流速口径 || '') + '）</div>';
        h += '<div class="dim">' + (ap.仙元名 || '青提仙元') + '：原著年产 ' + (ap.原著年产 || '—') + ' · 本作日结 ' + ((ap.日产仙元 || []).join('~') || '—') + '/日 · 核心蛊 ' + ((ap.核心蛊 && ap.核心蛊.length) ? ap.核心蛊.join('、') : '—') + '</div>';
        if (ap.灾劫 && ap.灾劫.规则) {
          var J = ap.灾劫.规则, zt = ap.灾劫.转 >= 8 ? '八转' : ap.灾劫.转 >= 7 ? '七转' : '六转', r = J[zt] || {};
          h += '<div class="dim">灾劫（' + ap.灾劫.转 + '转）：地灾 ' + (r.地灾 || '无') + ' · 天劫 ' + (r.天劫 || '无') + (r.浩劫 ? ' · 浩劫 ' + r.浩劫 : '') + (r.万劫 ? ' · 万劫 ' + r.万劫 : '') + ' · 距下次地灾 ' + ap.灾劫.距地灾天 + ' 日 / 天劫 ' + ap.灾劫.距天劫天 + ' 日</div>';
          if (r.升转) h += '<div class="dim">' + r.升转 + '</div>';
        }
      }
    }
    h += '</div>';
    if (ap) {
      h += '<div class="sec"><h4>仙窍 · ' + ap.名 + '（' + ap.行 + '×' + ap.列 + '）</h4>';
      h += '<div class="dim">seed ' + ap.seed + ' · ' + (ap.仙元名 || '青提仙元') + '日结 ' + ((ap.日产仙元 || []).join('~') || '—') + ' · ' + (ap.亩 || '—') + ' · 时光流速 1:' + (ap.时光流速 || '—') + '</div>';
      h += '<div>仙元 <b>' + fmt(ap.仙元) + '</b> / ' + fmt(ap.仙元上限) + ' · 昨日 +' + (ap.账本 && ap.账本.昨日 || 0) + ' · 累计 ' + fmt(ap.账本 && ap.账本.累计) + '</div>';
      h += '<div class="row"><button class="b" data-act="enter">入仙窍（本地小地图）</button></div></div>';
    }
    body.innerHTML = h;
  }

`;
b = b.slice(0, a0) + NEW_ASC + b.slice(z0);

/* ---------- 3. click handler ---------- */
rep(`    var sf = t.getAttribute('data-sf'), ap = t.getAttribute('data-ap'), bd = t.getAttribute('data-build'), fm = t.getAttribute('data-form');
    if (sw) send({ type: 'soul_swallow', item: sw });
    else if (fm) { if (window.confirm('使用【' + fm + '】会消耗这只魂形蛊（一次性），并把魂形态铭刻到魂魄上（最多 9 条）。确定使用？')) send({ type: 'soul_form_use', gu: fm }); }
    else if (a === 'suixiao') { if (window.confirm('碎窍不可逆：真元清零、空窍清空、蛊退回背包。确定碎窍？')) send({ type: 'ascend_step', op: '碎窍' }); }
    else if (gs) send({ type: 'ascend_step', op: '纳气', gas: gs });
    else if (a === 'fanggu') send({ type: 'ascend_step', op: '放蛊' });`,
`    var sf = t.getAttribute('data-sf'), ap = t.getAttribute('data-ap'), bd = t.getAttribute('data-build'), fm = t.getAttribute('data-form');
    var pk = t.getAttribute('data-pick'), rp = t.getAttribute('data-replace'), cr = t.getAttribute('data-core');
    if (sw) send({ type: 'soul_swallow', item: sw });
    else if (pk) { NS.pickForm = (NS.pickForm === pk ? '' : pk); NS.render(); }
    else if (fm) {
      var rpN = (rp != null && rp !== '') ? Number(rp) : null;
      var tip = rpN != null
        ? ('用【' + fm + '】顶替第 ' + (rpN + 1) + ' 条魂形态铭刻：被顶替的那条消失且不可恢复（铭刻不可撤回），这只魂形蛊一次性消耗。确定顶替？')
        : ('使用【' + fm + '】会消耗这只魂形蛊（一次性），并把魂形态铭刻到魂魄上（最多 9 条）。确定使用？');
      if (window.confirm(tip)) { var mS = { type: 'soul_form_use', gu: fm }; if (rpN != null) mS.replace = rpN; send(mS); NS.pickForm = ''; }
    }
    else if (cr) { var cpk = NS.corePick || (NS.corePick = []); var ci2 = cpk.indexOf(cr); if (ci2 >= 0) cpk.splice(ci2, 1); else if (cpk.length < 2) cpk.push(cr); else if (NS.toast) NS.toast('核心蛊最多选 2 只'); NS.render(); }
    else if (a === 'suixiao') { if (window.confirm('碎窍不可逆：真元清零、空窍清空、蛊退回背包。确定碎窍？')) send({ type: 'ascend_step', op: '碎窍' }); }
    else if (gs) send({ type: 'ascend_step', op: '纳气', gas: gs });
    else if (a === 'fanggu') { send({ type: 'ascend_step', op: '放蛊', cores: (NS.corePick || []).slice() }); NS.corePick = []; }`, 'click handler');

fs.writeFileSync(CF, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('client r9 written LF=' + lf + ' len=' + b.length);