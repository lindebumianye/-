/* 第 15 批：点位整体贴图（B1 水系 11 名）静态校验
   跑法：node tools/测点位整体贴图.js  → 全 PASS 退出码 0；任一失败退出码 1 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'styles', 'place_art', 'manifest.json'), 'utf8'));
let fail = 0;
const ok = (c, msg) => { if (c) console.log('PASS ', msg); else { fail++; console.log('FAIL ', msg); } };
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const pngSize = (p) => { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const names = Object.keys(man['点位']);

// A. manifest 与 engine grid blob 一致
for (const n of names) {
  const b = man['点位'][n], set = new Set([n, n + '·深处']);
  let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1, cnt = 0;
  for (let r = 0; r < W.grid.length; r++) for (let c = 0; c < W.grid[r].length; c++) {
    const t = W.grid[r][c]; if (!set.has(t)) continue;
    cnt++; if (r < r0) r0 = r; if (r > r1) r1 = r; if (c < c0) c0 = c; if (c > c1) c1 = c;
  }
  ok(cnt === b.总格数 && r0 === b.r0 && c0 === b.c0 && (c1 - c0 + 1) === b.w && (r1 - r0 + 1) === b.h,
    'A 清单↔grid ' + n + ' ' + b.slug + ' bbox r' + b.r0 + ' c' + b.c0 + ' ' + b.w + 'x' + b.h + ' 格数=' + cnt);
}

// B. 三皮肤贴图尺寸 = w*cell × h*cell；五处副本同哈希
const DEST = ['server', 'runtime\\server', 'app\\src\\main\\assets', 'runtime\\android\\app\\src\\main\\assets']
  .map(d => path.join(ROOT, d));
for (const n of names) {
  const b = man['点位'][n];
  for (const skin of ['dark', 'qingyan', 'pixel_a']) {
    const f = path.join(ROOT, 'styles', 'place_art', 'place_art_' + skin + '_' + b.slug + '.png');
    if (!fs.existsSync(f)) { ok(false, 'B 缺少 ' + f); continue; }
    const [pw, ph] = pngSize(f), cell = man['格像素'][skin];
    ok(pw === b.w * cell && ph === b.h * cell, 'B 尺寸 ' + skin + ' ' + b.slug + ' ' + pw + 'x' + ph + ' = ' + b.w + 'x' + b.h + '格 ×' + cell);
    for (const d of DEST) {
      const g = path.join(d, path.basename(f));
      if (!fs.existsSync(g)) { ok(false, 'B 副本缺失 ' + path.relative(ROOT, g)); continue; }
      if (sha(g) !== sha(f)) ok(false, 'B 副本不同 hash ' + path.relative(ROOT, g));
    }
  }
}
ok(true, 'B 副本核对完成（' + names.length * 3 + ' 张 × 4 处副本）');

// C. qm_skins.js 注册表 + 五份 client 的 QM_GROUND 接入
const skinJs = fs.readFileSync(path.join(ROOT, 'styles', 'skins', 'qm_skins.js'), 'utf8');
ok(skinJs.includes("var PLACE_ART={") && skinJs.includes("place_art_'+skin+'_'+pa.slug+'.png"), 'C qm_skins.js PLACE_ART + 扁平 URL');
ok(names.every(n => skinJs.includes("'" + n + "':'" + man['点位'][n].slug + "'")), 'C qm_skins.js 11 名全在表');
const CLIENTS = ['styles\\base\\client.html', 'server\\client.html', 'runtime\\server\\client.html',
  'app\\src\\main\\assets\\client.html', 'runtime\\android\\app\\src\\main\\assets\\client.html'];
for (const c of CLIENTS) {
  const t = fs.readFileSync(path.join(ROOT, c), 'utf8');
  ok(t.includes('function placeAt(i,j,r,c)') && t.includes("im.src='place_art_qingyan_'+slug+'.png'") &&
     t.includes('placeAt(i,j,r,c);') && t.includes('PLACE_CSS'), 'C ' + c + ' QM_GROUND 接入 + 运行时块');
}
console.log('\n' + (fail ? 'FAILED ' + fail : 'ALL PASS'));
process.exit(fail ? 1 : 0);