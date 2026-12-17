/* 蛊仙传 · 热更新打包（v0.4.x 起的主通道）
 *
 * 用法（仓库根目录）：
 *   node tools\热更.js "本次改动说明"              # 版本末位 +1
 *   node tools\热更.js --version v0.4.1 "说明"     # 指定版本
 *   node tools\热更.js --dry                       # 只打印清单，不写盘
 *   node tools\热更.js --stamp                     # 额外把 QM_BUILD_ID / BUILD_ID.json 改成新版
 *   node tools\热更.js --meta-only --min-native 25 "说明"   # 小型适配：只下发 BUILD_ID.json（约 1KB）
 *
 * 注意：默认不动 QM_BUILD_ID（保持与服务端 BUILD_ID.json 一致），否则客户端
 *       每次连上都会弹红条「版本不同步」。玩家看到的版本号来自原生 getHotfixVersion()。
 *
 * 规则：
 *   · 只下发 4 个文件：client.html / engine.js / 自创蛊_算法.js / BUILD_ID.json
 *   · 版本号只动末位；前两位要用户明确说了才动
 *   · 用 tools/hotfix_keys/private.pem 做 SHA256withRSA 签名（node 原生 crypto，无需 python 依赖）
 *   · 产出 hotfix/manifest.json + hotfix/vX.Y.Z.zip，同步到服务器 /opt/qms/hotfix/ 即生效
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HD = path.join(ROOT, 'hotfix');
const KEY = path.join(ROOT, 'tools', 'hotfix_keys', 'private.pem');
const MAN = path.join(HD, 'manifest.json');
const ASSETS = path.join(ROOT, 'app', 'src', 'main', 'assets');
let FILES = ['client.html', 'engine.js', '自创蛊_算法.js', 'BUILD_ID.json'];

const argv = process.argv.slice(2);
const dry = argv.includes('--dry');
const stamp = argv.includes('--stamp');   // 默认不改版本戳：客户端 QM_BUILD_ID 必须与服务端 BUILD_ID.json 一致，否则每局都会弹红条
const metaOnly = argv.includes('--meta-only');  // 小型适配：只下发版本号，前端大包随 APK 内置
const oi = argv.indexOf('--only');
/* 只下发指定文件：如 --only client.html,BUILD_ID.json。
   本次 v0.5.1 只改了前端 HTML，engine.js / 自创蛊_算法.js 未动，
   不下发它们能省约 2.2MB（zip 是 store 模式，包体≈原始大小合计）。 */
const onlyList = oi >= 0
  ? String(argv[oi + 1] || '').split(',').map(s => s.trim()).filter(Boolean)
  : null;
const vi = argv.indexOf('--version');
const forceVer = vi >= 0 ? argv[vi + 1] : '';
const ni = argv.indexOf('--min-native');
const forceMinNative = ni >= 0 ? Number(argv[ni + 1]) : 0;
const noi = argv.indexOf('--note');
const note = (noi >= 0 ? String(argv[noi + 1] || '') : '') ||
  (argv.filter((a, i) => !['--dry', '--stamp', '--meta-only', '--only'].includes(a) && a !== '--version' && a !== '--min-native' && a !== '--note' && i !== vi + 1 && i !== ni + 1 && i !== oi + 1 && i !== noi + 1).join(' ') || '热更新');

