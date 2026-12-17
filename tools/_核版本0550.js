// v0.5.50：只核「版本戳 / patch / INTEGRITY」三段（大地图正在被改，契约整跑会死在商家城32）
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const W = 'E:/安卓工程/';
let bad = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };

const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
const sizes = new Set();
CLIENTS.forEach(f => {
  const s = fs.readFileSync(W + f, 'utf8');
  ok(s.includes("window.QM_BUILD_ID='v0.5.50'"), f + ' QM_BUILD_ID=v0.5.50');
  ok(s.includes("window.QM_HOTFIX_VERSION='v0.5.50'"), f + ' QM_HOTFIX_VERSION=v0.5.50');
  ok(!/v0\.5\.47/.test(s), f + ' 无旧版本残留');
  sizes.add(Buffer.byteLength(s));
});
ok(sizes.size === 1, '六份 client 同源（' + [...sizes].join('/') + ' 字节）');

['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json']
  .forEach(f => {
    const b = JSON.parse(fs.readFileSync(W + f, 'utf8'));
    ok(b.build_id === 'v0.5.50' && b.hotfix_version === 'v0.5.50' && b.patch === 50, f + ' build/patch=50');
  });

['app/src/main/assets', 'runtime/android/app/src/main/assets'].forEach(d => {
  const j = JSON.parse(fs.readFileSync(path.join(W, d, 'INTEGRITY.json'), 'utf8'));
  const wrong = j.files.filter(f => {
    const p = path.join(W, d, f.path);
    if (!fs.existsSync(p)) return true;
    return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') !== f.sha256;
  });
  ok(wrong.length === 0, d + ' INTEGRITY ' + (j.files.length - wrong.length) + '/' + j.files.length + (wrong.length ? (' 不符：' + wrong.map(x => x.path).join(',')) : ''));
});

/* 四份引擎 / 算法同源 */
const h = f => crypto.createHash('sha256').update(fs.readFileSync(W + f)).digest('hex').slice(0, 16);
['engine.js', 'app/src/main/assets/engine.js', 'runtime/engine.js', 'runtime/android/app/src/main/assets/engine.js']
  .forEach(f => ok(h(f) === h('engine.js'), 'engine 同源 ' + f));
['自创蛊_算法.js', 'app/src/main/assets/自创蛊_算法.js', 'runtime/自创蛊_算法.js', 'runtime/android/app/src/main/assets/自创蛊_算法.js']
  .forEach(f => ok(h(f) === h('自创蛊_算法.js'), '算法同源 ' + f));

/* 数据自洽 */
const rt = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8').replace(/^\uFEFF/, ''));
const M = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8').replace(/^\uFEFF/, '')).材料;
ok(Object.keys(rt.材料).length === Object.keys(M).length, '运行时材料 = 总表 = ' + Object.keys(M).length);
ok(!rt.材料['九目兽王珠'], '九目兽王珠已从运行时删除');
ok(rt.配方.HL003['输入类别'] && rt.配方.HL003['输入类别'][0].数量 === 7, 'HL003 类别投料=7');
ok(Object.values(M).filter(m => m.兽王眼).length === 27, '兽王眼 27 只');
ok(Object.values(M).filter(m => m.兽王眼 && !(m.商铺 && m.商铺.买价 > 0)).length === 27, '兽王眼均不上架');
console.log(bad ? ('\n失败 ' + bad + ' 项') : '\n全部通过');
process.exit(bad ? 1 : 0);




