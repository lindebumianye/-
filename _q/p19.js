const fs=require('fs'), crypto=require('crypto');
const E=require('E:/安卓工程/engine.js');
const s=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const a=s.indexOf('function castKillmove'); const b=s.indexOf('\n}', a)+2;
const cast = new Function('crypto','E', s.slice(a,b)+'; return castKillmove;')(crypto,E);
const me={id:'me',name:'我',me:true,hp:50000,max:50000,atk:50,speed:10};
const foe={id:'e1',name:'靶',hp:9e6,max:9e6,atk:10,speed:1,减伤:0};
const km={id:'k1',name:'试验冰核',core:'冰刀蛊',gu:['冰刀蛊'],value:1000,zy:0,cd:0};
const p={soul:1000,soulForms:[],equipped:[],zhenyuan:999999,zhenyuanMax:999999,cooldowns:{},buffs:{},hots:{},wet:0,worldDays:0,zhuan:5,xiao:3,power:100};
const ctx={units:[me,foe],player:p,progress:{me:0,e1:0},target:'e1',worldDays:0};
try{ const r=cast(ctx,km,p); console.log(JSON.stringify(r.logs).slice(0,600)); console.log('hp',foe.hp); }catch(e){ console.log('ERR', e.stack.split('\n').slice(0,4).join('|')); }
