/* runtime/客户端_开窍归零.js —— v0.4.15：开窍大典结算后步数立即归 0
 * 原因：服务端结算时把 step 留在结算值（如 37/50），要等下次按住才清 0；
 *      客户端 R4 本地插值又只看 holding（按住不放会一直加），于是界面上"结算了但步数没归 0"。
 * 做法：追加块里包装 stepKai —— settled 为真时每帧把 kaiVisual 压回 0 并同步刻度。
 * 幂等，可重复执行；执行后同步 5 份 client.html。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const MAIN = path.join(ROOT, 'server', 'client.html');
const ANCHOR = '// ===== QM_SETTINGS_JS_END =====';
const BLOCK = `
/* ===== v0.4.15 开窍大典：结算后步数立即归 0 ===== */
(function(){
  if (window.__qmKaiReset) return;
  window.__qmKaiReset = 1;
  var orig = window.stepKai;
  if (typeof orig !== 'function') return;
  function flush(v){
    var b = document.getElementById('kaiStat');
    if (b) { var t = b.querySelector('b'); if (t) t.textContent = String(v); }
    var el = document.getElementById('kaiScroll');
    if (el) el.style.setProperty('--kai-advance', '0px');
  }
  window.stepKai = function(dt, m){
    orig.call(this, dt, m);
    try{
      var k = m && m.kai;
      if (!k || m.phase === 'world') return;
      // 已结算：不论本地是否还按着，步数一律定格在 0，等玩家重新按住才从第 1 步再走
      if (k.settled) {
        window.kaiVisual = 0;
        window.lastKaiAuth = 0;
        flush(0);
      }
    }catch(e){}
  };
})();
`;
function patch(file) {
  let t = fs.readFileSync(file, 'utf8');
  if (t.includes('v0.4.15 开窍大典：结算后步数立即归 0')) { console.log('  已是新版：' + file); return false; }
  if (!t.includes(ANCHOR)) { console.log('  !! 找不到锚点：' + file); return false; }
  t = t.replace(ANCHOR, BLOCK.trimStart() + '\n' + ANCHOR);
  fs.writeFileSync(file, t);
  console.log('  已改：' + file);
  return true;
}
patch(MAIN);
const copies = ['styles/base/client.html', 'app/src/main/assets/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html'];
for (const rel of copies) {
  const f = path.join(ROOT, rel);
  if (!fs.existsSync(f)) { console.log('  跳过（不存在）：' + rel); continue; }
  fs.copyFileSync(MAIN, f);
  console.log('  已覆盖：' + rel);
}
const sizes = [MAIN].concat(copies.map(r => path.join(ROOT, r))).filter(f => fs.existsSync(f)).map(f => fs.statSync(f).size);
console.log('client.html 体积：' + Array.from(new Set(sizes)).join(' / ') + '（应只有 1 个值）');