// 0616n：新系统客户端块补丁 —— 去掉放蛊「核心蛊」UI/文案；魂道文案「核心蛊」改「核心位」
// 用法：node tools/_补核心位_新系统块0616.js <tools/新系统客户端块.js 路径>
const fs = require('fs');
const file = process.argv[2];
let s = fs.readFileSync(file, 'utf8');
const log = [];
function rep(name, from, to, expect) {
  const c = s.split(from).length - 1;
  const want = expect == null ? 1 : expect;
  if (c !== want) throw new Error('[' + name + '] 锚点出现 ' + c + ' 次（应为 ' + want + '）：' + JSON.stringify(from.slice(0, 90)));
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

/* 1) 魂魄口径文案：核心蛊 → 核心位 */
rep('soul-1', `魂道蛊、以及「核心蛊为魂道蛊」的组合杀招`, `魂道蛊、以及「核心位为魂道蛊」的组合杀招`);
rep('soul-2', `及「以该流派蛊为核心蛊的杀招」都生效`, `及「以该流派蛊为杀招核心位的杀招」都生效`);

/* 2) 升仙三步说明 */
rep('step3', `→ 放蛊（本命蛊 + 核心蛊入三色气团凝仙窍）→ 师法自然`, `→ 放蛊（本命蛊投入三色气团凝仙窍）→ 师法自然`);

/* 3) 放蛊面板：去掉核心蛊选择列表与已选提示 */
rep('fanggu-panel',
`      var cp = NS.corePick || [];
      h += '<div style="color:#9ccc65">三气平衡！可【放蛊】凝仙窍 · 预估 <b>' + (a.预估 || '—') + '福地</b>（人气 ' + fmt(a.人气) + ' · 纳气均量 ' + (a.均量 != null ? a.均量 : '—') + '）</div>';
      var cand = (m.bag || []).filter(function (n) { return n && n !== m.benming; }).slice(0, 36);
      h += '<div class="dim">放蛊（原著）：先把本命蛊【' + (m.benming || '无') + '】投入三色气团，再投核心蛊稳住仙窍（可选 0~2 只，从背包取出，记入仙窍·镇窍核心蛊）</div>';
      if (cand.length) h += '<div class="row" style="margin-top:4px">' + cand.map(function (n) {
        var on = cp.indexOf(n) >= 0;
        return '<button class="b" data-core="' + n + '"' + (on ? ' style="border-color:#81c784;color:#81c784"' : '') + '>' + (on ? '✔ ' : '+ ') + n + '</button>';
      }).join('') + '</div>';
      h += '<div class="dim">已选核心蛊：' + (cp.length ? cp.join('、') : '（不选也可放蛊）') + '</div>';
      h += '<div class="row"><button class="b" data-act="fanggu" style="border-color:#7e57c2">放蛊（本命蛊：' + (m.benming || '无') + (cp.length ? ' + 核心蛊 ' + cp.join('、') : '') + '）</button></div>';`,
`      h += '<div style="color:#9ccc65">三气平衡！可【放蛊】凝仙窍 · 预估 <b>' + (a.预估 || '—') + '福地</b>（人气 ' + fmt(a.人气) + ' · 纳气均量 ' + (a.均量 != null ? a.均量 : '—') + '）</div>';
      h += '<div class="dim">放蛊（原著）：将本命蛊【' + (m.benming || '无') + '】直接投入混元三色气团 → 三色气团爆炸（不破不立，死中再生）→ 凡窍已碎、仙窍生成</div>';
      h += '<div class="row"><button class="b" data-act="fanggu" style="border-color:#7e57c2">放蛊（本命蛊：' + (m.benming || '无') + '）</button></div>';`);

/* 4) 仙窍面板：去掉「核心蛊」显示 */
rep('apex-core',
` 颗/月（每 30 游戏天）· 核心蛊 ' + ((ap.核心蛊 && ap.核心蛊.length) ? ap.核心蛊.join('、') : '—') + '</div>';`,
` 颗/月（每 30 游戏天）</div>';`);

/* 5) 点击处理：去掉 data-core 读取 / 选择逻辑 / cores 传参 */
rep('click-var',
`    var pk = t.getAttribute('data-pick'), rp = t.getAttribute('data-replace'), cr = t.getAttribute('data-core');`,
`    var pk = t.getAttribute('data-pick'), rp = t.getAttribute('data-replace');`);

delLine('click-cr', `else if (cr) { var cpk = NS.corePick || (NS.corePick = []); var ci2 = cpk.indexOf(cr); if (ci2 >= 0) cpk.splice(ci2, 1); else if (cpk.length < 2) cpk.push(cr); else if (NS.toast) NS.toast('核心蛊最多选 2 只'); NS.render(); }`);

rep('click-fanggu',
`    else if (a === 'fanggu') { send({ type: 'ascend_step', op: '放蛊', cores: (NS.corePick || []).slice() }); NS.corePick = []; }`,
`    else if (a === 'fanggu') { send({ type: 'ascend_step', op: '放蛊' }); }`);

if (s.indexOf('核心蛊') >= 0 || s.indexOf('corePick') >= 0 || s.indexOf('data-core') >= 0) {
  const k = Math.max(s.indexOf('核心蛊'), s.indexOf('corePick'), s.indexOf('data-core'));
  throw new Error('块内仍残留核心蛊/corePick/data-core：' + JSON.stringify(s.slice(Math.max(0, k - 50), k + 30)));
}
fs.writeFileSync(file, s, 'utf8');
console.log('OK', log.length, '处 →', file);