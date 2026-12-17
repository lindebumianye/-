/* v0.5.55：江滩平铺首领段（encounter 第 7 参）+ 新野怪战斗表现注入 */
const fs = require('fs');
const P = 'E:/安卓工程/engine.js';
let src = fs.readFileSync(P, 'utf8');
const before = Buffer.byteLength(src, 'utf8');

/* ---------- ① encounter 加第 7 参 ---------- */
const oldSig = 'function encounter(fromTile, toTile, st, rng, mobTiles, deepTiles) {';
const newSig = 'function encounter(fromTile, toTile, st, rng, mobTiles, deepTiles, flatBossTiles) {';
if (!src.includes(oldSig)) { console.log('✗ encounter 签名未命中'); process.exit(1); }
src = src.replace(oldSig, newSig);

const oldRate = "        rateBoss = deep ? CFG.ENC_BOSS : 0;   // 阶段2c：首领只在深处高危";
const newRate = "        // v0.5.55：深处高危照旧；江滩这类平铺地块由 flatBossTiles 单独放开\n" +
  "        rateBoss = (deep || !!(flatBossTiles && flatBossTiles[toTile])) ? CFG.ENC_BOSS : 0;";
if (!src.includes(oldRate)) { console.log('✗ rateBoss 行未命中'); process.exit(1); }
src = src.replace(oldRate, newRate);

const key = '      rateNormal, rateBoss, probTile: checked ? toTile : null };';
if (!src.includes(key)) { console.log('✗ return 行未命中'); process.exit(1); }
src = src.replace(key, '      flatBoss: !!(flatBossTiles && flatBossTiles[toTile]),\r\n' + key);
console.log('① encounter 已放开平铺首领段');

/* ---------- ② GU_BATTLE.mob 注入新怪 ---------- */
const B = JSON.parse(fs.readFileSync('E:/安卓工程/怪物战斗表现.json', 'utf8').replace(/^\uFEFF/, '')).怪物;
const i = src.indexOf('const GU_BATTLE = {');
if (i < 0) { console.log('✗ 找不到 GU_BATTLE'); process.exit(1); }
const j = src.indexOf('mob: {', i);
// 找到 mob 对象结束（括号配平）
let depth = 0, k = src.indexOf('{', j), inStr = false, esc = false, end = -1;
for (let x = k; x < src.length; x++) {
  const ch = src[x];
  if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
  if (ch === '"') inStr = true;
  else if (ch === '{') depth++;
  else if (ch === '}') { depth--; if (depth === 0) { end = x + 1; break; } }
}
if (end < 0) { console.log('✗ mob 对象配平失败'); process.exit(1); }
let mob;
try { mob = JSON.parse(src.slice(k, end)); } catch (e) { console.log('✗ mob 解析失败 ' + e.message); process.exit(1); }
const beforeCnt = Object.keys(mob).length;
let add = 0, upd = 0;
for (const n of Object.keys(B)) {
  const e = B[n];
  const rec = {
    HP: e.HP, 攻: e.攻, 减伤: e.减伤, 速: e.速,
    traits: (e.traits || []).slice(),
    原文: e.原文 || '', 首领特性名: e.首领特性名 || undefined
  };
  if (!mob[n]) { mob[n] = rec; add++; }
  else if (JSON.stringify(mob[n].traits || []) !== JSON.stringify(rec.traits || [])) { mob[n] = rec; upd++; }
}
const mobTxt = 'mob: ' + JSON.stringify(mob);
src = src.slice(0, j) + mobTxt + src.slice(end);
console.log('② GU_BATTLE.mob ' + beforeCnt + ' → ' + Object.keys(mob).length + '（新增 ' + add + ' / 改写 ' + upd + '）');

fs.writeFileSync(P, src, 'utf8');
console.log('engine.js ' + before + ' → ' + Buffer.byteLength(src, 'utf8') + ' 字节');