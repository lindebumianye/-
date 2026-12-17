/* runtime/服务端_舍利产出.js —— 舍利蛊只走「野外掉落 / 秘境掉落」，不进合炼（配方已停用） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const P = path.join(__dirname, '..', 'server', 'index.js');
let s = fs.readFileSync(P, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const crlf = t => t.split('\n').join(EOL);
function rep(name, from, to) {
  const F = crlf(from), T = crlf(to);
  const n = s.split(F).length - 1;
  if (n === 0) { if (s.includes(T.slice(0, 60))) { console.log('… 已应用：' + name); return; } throw new Error('未命中：' + name); }
  if (n > 1) throw new Error('不唯一(' + n + ')：' + name);
  s = s.replace(F, T); console.log('✓ ' + name);
}

rep('野外掉落舍利',
`function dropByTile(p) {
  const t = tileOf(p);`,
`function dropByTile(p) {
  /* v0.4.14：舍利蛊 —— 只在野外掉落（按玩家转数对应档，越高的档越稀有），不可合炼 */
  const _sz = Math.max(1, Math.min(5, Number(p.zhuan) || 1));
  const _sari = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'][_sz - 1];
  const _ps = _sz <= 3 ? 0.03 : (_sz === 4 ? 0.012 : 0.006);
  if (_sari && E.GU_EQUIP[_sari] && rng() < _ps) {
    grantGu(p, _sari, '野外');
    log(p, '野外掉落【' + _sari + '】（' + (_ps * 100).toFixed(1) + '%，使用后提升 ' + _sz + ' 转一个小阶，不升转）');
  }
  const t = tileOf(p);`);

rep('秘境通关舍利',
`    if (upPool.length && rng() < pUp) {
      const g = pick(upPool);
      if (g) { grantGu(p, g, '秘境'); secretLootAdd(p, { gus: [g] }); log(p, '秘境掉落越一转蛊虫【' + g + '】（' + Math.round(pUp * 100) + '%）'); }
    }
  }
}`,
`    if (upPool.length && rng() < pUp) {
      const g = pick(upPool);
      if (g) { grantGu(p, g, '秘境'); secretLootAdd(p, { gus: [g] }); log(p, '秘境掉落越一转蛊虫【' + g + '】（' + Math.round(pUp * 100) + '%）'); }
    }
  }
  /* v0.4.14：舍利蛊 —— 秘境专属掉落（同转档 10%，不通关首通也算） */
  const _sz = Math.min(5, tier);
  const _sari = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'][_sz - 1];
  const _ps = Number((TUNING.秘境 && TUNING.秘境.舍利) || 0.10);
  if (_sari && E.GU_EQUIP[_sari] && rng() < _ps) {
    grantGu(p, _sari, '秘境');
    secretLootAdd(p, { gus: [_sari] });
    log(p, '秘境掉落【' + _sari + '】（' + Math.round(_ps * 100) + '%）：使用后提升 ' + _sz + ' 转一个小阶，不升转');
  }
}`);

fs.writeFileSync(P, s, 'utf8');
console.log('done');