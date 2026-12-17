// 修「驭兽蛊能抓野猪王、抓不了水蜗王」：
// ① makeEnemy('boarKing') 漏标 boss → 野猪王被当普通野兽
// ② makeEnemy('profile') 无条件 boss:true → 普通 profile 怪（如水蜗）也被当首领
// 正解：boss 按档案是否带「首领特性」判定；boarKing 直接标 true。
// 用法：node tools\_修补QQ_首领标记.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_首领标记_20261214';
fs.mkdirSync(BAK, { recursive: true });
function backup(file) {
  if (!WRITE) return;
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const A_PROFILE = `      return { id: eid, name: profile.名称, speed, hp, max: hp,
        atk: profile.攻, 减伤, profile, traits, shield: shieldFirst, evade, boss: true };`;
const B_PROFILE = `      /* v0.5.33 首领标记修正：原来一律 boss:true，导致普通 profile 怪（如水蜗）也被驭兽蛊当成首领拒绝。
         现在按档案有没有「首领特性」判定——首领档案带 首领特性名 / 首领特性，普通怪没有。 */
      const _isBossMob = !!(profile['首领特性名'] || profile['首领特性'] || profile['首领'] || profile.boss);
      return { id: eid, name: profile.名称, speed, hp, max: hp,
        atk: profile.攻, 减伤, profile, traits, shield: shieldFirst, evade, boss: _isBossMob };`;

const A_KING = `    if (kind === 'boarKing')
      return { id: eid, name: '野猪王', speed: CFG.BOAR_KING.speed,
        hp: CFG.BOAR_KING.hp, max: CFG.BOAR_KING.hp, atk: CFG.BOAR_KING.atk };`;
const B_KING = `    if (kind === 'boarKing')
      /* v0.5.33：野猪王是首领，补上 boss 标记——否则驭兽蛊能抓走它（奴隶蛊才该抓首领） */
      return { id: eid, name: '野猪王', speed: CFG.BOAR_KING.speed,
        hp: CFG.BOAR_KING.hp, max: CFG.BOAR_KING.hp, atk: CFG.BOAR_KING.atk, boss: true };`;

for (const f of ['engine.js', 'runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const a = s.includes(A_PROFILE), b = s.includes(A_KING);
  if (a) s = s.replace(A_PROFILE, B_PROFILE);
  if (b) s = s.replace(A_KING, B_KING);
  console.log(f.padEnd(42) + ' 普通怪修正=' + a + ' 野猪王补 boss=' + b);
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}
console.log(WRITE ? '\n✅ 已写入。' : '\n【试运行】加 --write 写入。');