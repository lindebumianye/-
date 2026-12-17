const fs=require('fs'), crypto=require('crypto');
const E=require('E:/安卓工程/engine.js');
const s=fs.readFileSync('E:/安卓工程/server/index.js','utf8');
const a=s.indexOf('function castKillmove'); const b=s.indexOf('\n}', a)+2;
const cast = new Function('crypto','E', s.slice(a,b)+'; return castKillmove;')(crypto,E);
function run(forms, foeName){
  const me={id:'me',name:'我',me:true,hp:50000,max:50000,atk:50,speed:10};
  const foe={id:'e1',name:foeName||'靶',hp:9e6,max:9e6,atk:10,speed:1,减伤:0};
  const km={id:'k1',name:'试验冰核',core:'冰刀蛊',gu:['冰刀蛊'],value:1000,zy:0,cd:0};
  const p={soul:1000,soulForms:forms,equipped:[],zhenyuan:999999,zhenyuanMax:999999,cooldowns:{},buffs:{},hots:{},wet:0,worldDays:0,zhuan:5,xiao:3,power:100};
  const ctx={units:[me,foe],player:p,progress:{me:0,e1:0},target:'e1',worldDays:0};
  const r=cast(ctx,km,p);
  const ln=(r.logs||[]).find(x=>/→\s*\d+\s*(?:伤害|魂伤)/.test(String(x)))||''; const mm=String(ln).match(/→\s*(\d+)\s*(?:伤害|魂伤)/); return {dealt:mm?Number(mm[1]):0, log:ln};
}
const k0=run([],'靶'), k1=run(['冰魂蛊'],'靶'), k9=run(Array(9).fill('冰魂蛊'),'靶'), kmix=run(['冰魂蛊','狼魂蛊'],'靶'), kw=run(['狼魂蛊'],'青狼'), kw0=run([],'青狼');
console.log('base',k0.dealt, k0.log.slice(0,90));
console.log('ice1',k1.dealt, (k1.dealt/k0.dealt).toFixed(4));
console.log('ice9',k9.dealt, (k9.dealt/k0.dealt).toFixed(4));
console.log('mix',kmix.dealt, (kmix.dealt/k0.dealt).toFixed(4));
console.log('wolf',kw.dealt, (kw.dealt/kw0.dealt).toFixed(4));
