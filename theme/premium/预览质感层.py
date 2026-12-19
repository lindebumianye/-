# -*- coding: utf-8 -*-
"""质感层皮肤预览：拼装临时 HTML（不改动任何正式文件）→ 起静态服务 → Playwright 截图登录页。
产物：预览/质感层样张_登录.png / _进世界.png（若可连接本地服）
"""
import os, re, shutil, http.server, socketserver, threading, atexit
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))          # theme/premium
ROOT = os.path.dirname(os.path.dirname(HERE))              # 工程根
SRC = os.path.join(ROOT, 'server', 'client.html')
TMP = os.path.join(HERE, '_preview')
OUT = os.path.join(ROOT, '预览')
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

# 字体与CSS复制到临时目录（相对路径可解析）
shutil.copy(os.path.join(ROOT, 'theme', 'fonts', 'QM_SerifSC.woff2'),
            os.path.join(TMP, 'QM_SerifSC.woff2'))
css = open(os.path.join(HERE, 'qm-premium.css'), encoding='utf-8').read()
css = css.replace("url('../fonts/QM_SerifSC.woff2')", "url('QM_SerifSC.woff2')")

s = open(SRC, encoding='utf-8').read()
s = s.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-qm-skin="premium">', 1)
inject = '<style id="qmPremium">\n' + css + '\n</style>\n'
s = s.replace('<body>', inject + '<body>', 1)
preview_html = os.path.join(TMP, 'client.html')
open(preview_html, 'w', encoding='utf-8').write(s)

PORT = 8891
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = lambda *a, **k: Quiet(*a, directory=TMP, **k)
httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
atexit.register(httpd.shutdown)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    pg = br.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    pg.goto('http://127.0.0.1:%d/client.html' % PORT, wait_until='load', timeout=30000)
    pg.wait_for_timeout(1200)
    loaded = pg.evaluate("()=>document.fonts.check('16px \"QM Serif\"')")
    pg.screenshot(path=os.path.join(OUT, '质感层样张_登录.png'))
    print('字体已加载:', loaded, '| pageerror:', errs[:3])
    br.close()
print('截图完成:', os.path.join(OUT, '质感层样张_登录.png'))

# ── 进世界页：临时替换 runtime/server/client.html（完整可运行副本）为预览版，起隔离服 ──
import subprocess, time
SPORT = 8892
RSERVER = os.path.join(ROOT, 'runtime', 'server')
SERVER_CLIENT = os.path.join(RSERVER, 'client.html')
_orig = open(SERVER_CLIENT, 'rb').read()
import hashlib
_m = hashlib.md5(_orig).hexdigest()
shutil.copy(os.path.join(ROOT, 'theme', 'fonts', 'QM_SerifSC.woff2'),
            os.path.join(RSERVER, 'QM_SerifSC.woff2'))
s_srv = open(SRC, encoding='utf-8').read()
s_srv = s_srv.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-qm-skin="premium">', 1)
s_srv = s_srv.replace('<body>', '<style id="qmPremium">\n' + css + '\n</style>\n<body>', 1)
s_srv = s_srv.replace('ws://8.138.91.66:8787', 'ws://127.0.0.1:%d' % SPORT)
def _restore():
    open(SERVER_CLIENT, 'wb').write(_orig)
    fp = os.path.join(RSERVER, 'QM_SerifSC.woff2')
    if os.path.exists(fp): os.remove(fp)
    print('runtime/server/client.html 已还原 md5', hashlib.md5(open(SERVER_CLIENT,'rb').read()).hexdigest()[:12],
          '| 匹配:', hashlib.md5(open(SERVER_CLIENT,'rb').read()).hexdigest()==_m)
atexit.register(_restore)
open(SERVER_CLIENT, 'w', encoding='utf-8').write(s_srv)

env = dict(os.environ, PORT=str(SPORT), HOST='127.0.0.1', DB=os.path.join(TMP, 'preview.db'), QM_AUTO_WS='1')
proc = subprocess.Popen(['node', 'index.js'], cwd=RSERVER,
                        env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(lambda: proc.terminate())
time.sleep(2)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    pg = br.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    pg.add_init_script("Object.defineProperty(window,'QM_FORCE_WS',{value:'ws://127.0.0.1:%d'})" % SPORT)
    pg.goto('http://127.0.0.1:%d/client.html' % SPORT, wait_until='load', timeout=30000)
    for sel, v in [('#url','ws://127.0.0.1:%d'%SPORT),('#aid','ui_preview'),('#code','TEST-ONLY'),('#nick','质感预览'),('#pass','test1234')]:
        try: pg.eval_on_selector(sel, '(e,v)=>e.value=v', v)
        except Exception: pass
    pg.click('#connect')
    try:
        pg.wait_for_function('()=>window.me&&window.me.accountId', timeout=20000)
        pg.wait_for_timeout(800)
        # 跳过新手引导，进入世界主界面
        for _ in range(4):
            try: pg.click('#qgSkip', timeout=1500); pg.wait_for_timeout(400)
            except Exception: break
        # 若仍在开窍，尝试直接点跳过开窍提示
        try: pg.evaluate("()=>{if(window.QG&&QG.skip)QG.skip();}")
        except Exception: pass
        pg.wait_for_timeout(1200)
        pg.screenshot(path=os.path.join(OUT, '质感层样张_进世界.png'))
        vis = pg.evaluate("()=>[...document.querySelectorAll('body>div')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id||e.className).slice(0,10)")
        print('进世界截图完成 | 可见区块:', vis, '| pageerror:', errs[:3])
    except Exception as e:
        st = pg.evaluate("()=>({url:document.getElementById('url')&&document.getElementById('url').value,"
                         "status:document.getElementById('status')&&document.getElementById('status').textContent,"
                         "loginVisible:!!document.getElementById('login')&&getComputedStyle(document.getElementById('login')).display,"
                         "me:!!window.me})")
        print('进世界未成:', str(e)[:100], '| 页面状态:', st, '| pageerror:', errs[:3])
        pg.screenshot(path=os.path.join(OUT, '质感层样张_登录态诊断.png'))
    br.close()
