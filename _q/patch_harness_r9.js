const fs = require('fs');
const H = 'E:/压测/_qmns_harness/harness.html';
let h = fs.readFileSync(H, 'utf8');
let n = 0;
function rep(a, b) { if (h.split(a).length - 1 !== 1) throw new Error('count for ' + a.slice(0, 50)); h = h.split(a).join(b); n++; }
rep("ascend:{步:0,人气:112,前置:{ok:false,miss:['材料【空窍泥】×1（有 0）'],人气:112,人气阈值:110},纳气:null,带宽:0},",
    "ascend:{步:0,人气:112,前置:{ok:false,miss:['材料【空窍泥】×1（有 0）'],人气:112,人气阈值:110},纳气:null,带宽:0},");
rep("灵田:[{种:'胎魂草',播:1,熟:3,收:false}],兽栏:[]},",
    "灵田:[{种:'胎魂草',播:1,熟:3,收:false}],兽栏:[],光阴支流:'光阴小脉支流',时光流速:16,时光流速口径:'原著（518万亩 1:16）',仙元名:'青提仙元',原著年产:'二十余颗',核心蛊:['山盟蛊','冰魂蛊'],\n    灾劫:{转:6,已渡:{地灾:1,天劫:0},距地灾天:3650,距天劫天:36500,规则:{说明:'福地有福，天地欲平衡，故隔期降灾劫',六转:{地灾:'每 10 年一次',天劫:'每 100 年一次',升转:'过 3 次天劫（30 次地灾，约 300 年）→ 七转'},七转:{地灾:'每 10 年一次',天劫:'每 50 年一次',浩劫:'每 100 年一次'},八转:{地灾:null,天劫:'每 10 年一次',浩劫:'每 50 年一次',万劫:'每 100 年一次'}}}},");
rep("inventory:{'残魄':3,'魂晶':1,'胎魂草':2}, pets:{'灰狼':{}}, benming:'山盟蛊', bag:['冰魂蛊','冰魂蛊','冰魂蛊','狼魂蛊'] };",
    "inventory:{'残魄':3,'魂晶':1,'胎魂草':2}, pets:{'灰狼':{}}, benming:'山盟蛊', bag:['冰魂蛊','冰魂蛊','冰魂蛊','狼魂蛊','山盟蛊'] };\nwindow.__fullSoul=function(){ var r=[]; for(var i=0;i<9;i++) r.push({蛊:'冰魂蛊',形:'冰魂',类:'流派',标:'冰',次数:1,满额:false,加成:0.015,文本:'冰道蛊虫与冰道核心杀招伤害 +1.5%'}); me.soul.魂形态={已用:9,上限:9,每只:0.015,满额只数:9,满额额外:0.045,满额总计:0.18,已满:true,记录:r,背包:[{蛊:'狼魂蛊',形:'狼人魂',余:1,单只:'111'}]}; };");
fs.writeFileSync(H, h, 'utf8'); console.log('harness patched', n);

const P = 'E:/压测/_qmns_harness/shot_qmns.py';
let s = fs.readFileSync(P, 'utf8'); let m = 0;
function rp(a, b) { if (s.split(a).length - 1 !== 1) throw new Error('py count for ' + a.slice(0, 50)); s = s.split(a).join(b); m++; }
rp(`    pg.once("dialog", lambda d: d.accept())
    pg.click("button[data-form='狼魂蛊']"); pg.wait_for_timeout(200)
    last = pg.evaluate("window.__sent")[-1]; print("form:", last)
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊"`,
`    pg.once("dialog", lambda d: d.accept())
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
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊" and last.get("replace")==0`);

rp(`    r = pg.evaluate("(()=>{try{window.me.ascend={步:2,纳气:{天气:48,地气:51,人气:52},带宽:5}; QMNS.render();`,
`    r = pg.evaluate("(()=>{try{window.me.ascend={步:2,人气:112,纳气:{天气:48,地气:51,人气:52},带宽:5,极差:4,均量:50.3,可放蛊:false,预估:'小'}; QMNS.render();`);

rp(`    print("n gas:", pg.locator("button[data-gas]").count(), "errs:", errs[:3])
    pg.screenshot(path=str(OUT/"新系统_升仙面板_纳气配平.png"))
    pg.click("button[data-gas='天气']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("gas:", last); assert last.get("type")=="ascend_step"`,
`    print("n gas:", pg.locator("button[data-gas]").count(), "errs:", errs[:3])
    t3 = pg.inner_text("#qmns-panel")
    print("step2 r9:", "带宽 5" in t3, "极差 4" in t3, "均量 50.3" in t3, "预估：小福地" in t3, "人气过重 → 自爆" in t3, "消融成空" in t3, "化石窒息" in t3)
    assert "带宽 5" in t3 and "极差 4" in t3 and "均量 50.3" in t3 and "小福地" in t3 and "人气过重 → 自爆" in t3 and "消融成空" in t3 and "化石窒息" in t3
    pg.screenshot(path=str(OUT/"新系统_升仙面板_纳气配平.png"))
    pg.click("button[data-gas='天气']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("gas:", last); assert last.get("type")=="ascend_step"
    # r9 步3 放蛊：核心蛊选择（最多 2 只）+ cores 随 fanggu 发出
    pg.evaluate("window.me.ascend={步:3,人气:112,纳气:{天气:60,地气:61,人气:62},带宽:7,极差:2,均量:61,可放蛊:true,预估:'上'}; NS.corePick=[]; QMNS.render()"); pg.wait_for_timeout(200)
    t4 = pg.inner_text("#qmns-panel"); print("step3 r9:", "上福地" in t4, "本命蛊【山盟蛊】" in t4, pg.locator("button[data-core]").count())
    assert "上福地" in t4 and "本命蛊【山盟蛊】" in t4 and pg.locator("button[data-core]").count()>=2
    pg.screenshot(path=str(OUT/"新系统_升仙面板_放蛊.png"))
    pg.click("button[data-core='狼魂蛊']"); pg.wait_for_timeout(120)
    pg.click("button[data-core='冰魂蛊']"); pg.wait_for_timeout(120)
    assert pg.evaluate("NS.corePick") == ["狼魂蛊", "冰魂蛊"]
    pg.click("button[data-act='fanggu']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("fanggu:", last)
    assert last.get("type")=="ascend_step" and last.get("op")=="放蛊" and last.get("cores")==["狼魂蛊","冰魂蛊"]
    # r9 步5 已升仙：福地详情（光阴支流/时光流速/青提仙元/核心蛊/灾劫）
    pg.evaluate("window.me.ascend={步:5,师法:'感悟'}; QMNS.render()"); pg.wait_for_timeout(200)
    t5 = pg.inner_text("#qmns-panel")
    print("step5 r9:", "青提仙元" in t5, "光阴小脉支流" in t5, "1:16" in t5, "核心蛊 山盟蛊、冰魂蛊" in t5, "灾劫（6转）" in t5, "距下次地灾 3650 日" in t5)
    assert "青提仙元" in t5 and "光阴小脉支流" in t5 and "1:16" in t5 and "核心蛊 山盟蛊、冰魂蛊" in t5 and "灾劫（6转）" in t5 and "距下次地灾 3650 日" in t5
    pg.screenshot(path=str(OUT/"新系统_升仙面板_已升仙.png"))`);
fs.writeFileSync(P, s, 'utf8'); console.log('shot patched', m);