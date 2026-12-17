const E=require("E:/安卓工程/runtime/engine.js");
const ws=new WebSocket("ws://127.0.0.1:8787");
let n=0;
ws.onopen=()=>ws.send(JSON.stringify({type:"hello",account_id:"ceshi_jia",code:"TEST-ONLY",password:"test1234",nick:"测甲",event_id:"dbg"+Date.now()}));
ws.onmessage=ev=>{const m=JSON.parse(ev.data);
 if(m.type==="snapshot"&&n++<1){const p=m.player;console.log(JSON.stringify({phase:p.phase,dead:p.dead,ko:p.koPending,fight:!!p.fight,hp:p.hp,tasks:(p.tasks||[]).length,zhuan:p.zhuan,xiao:p.xiao,board:p.board&&p.board.转数档}));ws.close();process.exit(0);}
 if(m.type==="error")console.log("err",m.msg);};
setTimeout(()=>{console.log("timeout");process.exit(1)},5000);
