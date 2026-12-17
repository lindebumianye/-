const fs=require('fs');const F='E:/压测/服_新系统/server/smoke-new-sys.js';let s=fs.readFileSync(F,'utf8');
const a="chk(/不可撤回/.test(cl.newErr()) && /顶替/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9";
if(s.split(a).length-1!==1) throw new Error('anchor1');
s=s.replace(a,"{ const _e = cl.newErr(); chk(/不可撤回/.test(_e) && /顶替/.test(_e) && cl.snap().player.soul.魂形态.已用 === 9");
const b="背包不扣', cl.errs().slice(-1)[0]);\n  cl.send({ type: 'soul_form_use', gu: '狼魂蛊', replace: 0 });";
if(s.split(b).length-1!==1) throw new Error('anchor2');
s=s.replace(b,"背包不扣', _e); }\n  cl.send({ type: 'soul_form_use', gu: '狼魂蛊', replace: 0 });");
s=s.replace("sfR.记录原样[0] === '狼魂蛊'","sfR.记录[0] && sfR.记录[0].蛊 === '狼魂蛊'");
fs.writeFileSync(F,s,'utf8');console.log('smoke fixed');
