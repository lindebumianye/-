/* === QM_NEW_SYS_JS_START ===
 * 新系统客户端块（追加式，不动既有代码）：魂魄属性面板（魂档 · 魂形态 · 吞魂材）/ 升仙面板（三步）——两者独立入口 / 仙窍本地小地图（可行走）
 * 数据源：window.me.soul / window.me.ascend / window.me.aperture（服务端快照）
 * 仙窍地图：seed 本地生成 + localStorage 缓存（键 qm_apex_<seed>_<R>x<C>），独立 canvas 渲染通道，不碰 WORLD_GRID
 */
(function () {
  if (window.QMNS && window.QMNS.ver) return;
  var NS = window.QMNS = { ver: '1.1' };
  var SWALLOW = { 残魂: 1, 魂引香: 1, 残魄: 5, 魂光露: 10, 魂丝: 20, 魂晶: 50, 月魂露: 300, 梦魂絮: 400, 魂核: 500, 星魂晶: 800, 血魂砂: 1200, 上古魂晶: 2000 };
  var BUILD = [['灵田', 1], ['蛊屋', 2], ['兽栏', 2]];
  function me() { return window.me || {}; }
  function send(o) { try { if (typeof window.send === 'function') window.send(o); } catch (e) {} }
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }
  function fmt(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pct(x) { return Math.round((Number(x) || 0) * 100) + '%'; }

  /* ---------- 样式 ---------- */
  var st = document.createElement('style'); st.id = 'qmns-style';
  st.textContent = [
    '#qmns-fab{position:fixed;left:10px;bottom:96px;z-index:9990;display:flex;flex-direction:column;gap:6px}',
    '#qmns-fab button{width:40px;height:40px;border-radius:50%;border:1px solid #8a6d3b;background:rgba(30,24,18,.82);color:#f3d9a4;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
    '#qmns-mask{position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}',
    '#qmns-mask.hide{display:none}',
    '#qmns-panel{width:min(720px,96vw);max-height:92vh;overflow:auto;background:#1d1712;color:#efe2c9;border:1px solid #8a6d3b;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6);font-size:13px;line-height:1.55}',
    '#qmns-panel .hd{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid #5b4627;font-size:15px;font-weight:700;color:#f3d9a4}',
    '#qmns-panel .hd button{background:none;border:none;color:#f3d9a4;font-size:20px;cursor:pointer}',
    '#qmns-panel .bd{padding:10px 12px}',
    '#qmns-panel .sec{margin-bottom:10px;padding:8px 10px;border:1px solid #4a3a22;border-radius:8px;background:#241c15}',
    '#qmns-panel .sec h4{margin:0 0 4px;color:#f3d9a4;font-size:14px}',
    '#qmns-panel .dim{color:#b9a98c}',
    '#qmns-panel .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
    '#qmns-panel button.b{background:#3a2c1a;border:1px solid #8a6d3b;color:#f3d9a4;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px}',
    '#qmns-panel button.b:hover{background:#4d3a22}',
    '#qmns-panel button.b:disabled{opacity:.4;cursor:not-allowed}',
    '#qmns-bar{display:inline-block;width:150px;height:10px;background:#3a2c1a;border-radius:5px;vertical-align:middle;margin:0 6px;overflow:hidden}',
    '#qmns-bar i{display:block;height:100%}',
    '#qmns-apex-canvas{display:block;margin:6px auto;background:#111;border:1px solid #5b4627;image-rendering:pixelated;touch-action:manipulation}',
    '#qmns-banner{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9996;background:rgba(30,24,18,.92);color:#f3d9a4;border:1px solid #8a6d3b;border-radius:8px;padding:6px 14px;font-size:13px;display:none}'
  ].join('');
  document.head.appendChild(st);

  /* ---------- DOM ---------- */
  var fab = el('div'); fab.id = 'qmns-fab';
  var b0 = el('button', '', '魂'); b0.title = '魂魄（属性 · 魂形态 · 吞魂材）'; b0.onclick = function () { NS.open('soul'); }; fab.appendChild(b0);
  var b1 = el('button', '', '仙'); b1.title = '升仙（五转巅峰 → 六转）'; b1.onclick = function () { NS.open('ascend'); }; fab.appendChild(b1);
  var b2 = el('button', '', '窍'); b2.title = '仙窍小地图'; b2.onclick = function () { NS.open('apex'); }; fab.appendChild(b2); document.body.appendChild(fab);
  var mask = el('div'); mask.id = 'qmns-mask'; mask.className = 'hide';
  var panel = el('div'); panel.id = 'qmns-panel';
  var hd = el('div', 'hd'); var hdt = el('span', '', '魂魄'); var hdx = el('button', '', '×');
  hd.appendChild(hdt); hd.appendChild(hdx); panel.appendChild(hd);
  var body = el('div', 'bd'); panel.appendChild(body); mask.appendChild(panel); document.body.appendChild(mask);
  var banner = el('div'); banner.id = 'qmns-banner'; document.body.appendChild(banner);
  NS.view = '';
  var banTimer = null;
  NS.toast = function (t) { banner.textContent = t; banner.style.display = 'block'; clearTimeout(banTimer); banTimer = setTimeout(function () { banner.style.display = 'none'; }, 2800); };
  hdx.onclick = function () { mask.className = 'hide'; NS.view = ''; };
  mask.onclick = function (e) { if (e.target === mask) { mask.className = 'hide'; NS.view = ''; } };

  /* ---------- 仙窍本地地图生成（与服务端 apexLayout 同算法） ---------- */
  function apexHash(seed, i, j) { var h = ((seed | 0) ^ Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function apexLayout(seed, R, C) {
    var 矿 = [], n = Math.max(3, Math.round(R * C / 260));
    for (var k = 0; k < n * 8 && 矿.length < n; k++) {
      var r = 1 + Math.floor(apexHash(seed, k, 7) * (R - 2)), c = 1 + Math.floor(apexHash(seed, k, 11) * (C - 2));
      if (!矿.some(function (x) { return x.行 === r && x.列 === c; })) 矿.push({ 行: r, 列: c });
    }
    return { 矿: 矿 };
  }
  function vnoise(seed, x, y) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    function sm(t) { return t * t * (3 - 2 * t); }
    var a = apexHash(seed, x0, y0), b = apexHash(seed, x0 + 1, y0), c = apexHash(seed, x0, y0 + 1), d = apexHash(seed, x0 + 1, y0 + 1);
    var u = sm(fx), v = sm(fy);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  }
  NS.MAPS = {};
  NS.genMap = function (seed, R, C) {
    var key = 'qm_apex_' + seed + '_' + R + 'x' + C, k2 = seed + ':' + R + 'x' + C;
    if (NS.MAPS[k2]) return NS.MAPS[k2];
    var cached = null; try { cached = localStorage.getItem(key); } catch (e) {}
    var arr = null;
    if (cached && cached.length === R * C) {
      arr = cached.split('');
    } else {
      arr = new Array(R * C);
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var e = 0.55 * vnoise(seed, r / 7, c / 7) + 0.30 * vnoise(seed + 13, r / 3.5, c / 3.5) + 0.15 * vnoise(seed + 29, r / 1.8, c / 1.8);
        var riverC = C * 0.5 + Math.sin(r / 5 + (seed % 7)) * C * 0.18 + Math.sin(r / 13) * C * 0.08;
        var t = Math.abs(c - riverC) < 0.8 ? '水' : (e > 0.66 ? '山' : (e > 0.56 ? '林' : '平'));
        arr[r * C + c] = t;
      }
      var 矿 = apexLayout(seed, R, C).矿;
      for (var i = 0; i < 矿.length; i++) arr[矿[i].行 * C + 矿[i].列] = '矿';
      try { localStorage.setItem(key, arr.join('')); } catch (e2) {}
    }
    var o = { seed: seed, R: R, C: C, cells: arr, 矿: apexLayout(seed, R, C).矿 };
    NS.MAPS[k2] = o; return o;
  };
  var COLOR = { 平: '#cfe3a5', 林: '#7fb069', 水: '#7ec8e3', 山: '#9aa0a6', 矿: '#f2c14e' };
  var BCOLOR = { 灵田: '#8fd14f', 蛊屋: '#b08968', 兽栏: '#c98d5a' };

  NS.drawMap = function (cv, ap) {
    if (!ap) return;
    var R = ap.行, C = ap.列, seed = ap.seed;
    var map = NS.genMap(seed, R, C);
    var maxW = Math.min(700, window.innerWidth - 60), maxH = Math.min(520, window.innerHeight * 0.62);
    var cs = Math.max(5, Math.floor(Math.min(maxW / C, maxH / R)));
    cv.width = C * cs; cv.height = R * cs;
    var ctx = cv.getContext('2d');
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      ctx.fillStyle = COLOR[map.cells[r * C + c]] || '#ccc';
      ctx.fillRect(c * cs, r * cs, cs, cs);
    }
    // 建筑
    (ap.建筑 || []).forEach(function (b) {
      ctx.fillStyle = BCOLOR[b.键] || '#ddd'; ctx.globalAlpha = 0.92;
      ctx.fillRect(b.列 * cs, b.行 * cs, (b.宽 || 1) * cs, (b.高 || 1) * cs);
      ctx.globalAlpha = 1; ctx.strokeStyle = '#3d2a12'; ctx.lineWidth = 1;
      ctx.strokeRect(b.列 * cs + .5, b.行 * cs + .5, (b.宽 || 1) * cs - 1, (b.高 || 1) * cs - 1);
    });
    // 灵田成熟点
    var day = (window.cfg && window.cfg.days) || 0;
    (ap.灵田 || []).forEach(function (f) {
      var b = (ap.建筑 || []).filter(function (x) { return x.键 === '灵田'; })[0];
      if (b) { ctx.fillStyle = f.收 ? '#5c7a2e' : (day >= f.熟 ? '#ffe066' : '#3f9e4d'); ctx.beginPath(); ctx.arc((b.列 + 0.5) * cs, (b.行 + 0.5) * cs, Math.max(2, cs * 0.28), 0, 6.283); ctx.fill(); }
    });
    // 玩家
    var pos = ap.位置 || { 行: 0, 列: 0 };
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc((pos.列 + 0.5) * cs, (pos.行 + 0.5) * cs, Math.max(3, cs * 0.42), 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    return cs;
  };

  /* ---------- 视图：魂魄（成长属性：魂档 · 魂形态 · 吞魂材；不含升仙） ---------- */
  function bar(v, color) { return '<span id="qmns-bar"><i style="width:' + Math.max(0, Math.min(100, v)) + '%;background:' + color + '"></i></span>'; }
  function renderSoul() {
    var m = me(), s = m.soul || {};
    var h = '';
    h += '<div class="sec"><h4>魂魄 · ' + (s.名 || '—') + '（' + fmt(s.值) + '）</h4>';
    h += '<div class="dim">魂档 ' + (s.档 != null ? s.档 : '—') + ' · 炼蛊成功率加成 +' + pct(s.炼蛊加成) + ' · 带群 ' + (s.已带群 || 0) + '/' + (s.带群上限 || 1) + '</div>';
    h += '<div class="dim">魂道蛊、以及「核心蛊为魂道蛊」的组合杀招，按双方魂档差加伤 / 减伤：Δ=攻方魂档−守方魂档，每档 +12%（0.4~2.2 倍）· 受魂伤每档减免 10%（封顶 50%）· 魂伤无视护甲。</div>';
    h += '<div class="dim">魂魄和力量一样是成长属性：吞服魂材可增长，不会因炼蛊 / 奴役失败被扣减。</div>';
    if (s.常人极限) h += '<div style="color:#ffb74d">⚠ ' + (s.提示 || '百人魂为常人极限（999）') + '</div>';
    var inv = m.inventory || {}, sw = [];
    Object.keys(SWALLOW).forEach(function (k) { if ((inv[k] || 0) > 0) sw.push('<button class="b" data-swallow="' + k + '"' + (s.常人极限 ? ' disabled' : '') + '>吞 ' + k + '×' + inv[k] + '（+' + SWALLOW[k] + '）</button>'); });
    if (sw.length) h += '<div class="row">' + sw.join('') + '</div>';
    else h += '<div class="dim" style="margin-top:6px">背包里没有可吞服的魂材（残魂 / 魂晶 / 魂核 …）。</div>';
    h += '</div>';
    // 魂形态（r8：一次性魂形蛊 → 魂魄铭刻记录，上限 9）
    var sf = s.魂形态 || { 已用: 0, 上限: 9, 每只: 0.015, 满额只数: 9, 满额额外: 0.045, 满额总计: 0.18, 记录: [], 背包: [] };
    var used = sf.已用 || 0, cap = sf.上限 || 9;
    h += '<div class="sec"><h4>魂形态铭刻 ' + used + ' / ' + cap + '</h4>';
    h += '<div class="dim">魂形态蛊是一次性的：使用一只即消耗，在魂魄上铭刻一条魂形态记录（最多 9 条）。每只 +1.5%；同一种魂形蛊记满 9 只额外 +4.5% → 合计 +18%；混用不同魂形蛊则各按 1.5%×只数、无额外。加成对「对应流派的蛊虫」及「以该流派蛊为核心蛊的杀招」都生效。</div>';
    var pick = NS.pickForm || '', isFull = used >= cap;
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
    } else h += '<div class="dim" style="margin-top:4px">背包里没有魂形态蛊（狼魂蛊 / 冰魂蛊 / 虎魂蛊 … 共 12 种）。</div>';
    if (s.魂形态表 && s.魂形态表.length) {
      h += '<div class="dim" style="margin-top:5px">' + s.魂形态表.map(function (x) { return '<b>' + x.形 + '</b>（' + x.蛊 + '·' + (x.转 || '—') + '转）：' + (x.单只 || x.说明 || ''); }).join('<br>') + '</div>';
    }
    h += '<div class="dim" style="margin-top:4px">魂道杀招不单独做：用游戏内「杀招推演」把魂道蛊放在核心位，该杀招即按魂档差结算。</div>';
    h += '</div>';
    body.innerHTML = h;
  }

  /* ---------- 视图：升仙（五转巅峰 → 六转：碎窍 → 纳气 → 放蛊 → 师法自然；独立于魂魄面板） ---------- */
  function renderAscend() {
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
        h += '<div class="dim">' + (ap.仙元名 || '青提仙元') + '：原著年产 ' + (ap.原著年产 || '—') + ' · 本作月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月（每 30 游戏天）· 核心蛊 ' + ((ap.核心蛊 && ap.核心蛊.length) ? ap.核心蛊.join('、') : '—') + '</div>';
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
      h += '<div class="dim">seed ' + ap.seed + ' · ' + (ap.仙元名 || '青提仙元') + '月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月 · ' + (ap.亩 || '—') + ' · 时光流速 1:' + (ap.时光流速 || '—') + '</div>';
      h += '<div>仙元 <b>' + fmt(ap.仙元) + '</b> / ' + fmt(ap.仙元上限) + ' · 上月 +' + (ap.账本 && ap.账本.上月 || 0) + ' · 累计 ' + fmt(ap.账本 && ap.账本.累计) + ' · 仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗（1 颗本转仙元 ↔ ' + (ap.仙元石比 || 1) + ' 颗仙元石；1 石 = ' + (({ 1: '1', 2: '0.5', 4: '0.25', 8: '0.125' })[ap.仙元石比 || 1] || ('1/' + (ap.仙元石比 || 1))) + ' 颗' + (ap.仙元名 || '青提仙元') + '）</div>';
      h += '<div class="row"><button class="b" data-act="enter">入仙窍（本地小地图）</button></div></div>';
    }
    body.innerHTML = h;
  }

  /* ---------- 视图：仙窍小地图 ---------- */
  function renderApex() {
    var ap = me().aperture;
    if (!ap) { body.innerHTML = '<div class="sec">你还没有仙窍（须先升仙：五转巅峰 → 碎窍 → 纳气 → 放蛊）</div>'; return; }
    var h = '<div class="sec"><h4>' + ap.名 + ' · ' + ap.行 + '×' + ap.列 + ' · seed ' + ap.seed + '</h4>';
    h += '<div class="dim">仙元 ' + fmt(ap.仙元) + '/' + fmt(ap.仙元上限) + ' · 上月 +' + (ap.账本 && ap.账本.上月 || 0) + '（月结 ' + ((ap.月产仙元 || []).join('~') || '—') + ' 颗/月，下次 ' + (ap.下次结算天 != null ? ap.下次结算天 : '—') + ' 日后）· 位置 (' + ap.位置.行 + ',' + ap.位置.列 + ')</div>';
    var xr = ap.仙元石比 || 1, xrF = ({ 1: '1', 2: '0.5', 4: '0.25', 8: '0.125' })[xr] || ('1/' + xr), xyn = ap.仙元名 || '青提仙元';
    h += '<div class="dim">仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗 · 当前比例：1 颗' + xyn + ' → ' + xr + ' 颗仙元石（1 颗仙元石 = ' + xrF + ' 颗' + xyn + '；六转青提 1:1，转数越高比例越高：七转 1→2、八转 1→4、九转 1→8；凝结与吸收同比例）· 地图在本地按 seed 生成并缓存</div>';
    h += '<canvas id="qmns-apex-canvas"></canvas>';
    h += '<div class="row">';
    h += '<button class="b" data-ap="mine">挖矿（站矿脉格，每格一次性）</button>';
    h += '<button class="b" data-ap="condense">凝结仙元石（1 仙元 → ' + (ap.仙元石比 || 1) + ' 石）</button>';
    h += '<button class="b" data-ap="absorb">吸收仙元石（' + (ap.仙元石比 || 1) + ' 石 → 1 仙元）</button>';
    BUILD.forEach(function (b) { h += '<button class="b" data-build="' + b[0] + '">立' + b[0] + '（' + b[1] + ' 仙元 · 2×2/1×1）</button>'; });
    h += '<button class="b" data-ap="plant">播胎魂草（1 仙元）</button>';
    h += '<button class="b" data-ap="gather">收灵田</button>';
    h += '<button class="b" data-ap="release">放兽（放入兽栏）</button>';
    h += '<button class="b" data-ap="hunt">猎荒兽（六转挑战）</button>';
    h += '<button class="b" data-ap="leave">退出仙窍</button>';
    h += '</div><div class="dim">行走：点相邻格，或按 W/A/S/D / 方向键（每次 1 格，服务端同步位置）</div></div>';
    body.innerHTML = h;
    var cv = document.getElementById('qmns-apex-canvas');
    NS.cs = NS.drawMap(cv, ap);
    cv.onclick = function (e) {
      var ap2 = me().aperture; if (!ap2) return;
      var r = cv.getBoundingClientRect(); var cs = NS.cs || 10;
      var c = Math.floor((e.clientX - r.left) / cs), row = Math.floor((e.clientY - r.top) / cs);
      var pr = ap2.位置.行, pc = ap2.位置.列;
      var dr = row - pr, dc = c - pc;
      if (Math.abs(dr) + Math.abs(dc) === 1) NS.move(dr, dc);
    };
  }
  NS.move = function (dr, dc) {
    var ap = me().aperture; if (!ap) return;
    send({ type: 'aperture_action', op: 'move', dr: dr, dc: dc });
  };
  NS.redraw = function () { var cv = document.getElementById('qmns-apex-canvas'); if (cv && me().aperture) NS.cs = NS.drawMap(cv, me().aperture); };

  NS.render = function () {
    if (NS.view === 'soul') { hdt.textContent = '魂魄'; renderSoul(); }
    else if (NS.view === 'ascend') { hdt.textContent = '升仙 · 五转→六转'; renderAscend(); }
    else if (NS.view === 'apex') { hdt.textContent = '仙窍 · 小地图'; renderApex(); }
  };
  NS.open = function (v) {
    NS.view = v; mask.className = ''; NS.render();
    if (v === 'apex') { if (!me().aperture) NS.toast('尚无仙窍：须先升仙'); else if (!me().aperture.在窍内) send({ type: 'aperture_enter' }); }
  };

  /* ---------- 交互（事件委托） ---------- */
  body.addEventListener('click', function (e) {
    var t = e.target; if (!t || t.tagName !== 'BUTTON') return;
    var a = t.getAttribute('data-act'), sw = t.getAttribute('data-swallow'), gs = t.getAttribute('data-gas');
    var sf = t.getAttribute('data-sf'), ap = t.getAttribute('data-ap'), bd = t.getAttribute('data-build'), fm = t.getAttribute('data-form');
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
    else if (a === 'fanggu') { send({ type: 'ascend_step', op: '放蛊', cores: (NS.corePick || []).slice() }); NS.corePick = []; }
    else if (sf) send({ type: 'ascend_step', op: '师法', choice: sf });
    else if (a === 'enter') NS.open('apex');
    else if (bd) send({ type: 'aperture_action', op: 'build', 键: bd });
    else if (ap === 'mine') send({ type: 'aperture_action', op: 'mine' });
    else if (ap === 'condense') send({ type: 'aperture_action', op: 'condense', count: 1 });
    else if (ap === 'absorb') send({ type: 'aperture_action', op: 'absorb', count: 1 });
    else if (ap === 'plant') send({ type: 'aperture_action', op: 'plant', 灵植: '胎魂草' });
    else if (ap === 'gather') send({ type: 'aperture_action', op: 'gather' });
    else if (ap === 'release') {
      var ps = me().pets || {}, ks = Object.keys(ps); if (!ks.length) { NS.toast('没有已奴役的兽'); return; }
      send({ type: 'aperture_action', op: 'release', 蛊: ks[0] });
    }
    else if (ap === 'hunt') send({ type: 'aperture_action', op: 'hunt' });
    else if (ap === 'leave') { send({ type: 'aperture_leave' }); mask.className = 'hide'; NS.view = ''; }
  });
  // 键盘行走（仙窍视图打开时）
  document.addEventListener('keydown', function (e) {
    if (NS.view !== 'apex') return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
    var dr = 0, dc = 0, k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') dr = -1; else if (k === 's' || k === 'S' || k === 'ArrowDown') dr = 1;
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') dc = -1; else if (k === 'd' || k === 'D' || k === 'ArrowRight') dc = 1;
    if (dr || dc) { e.preventDefault(); NS.move(dr, dc); }
  });
  // 轮询重绘（面板打开时）
  var lastSig = '';
  setInterval(function () {
    if (!NS.view) return;
    var m = me(); var sig = JSON.stringify([m.soul && m.soul.值, m.soul && m.soul.魂形态 && m.soul.魂形态.已用, m.bag && m.bag.length, m.ascend && m.ascend.步, m.ascend && m.ascend.纳气, m.ascend && m.ascend.师法, m.aperture && m.aperture.位置, m.aperture && m.aperture.建筑 && m.aperture.建筑.length, m.aperture && m.aperture.仙元, m.aperture && m.aperture.仙元石, m.aperture && m.aperture.灵田 && m.aperture.灵田.length, m.aperture && m.aperture.在窍内]);
    if (sig !== lastSig) { lastSig = sig; NS.render(); }
  }, 700);
})();
/* === QM_NEW_SYS_JS_END === */