const fs = require('fs');
const ROOT = 'E:/安卓工程/';
const section = '\n' + fs.readFileSync(ROOT + 'tools/_四味记录_更新说明.txt', 'utf8').replace(/\r\n/g, '\n') + '\n';
const p1 = ROOT + '更新说明.md';
let s1 = fs.readFileSync(p1, 'utf8');
if (!s1.includes('四味酒虫配方拆四味美酒 + 玉盘结果栏遮挡')) {
  s1 = s1.replace(/\s*$/, '\n') + section;
  fs.writeFileSync(p1, s1, 'utf8');
  console.log('更新说明.md 已追加');
} else console.log('更新说明.md 已存在，跳过');

const p2 = ROOT + '待办事项.md';
let s2 = fs.readFileSync(p2, 'utf8');
const ex = fs.readFileSync(ROOT + 'tools/_四味记录_待办例外.txt', 'utf8').replace(/\r\n/g, '\n').trim();
if (!s2.includes('第五次）**：四味酒虫配方拆四味美酒')) {
  const anchor = '- **线上例外（2026-12-16 用户指示「只更新改了的文件」· 第四次）**：';
  const idx = s2.indexOf(anchor);
  if (idx < 0) throw new Error('找不到第四次线上例外锚点');
  const nl = s2.indexOf('\n', idx);
  s2 = s2.slice(0, nl + 1) + ex + '\n' + s2.slice(nl + 1);
  console.log('待办事项.md 已插入第五次例外');
} else console.log('待办事项.md 已有第五次例外，跳过');
const done = fs.readFileSync(ROOT + 'tools/_四味记录_已完成.txt', 'utf8').replace(/\r\n/g, '\n').trim();
if (!s2.includes('四味酒虫 HL001 改为 酸味美酒＋甜味美酒')) {
  const a2 = '## 已完成\n\n';
  const idx2 = s2.indexOf(a2);
  if (idx2 < 0) throw new Error('找不到已完成锚点');
  s2 = s2.slice(0, idx2 + a2.length) + done + '\n' + s2.slice(idx2 + a2.length);
  console.log('待办事项.md 已完成已追加');
} else console.log('待办事项.md 已完成已有，跳过');
fs.writeFileSync(p2, s2, 'utf8');
// 同步把「四项」口径改「五项」（若还在）
if (s2.includes('另做过四项只推改动文件的在线数据修正')) {
  s2 = s2.replace('另做过四项只推改动文件的在线数据修正', '另做过五项只推改动文件的在线数据修正');
  fs.writeFileSync(p2, s2, 'utf8');
  console.log('待办 0 口径 四项→五项');
}