# -*- coding: utf-8 -*-
"""本地静态起 client.html + engine.js，用 Edge 无头加载，确认改动后页面脚本零报错且桥渡函数可用"""
import http.server, socketserver, threading, os, functools, sys
from playwright.sync_api import sync_playwright

ROOT = r'E:\安卓工程'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?', 1)[0]
        if p in ('/', '/client.html'):
            return os.path.join(ROOT, 'server', 'client.html')
        if p == '/engine.js':
            return os.path.join(ROOT, 'engine.js')
        return os.path.join(ROOT, 'server', p.lstrip('/'))

httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
errs, logs = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='msedge', headless=True)
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
    pg.goto(f'http://127.0.0.1:{port}/client.html', wait_until='load', timeout=30000)
    pg.wait_for_timeout(1200)
    info = pg.evaluate("""() => {
      const E = window.E || (typeof ENGINE !== 'undefined' ? ENGINE : null);
      const W = E && E.WORLD;
      const f = W && W.FERRY_PAIRS && W.FERRY_PAIRS[0];
      const o = f && E.ferryOf ? E.ferryOf(f.a[0], f.a[1]) : null;
      let mm = null; try { mm = MM_FIXED; } catch (e) {}
      return {
        hasE: !!E, road: W ? [...W.ROAD_NAMES] : null,
        bridgeSurf: W && W.BRIDGE_TILES && W.BRIDGE_TILES[0] ? W.surfaceOf(W.BRIDGE_TILES[0][0], W.BRIDGE_TILES[0][1]) : null,
        ferryTarget: o ? o.to : null, expectTo: f ? f.b : null,
        mm: mm ? { qiao: mm['桥'], du: mm['渡口'] } : null,
        title: document.title, grid: !!document.querySelector('#mapGrid')
      };
    }""")
    b.close()
httpd.shutdown()
print('INFO', info)
print('PAGEERRORS', errs[:5])
print('CONSOLE_ERRORS', logs[:5])
ok = info.get('hasE') and '桥' in (info.get('road') or []) and '渡口' not in (info.get('road') or []) and info.get('bridgeSurf') == 1 and info.get('ferryTarget') == info.get('expectTo') and info.get('mm') == {'qiao': '#c8a45a', 'du': '#e08a4a'} and not errs
print('CLIENT_LOAD_OK' if ok else 'CLIENT_LOAD_FAIL')
sys.exit(0 if ok else 1)