const ws = new WebSocket('ws://8.138.91.66:8787');
let ev=0; const evid=()=>'e'+Date.now()+'_'+(++ev);
ws.onopen=()=>ws.send(JSON.stringify({type:'hello',account_id:'smoke0542',code:'TEST-ONLY',password:'test1234',nick:'冒烟0542',event_id:evid()}));
ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}
 if(m.player){
   const p=m.player;
   console.log('player keys: '+Object.keys(p).join(','));
   console.log('pos 相关: '+JSON.stringify({mapR:p.mapR,mapC:p.mapC,r:p.r,c:p.c,pos:p.pos,place:p.place}));
   console.log('viewport keys: '+Object.keys(m.viewport||{}).join(','));
   console.log('viewport 头: '+JSON.stringify(m.viewport).slice(0,300));
   console.log('world keys: '+Object.keys(m.world||{}).join(','));
   console.log('world 坐标: '+JSON.stringify({mapR:m.world.mapR,mapC:m.world.mapC,r:m.world.r,c:m.world.c,me:m.world.me&&{r:m.world.me.mapR,c:m.world.me.mapC}}));
   try{ws.close()}catch(_){}
   process.exit(0);
 }
};
setTimeout(()=>{console.log('超时');process.exit(0)},12000);