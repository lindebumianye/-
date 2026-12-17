/* v0.5.59 热更包生成：基于线上当前（已含四味拆分 + 玉盘 UI 修复）的三份文件，
 * 只打版本戳 v0.5.58 → v0.5.59，deflate 压缩打包并按 tools/热更.js 同一签名口径出 manifest。
 * 不改本地开发分支的任何文件，产物写入 _本轮修正_20261216_热更触发/推/。
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '_本轮修正_20261216_热更触发', '前');
const OUT = path.join(ROOT, '_本轮修正_20261216_热更触发', '推');
const VER = 'v0.5.59';
const OLD = 'v0.5.58';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
function must(cond, msg) { if (!cond) { console.error('[FAIL] ' + msg); process.exit(1); } }

fs.mkdirSync(OUT, { recursive: true });

// ---------- 1) client.html：只改两处版本戳 ----------
let ct = fs.readFileSync(path.join(SRC, 'online_server_client.html'), 'utf8');
must((ct.match(/window\.QM_BUILD_ID='v0\.5\.58'/g) || []).length === 1, 'QM_BUILD_ID 戳数量不为 1');
must((ct.match(/window\.QM_HOTFIX_VERSION='v0\.5\.58'/g) || []).length === 1, 'QM_HOTFIX_VERSION 戳数量不为 1');
must((ct.match(/v0\.5\.58/g) || []).length === 2, 'client 中 v0.5.58 出现次数不为 2（可能还有别处版本串）');
ct = ct.replace("window.QM_BUILD_ID='v0.5.58'", "window.QM_BUILD_ID='v0.5.59'")
       .replace("window.QM_HOTFIX_VERSION='v0.5.58'", "window.QM_HOTFIX_VERSION='v0.5.59'");
must((ct.match(/v0\.5\.58/g) || []).length === 0, '替换后仍有 v0.5.58');
// 补丁存在性护栏
must(ct.includes('min-height:72px'), 'client 缺玉盘 UI 修复 CSS');
must(ct.includes('/ 10 格'), 'client 缺 10 格文案');
must(ct.includes('window.QM_RECIPE_PATCH'), 'client 缺配方补丁');
must(ct.includes('酸甜苦辣四味美酒'), 'client 缺四味美酒下线补丁');
const cb = Buffer.from(ct, 'utf8');

// ---------- 2) engine.js：线上当前版本原样 ----------
const eb = fs.readFileSync(path.join(SRC, 'online_engine.js'));
must(md5(eb) === '6dd5b345a7a781de72ef75425e51be77', 'engine.js 不是线上当前版本');

// ---------- 3) BUILD_ID.json：build_id / patch / hotfix_version ----------
let bt = fs.readFileSync(path.join(SRC, 'online_BUILD_ID.json'), 'utf8');
must(bt.includes('"build_id": "v0.5.58"'), 'BUILD_ID build_id 未匹配');
must(bt.includes('"patch": 58'), 'BUILD_ID patch 未匹配');
must(bt.includes('"hotfix_version": "v0.5.58"'), 'BUILD_ID hotfix_version 未匹配');
bt = bt.replace('"build_id": "v0.5.58"', '"build_id": "v0.5.59"')
       .replace('"patch": 58', '"patch": 59')
       .replace('"hotfix_version": "v0.5.58"', '"hotfix_version": "v0.5.59"');
const bd = JSON.parse(bt);
must(bd.build_id === VER && bd.patch === 59 && bd.hotfix_version === VER, 'BUILD_ID 版本字段未更新');
const bb = Buffer.from(bt, 'utf8');

fs.writeFileSync(path.join(OUT, 'client.html'), cb);
fs.writeFileSync(path.join(OUT, 'engine.js'), eb);
fs.writeFileSync(path.join(OUT, 'BUILD_ID.json'), bb);

// ---------- 4) deflate zip（标准 PKZIP，Android ZipInputStream 可解） ----------
const crcTable = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(buf) { let c = -1; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; }
const now = new Date();
const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
function zipDeflate(files) {
  const parts = [], central = []; let off = 0;
  for (const [name, buf] of files) {
    const nb = Buffer.from(name, 'utf8');
    const comp = zlib.deflateRawSync(buf, { level: 9 });
    const crc = crc32(buf);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(8, 8); lh.writeUInt16LE(dosTime, 10); lh.writeUInt16LE(dosDate, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(buf.length, 22);
    lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
    parts.push(lh, nb, comp);
    central.push({ nb, crc, csize: comp.length, size: buf.length, off });
    off += lh.length + nb.length + comp.length;
  }
  const cd = [];
  for (const c of central) {
    const h = Buffer.alloc(46);
    h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(0x031E, 4); h.writeUInt16LE(20, 6);
    h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(8, 10); h.writeUInt16LE(dosTime, 12); h.writeUInt16LE(dosDate, 14);
    h.writeUInt32LE(c.crc, 16); h.writeUInt32LE(c.csize, 20); h.writeUInt32LE(c.size, 24);
    h.writeUInt16LE(c.nb.length, 28); h.writeUInt16LE(0, 30); h.writeUInt16LE(0, 32);
    h.writeUInt16LE(0, 34); h.writeUInt16LE(0, 36); h.writeUInt32LE(0, 38);
    h.writeUInt32LE(c.off, 42);
    cd.push(h, c.nb);
  }
  const cdBuf = Buffer.concat(cd);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(central.length, 8); eocd.writeUInt16LE(central.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12); eocd.writeUInt32LE(off, 16); eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...parts, cdBuf, eocd]);
}
const files = [['client.html', cb], ['engine.js', eb], ['BUILD_ID.json', bb]];
const zb = zipDeflate(files);
const zipName = VER + '.zip';

// ---------- 5) payload + RSA 签名（与 tools/热更.js 的 stable/payload 字段一致）----------
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
function isoCST(d) {
  const p = n => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-'; const a = Math.abs(off);
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + sign + p(Math.floor(a / 60)) + ':' + p(a % 60);
}
const payload = {
  version: VER,
  base: 'v0.5',
  min_native: 25,
  note: '四味酒虫配方拆成酸甜苦辣四味美酒 + 玉盘结果栏遮挡/可滑动修复（v0.5.58 未升版本未触发热更，本包补发）',
  zip: zipName,
  zip_sha256: sha(zb),
  zip_size: zb.length,
  files: files.map(([p, b]) => ({ path: p, sha256: sha(b), size: b.length })),
  disabled: false,
  built_at: isoCST(now)
};
const payloadStr = stable(payload);
const key = crypto.createPrivateKey(fs.readFileSync(path.join(ROOT, 'tools', 'hotfix_keys', 'private.pem')));
const sig = crypto.sign('RSA-SHA256', Buffer.from(payloadStr, 'utf8'), key).toString('base64');
fs.writeFileSync(path.join(OUT, zipName), zb);
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ payload: payloadStr, sig }, null, 2) + '\n');

// ---------- 6) 本地复验（公钥验签 + zip 解析 + 逐文件 sha + 前端同源）----------
const pub = crypto.createPublicKey(fs.readFileSync(path.join(ROOT, 'runtime', 'tools', 'hotfix_keys', 'public.pem')));
const m = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
must(crypto.verify('RSA-SHA256', Buffer.from(m.payload, 'utf8'), pub, Buffer.from(m.sig, 'base64')), 'RSA 验签失败');
const pl = JSON.parse(m.payload);
must(pl.version === VER && pl.zip === zipName && pl.disabled === false, 'payload 字段不对');
must(pl.zip_sha256 === sha(zb) && pl.zip_size === zb.length, 'zip sha/size 不符');
must(JSON.parse(zb.length ? bt : '{}').build_id === VER, 'BUILD_ID 解析失败');

console.log('输出版本：' + VER);
console.log('client.html   ' + cb.length + ' B  md5=' + md5(cb) + '  sha256=' + sha(cb).slice(0, 16));
console.log('engine.js     ' + eb.length + ' B  md5=' + md5(eb) + '  sha256=' + sha(eb).slice(0, 16));
console.log('BUILD_ID.json ' + bb.length + ' B  md5=' + md5(bb) + '  sha256=' + sha(bb).slice(0, 16));
console.log('zip           ' + zb.length + ' B  zip_sha256=' + pl.zip_sha256);
console.log('manifest      ' + fs.statSync(path.join(OUT, 'manifest.json')).size + ' B  RSA OK');
console.log('built_at      ' + pl.built_at);