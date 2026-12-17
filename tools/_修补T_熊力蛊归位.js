// 把熊力蛊从 LEGACY_GU 的硬编码分支里取出来，改走标准 effects
//   原实现：player.buffs['熊力蛊']=持续+1，普攻处硬编码 +30，不进 me.atk
//   现实现：effects 里 buff 力量 +30 点 → powerBonusOf 自动折进普攻，同时 me.atk +30
// 用法：node tools\_修补T_熊力蛊归位.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_熊力蛊归位_20261214');

const OLD1 = "const LEGACY_GU = { '\u6708\u5149\u86ca': 1, '\u6eaa\u6d41\u86ca': 1, '\u718a\u529b\u86ca': 1 };";
const NEW1 = "const LEGACY_GU = { '\u6708\u5149\u86ca': 1, '\u6eaa\u6d41\u86ca': 1 };";
const OLD2 = "(player.power + pb.add +\n        (player.buffs['\u718a\u529b\u86ca'] ? 30 : 0)) * pb.mul";
const NEW2 = "(player.power + pb.add) * pb.mul";

function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, 'utf8');
  const c1 = src.split(OLD1).length - 1;
  const c2 = src.split(OLD2).length - 1;
  console.log('  ' + f.padEnd(44) + ' LEGACY=' + c1 + ' 普攻=' + c2);
  if (c1 === 0 && c2 === 0) continue;
  backup(file);
  if (!WRITE) continue;
  src = src.split(OLD1).join(NEW1).split(OLD2).join(NEW2);
  fs.writeFileSync(file, src, 'utf8');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));