const fs = require('fs');
const H = 'E:/压测/_qmns_harness/harness.html';
let h = fs.readFileSync(H, 'utf8');
function reph(a, b) { if (h.split(a).length - 1 !== 1) throw new Error('h count ' + a.slice(0, 50)); h = h.split(a).join(b); console.log('ok h', a.slice(0, 30)); }
reph("aperture:{seed:123456,名:'小福地',行:24,列:32,仙元:88,仙元上限:120,日产仙元:[10,14],亩:768,账本:{昨日:10,累计:120},位置:{行:12,列:16},在窍内:false,",
     "aperture:{seed:123456,名:'小福地',行:24,列:32,仙元:88,仙元上限:120,月产仙元:[1,2],结算周期天:30,下次结算天:12,仙元石:2,仙元石比:1,仙元石比表:{六转:1,七转:2,八转:4,九转:8},亩:768,账本:{仙元:0,上月:1,累计:12},位置:{行:12,列:16},在窍内:false,");
fs.writeFileSync(H, h, 'utf8');

const P = 'E:/压测/_qmns_harness/shot_qmns.py';
let s = fs.readFileSync(P, 'utf8');
function rp(a, b) { if (s.split(a).length - 1 !== 1) throw new Error('py count ' + a.slice(0, 50)); s = s.split(a).join(b); console.log('ok py', a.slice(0, 30)); }
rp(`    pg.evaluate("QMNS.open('apex')"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT/"新系统_仙窍小地图.png"))`,
`    pg.evaluate("QMNS.open('apex')"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT/"新系统_仙窍小地图.png"))
    ta = pg.inner_text("#qmns-panel")
    print("apex r10:", "月结 1~2 颗/月" in ta, "上月 +1" in ta, "仙元石 2 颗" in ta, "1 颗仙元石 = 1 仙元" in ta, "凝结仙元石（1 仙元 → 1 石）" in ta, "吸收仙元石（1 石 → 1 仙元）" in ta, "每格一次性" in ta)
    assert "月结 1~2 颗/月" in ta and "上月 +1" in ta and "仙元石 2 颗" in ta and "1 颗仙元石 = 1 仙元" in ta and "凝结仙元石（1 仙元 → 1 石）" in ta and "吸收仙元石（1 石 → 1 仙元）" in ta and "每格一次性" in ta
    pg.click("button[data-ap='condense']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("condense:", last); assert last.get("type")=="aperture_action" and last.get("op")=="condense" and last.get("count")==1
    pg.click("button[data-ap='absorb']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("absorb:", last); assert last.get("type")=="aperture_action" and last.get("op")=="absorb" and last.get("count")==1`);
rp(`    print("step5 r9:", "青提仙元" in t5, "光阴小脉支流" in t5, "1:16" in t5, "核心蛊 山盟蛊、冰魂蛊" in t5, "灾劫（6转）" in t5, "距下次地灾 3650 日" in t5)
    assert "青提仙元" in t5 and "光阴小脉支流" in t5 and "1:16" in t5 and "核心蛊 山盟蛊、冰魂蛊" in t5 and "灾劫（6转）" in t5 and "距下次地灾 3650 日" in t5`,
`    print("step5 r9:", "青提仙元" in t5, "光阴小脉支流" in t5, "1:16" in t5, "核心蛊 山盟蛊、冰魂蛊" in t5, "灾劫（6转）" in t5, "距下次地灾 3650 日" in t5)
    assert "青提仙元" in t5 and "光阴小脉支流" in t5 and "1:16" in t5 and "核心蛊 山盟蛊、冰魂蛊" in t5 and "灾劫（6转）" in t5 and "距下次地灾 3650 日" in t5
    assert "本作月结 1~2 颗/月" in t5 and "上月 +1" in t5 and "仙元石 2" in t5 and "1 石 = 1 仙元" in t5 and "日结" not in t5, "step5 月结/仙元石文案"`);
fs.writeFileSync(P, s, 'utf8');
console.log('harness/shot r10 patched');