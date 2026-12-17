const E = require('E:/安卓工程/runtime/engine.js');
const W = E.WORLD;
for (const k of ['江口', '碧湾', '深淤']) console.log(k, JSON.stringify(W.PLACES[k], null, 1));
// 野怪表：找水蟒/河鳄/碧甲龟 挂在哪里
const txt = require('fs').readFileSync('E:/安卓工程/runtime/engine.js', 'utf8');
for (const kw of ['水蟒', '河鳄', '碧甲龟', '水鳄', '江鲤']) {
  const n = txt.split(kw).length - 1;
  const i = txt.indexOf(kw);
  console.log(kw, 'x' + n, i >= 0 ? '…' + txt.slice(Math.max(0, i - 90), i + 60).replace(/\n/g, ' ') : '');
}