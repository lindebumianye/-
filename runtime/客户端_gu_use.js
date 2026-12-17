/* runtime/客户端_gu_use.js —— 在 qmSettingsJs 追加块里给「消耗型蛊」加使用入口（不改 base 区） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

const MARK = '/* ===== v0.4.14 消耗型蛊使用入口 ===== */';
const CODE = `
${MARK}
(function(){
  var QM_USE_ONCE = ['青铜舍利蛊','赤铁舍利蛊','白银舍利蛊','黄金舍利蛊','紫晶舍利蛊','血瑰蛊'];
  var _qmOrigOpenBagPick = window.openBagPick;
  if (typeof _qmOrigOpenBagPick !== 'function') return;
  window.openBagPick = function(){
    _qmOrigOpenBagPick.apply(this, arguments);
    var body = document.querySelector('#mBody');
    if (!body) return;
    var bag = (typeof me !== 'undefined' && me && me.bag) ? me.bag : [];
    var usable = bag.filter(function(n){ return QM_USE_ONCE.indexOf(n) >= 0; });
    if (!usable.length) return;
    var tip = {
      '血瑰蛊': '战斗外使用 · 永久 +10% 最大生命 · 每人限一次',
      '青铜舍利蛊': '使用后提升一转一个小阶（不升转）· 同转限一次',
      '赤铁舍利蛊': '使用后提升二转一个小阶（不升转）· 同转限一次',
      '白银舍利蛊': '使用后提升三转一个小阶（不升转）· 同转限一次',
      '黄金舍利蛊': '使用后提升四转一个小阶（不升转）· 同转限一次',
      '紫晶舍利蛊': '使用后提升五转一个小阶（不升转）· 同转限一次'
    };
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="kv" style="margin-top:12px"><b>可直接使用</b>（用完即消耗，无需炼化）</div>' +
      usable.map(function(n){
        return '<div class="irow"><div class="n">' + n + '</div><div class="d">' +
          (tip[n] || '消耗型蛊虫') + '</div><div class="p">' +
          '<button class="mini" data-qmuse="' + n + '">使用</button></div></div>';
      }).join('');
    var back = body.querySelector('#bagBack');
    if (back) body.insertBefore(wrap, back); else body.appendChild(wrap);
    wrap.querySelectorAll('[data-qmuse]').forEach(function(b){
      b.onclick = function(){
        var nm = b.getAttribute('data-qmuse');
        if (typeof send === 'function') send({ type: 'gu_use', name: nm });
        if (typeof closeModal === 'function') closeModal();
      };
    });
  };
})();
`;

const TARGETS = [
  path.join(ROOT, 'server', 'client.html'),
];
let changed = 0;
for (const p of TARGETS) {
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(MARK)) { console.log('… 已存在：' + path.relative(ROOT, p)); continue; }
  const anchor = '// ===== QM_SETTINGS_JS_END =====';
  const n = s.split(anchor).length - 1;
  if (n !== 1) throw new Error('锚点数量异常 ' + n + ' @ ' + p);
  s = s.replace(anchor, CODE + '\n' + anchor);
  fs.writeFileSync(p, s, 'utf8');
  console.log('✓ 已插入：' + path.relative(ROOT, p) + ' (+' + CODE.length + ' 字符)');
  changed++;
}
console.log('改动 ' + changed + ' 个文件');