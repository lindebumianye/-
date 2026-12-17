// 修正：幡然蛊只退一半材料——1 种时退 0 种，2 种退 1 种，3 种退 1 种
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_频道与拆解_20261214';
const A = `        const _giveMats = _isLang ? _allMats : _allMats.filter((_, i) => i % 2 === 0);`;
const B = `        const _giveMats = _isLang ? _allMats : _allMats.slice(0, Math.floor(_allMats.length / 2));   /* 幡然只退一半，向下取整：1 种退 0、2 种退 1 */`;
for (const f of ['server/index.js', 'runtime/server/index.js']) {
  const file = path.join(ROOT, f);
  let s = fs.readFileSync(file, 'utf8');
  const tpl = s.includes('\r\n') ? A.replace(/\n/g, '\r\n') : A;
  const rep = s.includes('\r\n') ? B.replace(/\n/g, '\r\n') : B;
  const hit = s.includes(tpl);
  if (hit) s = s.replace(tpl, rep);
  console.log(f + ' 幡然半退修正: ' + hit);
  if (WRITE && hit) {
    const dst = path.join(BAK, f.replace(/[\\/]/g, '_'));
    fs.mkdirSync(BAK, { recursive: true });
    if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
    fs.writeFileSync(file, s, 'utf8');
  }
}
console.log(WRITE ? '已写入' : '【试运行】');