// 0616m：按行号打印指定文件片段（每行截断到 N 字符）
const fs = require('fs');
const [file, a, b, n] = process.argv.slice(2);
const max = Number(n || 400);
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
for (let i = Number(a) - 1; i < Math.min(Number(b), lines.length); i++) {
  const t = lines[i].replace(/\s+$/, '');
  console.log((i + 1) + '| ' + (t.length > max ? t.slice(0, max) + ' …[' + t.length + ']' : t));
}