
/* ===== 阶段3j：空窍主入口 · 玉盘合炼（自创蛊 / 合炼双通道） =====
   规则来源仅：自创蛊想法.txt + 自创算法与相关材料/（GuCreate 3c-3 同源算法）。 */
(function(){
'use strict';
if(typeof document==='undefined')return;
var $=function(s,r){return (r||document).querySelector(s);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
function toast(s,w){if(window.toast)window.toast(s,!!w,2400);}
function me(){return window.me||{};}
function send(o){if(window.send)window.send(o);}
function modal(t,h){if(window.modal)window.modal(t,h);}
function closeModal(){if(window.closeModal)window.closeModal();}
/* 玉盘用宽版 modal：关闭时摘掉 qm-jade，避免背包 / 图鉴等面板被撑宽 */
try{
  var _cm=window.closeModal;
  window.closeModal=function(){
    if(_cm)_cm.apply(this,arguments);
    var mo=document.getElementById('modal');
    if(mo)mo.classList.remove('qm-jade');
    closeRecipePicker();
  };
}catch(e){}
function title(){var e=document.getElementById('mTitle');return e?(e.textContent||''):'';}
var D=window.GU_CRAFT_DATA||{材料:{},投料视图:{},禁投视图:{},原型:{},配方:{},配方目标:{}};
var G=window.GuCreate;
var JD={mode:'create',src:'材料',items:{},recipeId:'',lastResultId:'',note:''};
try{JD.lastResultId=localStorage.getItem('qm3j_last_craft_result_id')||'';}catch(e){}
var FIXED={random:function(){return 0.5;}};

/* ---- A. 自定义（自创）蛊注入运行时：能在空窍 / 战斗里正常释放 ---- */
function syncCustomGu(){
  var m=me(),E=window.E||window.ENGINE;if(!E||!E.GU_SKILLS)return;
  var cg=m.customGu||{};
  for(var n in cg){
    var c=cg[n];if(!c)continue;
    if(!E.GU_SKILLS[n]){
      var v=c.数值||{},d=Number(v.伤害||v.护盾||v.治疗||50)||50;
      E.GU_SKILLS[n]={转数:c.T||1,真元:Math.round(c.消耗||50),冷却:Math.round(c.冷却||0),
        伤害:Math.round(d),词条:c.词条?[String(c.词条)]:[],带月相词条:/月相/.test(c.词条||''),
        effects:[{type:'damage',target:'enemy',value:Math.round(d),count:1,raw:'造成'+Math.round(d)+'点伤害'}],
        持续:null,消耗自身:false,机制陈述:'自创蛊 · 来自原型【'+(c.原型||'—')+'】'};
    }
    if(E.GU_BATTLE&&E.GU_BATTLE.gu&&!E.GU_BATTLE.gu[n])E.GU_BATTLE.gu[n]={转数:c.T||1};
  }
  if(window.cfg&&window.cfg.guSkills){
    for(var n2 in cg)if(window.cfg.guSkills.indexOf(n2)<0)window.cfg.guSkills.push(n2);
  }
}
setInterval(syncCustomGu,700);

/* ---- B. 空窍面板：杀招按钮下面加「合 炼」主入口 ---- */
function addJadeBtn(){
  var body=document.getElementById('mBody');if(!body)return;
  var kill=body.querySelector('#u2Kill');if(!kill||body.querySelector('#qm3jCraft'))return;
  var b=document.createElement('button');b.className='mini';b.id='qm3jCraft';
  b.textContent='合 炼';b.style.marginTop='2px';
  b.onclick=function(){window.qm3jCraftOpen();};
  kill.parentNode.insertBefore(b,kill.nextSibling);
  var tip=kill.parentNode.querySelector('.tnote');
  if(tip)tip.textContent='杀招 / 合炼 · 玉盘投料';
}
try{
  var qb=document.getElementById('qiaoBtn');
  if(qb){var _old=qb.onclick;qb.onclick=function(){if(_old)_old.apply(this,arguments);
    setTimeout(addJadeBtn,90);};}
}catch(e){}

/* ---- C. 投料池（材料 + 蛊回炉视图 + 自创蛊 + 废蛊；禁投覆盖） ---- */
function pool(){
  var p={},k;
  for(k in D.材料)p[k]=D.材料[k];
  for(k in D.投料视图)p[k]=D.投料视图[k];
  for(k in D.禁投视图)p[k]=Object.assign({},D.禁投视图[k],{'可作材料':false});
  for(k in (me().customGu||{})){
    var c=me().customGu[k];
    p[k]={名称:k,E:c.E||{'通用':3},F:c.F||1,M:c.M||1,T:c.T||1,R:c.R||1,S:c.S||2,
      主元素:c.主元素||'通用',__kind:'蛊',回炉系数:.4,计入升转闸:false,可作材料:true};
  }
  p['废蛊']={名称:'废蛊',E:{'通用':3},F:1,M:1,T:1,R:1,S:2,__kind:'材料',可作材料:true,
    获取方式:'炼蛊失败回收'};
  var bm=me().benming;
  if(bm&&p[bm])p[bm]=Object.assign({},p[bm],{'可作材料':false});
  return p;
}
function matsOnly(){
  var p=pool(),o={};for(var k in p)if(p[k].__kind!=='蛊')o[k]=p[k];return o;
}
function gusOnly(){
  var p=pool(),o={};for(var k in p)if(p[k].__kind==='蛊')o[k]=p[k];return o;
}
function items(){
  var out=[];for(var n in JD.items){var q=Number(JD.items[n])||0;if(q>0)out.push({名称:n,数量:q});}
  return out;
}
function protos(){var a=[];for(var k in D.原型)a.push(D.原型[k]);return a;}
function recipe(id){return D.配方[id]||null;}
function targetProto(id){
  var r=recipe(id);if(!r)return null;
  return D.原型[r.输出蛊虫]||D.原型[(D.配方目标[id]||{})['输出蛊']]||null;
}
function preview(){
  var it=items();
  if(!G||!it.length)return null;
  try{
    if(JD.mode==='create')
      return {kind:'create',res:G.createGu(it,pool(),protos(),null,FIXED,true)};
    var r=recipe(JD.recipeId);if(!r)return null;
    var d=G.refineDecision(r,it,matsOnly(),gusOnly(),targetProto(JD.recipeId),null,FIXED);
    return {kind:'refine',d:d};
  }catch(e){return {kind:'err',msg:String(e)};}
}
function ownCount(n){
  var m=me(),c=0,i;
  c+=Number((m.inventory||{})[n]||0);
  (m.bag||[]).forEach(function(x){if(x===n)c++;});
  (m.equipped||[]).forEach(function(x){if(x===n)c++;});
  for(var k in (m.guStock||{}))if(k===n)c+=Number(m.guStock[k]||0);
  return c;
}
function add(n){
  var p=pool(),m=p[n];if(!m||m['可作材料']===false){toast('这只蛊不可投入（禁投 / 本命）',true);return;}
  var own=ownCount(n),cur=Number(JD.items[n]||0);
  if(cur>=own){toast('持有数量不足',true);return;}
  var total=0;for(var k in JD.items)total+=Number(JD.items[k]||0);
  if(total>=10){toast('玉盘一次最多投 10 份',true);return;}
  JD.items[n]=cur+1;render();
}
function del(n){
  var cur=Number(JD.items[n]||0);
  if(cur<=1)delete JD.items[n];else JD.items[n]=cur-1;
  render();
}
function delAll(n){delete JD.items[n];render();}

/* ---- D. 玉盘渲染 ---- */
function discHTML(pv){
  var its=items(),center='投 料',sub='点右侧格子投入蛊 / 材料',mm='—',state='';
  if(pv&&pv.kind==='create'){
    var r=pv.res||{};
    center=(r.结果==='完美匹配'||r.结果==='变异产出'||r.结果==='隐藏原型')?(r.产物||'—'):(r.结果||'—');
    mm=r.有效匹配度!=null?(Number(r.有效匹配度)*100).toFixed(1)+'%':'—';
    state=r.结果==='炸蛊'?'炸蛊反噬':(r.失败原因||r.失败判定依据||'');
    sub='自动匹配原型 · 失败率 '+(r.失败概率!=null?(Number(r.失败概率)*100).toFixed(0)+'%':'—');
  }else if(pv&&pv.kind==='refine'){
    var d=pv.d||{};center=recipe(JD.recipeId)?(recipe(JD.recipeId).输出蛊虫||'—'):'选目标';
    mm=d.成功率!=null?(Number(d.成功率)*100).toFixed(0)+'%':'—';
    state=d.路径||'';sub='目标蛊 · 双通道判定';
  }
  var h='<div class="jd-disc"><div class="jd-rings">';
  for(var i=0;i<10;i++){
    var a=(-90+i*36)*Math.PI/180,x=50+41*Math.cos(a),y=50+41*Math.sin(a);
    var it=its[i];
    h+='<div class="jd-slot'+(it?'':' empty')+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%"'+
       (it?' data-jddel="'+esc(it.名称)+'" title="点击 −1 '+esc(it.名称)+'（整项移除用下方清单）"':'')+'>'+
       (it?'<b>'+esc(String(it.名称).slice(0,4))+'</b><i>×'+it.数量+'</i>':'＋')+'</div>';
  }
  h+='</div><div class="jd-core"><div class="t">玉 盘 · 推 演</div>'+
     '<div class="n">'+esc(center)+'</div><div class="m">'+esc(mm)+'</div>'+
     '<div class="s">'+esc(state||sub)+'</div></div></div>';
  /* 六维 */
  var V=(pv&&pv.kind==='create'&&pv.res&&pv.res.材料池)?pv.res.材料池:
        (pv&&pv.kind==='refine'&&pv.d&&pv.d.自由路径&&pv.d.自由路径.材料池)?pv.d.自由路径.材料池:null;
  var vec=[['主',V?V.主元素:'—'],['形',V?V.F:'—'],['式',V?V.M:'—'],
           ['转',V?V.T:'—'],['稀',V?V.R:'—'],['副',V?V.S:'—']];
  h+='<div class="jd-vec">';
  vec.forEach(function(x){h+='<div>'+x[0]+'<b>'+esc(x[1])+'</b></div>';});
  return h+'</div>';
}
function srcGridHTML(){
  var m=me(),p=pool(),arr=[],seen={};
  if(JD.src==='材料'){
    for(var n in (m.inventory||{}))if(Number(m.inventory[n])>0)arr.push(n);
  }else if(JD.src==='蛊虫'){
    (m.bag||[]).forEach(function(n){if(!seen[n]){seen[n]=1;arr.push(n);}});
    (m.equipped||[]).forEach(function(n){if(!seen[n]){seen[n]=1;arr.push(n);}});
    for(var n2 in (m.guStock||{}))if(Number(m.guStock[n2])>0&&!seen[n2]){seen[n2]=1;arr.push(n2);}
    for(var n3 in (m.customGu||{}))if(!seen[n3]){seen[n3]=1;arr.push(n3);}
  }else{
    var r=recipe(JD.recipeId);
    if(r){
      (r.输入蛊虫解析||[]).forEach(function(x){if(x&&x.n&&!seen[x.n]){seen[x.n]=1;arr.push(x.n);}});
      (r.输入材料||[]).forEach(function(x){if(x&&!seen[x]){seen[x]=1;arr.push(x);}});
    }
  }
  arr=arr.filter(function(n){return !!p[n]&&p[n]['可作材料']!==false;});
  if(!arr.length)return '<div class="jd-note">这一栏没有可投入的东西</div>';
  var h='<div class="jd-grid">';
  arr.forEach(function(n){
    var v=p[n],own=ownCount(n),cur=Number(JD.items[n]||0);
    h+='<div class="jd-cell'+(v.__kind==='蛊'?' gu':'')+(me().customGu&&me().customGu[n]?' custom':'')+
       (cur>0?' on':'')+'" data-jdadd="'+esc(n)+'" title="'+esc(n)+' · 持有 '+own+'">'+
       '<span class="n">'+esc(n)+'</span><span class="q">'+cur+'/'+own+'</span>'+
       '<span class="e">'+esc(v.主元素||'通用')+'·T'+v.T+'</span></div>';
  });
  return h+'</div>';
}
function infoHTML(pv){
  if(!pv)return '<div class="jd-info">点右侧格子投入蛊与材料，玉盘会实时推演 6 维向量、元素闸门、跨转闸与成功率。</div>';
  if(pv.kind==='err')return '<div class="jd-info bad">算法异常：'+esc(pv.msg)+'</div>';
  if(pv.kind==='create'){
    var r=pv.res||{},g=r.元素闸门||{},ti=r.转数闸||{},h='<div class="jd-info">';
    h+='<div class="r"><span>结果 / 原型</span><b>'+esc(r.结果||'—')+' · '+esc(r.原型||'—')+'</b></div>';
    h+='<div class="r"><span>匹配度 / 有效</span><b>'+(r.匹配度||0)+' / '+(r.有效匹配度||0)+'</b></div>';
    h+='<div class="r"><span>转数闸 L / 产出转数</span><b>'+(ti.L||1)+' / '+(r.产出转数||1)+'</b></div>';
    h+='<div class="r"><span>失败概率</span><b class="'+(r.失败概率>0.5?'bad':'ok')+'">'+
       ((Number(r.失败概率||0)*100).toFixed(0))+'%</b></div>';
    h+='<div class="r"><span>元素闸门</span><b class="'+(g.通过?'ok':'bad')+'">'+
       (g.通过?'通过':'未过')+' · 需 '+(g.必需元素||[]).join('+')+' · 命中 '+(g.命中元素||[]).join('+')+
       ' · 污染 '+(g.污染度||0)+'</b></div>';
    h+='<div class="r"><span>候选 TOP5</span><b>'+esc((r.候选TOP5||[]).map(function(x){return x[1]+' '+x[0];}).join(' / ')||'—')+'</b></div>';
    if(r.失败原因||r.原因)h+='<div class="jd-gap">'+esc(r.失败原因||r.原因)+'</div>';
    if(r.数值&&Object.keys(r.数值).length)
      h+='<div class="r"><span>预计数值</span><b>'+esc(Object.keys(r.数值).map(function(k){return k+' '+r.数值[k];}).join(' · '))+'</b></div>';
    return h+'</div>';
  }
  var d=pv.d||{},v=d.自由路径||{},g=v.元素闸门||{},ti=v.转数闸||{},h2='<div class="jd-info">';
  h2+='<div class="r"><span>路径</span><b class="'+(d.路径==='不可合炼'?'bad':'ok')+'">'+esc(d.路径||'—')+'</b></div>';
  h2+='<div class="r"><span>成功率 / 配方率</span><b>'+((Number(d.成功率||0)*100).toFixed(0))+'% / '+
      ((Number(d.配方成功率||0)*100).toFixed(0))+'%</b></div>';
  h2+='<div class="r"><span>目标 / 转数 / 必需元素</span><b>'+esc(d.目标蛊||'—')+' · '+esc((D.配方目标[JD.recipeId]||{}).目标转数||'—')+
      ' 转 · '+esc((g.必需元素||[]).join('+')||'—')+'</b></div>';
  h2+='<div class="r"><span>有效匹配度 / L</span><b>'+(v.有效匹配度||0)+' / '+(ti.L||1)+'</b></div>';
  h2+='<div class="r"><span>固定配方缺口</span><b>'+esc((d.固定路径缺口||[]).join('、')||'无')+'</b></div>';
  if(d.路径!=='配方'&&(v.缺口||[]).length)
    h2+='<div class="jd-gap">自由路径还差：'+esc(v.缺口.join('；'))+'</div>';
  if((g.缺失元素||[]).length){
    var need=g.缺失元素,advise=[];
    var mp=matsOnly();
    for(var n in mp){var e=mp[n].E||{};for(var i=0;i<need.length;i++)if(Number(e[need[i]]||0)>=2&&advise.indexOf(n)<0)advise.push(n);}
    h2+='<div class="warn">建议补：'+(advise.length?esc(advise.slice(0,6).join('、')):'暂无库内材料命中 '+esc(need.join('+')))+'</div>';
  }
  h2+='<div class="r"><span>说明</span><b>'+esc(d.说明||'')+'</b></div>';
  return h2+'</div>';
}
/* 3k：可选目标 = 已有蛊方（可合炼 + 转数≥1 + 产物在原型库且可产出）。
   144 条里过滤掉 48 条「只登记」与 1 条目标不可产出，剩 95 条。 */
function availableRecipes(){
  var out=[];
  for(var id in D.配方){
    var r=D.配方[id];if(!r||!r.可合炼)continue;
    if(Number(r.输出转数||0)<1)continue;
    var pr=D.原型[r.输出蛊虫];if(!pr||pr['可产出']===false)continue;
    out.push(r);
  }
  out.sort(function(a,b){return (Number(a.输出转数||0)-Number(b.输出转数||0))||
    String(a.编号).localeCompare(String(b.编号));});
  return out;
}
window.qm3kAvailableRecipes=availableRecipes;
function recipePickerHTML(q){
  var all=availableRecipes(),list=all,kw=String(q||'').trim().toLowerCase();
  if(kw)list=list.filter(function(r){
    return (String(r.编号)+' '+(r.配方名||'')+' '+(r.输出蛊虫||'')+' '+(r.流派||'')).toLowerCase().indexOf(kw)>=0;});
  var h='<div class="jdp-head"><b>选 择 合 炼 目 标</b>'+
    '<span class="jdp-count">已有蛊方 '+all.length+' 条 · 筛出 '+list.length+' 条（已隐藏只登记 / 样例 / 不可产出）</span>'+
    '<button class="mini" id="jdpClose" type="button">关 闭</button></div>'+
    '<div class="jdp-search"><input id="jdpQ" type="text" placeholder="检索编号 / 配方名 / 产物 / 流派" value="'+esc(q||'')+'"></div>'+
    '<div class="jdp-list">';
  var lastZ=null;
  list.forEach(function(r){
    var z=Number(r.输出转数||0);
    if(z!==lastZ){h+='<div class="jdp-z">'+z+' 转目标</div>';lastZ=z;}
    h+='<div class="jdp-item'+(r.编号===JD.recipeId?' on':'')+'" data-jdp="'+esc(r.编号)+'">'+
       '<span class="jdp-l"><b>'+esc(r.编号)+'</b> '+esc(r.配方名||'')+'</span>'+
       '<span class="jdp-r">→ <b>'+esc(r.输出蛊虫||'')+'</b> · '+Math.round(Number(r.成功率||0)*100)+
       '% · '+(r.游戏日||1)+' 天 · 真元 '+(r.真元成本||0)+
       ((function(){try{var m=me();var u=(m&&m.unlockedRecipes)||window.QM3L_UNLOCKED||[];
          return u.indexOf(r.编号)>=0;}catch(e){return false}})()
          ?' · <b style="color:#a8c9b2">已解锁</b>':'')+'</span></div>';
  });
  if(!list.length)h+='<div class="jdp-empty">没有匹配的已有蛊方</div>';
  return h+'</div>';
}
function closeRecipePicker(){
  var p=document.getElementById('jdpMask');if(p&&p.parentNode)p.parentNode.removeChild(p);
}
window.qm3kCloseRecipePicker=closeRecipePicker;
function openRecipePicker(){
  closeRecipePicker();
  var mask=document.createElement('div');mask.id='jdpMask';mask.className='jdp-mask';
  mask.innerHTML='<div class="jdp-box" id="jdpBox">'+recipePickerHTML('')+'</div>';
  document.body.appendChild(mask);
  function bind(){
    var c=document.getElementById('jdpClose');if(c)c.onclick=closeRecipePicker;
    var q=document.getElementById('jdpQ');
    if(q)q.oninput=function(){
      var v=q.value,box=document.getElementById('jdpBox');
      if(box){box.innerHTML=recipePickerHTML(v);
        var n=document.getElementById('jdpQ');
        if(n){n.focus();try{n.setSelectionRange(n.value.length,n.value.length);}catch(e){} }
        bind();}
    };
    mask.querySelectorAll('[data-jdp]').forEach(function(b){b.onclick=function(){
      var id=b.getAttribute('data-jdp');
      JD.recipeId=id;JD.src='配方';closeRecipePicker();render();
      toast('已选合炼目标 · '+id);
    };});
  }
  bind();
  mask.onclick=function(e){if(e.target===mask)closeRecipePicker();};
  var q0=document.getElementById('jdpQ');if(q0)q0.focus();
}
window.qm3kOpenRecipePicker=openRecipePicker;
function render(){
  if(JD.recipeId&&!availableRecipes().some(function(r){return r.编号===JD.recipeId;}))JD.recipeId='';
  var pv=preview(),m=me(),jobs=m.craftJobs||[];
  var h='<div class="qm-jade" style="display:contents">';
  h+='<div class="jd-tabs">'+
     '<button class="mini'+(JD.mode==='create'?' on':'')+'" data-jdmode="create">自创蛊 · 投料自动匹配</button>'+
     '<button class="mini'+(JD.mode==='refine'?' on':'')+'" data-jdmode="refine">合 炼 · 指定目标双通道</button>'+
     '<span class="jd-sp"></span>';
  if(JD.mode==='refine'){
    var cur=recipe(JD.recipeId);
    h+='<button class="mini jd-pick" id="jdPickRecipe" type="button">'+
       (cur?esc(String(cur.编号+' · '+(cur.配方名||cur.输出蛊虫)).slice(0,24)):'选 择 合 炼 目 标 ▾')+'</button>';
  }
  else h+='<span class="jd-cost">自创蛊：1 游戏天 · 真元 80 · 元石 20</span>';
  h+='</div><div class="jd-main"><div class="jd-left">'+discHTML(pv)+'</div><div class="jd-right">'+
     '<div class="jd-src">'+
       '<button class="mini'+(JD.src==='材料'?' on':'')+'" data-jdsrc="材料">我的材料</button>'+
       '<button class="mini'+(JD.src==='蛊虫'?' on':'')+'" data-jdsrc="蛊虫">我的蛊虫</button>'+
       (JD.mode==='refine'?'<button class="mini'+(JD.src==='配方'?' on':'')+'" data-jdsrc="配方">配方所需</button>':'')+
       '<span>已投 '+items().length+' 种 / 8 格 · 点击格子 +1，点玉盘小圆移除</span></div>'+
     srcGridHTML()+infoHTML(pv);
  if(jobs.length){
    var now=(window.world&&window.world.days)||0;
    jobs.forEach(function(j){
      var pct=Math.max(0,Math.min(100,(now-(j.fromDays||0))/Math.max(.001,(j.untilDays||1)-(j.fromDays||0))*100));
      h+='<div class="jd-progress">炼制中 · '+esc(j.名称||'')+' · '+pct.toFixed(0)+'% · 剩 '+
         Math.max(0,(j.untilDays||0)-now).toFixed(1)+' 游戏天<div class="ktrack"><i style="width:'+pct.toFixed(1)+'%"></i></div></div>';
    });
  }
  var _put=items();
  if(_put.length){
    h+='<div class="jd-putlist">'+_put.map(function(x){
      return '<span class="jd-put">'+esc(x.名称)+' ×'+x.数量+
        '<button class="mini" type="button" data-jddel="'+esc(x.名称)+'">−1</button>'+
        '<button class="mini" type="button" data-jdall="'+esc(x.名称)+'">移除</button></span>';
    }).join('')+'</div>';
  }
  h+='</div></div><div class="jd-foot">'+
     '<button class="mini" id="jdClear">清 空 玉 盘</button>'+
     (JD.mode==='refine'?'<button class="mini" id="jdOneKey">按配方一键投料</button>':'')+
     '<span class="sp"></span><span class="jd-cost" id="jdCost"></span>'+
     '<button class="mini jd-go" id="jdGo">开 始 炼 制</button></div></div>';
  modal('玉 盘 · '+(JD.mode==='create'?'自 创 蛊':'合 炼'),h);
  document.getElementById('modal').classList.add('qm-jade');
  var body=document.getElementById('mBody');if(!body)return;
  body.querySelectorAll('[data-jdmode]').forEach(function(b){b.onclick=function(){
    JD.mode=b.getAttribute('data-jdmode');JD.src=JD.mode==='refine'?'材料':'材料';render();};});
  body.querySelectorAll('[data-jdsrc]').forEach(function(b){b.onclick=function(){
    JD.src=b.getAttribute('data-jdsrc');render();};});
  body.querySelectorAll('[data-jdadd]').forEach(function(b){b.onclick=function(){add(b.getAttribute('data-jdadd'));};});
  body.querySelectorAll('[data-jddel]').forEach(function(b){b.onclick=function(){del(b.getAttribute('data-jddel'));};});
  body.querySelectorAll('[data-jdall]').forEach(function(b){b.onclick=function(){delAll(b.getAttribute('data-jdall'));};});
  var pk=$('#jdPickRecipe');if(pk)pk.onclick=openRecipePicker;
  var cl=$('#jdClear');if(cl)cl.onclick=function(){JD.items={};render();};
  var ok=$('#jdOneKey');
  if(ok)ok.onclick=function(){
    var r=recipe(JD.recipeId);if(!r){toast('先选一个合炼目标',true);return;}
    JD.items={};
    (r.输入蛊虫解析||[]).forEach(function(x){if(x&&x.n&&!x.泛称)JD.items[x.n]=Number(x.q||1);});
    (r.输入材料||[]).forEach(function(x){if(x)JD.items[x]=(JD.items[x]||0)+1;});
    render();toast('已按配方铺入玉盘，请核对持有量');
  };
  var cost=$('#jdCost');
  if(cost){
    var r2=recipe(JD.recipeId);
    cost.textContent=JD.mode==='refine'&&r2?
      ('配方 '+(r2.游戏日||1)+' 天 · 真元 '+(r2.真元成本||0)+' · 元石 '+(r2.元石成本||0)):
      '1 天 · 真元 80 · 元石 20';
  }
  var go=$('#jdGo');
  if(go){
    var dis=!items().length||(JD.mode==='refine'&&(!JD.recipeId||(pv&&pv.kind==='refine'&&pv.d&&pv.d.路径==='不可合炼')));
    go.disabled=!!dis;
    go.onclick=function(){
      if(!JD.items||!Object.keys(JD.items).length){toast('玉盘是空的',true);return;}
      var names=items().map(function(x){return x.名称+'×'+x.数量;}).join('、');
      send({type:'gu_craft',mode:JD.mode,items:items(),recipe_id:JD.recipeId||null});
      JD.items={};
      closeModal();
      toast('合炼已开始 · '+names+' · 按游戏日到期结算');
      renderCraftBar(true);
      modal('玉 盘 · 已 开 始 合 炼',
        '<div class="jd-result"><div class="big">合 炼 已 开 始</div>'+
        '<div class="kv">投入：'+esc(names)+'</div>'+
        '<div class="kv">按游戏日推进，画面上方会显示进度条；炼制期间<b>不能进行任何操作</b>，到期自动结算并弹出结果。</div>'+
        '<button class="mini" id="craftStartOk" style="margin-top:8px">知 道 了</button></div>');
      var so=$('#craftStartOk');if(so)so.onclick=function(){closeModal();};
    };
  }
  if(JD.note){toast(JD.note);JD.note='';}
}
window.qm3jCraftOpen=function(){closeRecipePicker();JD.items={};JD.note='';syncCustomGu();render();};
window.qm3jCraftRender=function(){
  var t=title();
  if(t.indexOf('玉 盘')>=0&&t.indexOf('结 果')<0)render();  /* 结果弹窗不被重绘 */
  renderCraftBar(false);
};

/* ---- E. 结果弹窗 / 进行中刷新 ---- */
/* ===== 合炼进度条 + 过程中锁定（与炼化 renderRefineBar 同口径） ===== */
var CRAFT_ACK_KEY='qm3j_last_craft_result_id';
function renderCraftBar(optimistic){
  var m=me(),jobs=m.craftJobs||[],el=document.getElementById('craftBar');
  var busy=jobs.length>0;
  if(busy){
    document.body.classList.add('qm-craft-busy');
    if(!el){el=document.createElement('div');el.id='craftBar';document.body.appendChild(el);}
    var now=(window.world&&window.world.days)||0,parts=[];
    jobs.forEach(function(j){
      var from=j.fromDays||0,until=j.untilDays||(from+1),total=Math.max(0.001,until-from);
      var pct=Math.max(0,Math.min(100,(now-from)/total*100));
      parts.push('<div class="rb-t">合 炼 中 · '+esc(j.名称||'')+'</div>'+
        '<div class="rb-track"><i style="width:'+pct.toFixed(1)+'%"></i></div>'+
        '<div class="rb-foot">进度 '+pct.toFixed(1)+'% · 剩余 '+Math.max(0,until-now).toFixed(1)+' 游戏天<br>'+
        '合炼期间<b>不能进行任何操作</b>；完成后自动结算并弹出结果。</div>');
    });
    el.innerHTML=parts.join('<div style="height:6px"></div>');
  }else{
    document.body.classList.remove('qm-craft-busy');
    if(el&&el.parentNode)el.parentNode.removeChild(el);
    if(optimistic){
      if(!el){el=document.createElement('div');el.id='craftBar';document.body.appendChild(el);}
      el.innerHTML='<div class="rb-t">合 炼 已 提 交</div>'+
        '<div class="rb-track"><i style="width:2%"></i></div>'+
        '<div class="rb-foot">等待服务端确认炼制任务…</div>';
    }
  }
}
document.addEventListener('click',function(e){
  if(!document.body.classList.contains('qm-craft-busy'))return;
  if(e.target&&e.target.closest&&e.target.closest('#craftBar'))return;
  if(e.target&&e.target.closest&&e.target.closest('#modal'))return;
  e.stopPropagation();e.preventDefault();
},true);
setInterval(function(){renderCraftBar(false);},600);
function showResult(r){
  if(!r||!r.id||r.id===JD.lastResultId)return;
  try{if(localStorage.getItem(CRAFT_ACK_KEY)===String(r.id)){JD.lastResultId=r.id;return;}}catch(e){}
  document.body.classList.remove('qm-craft-busy');
  JD.lastResultId=r.id;
  var h='<div class="jd-result"><div class="big">'+esc(r.结果||'—')+'</div>';
  if(r.产物)h+='<div class="kv">产物：<b style="color:var(--gold)">'+esc(r.产物)+'</b> · '+
    esc(r.产物转数||'')+' 转 · '+esc(r.产物类别||'')+'</div>';
  if(r.变体类型&&r.变体类型!=='none')h+='<div class="kv">变体：'+esc(r.变体类型)+'</div>';
  if(r.数值&&Object.keys(r.数值).length)h+='<div class="kv">数值：'+
    esc(Object.keys(r.数值).map(function(k){return k+' '+r.数值[k];}).join(' · '))+'</div>';
  if(r.原型)h+='<div class="kv">原型：'+esc(r.原型)+' · 匹配度 '+esc(r.匹配度||'')+'</div>';
  if(r.失败原因)h+='<div class="kv" style="color:#e4a89c">'+esc(r.失败原因)+'</div>';
  if(r.材料损失)h+='<div class="kv">材料：'+esc(r.材料损失)+'</div>';
  h+='<div class="kv">来源：自创 / 玉盘 · 产物已收入蛊虫袋，可在空窍与战斗中正常使用，也可再次回炉。</div>'+
     '<button class="mini" id="jdResOk" style="margin-top:8px">收 下</button></div>';
  modal('玉 盘 · 炼 制 结 果',h);
  var mo=document.getElementById('modal');if(mo)mo.classList.add('qm-jade');
  var b=$('#jdResOk');
  if(b)b.onclick=function(){
    try{localStorage.setItem(CRAFT_ACK_KEY,String(r.id));}catch(e){}
    JD.lastResultId=r.id;
    document.body.classList.remove('qm-craft-busy');
    closeModal();
  };
}
window.qm3jCraftShowResult=showResult;
setInterval(function(){ var m=me(); showResult(m&&m.lastCraftResult); },600);
})();
