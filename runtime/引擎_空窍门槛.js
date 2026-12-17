/* runtime/引擎_空窍门槛.js —— v0.4.14：未装入空窍的蛊不得施放（引擎权威口径，单机/服务端共用）
 * 幂等，可重复执行。改完覆盖 3 份 engine 副本。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const MAIN = path.join(ROOT, 'engine.js');
const GUARD = '      // v0.4.14 空窍门槛：只有装入空窍的蛊才能施放\n';

function patch(file) {
  let t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (t.includes('v0.4.14 空窍门槛')) { console.log('  已是新版：' + file); return; }
  const anchor = "    for (const n of seq) {\n      const s = GU_SKILLS[n];\n      if (!s) { logs.push(n + ' 未收录，跳过'); continue; }\n";
  if (!t.includes(anchor)) { console.log('  !! 找不到锚点：' + file); return; }
  const inject = anchor +
    GUARD +
    "      if (Array.isArray(player.equipped) && player.equipped.length >= 0 && !player.equipped.includes(n)) {\n" +
    "        logs.push(n + ' 未装入空窍，无法施放（先把它放进空窍）');\n" +
    "        continue;\n" +
    "      }\n";
  t = t.replace(anchor, inject);
  fs.writeFileSync(file, t.replace(/\n/g, '\r\n'));
  console.log('  已改：' + file);
}

patch(MAIN);
for (const rel of ['runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const f = path.join(ROOT, rel);
  if (!fs.existsSync(f)) { console.log('  跳过（不存在）：' + rel); continue; }
  fs.copyFileSync(MAIN, f);
  console.log('  已覆盖：' + rel);
}
const md5 = require('node:crypto').createHash('md5').update(fs.readFileSync(MAIN)).digest('hex').toUpperCase();
console.log('engine.js MD5 = ' + md5);