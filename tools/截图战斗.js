/* 战斗面板真实渲染截图（无头 Edge）：只读 client.html，把它的 <style> 全量与第 16 批特效块
 * 搬到一张静态页上，手工摆出「我方/敌方卡片 + 行动中标签 + 日志行」，再用 QM_FX.play 播特效。
 * 用途：验证 (a) 「行动中」标签不再被 .bt-field 裁切 (b) 服务端日志行（带「> 」前缀）能真的播出特效。
 * 用法：node tools\截图战斗.js [输出名]
 * 产物：_shot\<输出名>.png（临时文件，验完可删）
 *
 * 踩坑记录：① 用 file:// 直开，不要在同进程起 http server 再 spawnSync Edge —— server 被阻塞、
 * Edge 等响应，双方便死锁；② Edge 的 --screenshot / --user-data-dir 必须是纯 ASCII 路径，
 * 中文目录会静默不落盘；③ 落盘有延迟，要轮询到文件大小稳定。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_shot');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const name = process.argv[2] || '战斗特效';

const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');

/* 1. 全量 CSS */
let css = '';
const re = /<style[^>]*>([\s\S]*?)<\/style>/g;
let m;
while ((m = re.exec(H))) css += m[1] + '\n';

/* 2. 第 16 批特效块（与测试同一切法） */
const i0 = H.indexOf('// ===== 第 16 批：战斗特效层');
const i1 = H.indexOf('// ===== QM_SETTINGS_JS_END =====');
if (i0 < 0 || i1 < i0) { console.error('找不到特效块'); process.exit(1); }
const spec = H.slice(i0, i1);

/* 3. 卡片 + 播放脚本 */
const card = (id, cls, nm, hp, tag) => `<div class="bt-card ${cls} current" id="${id}">
  <div class="bt-flag">行动中</div>
  <div class="bt-portrait">${nm}</div>
  <div class="bt-ct"><span>${tag}</span></div>
  <div class="bt-bar">${hp}</div>
  ${cls === 'ally' ? '<div class="bt-bar">真元 3686 / 3686</div><div class="bt-sts">灼烧 3 · 加速 2</div>' : ''}
</div>`;

const page = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<style>${css}</style>
<style>
  html,body{margin:0;background:#0b0f12}
  #logbox{position:fixed;right:12px;top:12px;width:300px;font-size:11px;color:#8b969e;
    background:#0f1417;border:1px solid #2a3238;border-radius:8px;padding:8px;line-height:1.7;z-index:5}
</style></head>
<body class="qm-battle">
<div id="btStage"><div class="bt-mid"><div class="bt-field">
  <div class="bt-zone"><div class="bt-row" id="btEnemyRow">${card('bt_e1', 'enemy', '水螅', '408 / 408', '敌')}</div></div>
  <div class="bt-zone"><div class="bt-row" id="btAllyRow">${card('bt_me', 'ally', 'xy', '3027 / 3027', '我')}</div></div>
</div></div></div>
<div id="logbox">
&gt; 【月光蛊】→ 80 伤害，敌剩 100<br>
&gt; 【爆燃蛊】→ 灼烧 3 层，敌剩 100<br>
&gt; 【吞火蛊】→ 吞噬灼烧 3 层，恢复 240 血
</div>
<script>${spec}</script>
<script>
window.me={logs:[],fight:null};
function fire(){
  var FX=window.QM_FX; if(!FX){return setTimeout(fire,100);}
  try{FX.on&&FX.on();}catch(e){}
  var rows=['> 【月光蛊】→ 80 伤害，敌剩 100','> 【爆燃蛊】→ 灼烧 3 层，敌剩 100','> 【吞火蛊】→ 吞噬灼烧 3 层，恢复 240 血'];
  var i=0;
  (function step(){
    if(i>=rows.length)return;
    var ev=FX.parse(rows[i++]);
    if(ev)FX.play(ev);
    setTimeout(step,150);
  })();
}
setTimeout(fire,300);
</script>
</body></html>`;

fs.mkdirSync(OUT, { recursive: true });
const tmp = os.tmpdir();
const htmlPath = path.join(tmp, 'qmfx_fight.html');   /* ASCII 路径 */
fs.writeFileSync(htmlPath, page, 'utf8');

const png = path.join(OUT, name + '.png');
const prof = path.join(tmp, 'edgeprof_qmfx');
const raw = path.join(tmp, 'qmfx_shot.png');
try { fs.unlinkSync(raw); } catch (e) {}

const url = 'file:///' + htmlPath.replace(/\\/g, '/');
const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
  '--force-device-scale-factor=1', '--window-size=1100,640', '--virtual-time-budget=1200',
  '--user-data-dir=' + prof, '--screenshot=' + raw, url];
cp.spawnSync(EDGE, args, { stdio: 'ignore', windowsHide: true, timeout: 90000 });

const t0 = Date.now();
let last = -1, size = 0;
while (Date.now() - t0 < 30000) {
  if (fs.existsSync(raw)) {
    size = fs.statSync(raw).size;
    if (size > 1000 && size === last) break;
    last = size;
  }
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
}
if (size > 1000) {
  try { fs.unlinkSync(png); } catch (e) {}
  fs.copyFileSync(raw, png);
  console.log('OK ' + png + '  ' + size + ' bytes');
} else {
  console.log('FAIL 没出图  url=' + url);
}