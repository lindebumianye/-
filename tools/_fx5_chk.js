const path=require('path');const ROOT='E:\\安卓工程';
const E=require(path.join(ROOT,'engine.js'));const gu=E.GU_BATTLE.gu;
const H=require('fs').readFileSync(path.join(ROOT,'server/client.html'),'utf8');
const i0=H.indexOf('// ===== 第 16 批：战斗特效层'),i1=H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const nodes=[];function mk(t){const n={tagName:t,id:'',className:'',innerHTML:'',parentNode:null,firstChild:null,style:{props:{},setProperty(k,v){this.props[k]=String(v)},left:'',top:''},appendChild(c){nodes.push(c);c.parentNode=this;if(!this.firstChild)this.firstChild=c;return c},removeChild(c){nodes.splice(nodes.indexOf(c),1);c.parentNode=null;return c},addEventListener(){},getAttribute(){return null},setAttribute(){},getBoundingClientRect(){return{left:0,top:0,width:100,height:60}}};return n}
global.window=global;window.E=E;
global.document={createElement:mk,getElementById(){return null},querySelector(){return null},querySelectorAll(){return[]},addEventListener(){},body:mk('body'),documentElement:mk('html')};
new Function(H.slice(i0,i1))();const FX=window.QM_FX;
const names=['炸雷蛊','火龙蛊','水龙蛊','旋风蛊','龙卷蛊','爆蛋蛊','雪球蛊','冰棺蛊','雷锤蛊','电矛蛊','风障蛊','潮汐蛊','火蛟蛊','爆燃蛊','大洞蟾蛊','火炉蛊','冰爆蛊'];
names.forEach(n=>{const g=gu[n];const fx=(g&&g.effects||[]).map(e=>e.type).join('+');
 console.log(n+(g?'':' [无]')+' 流派='+(g?g['流派']:'-')+' 效果='+fx+' 造型='+FX.shapeOf(n)+' 粒子='+FX.kindOf(n)+' 型='+FX.mainType(n));});
process.exit(0);
