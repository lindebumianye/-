// 修引擎 bug：shield 的「减伤」参数写了等于白写
//   shield 分支原本写 u.damageReduce = max(...)，但 recalcUnit 每回合都会用
//   「基础减伤 + u.reduceBonus」把 damageReduce 重算覆盖，所以 47 条护盾蛊的减伤全失效。
//   改为落到 u.reduceBonus（recalcUnit 唯一认的字段）。
// 用法：node tools\_修补R_护盾减伤.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_护盾减伤_20261214');

const OLD = "if (q.\u51cf\u4f24) u.damageReduce = Math.max(u.damageReduce || 0, q.\u51cf\u4f24);";
const NEW = "if (q.\u51cf\u4f24) u.reduceBonus = Math.max(u.reduceBonus || 0, q.\u51cf\u4f24);";

function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

let any = false;
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const cnt = src.split(OLD).length - 1;
  if (cnt === 0) { console.log('  ? ' + f.padEnd(44) + ' 未找到原句'); continue; }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.split(OLD).join(NEW), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + cnt + ' 处');
  any = true;
}
console.log(any ? '' : '\n没有可改的地方（可能已经改过）。');
console.log(WRITE ? '已写入。' : '\n【试运行】加 --write 才落盘');