function bump(v) {
  const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) throw new Error('版本号格式不对：' + v);
  return `v${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
}
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }

if (!fs.existsSync(MAN)) throw new Error('缺少 hotfix/manifest.json');
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const cur = JSON.parse(man.payload);
const ver = forceVer || bump(cur.version);
if (!/^v\d+\.\d+\.\d+$/.test(ver)) throw new Error('版本格式不对：' + ver);

// 0) 护栏：打包用的 assets 前端必须与仓库里其他几份逐字同源，
//    否则热更会把「另一版前端」盖到玩家手机上（v0.4.2 就是这么丢掉多人榜的）
const SRC = ['styles\\base\\client.html', 'runtime\\server\\client.html', 'runtime\\android\\app\\src\\main\\assets\\client.html'];
const { sha256File } = (() => ({ sha256File: p => sha(fs.readFileSync(p)) }))();
const assetsSha = sha256File(path.join(ASSETS, 'client.html'));
const diff = SRC.filter(p => !fs.existsSync(path.join(ROOT, p)) || sha256File(path.join(ROOT, p)) !== assetsSha);
if (diff.length) {
  console.error('\n[!] 前端不同源，拒绝打包：');
  console.error('    ' + path.join(ASSETS, 'client.html') + ' 与下列文件不一致');
  diff.forEach(p => console.error('      ' + p));
  console.error('    做法：确认哪份是最新（通常是 styles\\base\\client.html），同步到全部 6 份后再打包。');
  process.exit(3);
}

// 1) 取前端文件，client.html / BUILD_ID 里把版本戳改成新版
if (metaOnly) FILES = ['BUILD_ID.json'];
if (onlyList && onlyList.length) FILES = onlyList;
const blobs = {};
for (const fn of FILES) {
  const p = path.join(ASSETS, fn);
  if (!fs.existsSync(p)) throw new Error('缺少 ' + p);
  let b = fs.readFileSync(p);
  if (stamp && fn === 'client.html') {
    let t = b.toString('utf8');
    t = t.replace(/window\.QM_BUILD_ID='[^']+'/, `window.QM_BUILD_ID='${ver}'`);
    if (/window\.QM_HOTFIX_VERSION\s*=\s*'[^']+'/.test(t))
      t = t.replace(/(window\.QM_HOTFIX_VERSION\s*=\s*')[^']+(')/, `$1${ver}$2`);
    else
      t = t.replace(`window.QM_BUILD_ID='${ver}'`,
        `window.QM_BUILD_ID='${ver}';window.QM_HOTFIX_VERSION='${ver}'`);
    b = Buffer.from(t, 'utf8');
  }
  if (stamp && fn === 'BUILD_ID.json') {
    const d = JSON.parse(b.toString('utf8'));
    d.build_id = ver; d.patch = Number(ver.split('.')[2]); d.hotfix_version = ver;
    b = Buffer.from(JSON.stringify(d, null, 2) + '\n', 'utf8');
  }
  blobs[fn] = b;
}

// 2) 打 zip（无第三方依赖：手写 store 模式 zip，避免 deflate 实现差异）
function zip(files) {
  const parts = [], central = [];
  let off = 0;
  const crcTable = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
    return t;
  })();
  const crc32 = buf => { let c = -1; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  for (const [name, buf] of Object.entries(files)) {
    const nb = Buffer.from(name, 'utf8');
    const crc = crc32(buf);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(0, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(buf.length, 18); lh.writeUInt32LE(buf.length, 22);
    lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
    parts.push(lh, nb, buf);
    central.push({ nb, crc, size: buf.length, off });
    off += lh.length + nb.length + buf.length;
  }
  const cd = [];
  for (const c of central) {
    const h = Buffer.alloc(46);
    h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6);
    h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0, 12);
    h.writeUInt16LE(0, 14); h.writeUInt32LE(c.crc, 16); h.writeUInt32LE(c.size, 20);
    h.writeUInt32LE(c.size, 24); h.writeUInt16LE(c.nb.length, 28); h.writeUInt16LE(0, 30);
    h.writeUInt16LE(0, 32); h.writeUInt16LE(0, 34); h.writeUInt16LE(0, 36);
    h.writeUInt32LE(0, 38); h.writeUInt32LE(c.off, 42);
    cd.push(h, c.nb);
  }
  const cdBuf = Buffer.concat(cd);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(central.length, 8); eocd.writeUInt16LE(central.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12); eocd.writeUInt32LE(off, 16); eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...parts, cdBuf, eocd]);
}

const zipName = ver + '.zip';
const zb = zip(blobs);

const payload = {
  version: ver,
  base: `v${ver.split('.')[0].slice(1)}.${ver.split('.')[1]}`,
  min_native: forceMinNative || Number((JSON.parse(fs.readFileSync(path.join(ASSETS, 'BUILD_ID.json'), 'utf8')).hotfix || {}).min_native) || cur.min_native || 16,
  note,
  zip: zipName,
  zip_sha256: sha(zb),
  zip_size: zb.length,
  files: Object.entries(blobs).map(([p, b]) => ({ path: p, sha256: sha(b), size: b.length })),
  disabled: false,
  built_at: new Date().toISOString().replace(/\.\d+Z$/, '+00:00')
};
// 稳定序列化：递归按 key 排序（原来用 JSON.stringify 的数组 replacer，
// 会把嵌套对象里的 path/sha256/size 全部过滤掉，客户端会判「热更文件不全」）
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
const payloadStr = stable(payload);

console.log('[热更] ' + cur.version + ' → ' + ver + '  ' + note);
Object.entries(blobs).forEach(([p, b]) => console.log('   ' + p + '  ' + b.length + ' 字节  ' + sha(b).slice(0, 16)));

if (!fs.existsSync(KEY)) {
  console.error('\n[!] 缺私钥：' + KEY);
  console.error('    APK 内置公钥对应的私钥不在这台机器上，无法签名；清单与 zip 未写盘。');
  process.exit(2);
}
const key = crypto.createPrivateKey(fs.readFileSync(KEY));
const sig = crypto.sign('RSA-SHA256', Buffer.from(payloadStr, 'utf8'), key).toString('base64');

if (dry) { console.log('\n[dry] 清单如下（未写盘）：\n' + payloadStr); process.exit(0); }

fs.writeFileSync(path.join(HD, zipName), zb);
fs.writeFileSync(MAN, JSON.stringify({ payload: payloadStr, sig }, null, 2) + '\n');
console.log('\n   包：hotfix/' + zipName + '  ' + zb.length + ' 字节');
console.log('   签名：SHA256withRSA OK');
console.log('   下一步：同步 hotfix/ 到服务器 /opt/qms/hotfix/（不重启、不发 APK）');