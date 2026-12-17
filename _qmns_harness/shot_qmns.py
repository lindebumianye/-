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
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊" and "replace" not in last
    # r9 顶替 UI：满 9/9 → 选新魂形蛊 → 点记录后的「顶替第 N 条」
    pg.evaluate("window.__fullSoul(); QMNS.pickForm=''; QMNS.render()"); pg.wait_for_timeout(200)
    tf = pg.inner_text("#qmns-panel")
    print("full soul:", "魂形态铭刻 9 / 9" in tf, "不可撤回" in tf, pg.locator("button[data-pick]").count(), pg.locator("button[data-form][disabled]").count())
    assert "魂形态铭刻 9 / 9" in tf and "不可撤回" in tf and "顶替" in tf and pg.locator("button[data-form^='']").count()==0 and pg.locator("button[data-pick='狼魂蛊']").count()==1
    pg.screenshot(path=str(OUT/"新系统_魂魄面板_满9顶替.png"))
    pg.click("button[data-pick='狼魂蛊']"); pg.wait_for_timeout(200)
    assert pg.locator("button[data-form='狼魂蛊'][data-replace]").count()==9 and "顶替第 1 条" in pg.inner_text("#qmns-panel")
    pg.once("dialog", lambda d: d.accept())
    pg.click("button[data-form='狼魂蛊'][data-replace='0']"); pg.wait_for_timeout(200)
    last = pg.evaluate("window.__sent")[-1]; print("replace:", last)
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊" and last.get("replace")==0
    pg.evaluate("QMNS.open('ascend')"); pg.wait_for_timeout(300)
    t2 = pg.inner_text("#qmns-panel")
    print("ascend0:", "升仙（五转巅峰 → 六转）" in t2, "/ 110" in t2, "碎窍" in t2, "狼人魂" in t2)
    assert "升仙（五转巅峰 → 六转）" in t2 and "/ 110" in t2 and "碎窍" in t2 and "狼人魂" not in t2
    pg.screenshot(path=str(OUT/"新系统_升仙面板_前置.png"))
    r = pg.evaluate("(()=>{try{window.me.ascend={步:2,人气:112,纳气:{天气:48,地气:51,人气:52},带宽:5,极差:4,均量:50.3,可放蛊:false,预估:'小'}; QMNS.render(); return String(QMNS.view)+'|'+document.getElementById('qmns-panel').innerText.slice(0,120);}catch(e){return 'ERR '+e}})()")
    print("after step2:", r)
    pg.wait_for_timeout(200)
    print("n gas:", pg.locator("button[data-gas]").count(), "errs:", errs[:3])
    t3 = pg.inner_text("#qmns-panel")
    print("step2 r9:", "带宽 5" in t3, "极差 4" in t3, "均量 50.3" in t3, "预估：小福地" in t3, "人气过重 → 自爆" in t3, "消融成空" in t3, "化石窒息" in t3)
    assert "带宽 5" in t3 and "极差 4" in t3 and "均量 50.3" in t3 and "小福地" in t3 and "人气过重 → 自爆" in t3 and "消融成空" in t3 and "化石窒息" in t3
    pg.screenshot(path=str(OUT/"新系统_升仙面板_纳气配平.png"))
    pg.click("button[data-gas='天气']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("gas:", last); assert last.get("type")=="ascend_step"
    # r9 步3 放蛊：核心蛊选择（最多 2 只）+ cores 随 fanggu 发出
    pg.evaluate("window.me.ascend={步:3,人气:112,纳气:{天气:60,地气:61,人气:62},带宽:7,极差:2,均量:61,可放蛊:true,预估:'上'}; QMNS.corePick=[]; QMNS.render()"); pg.wait_for_timeout(200)
    t4 = pg.inner_text("#qmns-panel"); print("step3 r9:", "上福地" in t4, "本命蛊【山盟蛊】" in t4, pg.locator("button[data-core]").count())
    assert "上福地" in t4 and "本命蛊【山盟蛊】" in t4 and pg.locator("button[data-core]").count()>=2
    pg.screenshot(path=str(OUT/"新系统_升仙面板_放蛊.png"))
    pg.click("button[data-core='狼魂蛊']"); pg.wait_for_timeout(120)
    pg.click("button[data-core='冰魂蛊']"); pg.wait_for_timeout(120)
    assert pg.evaluate("QMNS.corePick") == ["狼魂蛊", "冰魂蛊"]
    pg.click("button[data-act='fanggu']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("fanggu:", last)
    assert last.get("type")=="ascend_step" and last.get("op")=="放蛊" and last.get("cores")==["狼魂蛊","冰魂蛊"]
    # r9 步5 已升仙：福地详情（光阴支流/时光流速/青提仙元/核心蛊/灾劫）
    pg.evaluate("window.me.ascend={步:5,师法:'感悟'}; QMNS.render()"); pg.wait_for_timeout(200)
    t5 = pg.inner_text("#qmns-panel")
    print("step5 r9:", "青提仙元" in t5, "光阴小脉支流" in t5, "1:16" in t5, "核心蛊 山盟蛊、冰魂蛊" in t5, "灾劫（6转）" in t5, "距下次地灾 3650 日" in t5)
    assert "青提仙元" in t5 and "光阴小脉支流" in t5 and "1:16" in t5 and "核心蛊 山盟蛊、冰魂蛊" in t5 and "灾劫（6转）" in t5 and "距下次地灾 3650 日" in t5
    assert "本作月结 1~2 颗/月" in t5 and "上月 +1" in t5 and "仙元石 2" in t5 and "1 颗本转仙元 ↔ 1 颗仙元石" in t5 and "1 石 = 1 颗青提仙元" in t5 and "日结" not in t5, "step5 月结/仙元石文案"
    pg.screenshot(path=str(OUT/"新系统_升仙面板_已升仙.png"))
    pg.evaluate("QMNS.open('apex')"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT/"新系统_仙窍小地图.png"))
    ta = pg.inner_text("#qmns-panel")
    print("apex r10:", "月结 1~2 颗/月" in ta, "上月 +1" in ta, "仙元石 2 颗" in ta, "1 颗青提仙元 → 1 颗仙元石" in ta, "1 颗仙元石 = 1 颗青提仙元" in ta, "凝结仙元石（1 仙元 → 1 石）" in ta, "吸收仙元石（1 石 → 1 仙元）" in ta, "每格一次性" in ta)
    assert "月结 1~2 颗/月" in ta and "上月 +1" in ta and "仙元石 2 颗" in ta and "1 颗青提仙元 → 1 颗仙元石" in ta and "1 颗仙元石 = 1 颗青提仙元" in ta and "凝结仙元石（1 仙元 → 1 石）" in ta and "吸收仙元石（1 石 → 1 仙元）" in ta and "每格一次性" in ta
    pg.click("button[data-ap='condense']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("condense:", last); assert last.get("type")=="aperture_action" and last.get("op")=="condense" and last.get("count")==1
    pg.click("button[data-ap='absorb']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("absorb:", last); assert last.get("type")=="aperture_action" and last.get("op")=="absorb" and last.get("count")==1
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
