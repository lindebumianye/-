/* 底图真实渲染截图（无头 Edge）：把 client.html 里的底图块原样搬到一张静态页上跑，出 PNG + 诊断。
 * 用法：
 *   node tools\截图底图.js [行] [列] [输出名]
 * 产物：_shot\index.html、_shot\<输出名>.png、_shot\loud.txt
 * 说明：不碰仓库任何线上文件；只读 client.html 与图集。 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_shot');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;

/* ---------- 1. 选视口 ---------- */
const argR = parseInt(process.argv[2] || '', 10);
const argC = parseInt(process.argv[3] || '', 10);
const label = process.argv[4] || '底图';
let anchor = null;
if (!isNaN(argR) && !isNaN(argC)) anchor = { r: argR, c: argC };
if (!anchor) {
  /* 兜底：找寨内建筑的中心（街巷最密，最能看出路/石地/墙的分层） */
  const areas = W.PLACE_AREAS || {};
  for (const k of Object.keys(areas)) {
    const a = areas[k];
    if (a.类别 === '寨内建筑' || a.类别 === '势力') { anchor = { r: a.r, c: a.c }; break; }
  }
  if (!anchor) anchor = { r: W.coreArea ? W.coreArea.r : 120, c: W.coreArea ? W.coreArea.c : 200 };
}
const vp = E.viewportOf(anchor.r, anchor.c);
const GW = vp.grid.length;                       // 17
const N = 15;                                    // 桌面默认列数
const sr = Math.max(0, Math.floor((GW - N) / 2));
const sc = Math.max(0, Math.floor(((vp.grid[0] || []).length - N) / 2));
const names = [];
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) names.push(String(vp.grid[sr + i][sc + j] || '空白'));
}

/* ---------- 2. 掩码需要外一圈：把 17×17 整块的 ground/surface 都灌进去 ---------- */
const GM = {}, SM = {};
for (let r = vp.r0 - 1; r <= vp.r0 + GW; r++) {
  for (let c = vp.c0 - 1; c <= vp.c0 + GW; c++) {
    GM[r + ',' + c] = W.groundOf(r, c);
    SM[r + ',' + c] = W.surfaceOf(r, c);
  }
}
const top = { r: vp.r0 + sr, c: vp.c0 + sc };

/* ---------- 3. 从 client.html 抽两块原文 ---------- */
const html = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
const cssStart = html.indexOf('<style id="qmSettingsCss">');
const cssEnd = html.indexOf('</style>', cssStart);
const CSS = html.slice(html.indexOf('>', cssStart) + 1, cssEnd);
const jsStart = html.indexOf('// ===== QM_SETTINGS_JS_BEGIN =====');
const jsEnd = html.indexOf('// ===== QM_SETTINGS_JS_END =====');
const JS = html.slice(jsStart, jsEnd);

