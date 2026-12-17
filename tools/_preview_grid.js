// 用真实 CSS 生成一张「15×7 格子」静态预览，再用 Edge 无头截图；只读仓库，产物在 %TEMP%
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const ROOT = 'E:\\安卓工程';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const html = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');

// 抽全部 <style> 内容
let css = '';
const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
let m;
while ((m = re.exec(html))) css += m[1] + '\n';

const CARD_W = Number(process.argv[2] || 691);
const CARD_H = Number(process.argv[3] || 300);
const CELL = Number(process.argv[4] || 38);
const C = 15, R = 7;
const names = ['青茅山', '青茅山', '青茅山', '竹林', '寨墙', '青茅山', '青茅山', '后瀑', '青茅山', '竹林深处', '黄龙江', '青茅山', '青茅山', '花酒', '青茅山'];
let tiles = '';
for (let i = 0; i < C * R; i++) {
  const cls = i === 52 ? 'tile me' : 'tile';
  tiles += `<div class="${cls}" style="width:${CELL}px!important;height:${CELL}px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important">${names[i % names.length]}</div>`;
}

const page = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>
<style>
body{margin:0;background:#0b0e10;display:flex;justify-content:center;align-items:flex-start;padding:10px}
#mapCard{width:${CARD_W}px;height:${CARD_H}px;overflow:hidden}
</style></head><body>
<div class="card" id="mapCard"><h2 id="mapTitle">地 图</h2>
<div id="mapGrid" style="width:100%!important;height:${Math.round(CELL * R)}px!important;margin-left:auto!important;margin-right:auto!important;justify-content:center!important;grid-template-columns:repeat(${C},${CELL}px)!important;grid-template-rows:repeat(${R},${CELL}px)!important">${tiles}</div>
</div></body></html>`;

const dir = path.join(os.tmpdir(), 'qmgrid');
fs.mkdirSync(dir, { recursive: true });
const f = path.join(dir, 'grid_preview.html');
fs.writeFileSync(f, page, 'utf8');
const png = path.join(dir, 'grid_preview.png');
try { fs.unlinkSync(png); } catch (e) { }
const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files',
  '--force-device-scale-factor=2', '--window-size=' + (CARD_W + 40) + ',' + (CARD_H + 40),
  '--screenshot=' + png, 'file:///' + f.replace(/\\/g, '/')];
cp.execFileSync(EDGE, args, { stdio: 'pipe', timeout: 60000 });
console.log('PNG ' + png + ' ' + (fs.existsSync(png) ? fs.statSync(png).size + 'B' : 'MISSING'));