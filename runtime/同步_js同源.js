/* runtime/同步_js同源.js —— 把收敛后的 json 重新写成 js 同源文件（保留首行注释与变量名）
 * 用法：node runtime\同步_js同源.js
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const R = __dirname;

const PAIRS = [
  ['修订图鉴数据.js', '修订图鉴数据.json'],
  ['修订蛊虫收录表.js', '修订蛊虫收录表.json'],
  ['合炼配方表.js', '合炼配方表.json'],
  ['非战斗向蛊虫表.js', '非战斗向蛊虫表.json'],
  ['掉落表.js', '掉落表.json'],
  ['不可使用蛊虫表.js', '不可使用蛊虫表.json'],
];

for (const [jsFile, jsonFile] of PAIRS) {
  const jp = path.join(R, jsonFile);
  const sp = path.join(R, jsFile);
  if (!fs.existsSync(jp) || !fs.existsSync(sp)) { console.log('[跳过] ' + jsFile); continue; }
  const old = fs.readFileSync(sp, 'utf8');
  const head = old.split('\n')[0];
  const m = old.match(/window\.([A-Za-z_$][\w$]*)\s*=/);
  if (!m) { console.log('[跳过·无变量名] ' + jsFile); continue; }
  const obj = JSON.parse(fs.readFileSync(jp, 'utf8'));
  const body = head + '\nwindow.' + m[1] + ' = ' + JSON.stringify(obj, null, 2) + ';\n';
  fs.writeFileSync(sp, body, 'utf8');
  console.log(jsFile + ' ← ' + jsonFile + '（window.' + m[1] + '，' + body.length + ' 字节）');
}