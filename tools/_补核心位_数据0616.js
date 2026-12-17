// 0616n：数据/文档口径补丁 —— 升仙.json / 魂魄.json / tools/_建新系统表.js / 设定口径.md / engine.js 四副本
// 用法：node tools/_补核心位_数据0616.js
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
function rd(p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); }
function wr(p, s) { fs.writeFileSync(path.join(ROOT, p), s, 'utf8'); }

/* ---------- 1. 升仙.json ---------- */
{
  const p = '升仙.json';
  let s = rd(p), n = 0;
  const rep = (from, to) => { const c = s.split(from).length - 1; if (c !== 1) throw new Error('[升仙.json] 锚点 ' + c + ' 次：' + from.slice(0, 60)); s = s.replace(from, () => to); n++; };
  rep('"放蛊：本命蛊先投；可从背包再投 0~2 只核心蛊稳住仙窍（只记录为镇窍核心蛊，不升仙蛊——仙蛊唯一/获取暂不开放）"',
      '"放蛊：只投本命蛊——本命蛊投入混元三色气团 → 凡窍已碎、仙窍生成（不设往仙窍里另放蛊的设定；仙蛊唯一/获取暂不开放）"');
  rep('"说明": "先把本命蛊、再投核心蛊入混元三色气团 → 凡窍已碎、仙窍生成；仙窍品级当场判定"',
      '"说明": "把本命蛊投入混元三色气团 → 凡窍已碎、仙窍生成；仙窍品级当场判定"');
  rep('"核心": "本命蛊（先投）+ 核心蛊 0~2 只（后投，稳住仙窍）"',
      '"投入": "本命蛊（只投本命蛊一只）"');
  rep('"要求": "须有本命蛊；核心蛊须在背包、不可重复、不可为本命蛊"',
      '"要求": "须有本命蛊（只检查本命蛊，不再另选其它蛊）"');
  rep('"说明": "本命蛊投入三色气团 → 凡窍碎、仙窍生、天地二气灌入急速扩张；再投核心蛊稳住仙窍。仙蛊升炼（本命蛊/核心蛊借残留天地二气升仙蛊）暂不开放"',
      '"说明": "本命蛊投入三色气团 → 凡窍碎、仙窍生、天地二气灌入急速扩张。仙蛊升炼暂不开放"');
  JSON.parse(s); // 语法校验
  wr(p, s);
  console.log('升仙.json OK', n, '处；剩余核心蛊（应只剩原著考据行）:', (s.match(/核心蛊/g) || []).length);
}

/* ---------- 2. 魂魄.json ---------- */
{
  const p = '魂魄.json';
  let s = rd(p), n = 0;
  const rep = (from, to) => { const c = s.split(from).length - 1; if (c < 1) throw new Error('[魂魄.json] 锚点 0 次：' + from.slice(0, 60)); s = s.split(from).join(to); n += c; };
  rep('——核心蛊为魂道蛊时，该杀招吃魂档差加伤/减伤', '——杀招核心位为魂道蛊时，该杀招吃魂档差加伤/减伤');
  JSON.parse(s);
  wr(p, s);
  console.log('魂魄.json OK', n, '处；剩余核心蛊:', (s.match(/核心蛊/g) || []).length);
}

/* ---------- 3. tools/_建新系统表.js（生成源同步） ---------- */
{
  const p = 'tools/_建新系统表.js';
  let s = rd(p), n = 0;
  const rep = (from, to) => { const c = s.split(from).length - 1; if (c !== 1) throw new Error('[_建新系统表.js] 锚点 ' + c + ' 次：' + from.slice(0, 60)); s = s.replace(from, () => to); n++; };
  rep(`'放蛊：本命蛊先投；可从背包再投 0~2 只核心蛊稳住仙窍（只记录为镇窍核心蛊，不升仙蛊——仙蛊唯一/获取暂不开放）'`,
      `'放蛊：只投本命蛊——本命蛊投入混元三色气团 → 凡窍已碎、仙窍生成（不设往仙窍里另放蛊的设定；仙蛊唯一/获取暂不开放）'`);
  rep(`{ 步: 3, 名: '放蛊', 说明: '先把本命蛊、再投核心蛊入混元三色气团 → 凡窍已碎、仙窍生成；仙窍品级当场判定' }`,
      `{ 步: 3, 名: '放蛊', 说明: '把本命蛊投入混元三色气团 → 凡窍已碎、仙窍生成；仙窍品级当场判定' }`);
  rep(`放蛊: { 核心: '本命蛊（先投）+ 核心蛊 0~2 只（后投，稳住仙窍）', 要求: '须有本命蛊；核心蛊须在背包、不可重复、不可为本命蛊', 说明: '本命蛊投入三色气团 → 凡窍碎、仙窍生、天地二气灌入急速扩张；再投核心蛊稳住仙窍。仙蛊升炼（本命蛊/核心蛊借残留天地二气升仙蛊）暂不开放' }`,
      `放蛊: { 投入: '本命蛊（只投本命蛊一只）', 要求: '须有本命蛊（只检查本命蛊，不再另选其它蛊）', 说明: '本命蛊投入三色气团 → 凡窍碎、仙窍生、天地二气灌入急速扩张。仙蛊升炼暂不开放' }`);
  rep(`'魂道杀招不单独做：由游戏原有「组合杀招」系统承载——核心蛊为魂道蛊时，该杀招吃魂档差加伤/减伤'`,
      `'魂道杀招不单独做：由游戏原有「组合杀招」系统承载——杀招核心位为魂道蛊时，该杀招吃魂档差加伤/减伤'`);
  rep(`（核心为龙字蛊的杀招同享）`, `（杀招核心位为龙字蛊的同享）`);
  wr(p, s);
  console.log('_建新系统表.js OK', n, '处；剩余核心蛊（应只剩原著考据行）:', (s.match(/核心蛊/g) || []).length);
}

/* ---------- 4. 设定口径.md ---------- */
{
  const p = '设定口径.md';
  let s = rd(p), n = 0;
  const rep = (from, to) => { const c = s.split(from).length - 1; if (c < 1) throw new Error('[设定口径.md] 锚点 0 次：' + from); s = s.split(from).join(to); n += c; };
  rep(`杀招「万我」核心蛊`, `杀招「万我」核心位`);
  rep(`杀招核心蛊、合炼配方等`, `杀招核心位、合炼配方等`);
  wr(p, s);
  console.log('设定口径.md OK', n, '处；剩余核心蛊:', (s.match(/核心蛊/g) || []).length);
}

/* ---------- 5. engine.js × 4（魂形态/魂形蛊文案措辞） ---------- */
for (const p of ['engine.js', 'app/src/main/assets/engine.js', 'runtime/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  let s = rd(p), n = 0;
  s = s.replace(/核心蛊带「龙」的杀招/g, () => { n++; return '核心位带「龙」的杀招'; });
  s = s.replace(/以([\u4e00-\u9fa5]{1,4}道)蛊为核心蛊的杀招/g, (m, a) => { n++; return '以' + a + '蛊为杀招核心位的杀招'; });
  s = s.replace(/核心蛊名的伤害倍率/g, () => { n++; return '核心位名的伤害倍率'; });
  if (s.indexOf('核心蛊') >= 0) throw new Error('[' + p + '] 仍残留核心蛊');
  wr(p, s);
  console.log(p, 'OK', n, '处');
}