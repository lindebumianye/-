#!/usr/bin/env node
/* 同步根数据.js —— 把 runtime\ 下的权威 json 单向同步到仓库根
 *
 * 背景：server/index.js 里 ROOT = path.resolve(__dirname,'..')。
 *   线上 /opt/qms/server/index.js → ROOT=/opt/qms（数据齐全）
 *   本地 runtime/server/index.js  → ROOT=runtime（数据齐全）
 *   仓库根 server/index.js         → ROOT=仓库根（曾经缺 16 个 json，直接起不来）
 *
 * 口径：runtime\ 是权威副本，根目录是它的镜像。本脚本只做三件事：
 *   · 根缺 → 从 runtime 复制
 *   · 两边一致 → 跳过
 *   · 两边不一致 → 报冲突并退出 1，绝不覆盖（避免把别人改的那份冲掉）
 *
 * 用法：node tools/同步根数据.js          同步
 *      node tools/同步根数据.js --check 只检查不写
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'runtime');
const checkOnly = process.argv.includes('--check');
const md5 = p => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');

const files = fs.readdirSync(SRC).filter(f => f.endsWith('.json'));
const copied = [], same = [], conflict = [];

for (const f of files) {
  const a = path.join(SRC, f), b = path.join(ROOT, f);
  if (!fs.existsSync(b)) {
    if (!checkOnly) fs.copyFileSync(a, b);
    copied.push(f);
    continue;
  }
  if (md5(a) === md5(b)) { same.push(f); continue; }
  if (process.argv.includes('--force') && !checkOnly) { fs.copyFileSync(a, b); copied.push(f + '（覆盖）'); continue; }
  conflict.push(f);
}

console.log('runtime json ' + files.length + ' 个 | 根缺 ' + copied.length + ' | 一致 ' + same.length + ' | 冲突 ' + conflict.length);

/* 非 json 的运行时资产：server/index.js 还 require 这两个 */
const assets = [
  ['自创蛊_算法.js', '自创蛊_算法.js'],                       // require(path.join(ROOT,'自创蛊_算法.js'))
  [path.join('server', '自创蛊_运行时.json'), path.join('server', '自创蛊_运行时.json')]  // require(path.join(__dirname,'自创蛊_运行时.json'))
];
for (const [from, to] of assets) {
  const a = path.join(SRC, from), b = path.join(ROOT, to);
  if (!fs.existsSync(a)) continue;
  if (!fs.existsSync(b)) {
    if (!checkOnly) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
    copied.push(to);
  } else if (md5(a) === md5(b)) same.push(to);
  else if (process.argv.includes('--force') && !checkOnly) { fs.copyFileSync(a, b); copied.push(to + '（覆盖）'); }
  else conflict.push(to);
}
console.log('+ 运行时资产 ' + assets.length + ' 项');
if (copied.length) console.log((checkOnly ? '待复制：' : '已复制：') + copied.join('、'));
if (conflict.length) {
  console.log('冲突（两边内容不同，未覆盖，请人工定谁权威）：' + conflict.join('、'));
  process.exit(1);
}
if (checkOnly) console.log(copied.length ? 'CHECK 根目录缺少 ' + copied.length + ' 个文件' : 'CHECK 根目录与 runtime 完全一致');
else console.log(copied.length ? 'DONE 根目录已补齐' : 'DONE 无需变更');