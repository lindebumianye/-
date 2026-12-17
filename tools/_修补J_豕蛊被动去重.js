// 修 白豕蛊 / 黑豕蛊 装备被动重复计入：固定 +2 与「每游戏天 +2、上限 +10」被同时结算，
// 装备 5 天会得到 12 点力量（超过描述上限 10）。改为 effects 只留描述（flavor），
// 加成完全交给 数值.每游戏天 / 数值.上限 的成长逻辑。
// 用法：node tools\_修补J_豕蛊被动去重.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补J_20261214');

const FILES = [
  'engine.js',
  'runtime\\engine.js',
  'app\\src\\main\\assets\\engine.js',
  'runtime\\android\\app\\src\\main\\assets\\engine.js'
];

const NEW_EFFECTS = [
  { type: 'flavor', raw: '每游戏天 +2 力量，累计上限 +10（不叠加固定值）' }
];

function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.basename(path.dirname(file)) + '_' + path.basename(file));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

for (const f of FILES) {
  const file = path.join(ROOT, f);
  if (!fs.existsSync(file)) { console.log('  缺 ' + f); continue; }
  let src = fs.readFileSync(file, 'utf8');
  let n = 0;
  // 只在 GU_EQUIP 块内定位，避免误改 GU_BATTLE 里的同名战斗条目
  const eqStart = src.indexOf('const GU_EQUIP = ');
  const brStart = src.indexOf('/* === GU_BATTLE_BEGIN ===');
  const eqEnd = brStart > eqStart ? brStart : src.length;
  for (const nm of ['白豕蛊', '黑豕蛊']) {
    const key = '"' + nm + '":';
    const i = src.indexOf(key, eqStart);
    if (i < 0 || i > eqEnd) { console.log('  ! ' + f + ' 的 GU_EQUIP 里找不到 ' + nm); continue; }
    // 截出该条对象的 {} 范围
    const gs = src.indexOf('{', i);
    let d = 0, ge = -1;
    for (let k = gs; k < src.length; k++) {
      const c = src[k];
      if (c === '"') { k++; while (k < src.length && !(src[k] === '"' && src[k - 1] !== '\\')) k++; continue; }
      if (c === '{') d++;
      else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
    }
    const obj = JSON.parse(src.slice(gs, ge + 1));
    const old = JSON.stringify(obj.effects);
    obj.effects = JSON.parse(JSON.stringify(NEW_EFFECTS));
    if (WRITE) src = src.slice(0, gs) + JSON.stringify(obj) + src.slice(ge + 1);
    console.log('  ' + f.padEnd(44) + nm + '  effects ' + old + ' → ' + JSON.stringify(obj.effects));
    n++;
  }
  if (WRITE && n) { backup(file); fs.writeFileSync(file, src, 'utf8'); }
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));