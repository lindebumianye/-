const fs=require('fs');
const H='E:/压测/_qmns_harness/harness.html';
let h=fs.readFileSync(H,'utf8');
const a=h.indexOf('var SHAPE_TABLE=['); const z=h.indexOf('window.me={');
if(a<0||z<0) throw new Error('anchors');
const tbl=`var SHAPE_TABLE=[
 {蛊:'狼魂蛊',形:'狼人魂',类:'兽',标:'狼',转:5,单只:'对狼类野兽伤害 +1.5%、奴役狼类成功率 +1.5%（满 9 只 +18%）'},
 {蛊:'虎魂蛊',形:'虎人魂',类:'兽',标:'虎',转:5,单只:'对虎类野兽伤害 +1.5%、奴役虎类成功率 +1.5%（满 9 只 +18%）'},
 {蛊:'龙魂蛊',形:'龙魂',类:'词',标:'龙',转:6,单只:'名称带「龙」的蛊与以其为核心蛊的杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'冰魂蛊',形:'冰魂',类:'流派',标:'冰',转:5,单只:'冰道蛊虫与冰道核心杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'月魂蛊',形:'月魂',类:'流派',标:'月',转:5,单只:'月道蛊虫与月道核心杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'梦魂蛊',形:'梦魂',类:'流派',标:'梦',转:5,单只:'梦道蛊虫与梦道核心杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'风魂蛊',形:'风魂',类:'流派',标:'风',转:5,单只:'风道蛊虫与风道核心杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'云魂蛊',形:'云魂',类:'流派',标:'云',转:5,单只:'云道蛊虫与云道核心杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'马魂蛊',形:'马魂',类:'属',标:'速度',转:4,单只:'速度 +1.5%（满 9 只 +18%）'},
 {蛊:'英魂蛊',形:'英魂',类:'属',标:'伤害',转:5,单只:'所有蛊虫与杀招伤害 +1.5%（满 9 只 +18%）'},
 {蛊:'气魂蛊',形:'气魂',类:'属',标:'真元',转:4,单只:'真元上限 +1.5%（满 9 只 +18%）'},
 {蛊:'体魂蛊',形:'体魂',类:'属',标:'气血',转:4,单只:'气血上限 +1.5%（满 9 只 +18%）'}
];
`;
h=h.slice(0,a)+tbl+h.slice(z);
h=h.replace("形态:{蛊:'冰魂蛊',名:'冰魂',说明:'冰道蛊伤害 +25%（原著：冰魂→用冰系蛊得大加成）'}, 魂形态表:SHAPE_TABLE},",
`魂形态:{已用:2,上限:9,每只:0.015,满额只数:9,满额额外:0.045,满额总计:0.18,已满:false,
       记录:[{蛊:'冰魂蛊',形:'冰魂',类:'流派',标:'冰',次数:2,满额:false,加成:0.03,文本:'冰道蛊虫与冰道核心杀招伤害 +3%'}],
       背包:[{蛊:'冰魂蛊',形:'冰魂',余:3,单只:'冰道蛊虫与冰道核心杀招伤害 +1.5%（满 9 只 +18%）'},{蛊:'狼魂蛊',形:'狼人魂',余:1,单只:'对狼类野兽伤害 +1.5%、奴役狼类成功率 +1.5%（满 9 只 +18%）'}]},
     魂形态表:SHAPE_TABLE},`);
h=h.replace("benming:'山盟蛊' };","benming:'山盟蛊', bag:['冰魂蛊','冰魂蛊','冰魂蛊','狼魂蛊'] };");
fs.writeFileSync(H,h,'utf8'); console.log('harness ok', /魂形态:/.test(h), /bag:\[/.test(h));

const P='E:/压测/_qmns_harness/shot_qmns.py';
let py=fs.readFileSync(P,'utf8');
const old=`    t = pg.inner_text("#qmns-panel")
    print("soul:", "魂魄" in t, "魂形态" in t, "冰魂" in t, "狼人魂" in t, "纳气配平" in t, "碎窍" in t)
    assert "魂魄" in t and "魂形态" in t and "冰魂" in t and "狼人魂" in t and "纳气配平" not in t and "碎窍" not in t
    pg.click("button[data-swallow='残魄']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("swallow:", last)
    assert last.get("type")=="soul_swallow" and last.get("item")=="残魄"`;
const neu=`    t = pg.inner_text("#qmns-panel")
    print("soul:", "魂魄" in t, "魂形态铭刻 2 / 9" in t, "冰魂" in t, "狼人魂" in t, "冰道核心杀招伤害 +3%" in t, "纳气配平" in t, "碎窍" in t)
    assert "魂魄" in t and "魂形态铭刻 2 / 9" in t and "冰魂" in t and "狼人魂" in t and "冰道核心杀招伤害 +3%" in t and "用 冰魂蛊" in t and "用 狼魂蛊" in t and "纳气配平" not in t and "碎窍" not in t
    pg.click("button[data-swallow='残魄']"); pg.wait_for_timeout(150)
    last = pg.evaluate("window.__sent")[-1]; print("swallow:", last)
    assert last.get("type")=="soul_swallow" and last.get("item")=="残魄"
    pg.once("dialog", lambda d: d.accept())
    pg.click("button[data-form='狼魂蛊']"); pg.wait_for_timeout(200)
    last = pg.evaluate("window.__sent")[-1]; print("form:", last)
    assert last.get("type")=="soul_form_use" and last.get("gu")=="狼魂蛊"`;
if(py.split(old).length!==2) throw new Error('py anchor');
py=py.replace(old,neu); fs.writeFileSync(P,py,'utf8'); console.log('shot_qmns.py ok');
