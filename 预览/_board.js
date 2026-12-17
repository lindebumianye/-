const E=require("E:/安卓工程/runtime/engine.js");
const ws=new WebSocket("ws://127.0.0.1:8787");
ws.onopen=()=>ws.send(JSON.stringify({type:"hello",account_id:"ceshi_jia",code:"TEST-ONLY",password:"test1234",nick:"测甲",event_id:"bd"+Date.now()}));
ws.onmessage=ev=>{const m=JSON.parse(ev.data);
 if(m.type==="snapshot"){const b=m.player.board;
   console.log("榜",b.转数档,"共",b.items.length);
   b.items.forEach(x=>console.log("  ",x.id,x.转数档,x.难度档,x.地点,"|",x.委托名,"| 奖励",x.奖励元石,"| 适合",x.适合));
   ws.close();process.exit(0);}
 if(m.type==="error")console.log("err",m.msg);};
setTimeout(()=>process.exit(1),6000);
