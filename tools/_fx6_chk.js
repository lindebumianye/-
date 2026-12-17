const path=require('path');const ROOT='E:\\安卓工程';
const E=require(path.join(ROOT,'engine.js'));const gu=E.GU_BATTLE.gu;
const H=require('fs').readFileSync(path.join(ROOT,'server/client.html'),'utf8');
const i0=H.indexOf('// ===== 第 16 批：战斗特效层'),i1=H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const nodes=[];function mk(t){const n={tagName:t,id:'',className:'',innerHTML:'',parentNode:null,firstChild:null,_kids:[],style:{props:{},setProperty(k,v){this.props[k]=String(v)},left:'',top:''},appendChild(c){nodes.push(c);c.parentNode=this;this._kids.push(c);if(!this.firstChild)this.firstChild=c;return c},removeChild(c){const i=nodes.indexOf(c);if(i>=0)nodes.splice(i,1);const j=this._kids.indexOf(c);if(j>=0)this._kids.splice(j,1);this.firstChild=this._kids[0]||null;c.parentNode=null;return c},addEventListener(){},getAttribute(){return null},setAttribute(){},getBoundingClientRect(){return{left:0,top:0,width:100,height:60}}};return n}
global.window=global;window.E=E;
global.document={createElement:mk,getElementById(){return null},querySelector(){return null},querySelectorAll(){return[]},addEventListener(){},body:mk('body'),documentElement:mk('html')};
new Function(H.slice(i0,i1))();const FX=window.QM_FX;
const names=['清风轮蛊','炎心蛊','水迹蛊','雪女蛊','雷翼蛊','一钧之力蛊','水壳蛊','炎胄蛊','雷盾蛊','肋骨盾蛊','金钟罩','铭心蛊','藤爪蛊','碧空蛊','血幕天华蛊'];
names.forEach(n=>{const g=gu[n];console.log(n+(g?'':' [缺]')+' 流派='+(g?g['流派']:'-')+' 效果='+((g&&g.effects||[]).map(e=>e.type).join('+'))+' 型='+FX.mainType(n)+' 造型='+FX.shapeOf(n)+' 质='+FX.kindOf(n));});
process.exit(0);
