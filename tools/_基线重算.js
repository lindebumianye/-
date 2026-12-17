// 基线生成/校验：按 契约/check_contract.py 的 strip_blocks 口径剥离 QM 块，回退版本戳，输出 baseline.client.html
const fs = require('fs'), crypto = require('crypto');
const W = 'E:/安卓工程/';
const BEG = /(?:\/\*|\/\/)\s*=====\s*([A-Z_0-9]+)_BEGIN\s*=====\s*(?:\*\/)?/;
const END = /(?:\/\*|\/\/)\s*=====\s*([A-Z_0-9]+)_END\s*=====\s*(?:\*\/)?/;

function stripBlocks(s) {
  const lines = s.split(/(?<=\n)/);
  const starts = [], ends = [];
  lines.forEach((ln, i) => {
    let m = BEG.exec(ln); if (m) starts.push([i, m[1]]);
    let m2 = END.exec(ln); if (m2) ends.push([i, m2[1]]);
  });
  const cuts = [];
  for (const [i, name] of starts) {
    const cand = ends.filter(([k, n]) => n === name && k > i).map(x => x[0]);
    if (!cand.length) continue;
    const k = Math.min(...cand);
    let j = i;
    while (j >= 0 && !/<(?:style|script)[^>]*\bid="qm/i.test(lines[j])) j--;
    let m = k;
    while (m < lines.length && !/<\/(?:style|script)\s*>/i.test(lines[m])) m++;
    cuts.push([Math.max(0, j), Math.min(lines.length - 1, m)]);
  }
  const keep = new Array(lines.length).fill(true);
  for (const [a, b] of cuts) for (let x = a; x <= b; x++) keep[x] = false;
  let txt = lines.filter((_, i) => keep[i]).join('');
  txt = txt.replace(/<script type="text\/plain" id="qmSkin[^"]*">[\s\S]*?<\/script>\s*/g, '');
  txt = txt.replace(/<script id="qmSkinsRuntime">[\s\S]*?<\/script>\s*/g, '');
  return txt;
}
const [src, mode] = [process.argv[2] || 'styles/base/client.html', process.argv[3] || 'check'];
const raw = fs.readFileSync(W + src, 'utf8');
let out = stripBlocks(raw);
out = out.replace(/window\.QM_BUILD_ID='[^']*';window\.QM_HOTFIX_VERSION='[^']*';/,
                  "window.QM_BUILD_ID='v0.1.5';window.QM_HOTFIX_VERSION='v0.1.5';");
const md5 = crypto.createHash('md5').update(Buffer.from(out, 'utf8')).digest('hex');
console.log(src + ' 剥离后 md5=' + md5 + ' 字节=' + Buffer.byteLength(out, 'utf8'));
if (mode === 'write') {
  fs.writeFileSync(W + 'baseline.client.html', out, 'utf8');
  console.log('已写 baseline.client.html');
}