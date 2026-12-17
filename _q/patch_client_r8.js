const fs = require('fs');
const CF = 'E:/安卓工程/tools/新系统客户端块.js';
let raw = fs.readFileSync(CF, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
const a = b.indexOf('  function renderSoul() {');
const z = b.indexOf('  /* ---------- 视图：升仙');
if (a < 0 || z < 0) throw new Error('renderSoul anchors');
const NEW = `  function renderSoul() {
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
    if (sf.记录 && sf.记录.length) {
      h += '<div style="margin-top:5px">' + sf.记录.map(function (r) {
        return '<div>' + (r.满额 ? '★ ' : '') + '<b>' + r.形 + '</b>（' + r.蛊 + '）×' + r.次数 + ' → ' + r.文本 + (r.满额 ? ' <span style="color:#81c784">[满额 9/9：13.5%+4.5%=18%]</span>' : '') + '</div>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">尚未铭刻魂形态：在下方使用魂形态蛊即可获得对应加成。</div>';
    var bagF = sf.背包 || [];
    if (bagF.length) {
      h += '<div class="row">' + bagF.map(function (x) {
        return '<button class="b" data-form="' + x.蛊 + '"' + (used >= cap ? ' disabled' : '') + '>用 ' + x.蛊 + '（余 ' + x.余 + '·' + x.形 + '）</button>';
      }).join('') + '</div>';
    } else h += '<div class="dim" style="margin-top:4px">背包里没有魂形态蛊（狼魂蛊 / 冰魂蛊 / 虎魂蛊 … 共 12 种）。</div>';
    if (s.魂形态表 && s.魂形态表.length) {
      h += '<div class="dim" style="margin-top:5px">' + s.魂形态表.map(function (x) { return '<b>' + x.形 + '</b>（' + x.蛊 + '·' + (x.转 || '—') + '转）：' + (x.单只 || x.说明 || ''); }).join('<br>') + '</div>';
    }
    h += '<div class="dim" style="margin-top:4px">魂道杀招不单独做：用游戏内「杀招推演」把魂道蛊放在核心位，该杀招即按魂档差结算。</div>';
    h += '</div>';
    body.innerHTML = h;
  }

`;
b = b.slice(0, a) + NEW + b.slice(z);

function rep(x, y, label) { const n = b.split(x).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label); b = b.split(x).join(y); console.log('ok', label); }

/* handler */
rep(`    var a = t.getAttribute('data-act'), sw = t.getAttribute('data-swallow'), gs = t.getAttribute('data-gas');
    var sf = t.getAttribute('data-sf'), ap = t.getAttribute('data-ap'), bd = t.getAttribute('data-build');
    if (sw) send({ type: 'soul_swallow', item: sw });`,
`    var a = t.getAttribute('data-act'), sw = t.getAttribute('data-swallow'), gs = t.getAttribute('data-gas');
    var sf = t.getAttribute('data-sf'), ap = t.getAttribute('data-ap'), bd = t.getAttribute('data-build'), fm = t.getAttribute('data-form');
    if (sw) send({ type: 'soul_swallow', item: sw });
    else if (fm) { if (window.confirm('使用【' + fm + '】会消耗这只魂形蛊（一次性），并把魂形态铭刻到魂魄上（最多 9 条）。确定使用？')) send({ type: 'soul_form_use', gu: fm }); }`, 'handler');

/* 轮询 sig */
rep(`m.soul && m.soul.值, m.soul && m.soul.形态 && m.soul.形态.蛊,`, `m.soul && m.soul.值, m.soul && m.soul.魂形态 && m.soul.魂形态.已用, m.bag && m.bag.length,`, 'sig');

fs.writeFileSync(CF, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('client block written LF=' + lf + ' len=' + b.length);