const ws=new WebSocket("ws://127.0.0.1:8787");
let st=0;
ws.onopen=()=>ws.send(JSON.stringify({type:"hello",account_id:"ceshi_jia",code:"TEST-ONLY",password:"test1234",nick:"测甲",event_id:"fin"+Date.now()}));
ws.onmessage=ev=>{const m=JSON.parse(ev.data);
 if(m.type==="snapshot"&&st===0){st=1;ws.send(JSON.stringify({type:"shared_board",event_id:"fin2"+Date.now()}));}
 if(m.type==="shared_board"){console.log("多人榜",m.items.length,"条 极难",m.items.filter(x=>x.极难).length,"开放",m.items.filter(x=>x.state==="open").length,"在身",m.mine.length);ws.close();process.exit(0);}
};
setTimeout(()=>process.exit(1),7000);
