// 只读测量：把网格预览页在 Edge 里打开，报告真实轨道/格子尺寸并截图
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9411;
const URL = process.argv[2];
const OUT = process.argv[3] || path.join(os.tmpdir(), 'qmgrid', 'grid_shot.png');
function getJson(p) { return new Promise((res, rej) => { http.get({ host: '127.0.0.1', port: PORT, path: p }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files',
    '--remote-debugging-port=' + PORT, '--user-data-dir=C:\\temp\\edgeprof_m1', '--window-size=760,360', 'about:blank'], { stdio: 'ignore' });
  let tabs = null;
  for (let i = 0; i < 40; i++) { await sleep(250); try { tabs = await getJson('/json'); if (tabs && tabs.length) break; } catch (e) { } }
  const ws = new WebSocket(tabs[0].webSocketDebuggerUrl);
  let id = 0; const pend = new Map();
  const send = (m, p) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })); });
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await sleep(2000);
  const r = await send('Runtime.evaluate', {
    expression: `(() => { var g=document.getElementById('mapGrid'), c=document.getElementById('mapCard');
      var cs=getComputedStyle(g), t=g.children[0], cr=t.getBoundingClientRect(), cs2=getComputedStyle(t);
      return JSON.stringify({track:[cs.gridTemplateColumns, cs.gridTemplateRows], gap:cs.columnGap+'/'+cs.rowGap,
        tileRect:[Math.round(cr.width),Math.round(cr.height)], tileCS:[cs2.width,cs2.height,cs2.aspectRatio,cs2.boxSizing,cs2.padding,cs2.borderTopWidth],
        card:[Math.round(c.getBoundingClientRect().width),Math.round(c.getBoundingClientRect().height)], inline:(t.getAttribute('style')||'').slice(0,120)}); })()`,
    returnByValue: true
  });
  console.log('M ' + (r.result && r.result.value));
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
  console.log('PNG ' + OUT);
  try { proc.kill(); } catch (e) { }
  process.exit(0);
})();