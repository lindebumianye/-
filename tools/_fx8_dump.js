const E=require('../engine.js');const gu=E.GU_BATTLE.gu;
['焚身蛊','虎毒蛊','霜息蛊','沉没蛊','麻木蛊','定音蛊','匿息蛊'].forEach(n=>{
  const g=gu[n]; if(!g){console.log(n+' 不存在');return;}
  console.log(n+'  流派='+g['流派']+'  转='+g['转数']);
  console.log('   effects='+JSON.stringify((g.effects||[]).slice(0,3)));
});
