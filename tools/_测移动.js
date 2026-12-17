const ws = new WebSocket('ws://8.138.91.66:8787');
let ev=0; const evid=()=>'e'+Date.now()+'_'+(++ev); let snap=null;
ws.onopen=()=>ws.send(JSON.stringify({type:'hello',account_id:'smoke0542',code:'TEST-ONLY',password:'test1234',nick:'冒烟0542',event_id:evid()}));
ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}
 if(m.world) snap=m;
 else console.log('← '+(m.type||'?')+' '+JSON.stringify(m).slice(0,160));
};
setTimeout(()=>{
 if(!snap) return console.log('无快照');
 console.log('起点 '+snap.viewport.r+','+snap.viewport.c+' phase='+snap.player.phase+' moving?='+snap.player.moving+' fight='+!!snap.player.fight+' dead='+snap.player.dead);
 ws.send(JSON.stringify({type:'move_path',r:68,c:121,event_id:evid()}));
 console.log('已发送 move_path 68,121');
 setTimeout(()=>{ console.log('5秒后 '+snap.viewport.r+','+snap.viewport.c); process.exit(0); },5000);
},2500);
setTimeout(()=>process.exit(0),12000);