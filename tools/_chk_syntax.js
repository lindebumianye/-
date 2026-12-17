/* 语法体检：把 client.html 里两段白名单 inline JS 抽出来单独 node --check
 * 用法：node tools\_chk_syntax.js
 * 只读仓库；临时文件写 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'server', 'client.html');
const html = fs.readFileSync(SRC, 'utf8');
const dir = path.join(os.tmpdir(), 'qmchk');
fs.mkdirSync(dir, { recursive: true });

function grab(id) {
  const re = new RegExp('<script id="' + id + '"[^>]*>([\\s\\S]*?)</script>', 'i');
  const m = re.exec(html);
  return m ? m[1] : null;
}

let fail = 0;
for (const id of ['qmSettingsJs', 'qmSettingsCss']) {
  if (!id.endsWith('Js')) continue;
  const body = grab(id);
  if (body === null) { console.log('× 找不到 <script id="' + id + '">'); fail++; continue; }
  const f = path.join(dir, id + '.js');
  fs.writeFileSync(f, body, 'utf8');
  const r = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('× ' + id + ' 语法错误\n' + (r.stderr || '')); fail++; }
  else console.log('√ ' + id + ' 语法 OK（' + body.length + ' chars）');
}
console.log(fail ? '语法体检：' + fail + ' 处失败' : '语法体检：全部通过');
process.exit(fail ? 1 : 0);