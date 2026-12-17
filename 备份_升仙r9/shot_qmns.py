import json, pathlib
from playwright.sync_api import sync_playwright
WS = pathlib.Path(r"E:\压测\_qmns_harness")
OUT = pathlib.Path(r"E:\压测\预览"); OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = None
    for exe in [r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"]:
        try: b = p.chromium.launch(executable_path=exe); break
        except Exception as ex: print("try fail", str(ex)[:50])
    pg = b.new_page(viewport={"width":900,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((WS/"harness.html").as_uri()); pg.wait_for_timeout(500)
    assert pg.evaluate("!!window.QMNS"), "QMNS 未挂载"
    fabs = pg.evaluate("Array.from(document.querySelectorAll('#qmns-fab button')).map(b=>b.textContent)")
    print("fab:", fabs); assert fabs == ["魂","仙","窍"]
    pg.evaluate("QMNS.open('soul')"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT/"新系统_魂魄面板.png"))
    t = pg.inner_text("#qmns-panel")
    print("soul:", "魂魄" in t, "魂形态铭刻 2 / 9" in t, "冰魂" in t, "狼人魂" in t, "冰道核心杀招伤害 +3%" in t, "纳气配平" in t, "碎窍" in t)
    assert "魂魄" in t and "魂形态铭刻 2 / 9" in t and "冰魂" in t and "狼人魂" in t and "冰道核心杀招伤害 +3%" in t and "用 冰魂蛊" in t and "用 狼魂蛊" in t and "纳气配平" not in t and "碎窍" not in t
    pg.click("button[data-swallow='残魄']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("swallow:", last)
    assert last.get("type")=="soul_swallow" and last.get("item")=="残魄"
    pg.once("dialog", lambda d: d.accept())
    pg.click("button[data-form='狼魂蛊']"); pg.wait_for_timeout(200)
    last = pg.evaluate("window.__sent")[-1]; print("form:", last)
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊"
    pg.evaluate("QMNS.open('ascend')"); pg.wait_for_timeout(300)
    t2 = pg.inner_text("#qmns-panel")
    print("ascend0:", "升仙（五转巅峰 → 六转）" in t2, "/ 110" in t2, "碎窍" in t2, "狼人魂" in t2)
    assert "升仙（五转巅峰 → 六转）" in t2 and "/ 110" in t2 and "碎窍" in t2 and "狼人魂" not in t2
    pg.screenshot(path=str(OUT/"新系统_升仙面板_前置.png"))
    r = pg.evaluate("(()=>{try{window.me.ascend={步:2,纳气:{天气:48,地气:51,人气:52},带宽:5}; QMNS.render(); return String(QMNS.view)+'|'+document.getElementById('qmns-panel').innerText.slice(0,120);}catch(e){return 'ERR '+e}})()")
    print("after step2:", r)
    pg.wait_for_timeout(200)
    print("n gas:", pg.locator("button[data-gas]").count(), "errs:", errs[:3])
    pg.screenshot(path=str(OUT/"新系统_升仙面板_纳气配平.png"))
    pg.click("button[data-gas='天气']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("gas:", last); assert last.get("type")=="ascend_step"
    pg.evaluate("QMNS.open('apex')"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT/"新系统_仙窍小地图.png"))
    st = pg.evaluate("""() => { const c=document.getElementById('qmns-apex-canvas'); const m=QMNS.MAPS[Object.keys(QMNS.MAPS)[0]]; return {w:c.width,h:c.height,cells:m?m.cells.length:0, mines:m?m.矿.length:0, ls: !!localStorage.getItem('qm_apex_123456_24x32')}; }""")
    print("canvas:", json.dumps(st)); assert st["cells"]==24*32 and st["mines"]>=3 and st["ls"]
    cs = pg.evaluate("QMNS.cs")
    box = pg.evaluate("(()=>{const r=document.getElementById('qmns-apex-canvas').getBoundingClientRect();return {x:r.left,y:r.top}})()")
    pg.mouse.click(box["x"]+17*cs+cs/2, box["y"]+12*cs+cs/2); pg.wait_for_timeout(200)
    sent = pg.evaluate("window.__sent"); print("click:", sent[-1], pg.evaluate("window.me.aperture.位置"))
    assert sent[-1].get("op")=="move" and sent[-1].get("dc")==1
    pg.keyboard.press("ArrowDown"); pg.wait_for_timeout(150)
    sent = pg.evaluate("window.__sent"); print("key:", sent[-1], pg.evaluate("window.me.aperture.位置"))
    assert sent[-1].get("dr")==1
    print("errs:", errs); assert not errs
    b.close()
print("CLIENT_OK")