/* ---------- 4. 拼页面 ---------- */
const tiles = [];
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const r = top.r + i, c = top.c + j;
    const t = names[i * N + j];
    tiles.push('<div class="tile" title="r' + r + 'c' + c + ' ' + t + '">' + t + '</div>');
  }
}
/* 基线三条地图样式原样搬过来（#mapCard / #mapGrid / .tile），保证量出来的格高与真机一致 */
const baseCss = fs.readFileSync(path.join(ROOT, 'styles', 'base', 'client.html'), 'utf8');
function pick(re) { const m = baseCss.match(re); return m ? m[0] : ''; }
const BASE_RULES = [
  pick(/#mapCard\{[^}]*\}/),
  pick(/#mapGrid\{[^}]*\}/),
  pick(/\.tile\{[^}]*\}/)
].join('\n');

const page = `<!doctype html><html data-qm-ground="1"><head><meta charset="utf-8">
<title>shot</title>
<style>
body{margin:0;padding:18px;background:#0b0e11;font-family:"Microsoft YaHei",sans-serif}
#stage{width:940px;display:flex;flex-direction:column}
#mapCard{background:#101316}
#mapTitle{color:#c8b98f;font-size:13px;padding:2px 4px 6px}
${BASE_RULES}
</style>
<style id="qmSettingsCss">${CSS}</style>
</head><body>
<pre id="diag" style="color:#8fd;font-size:11px;white-space:pre-wrap;margin:0 0 8px;max-width:960px"></pre><div id="stage"><div id="mapCard"><div id="mapTitle">青岩底图 · 渲染实拍</div>
<div id="mapGrid">${tiles.join('')}</div></div></div>
<script>
window.__errs=[];window.onerror=function(m,s,l,c){window.__errs.push(m+" @"+l+":"+c);return false;};
window.E={WORLD:{
  groundOf:function(r,c){var v=GM_JSON[r+','+c];return v===undefined?0:v;},
  surfaceOf:function(r,c){var v=SM_JSON[r+','+c];return v===undefined?0:v;}
}};
var NAMES_JSON=${JSON.stringify(names)};var GM_JSON=${JSON.stringify(GM)}, SM_JSON=${JSON.stringify(SM)};
</script>
<script>${JS}</script>
<script>
try{ window.QM_GROUND.on(); }catch(e){ document.title='ONERR '+(e&&e.message); }
setTimeout(function(){
  var g=document.getElementById('mapGrid'), card=document.getElementById('mapCard');
  var cv=document.getElementById('qmGround');
  var info={version:(window.QM_GROUND||{}).VERSION,
    state:window.QM_GROUND?window.QM_GROUND.get():null,
    tiles:g.getElementsByClassName('tile').length,
    gridChildren:g.children.length,
    canvases:card.getElementsByTagName('canvas').length,
    rowPitch:(function(){var t=g.getElementsByClassName('tile');if(t.length<=15)return 0;return +(t[15].getBoundingClientRect().top-t[0].getBoundingClientRect().top).toFixed(2);})(),
    colPitch:(function(){var t=g.getElementsByClassName('tile');if(t.length<2)return 0;return +(t[1].getBoundingClientRect().left-t[0].getBoundingClientRect().left).toFixed(2);})(),
    vig:getComputedStyle(document.documentElement).getPropertyValue('--qm-vig').trim(),
    afterBg:(function(){var s=getComputedStyle(card,'::after');
      return (s.backgroundImage||'').slice(0,60)+' / z='+s.zIndex+' / pe='+s.pointerEvents;})()};
  if(cv&&cv.getContext){var x=cv.getContext('2d'),d=x.getImageData(Math.round(cv.width/2),Math.round(cv.height/2),1,1).data;
    info.centerPixel=[d[0],d[1],d[2],d[3]];}
  /* 逐格取样：格心像素 vs 该格真实 ground/surface，用来自证"贴图对准格子" */
  var st=info.state;
  if(cv&&cv.getContext&&st&&st.box&&st.box.w>0){
    var x2=cv.getContext('2d'), b=st.box, dpr=cv.width/b.w;
    var pxOf=function(i,j){var X=Math.round(((b.cw+b.gapX)*j+b.cw/2)*dpr),
      Y=Math.round(((b.ch+b.gapY)*i+b.ch/2)*dpr);
      var q=x2.getImageData(X,Y,1,1).data;return [q[0],q[1],q[2]];};
    info.probe=[];
    [[0,0],[7,7],[0,14],[14,0],[14,14]].forEach(function(p){
      var rr=st.top.r+p[0], cc=st.top.c+p[1];
      info.probe.push({i:p[0],j:p[1],name:NAMES_JSON[p[0]*15+p[1]],
        g:window.E.WORLD.groundOf(rr,cc), s:window.E.WORLD.surfaceOf(rr,cc), px:pxOf(p[0],p[1])});});
  }
  info.errs=window.__errs;
  var line='qm-ground '+(info.state&&info.state.ready?'ready':'loading')+' · N='+info.state.N+
    ' · top=r'+info.state.top.r+'c'+info.state.top.c+
    ' · box='+Math.round(info.state.box.w)+'×'+Math.round(info.state.box.h)+
    ' · cw='+info.state.box.cw.toFixed(1)+' ch='+info.state.box.ch.toFixed(1)+
    ' · pitch='+info.rowPitch+'/'+info.colPitch+
    ' · vig='+info.vig+' · canv='+info.canvases+' tiles='+info.tiles+
    ' · probe='+(info.probe||[]).map(function(p){return p.name+'('+p.g+'/'+p.s+')'+p.px.join(',');}).join(' ')+
    ' · err='+(info.errs.length?info.errs.join(';'):'none');
  document.title='DIAG '+line;
  var pre=document.getElementById('diag');if(pre)pre.textContent=line;
},2600);
</script>
</body></html>`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), page, 'utf8');
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}

