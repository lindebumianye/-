const path=require('path');const ROOT='E:\\安卓工程';
const E=require(path.join(ROOT,'engine.js'));const gu=E.GU_BATTLE.gu;
const H=require('fs').readFileSync(path.join(ROOT,'server/client.html'),'utf8');
const i0=H.indexOf('// ===== 第 16 批：战斗特效层'),i1=H.indexOf('// ===== QM_SETTINGS_JS_END =====');const code=H.slice(i0,i1);
const nodes=[];function mk(t){const n={tagName:t,id:'',className:'',innerHTML:'',parentNode:null,firstChild:null,style:{props:{},setProperty(k,v){this.props[k]=String(v)},left:'',top:''},appendChild(c){nodes.push(c);c.parentNode=this;if(!this.firstChild)this.firstChild=c;return c},removeChild(c){nodes.splice(nodes.indexOf(c),1);c.parentNode=null;return c},addEventListener(){},getAttribute(){return null},setAttribute(){},getBoundingClientRect(){return{left:0,top:0,width:100,height:60}}};return n}
global.window=global;window.E=E;
global.document={createElement:mk,getElementById(){return null},querySelector(){return null},querySelectorAll(){return[]},addEventListener(){},body:mk('body'),documentElement:mk('html')};
new Function(code)();const FX=window.QM_FX;
const orbSch={},orbNames=[];let orbN=0;
Object.keys(gu).forEach(n=>{if(FX.shapeOf(n)==='orb'){orbN++;const s=gu[n]['流派']||'(无)';orbSch[s]=(orbSch[s]||0)+1;orbNames.push(n)}});
console.log('orb 总数 '+orbN);
console.log(Object.keys(orbSch).sort((a,b)=>orbSch[b]-orbSch[a]).map(k=>k+':'+orbSch[k]).join('  '));
console.log('\n样本50: '+orbNames.slice(0,50).join('、'));
process.exit(0);
