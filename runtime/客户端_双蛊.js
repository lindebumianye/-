/* runtime/客户端_双蛊.js —— 一心两用蛊：战斗面板加「第二只蛊」选择器（追加块内实现，不改 base） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

const MARK = '/* ===== v0.4.14 一心两用：第二只蛊 ===== */';
const CODE = `
${MARK}
(function(){
  function hasDouble(){
    try { return ((me && me.equipped) || []).indexOf('一心两用蛊') >= 0; } catch(e){ return false; }
  }
  function tick(){
    try {
      var panel = document.querySelector('#actPanel');
      var go = document.querySelector('#goBtn');
      if (!panel || !go) return;
      var sel = document.querySelector('#qm2nd');
      if (!hasDouble()) { if (sel && sel.parentNode) sel.parentNode.removeChild(sel); return; }
      if (typeof ACT === 'undefined') return;
      if (!sel) {
        sel = document.createElement('select');
        sel.id = 'qm2nd';
        sel.className = 'mini';
        sel.style.marginLeft = '8px';
        sel.style.maxWidth = '40%';
        go.parentNode.insertBefore(sel, go);
        sel.onchange = function(){ ACT.qm2 = sel.value || null; };
      }
      var eq = (me && me.equipped) || [];
      var cur = ACT.cast || '';
      if (ACT.qm2 && (eq.indexOf(ACT.qm2) < 0 || ACT.qm2 === cur)) ACT.qm2 = null;
      var html = ['<option value="">第二只：不选</option>'];
      for (var i = 0; i < eq.length; i++) {
        if (eq[i] === cur) continue;
        html.push('<option value="' + eq[i] + '">' + eq[i] + '</option>');
      }
      var sig = html.join('');
      if (sel.getAttribute('data-sig') !== sig) { sel.innerHTML = sig; sel.setAttribute('data-sig', sig); }
      sel.value = ACT.qm2 || '';
      go.onclick = function(){
        var seq = [];
        if (ACT.cast) seq.push(ACT.cast);
        if (ACT.qm2 && ACT.qm2 !== ACT.cast) seq.push(ACT.qm2);
        if (typeof window.send === 'function')
          window.send({ type: 'battle_action', seq: seq, attack: !!ACT.attack,
            rest: !!ACT.rest, killmove: null });
        ACT.wasWaiting = false;
      };
    } catch(e) {}
  }
  setInterval(tick, 700);
})();
`;

const p = path.join(ROOT, 'server', 'client.html');
let s = fs.readFileSync(p, 'utf8');
if (s.includes(MARK)) { console.log('… 已存在'); process.exit(0); }
const anchor = '// ===== QM_SETTINGS_JS_END =====';
const n = s.split(anchor).length - 1;
if (n !== 1) throw new Error('锚点异常 ' + n);
s = s.replace(anchor, CODE + '\n' + anchor);
fs.writeFileSync(p, s, 'utf8');
console.log('✓ 已插入双蛊选择器 (+' + CODE.length + ' 字符)');