/* ---------- 5. 起本地静态服（图集同源，才能 createPattern 不被污染） ---------- */
if (process.argv.includes('--emit')) {              /* 只出页，不截图：交给 PowerShell 驱动 Edge（node 里 spawn Edge 不落盘） */
  console.log('EMIT ' + OUT + ' 顶格 r' + top.r + 'c' + top.c + ' ' + N + '×' + N);
  process.exit(0);
}
const PORT = 8912;
const MIME = { '.html': 'text/html;charset=utf-8', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  const p = path.join(OUT, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!p.startsWith(OUT) || !fs.existsSync(p)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

function sleepMs(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }

/* Edge 的 --user-data-dir 与 --screenshot 路径都走 ASCII（含中文目录时它静默不落盘），
   出图后再改名到中文名。 */
const PROF = path.join(require('os').tmpdir(), 'edgeprof_shot');

function shot(url, outFile) {
  const raw = path.join(require('os').tmpdir(), 'edgeshot.png');
  try { fs.unlinkSync(raw); } catch (e) {}
  const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1000,780', '--virtual-time-budget=6000',
    '--user-data-dir=' + PROF,
    '--screenshot=' + raw, url];
  cp.spawnSync(EDGE, args, { stdio: 'ignore', windowsHide: true });
  /* Edge 落盘有延迟：轮询到文件稳定为止 */
  const t0 = Date.now();
  let last = -1;
  while (Date.now() - t0 < 30000) {
    if (fs.existsSync(raw)) {
      const s = fs.statSync(raw).size;
      if (s > 1000 && s === last) {
        fs.copyFileSync(raw, outFile);
        return s;
      }
      last = s;
    }
    sleepMs(350);
  }
  return fs.existsSync(raw) ? (fs.copyFileSync(raw, outFile), fs.statSync(raw).size) : 0;
}

srv.listen(PORT, () => {
  const url = 'http://127.0.0.1:' + PORT + '/index.html';
  const png = path.join(OUT, label + '.png');
  try { fs.unlinkSync(png); } catch (e) {}
  const size = shot(url, png);
  /* 再抓一次 DOM，拿诊断行（dump-dom 走 stdout，先落盘再读） */
  const domFile = path.join(require('os').tmpdir(), 'edgedom.html');
  try { fs.unlinkSync(domFile); } catch (e) {}
  const fd = fs.openSync(domFile, 'w');
  cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
    '--virtual-time-budget=6000', '--user-data-dir=' + PROF,
    '--dump-dom', url], { stdio: ['ignore', fd, 'ignore'], windowsHide: true });
  try { fs.closeSync(fd); } catch (e) {}
  let diag = '';
  for (let i = 0; i < 40 && !diag; i++) {
    const t = fs.existsSync(domFile) ? fs.readFileSync(domFile, 'utf8') : '';
    const m = t.match(/DIAG (\{.*?\})<\/pre>/s) || t.match(/<title>DIAG (\{.*?\})<\/title>/s);
    if (m) diag = m[1];
    else sleepMs(400);
  }
  console.log('视口中心 r' + anchor.r + 'c' + anchor.c + ' → 顶格 r' + top.r + 'c' + top.c +
    ' · ' + N + '×' + N + ' 来自 ' + GW + '×' + GW);
  console.log('截图 ' + path.basename(png) + ' ' + size + 'B');
  console.log(diag ? '诊断 ' + diag : '诊断 未取到（--dump-dom 无输出）');
  srv.close();
});