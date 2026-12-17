const fs=require('fs');const P='E:/压测/_qmns_harness/shot_qmns.py';let s=fs.readFileSync(P,'utf8');
s=s.replace('NS.corePick=[]; QMNS.render()','QMNS.corePick=[]; QMNS.render()').replace('assert pg.evaluate("NS.corePick") == ["狼魂蛊", "冰魂蛊"]','assert pg.evaluate("QMNS.corePick") == ["狼魂蛊", "冰魂蛊"]');
fs.writeFileSync(P,s,'utf8');console.log('fixed NS->QMNS');
