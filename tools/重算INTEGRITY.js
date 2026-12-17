/* 一次性：按 assets 实际字节重算两份 INTEGRITY.json 的 sha256 */
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const WB = path.join(__dirname, '..');
const dirs = ['app/src/main/assets', 'runtime/android/app/src/main/assets'];
for (const d of dirs) {
  const ip = path.join(WB, d, 'INTEGRITY.json');
  const j = JSON.parse(fs.readFileSync(ip, 'utf8'));
  for (const f of j.files) {
    const b = fs.readFileSync(path.join(WB, d, f.path));
    f.sha256 = crypto.createHash('sha256').update(b).digest('hex');
  }
  fs.writeFileSync(ip, JSON.stringify(j, null, 2) + '\n');
  console.log('updated', d, '→', j.files.map(f => f.path).join(', '));
}
