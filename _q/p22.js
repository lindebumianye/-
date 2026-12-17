const E=require('E:/安卓工程/engine.js');
for(const rv of [0.1,0.5,0.9]){
 const me={id:'me',name:'我',me:true,hp:50000,max:50000,atk:50,speed:10};
 const foe={id:'e1',name:'靶',hp:100000,max:100000,atk:10,speed:1,减伤:0};
 const player={soul:1000,soulForms:[],equipped:['冰刀蛊'],zhenyuan:999999,zhenyuanMax:999999,cooldowns:{},buffs:{},hots:{},wet:0,worldDays:0,dmgMul:1,schoolMul:{},zhuan:5,xiao:3};
 const r=E.resolvePlayerAction({units:[me,foe],player,progress:{me:0,e1:0},target:'e1',worldDays:0,rng:()=>rv},['冰刀蛊'],false,false);
 console.log(rv, 100000-foe.hp, (r.logs||[]).slice(0,3).join(' || ').slice(0,180));
}
