/* ===== r13：大地图资源点名 + 新标点（点击落点 / 浮层 / 颜色 / 5字 / 10处 / 三处显示） ===== */
(function(){
'use strict';
if(typeof document==='undefined'||!document.createElement)return;
if(window.__qmMarkR13)return; window.__qmMarkR13=1;
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var FONT='"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
var MAX_MARKS=10, MAX_CHARS=5, DEFAULT_COLOR='#ffffff';
window.QM_MARKS_MAX=MAX_MARKS;
window.QM_MARK_MAX_CHARS=MAX_CHARS;
window.QM_MARK_DEFAULT_COLOR=DEFAULT_COLOR;
window.QM_MARK_COLORS=['#ffffff','#ff5c5c','#ff9f43','#ffd84d','#57d68a','#4fd8e0','#5ca8ff','#b98cff','#ff7ac8'];
var COLOR_NAMES={'#ffffff':'白','#ff5c5c':'红','#ff9f43':'橙','#ffd84d':'黄','#57d68a':'绿','#4fd8e0':'青','#5ca8ff':'蓝','#b98cff':'紫','#ff7ac8':'粉'};

function getMe(){
  var a=null,b=null;
  try{ if(window.me)a=window.me; }catch(e){}
  try{ if(typeof me!=='undefined'&&me)b=me; }catch(e){}
  if(b&&b.accountId)return b;
  if(a&&a.accountId)return a;
  try{ if(b&&Object.keys(b).length)return b; }catch(e){}
  try{ if(a&&Object.keys(a).length)return a; }catch(e){}
  return a||b||{};
}
function getCfg(){
  try{ if(window.cfg)return window.cfg; }catch(e){}
  try{ if(typeof cfg!=='undefined'&&cfg)return cfg; }catch(e){}
  return {};
}
function getE(){
  try{ if(window.E)return window.E; }catch(e){}
  try{ if(typeof E!=='undefined'&&E)return E; }catch(e){}
  return null;
}
function sendMsg(o){
  try{ if(typeof send==='function'){ send(o); return true; } }catch(e){}
  try{ if(typeof window.send==='function'){ window.send(o); return true; } }catch(e){}
  return false;
}
function toastMsg(s,warn){
  try{ if(typeof window.toast==='function'){ window.toast(s,!!warn,2200); return; } }catch(e){}
  try{ if(typeof toast==='function'){ toast(s,!!warn,2200); } }catch(e){}
}
function normColor(c){
  var s=String(c==null?'':c).trim().toLowerCase();
  if(/^#[0-9a-f]{6}$/.test(s))return s;
  if(/^#[0-9a-f]{3}$/.test(s))return '#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];
  return DEFAULT_COLOR;
}
function rawText(t){
  return Array.from(String(t==null?'':t).replace(/\s+/g,' ').trim()).slice(0,MAX_CHARS).join('');
}
function markText(t){
  var s=rawText(t);
  return s||'标记';
}
function contrast(c){
  c=normColor(c);
  var r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);
  var lum=(0.299*r+0.587*g+0.114*b)/255;
  return lum>0.62?'#111111':'#ffffff';
}
window.qmMarkColor=normColor;
window.qmMarkRawText=rawText;
window.qmMarkText=markText;
window.qmMarkContrast=contrast;

function rrect(g,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);
  g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);
  g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();
}

/* 小浮层：颜色=点位颜色，浮层内容=点位文字，底部小三角指向点位 */
function drawCallout(g,ax,ay,text,color,opt){
  opt=opt||{};
  text=markText(text); color=normColor(color);
  var fs=opt.fontSize||11;
  var padX=(opt.padX!=null?opt.padX:5);
  var h=(opt.boxH!=null?opt.boxH:fs+7);
  var tail=(opt.tail!=null?opt.tail:4);
  var gap=(opt.gap!=null?opt.gap:2);
  var dot=(opt.dot!=null?opt.dot:2.8);
  var maxW=opt.maxW||Math.max(40,fs*6+padX*2);
  var boundsW=opt.boundsW||0,boundsH=opt.boundsH||0;
  var lw=(opt.lineWidth!=null?opt.lineWidth:1);
  g.save();
  g.font=(opt.bold===false?'':'600 ')+fs+'px '+FONT;
  var tw=0;
  try{ tw=g.measureText(text).width||(text.length*fs); }catch(e){ tw=text.length*fs; }
  var bw=Math.min(maxW,Math.max(fs+padX*2,Math.ceil(tw+padX*2)));
  var bx=Math.round(ax-bw/2);
  if(boundsW>0){
    if(bx<2)bx=2;
    if(bx+bw>boundsW-2)bx=boundsW-2-bw;
    if(bx<2)bx=2;
  }
  var above=(ay-dot-gap-tail-h>=2);
  if(!above&&boundsH>0&&ay+dot+gap+tail+h>boundsH-2)above=true;
  var by=above?(ay-dot-gap-tail-h):(ay+dot+gap+tail);
  var tailX=Math.max(bx+5,Math.min(bx+bw-5,ax));
  var apexY=above?Math.max(by+h,ay-dot):Math.min(by,ay+dot);
  g.beginPath();
  if(above){g.moveTo(ax,apexY);g.lineTo(tailX-tail*0.8,by+h);g.lineTo(tailX+tail*0.8,by+h);}
  else{g.moveTo(ax,apexY);g.lineTo(tailX-tail*0.8,by);g.lineTo(tailX+tail*0.8,by);}
  g.closePath();g.fillStyle=color;g.fill();
  g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=3;g.shadowOffsetY=1;
  g.fillStyle=color;rrect(g,bx,by,bw,h,Math.min(4,h/2));g.fill();
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
  g.lineWidth=lw;g.strokeStyle='rgba(0,0,0,.72)';rrect(g,bx,by,bw,h,Math.min(4,h/2));g.stroke();
  g.beginPath();g.arc(ax,ay,dot,0,Math.PI*2);g.fillStyle=color;g.fill();
  g.lineWidth=Math.max(1,lw);g.strokeStyle='rgba(0,0,0,.82)';g.stroke();
  g.fillStyle=contrast(color);g.textAlign='center';g.textBaseline='middle';
  try{ g.fillText(text,bx+bw/2,by+h/2+0.5,bw-padX*2); }
  catch(e){ g.fillText(text,bx+bw/2,by+h/2+0.5); }
  g.restore();
  return {x:bx,y:by,w:bw,h:h,ax:ax,ay:ay,side:above?'above':'below',dot:dot};
}
window.qmDrawMarkCallout=drawCallout;

/* 大地图资源点名字标签（金边深色胶囊 + 菱形锚点，不随缩放消失） */
function drawPlaceTag(g,ax,ay,name,opt){
  opt=opt||{};
  name=String(name==null?'':name);
  var fs=opt.fontSize||11;
  var padX=(opt.padX!=null?opt.padX:6);
  var h=(opt.boxH!=null?opt.boxH:18);
  var boundsW=opt.boundsW||0;
  g.save();
  g.font='600 '+fs+'px '+FONT;
  var tw=0;
  try{ tw=g.measureText(name).width||(name.length*fs); }catch(e){ tw=name.length*fs; }
  var markW=9;
  var bw=Math.min(opt.maxW||240,Math.ceil(tw+padX*2+markW+3));
  var bx=Math.round(ax-bw/2);
  if(boundsW>0){
    if(bx<3)bx=3;
    if(bx+bw>boundsW-3)bx=boundsW-3-bw;
    if(bx<3)bx=3;
  }
  var above=(ay-h-11>=2);
  var by=above?(ay-h-11):(ay+11);
  g.strokeStyle='rgba(232,196,106,.72)';g.lineWidth=1;
  g.beginPath();g.moveTo(ax,ay);g.lineTo(ax,above?by+h:by);g.stroke();
  g.fillStyle='#e8c46a';g.strokeStyle='rgba(0,0,0,.85)';g.lineWidth=1;
  g.beginPath();g.moveTo(ax,ay-3.6);g.lineTo(ax+3.6,ay);g.lineTo(ax,ay+3.6);g.lineTo(ax-3.6,ay);g.closePath();g.fill();g.stroke();
  g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=3;g.shadowOffsetY=1;
  g.fillStyle='rgba(14,20,17,.9)';g.strokeStyle='rgba(232,196,106,.78)';g.lineWidth=1;
  rrect(g,bx,by,bw,h,4);g.fill();
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
  rrect(g,bx,by,bw,h,4);g.stroke();
  var dx=bx+padX+2.5,dy=by+h/2;
  g.fillStyle='#e8c46a';g.beginPath();g.moveTo(dx,dy-3);g.lineTo(dx+3,dy);g.lineTo(dx,dy+3);g.lineTo(dx-3,dy);g.closePath();g.fill();
  g.fillStyle='#f4e5b4';g.textAlign='left';g.textBaseline='middle';
  try{ g.fillText(name,bx+padX+markW+2,by+h/2+0.5,bw-padX*2-markW-2); }
  catch(e){ g.fillText(name,bx+padX+markW+2,by+h/2+0.5); }
  g.restore();
  return {x:bx,y:by,w:bw,h:h,ax:ax,ay:ay,side:above?'above':'below'};
}
window.qmDrawPlaceTag=drawPlaceTag;

function hitBox(hit,x,y){
  if(!hit||!hit.box)return false;
  var b=hit.box,pad=2.5;
  if(x>=b.x-pad&&x<=b.x+b.w+pad&&y>=b.y-pad&&y<=b.y+b.h+pad)return true;
  var dx=x-b.ax,dy=y-b.ay,rad=Math.max(8,(b.dot||3)+5);
  return dx*dx+dy*dy<=rad*rad;
}
window.qmHitMarkBox=hitBox;
window.QM_BIG_MARK_HITS=window.QM_BIG_MARK_HITS||[];
window.QM_MINI_HITS=window.QM_MINI_HITS||[];
window.qmHitMarkBig=function(x,y){
  var hits=window.QM_BIG_MARK_HITS||[];
  for(var i=hits.length-1;i>=0;i--){ if(hitBox(hits[i],x,y))return hits[i]; }
  return null;
};

/* ---------- 编辑浮层：点已标点后编辑颜色与文字（≤5字） ---------- */
var ED={r:0,c:0,color:DEFAULT_COLOR};
function updateColorUI(){
  var col=normColor(ED.color);
  var pick=$('#qmMarkColorPick');
  if(pick)pick.value=col;
  var nm=$('#qmMarkColorName');
  if(nm)nm.textContent=COLOR_NAMES[col]||col;
  $$('#qmMarkSwatches [data-color]').forEach(function(b){
    b.classList.toggle('on',normColor(b.getAttribute('data-color'))===col);
  });
}
function syncCount(){
  var inp=$('#qmMarkInput');if(!inp)return;
  var arr=Array.from(inp.value||'');
  if(arr.length>MAX_CHARS){
    inp.value=arr.slice(0,MAX_CHARS).join('');
    arr=Array.from(inp.value);
  }
  var c=$('#qmMarkCount');if(c)c.textContent=arr.length+'/'+MAX_CHARS;
}
function ensureEditor(){
  if(document.getElementById('qmMarkEditor'))return;
  var el=document.createElement('div');
  el.id='qmMarkEditor';el.setAttribute('role','dialog');el.setAttribute('aria-label','编辑标点');
  el.innerHTML='<div class="qm-me-head"><b>编辑标点</b><span id="qmMarkCoord"></span></div>'+
    '<label class="qm-me-lb" for="qmMarkInput">文字<span id="qmMarkCount" class="qm-me-count">0/'+MAX_CHARS+'</span></label>'+
    '<input id="qmMarkInput" type="text" maxlength="'+MAX_CHARS+'" autocomplete="off" placeholder="最多 '+MAX_CHARS+' 个字">'+
    '<div class="qm-me-lb">颜色<span id="qmMarkColorName" class="qm-me-count"></span></div>'+
    '<div id="qmMarkSwatches" class="qm-me-swatches"></div>'+
    '<div class="qm-me-custom"><input id="qmMarkColorPick" type="color" value="'+DEFAULT_COLOR+'"><span>自定义颜色</span></div>'+
    '<div class="qm-me-actions"><button type="button" class="mini qm-me-del" id="qmMarkDel">删除</button><span class="qm-me-sp"></span>'+
    '<button type="button" class="mini" id="qmMarkCancel">取消</button><button type="button" class="mini qm-me-save" id="qmMarkSave">保存</button></div>';
  document.body.appendChild(el);
  var sw=$('#qmMarkSwatches');
  if(sw){
    sw.innerHTML=(window.QM_MARK_COLORS||[]).map(function(c){
      return '<button type="button" class="qm-me-sw" data-color="'+c+'" title="'+(COLOR_NAMES[c]||c)+'" aria-label="'+(COLOR_NAMES[c]||c)+'" style="background:'+c+'"></button>';
    }).join('');
    $$('[data-color]',sw).forEach(function(b){
      b.addEventListener('click',function(){ ED.color=normColor(b.getAttribute('data-color'));updateColorUI(); });
    });
  }
  var pick=$('#qmMarkColorPick');
  if(pick)pick.addEventListener('input',function(){ ED.color=normColor(pick.value);updateColorUI(); });
  var inp=$('#qmMarkInput');
  if(inp){
    inp.addEventListener('input',syncCount);
    inp.addEventListener('keydown',function(e){
      if(e.key==='Enter'){e.preventDefault();save();}
      else if(e.key==='Escape'){e.preventDefault();closeEditor();}
    });
  }
  var saveBtn=$('#qmMarkSave');if(saveBtn)saveBtn.addEventListener('click',save);
  var cancelBtn=$('#qmMarkCancel');if(cancelBtn)cancelBtn.addEventListener('click',closeEditor);
  var delBtn=$('#qmMarkDel');if(delBtn)delBtn.addEventListener('click',del);
}
function save(){
  var inp=$('#qmMarkInput');if(!inp)return;
  var text=rawText(inp.value);
  if(!text){ toastMsg('标点文字不能为空；要删除请点「删除」',true); return; }
  sendMsg({type:'map_mark',r:ED.r,c:ED.c,text:text,color:normColor(ED.color),kind:'其他'});
  closeEditor();
}
function del(){
  sendMsg({type:'map_mark',r:ED.r,c:ED.c,text:'',color:''});
  closeEditor();
}
function closeEditor(){
  var el=document.getElementById('qmMarkEditor');
  if(el){el.style.display='none';el.classList.remove('on');}
}
function openEditor(mark,pt){
  if(!mark)return;
  ensureEditor();
  var el=$('#qmMarkEditor');if(!el)return;
  ED.r=Number(mark.r);ED.c=Number(mark.c);
  var inp=$('#qmMarkInput');
  if(inp)inp.value=rawText(mark.text)||'标记';
  var coord=$('#qmMarkCoord');if(coord)coord.textContent='r'+ED.r+' c'+ED.c;
  ED.color=normColor(mark.color);
  updateColorUI();syncCount();
  el.classList.add('on');el.style.display='block';
  var x=(pt&&pt.x!=null)?pt.x:(window.innerWidth||1024)/2;
  var y=(pt&&pt.y!=null)?pt.y:(window.innerHeight||768)/2;
  var ew=el.offsetWidth||244,eh=el.offsetHeight||214;
  var vw=window.innerWidth||1024,vh=window.innerHeight||768;
  var left=Math.max(8,Math.min(x-ew/2,vw-ew-8));
  var top=(y+14+eh<=vh-8)?(y+14):Math.max(8,y-eh-14);
  if(top+eh>vh-8)top=Math.max(8,vh-eh-8);
  el.style.left=Math.round(left)+'px';el.style.top=Math.round(top)+'px';
  setTimeout(function(){try{if(inp){inp.focus();if(inp.select)inp.select();}}catch(e){}},0);
}
window.qmOpenMarkEditor=openEditor;
window.qmCloseMarkEditor=closeEditor;

/* 点击大地图空白处落点：默认白色、初始文字 标记1 / 标记2…；最多 10 处 */
window.__qmMarkPending=window.__qmMarkPending||[];
function activePending(marks){
  var now=Date.now();
  var arr=window.__qmMarkPending||[];
  arr=arr.filter(function(p){
    if(now-(p.at||0)>3000)return false;
    for(var i=0;i<marks.length;i++){
      if(Number(marks[i].r)===Number(p.r)&&Number(marks[i].c)===Number(p.c))return false;
    }
    return true;
  });
  window.__qmMarkPending=arr;
  return arr;
}
window.qmCreateMarkAt=function(r,c){
  r=Number(r);c=Number(c);
  if(!Number.isInteger(r)||!Number.isInteger(c))return;
  var rows=(typeof mmRows==='function')?mmRows():((getCfg().worldRows)||(getE()&&getE().WORLD&&getE().WORLD.rows)||300);
  var cols=(typeof mmCols==='function')?mmCols():((getCfg().worldCols)||(getE()&&getE().WORLD&&getE().WORLD.cols)||400);
  if(r<0||r>=rows||c<0||c>=cols)return;
  var me=getMe(),marks=(me&&Array.isArray(me.marks))?me.marks:[];
  var pend=activePending(marks);
  for(var i=0;i<marks.length;i++){
    if(Number(marks[i].r)===r&&Number(marks[i].c)===c){
      openEditor(marks[i],{x:(window.innerWidth||1024)/2,y:(window.innerHeight||768)/2});
      return;
    }
  }
  for(var p=0;p<pend.length;p++){
    if(Number(pend[p].r)===r&&Number(pend[p].c)===c)return;
  }
  if(marks.length+pend.length>=MAX_MARKS){
    toastMsg('最多标记 '+MAX_MARKS+' 处点位，请先删除再标',true);
    return;
  }
  var used={};
  marks.forEach(function(m){used[rawText(m.text)]=1;});
  pend.forEach(function(p){used[rawText(p.text)]=1;});
  var n=1;while(used['标记'+n])n++;
  var text='标记'+n;
  window.__qmMarkPending.push({r:r,c:c,text:text,at:Date.now()});
  sendMsg({type:'map_mark',r:r,c:c,text:text,color:DEFAULT_COLOR,kind:'其他'});
  toastMsg('已添加：'+text+'（点击标点可编辑颜色和文字）');
};

/* ---------- 主视口浮层：有 data-r/c 的格子直接挂小浮层 ---------- */
var viewRaf=0;
function scheduleViewMarks(){
  if(viewRaf)return;
  try{
    viewRaf=requestAnimationFrame(function(){viewRaf=0;try{window.qmRenderViewMarks();}catch(e){}});
  }catch(e){viewRaf=0;try{window.qmRenderViewMarks();}catch(_){}}
}
window.qmRenderViewMarks=function(){
  var card=document.getElementById('mapCard'),grid=document.getElementById('mapGrid');
  if(!card||!grid)return;
  var ov=document.getElementById('qmViewMarks');
  var me=getMe(),marks=(me&&Array.isArray(me.marks))?me.marks:[];
  var isWorld=false;
  try{isWorld=document.body.classList.contains('qm-phase-world');}catch(e){}
  if(!marks.length||!isWorld){if(ov)ov.style.display='none';return;}
  var cr=card.getBoundingClientRect(),gr=grid.getBoundingClientRect();
  if(gr.width<8||gr.height<8){if(ov)ov.style.display='none';return;}
  var kids=grid.children||[],tmap={};
  for(var i=0;i<kids.length;i++){
    var el=kids[i],rr=el.getAttribute?el.getAttribute('data-r'):null,cc=el.getAttribute?el.getAttribute('data-c'):null;
    if(rr!=null&&cc!=null)tmap[rr+'_'+cc]=el;
  }
  var vis=[];
  for(var j=0;j<marks.length;j++){
    var m=marks[j];var tel=tmap[String(Number(m.r))+'_'+String(Number(m.c))];
    if(!tel)continue;
    var r=tel.getBoundingClientRect();
    if(r.width<1||r.height<1)continue;
    vis.push({m:m,ax:r.left-gr.left+r.width/2,ay:r.top-gr.top+r.height/2});
  }
  if(!vis.length){if(ov)ov.style.display='none';return;}
  vis.sort(function(a,b){return (Number(a.m.r)-Number(b.m.r))||(Number(a.m.c)-Number(b.m.c));});
  var sigParts=[Math.round(gr.left-cr.left),Math.round(gr.top-cr.top),Math.round(gr.width),Math.round(gr.height)];
  vis.forEach(function(v){
    var m=v.m;
    sigParts.push([Number(m.r),Number(m.c),markText(m.text),normColor(m.color),Math.round(v.ax),Math.round(v.ay)].join(','));
  });
  var sig=sigParts.join('|');
  if(!ov){ov=document.createElement('div');ov.id='qmViewMarks';card.appendChild(ov);}
  else if(ov.parentNode!==card){card.appendChild(ov);}
  ov.style.left=Math.round(gr.left-cr.left)+'px';
  ov.style.top=Math.round(gr.top-cr.top)+'px';
  ov.style.width=Math.round(gr.width)+'px';
  ov.style.height=Math.round(gr.height)+'px';
  if(ov.dataset.qmSig===sig&&ov.style.display!=='none')return;
  ov.dataset.qmSig=sig;
  ov.style.display='block';
  ov.innerHTML='';
  vis.forEach(function(v){
    var m=v.m,col=normColor(m.color),txt=markText(m.text);
    var pin=document.createElement('div');
    var below=(v.ay<31&&(gr.height-v.ay)>=31);
    pin.className='qmMarkPin'+(below?' below':'');
    pin.style.left=v.ax.toFixed(1)+'px';
    pin.style.top=v.ay.toFixed(1)+'px';
    pin.style.setProperty('--mc',col);
    pin.style.setProperty('--mc-ink',contrast(col));
    pin.title='r'+m.r+'c'+m.c+' '+txt+'（点击编辑）';
    var dot=document.createElement('span');dot.className='qmMarkAnchor';
    var bub=document.createElement('span');bub.className='qmMarkBubble';bub.textContent=txt;
    pin.appendChild(dot);pin.appendChild(bub);
    (function(mark){
      pin.addEventListener('click',function(ev){
        ev.stopPropagation();ev.preventDefault();
        openEditor(mark,{x:ev.clientX,y:ev.clientY});
      });
    })(m);
    ov.appendChild(pin);
    var bw=bub.offsetWidth||44;
    var leftRel=(gr.width<bw+4)?Math.max(0,(gr.width-bw)/2):Math.max(2,Math.min(v.ax-bw/2,gr.width-bw-2));
    bub.style.left=(leftRel-v.ax)+'px';
    var tailX=Math.max(leftRel+6,Math.min(v.ax,leftRel+bw-6));
    bub.style.setProperty('--tail-x',(tailX-leftRel)+'px');
  });
};

/* 小地图点击浮层也能直接打开编辑（点别处仍交给原「点击放大」） */
function bindMiniMarks(){
  var cv=document.getElementById('miniMap');
  if(!cv||cv.dataset.qmMarkClick)return;
  cv.dataset.qmMarkClick='1';
  cv.addEventListener('click',function(e){
    var hits=window.QM_MINI_HITS||[];
    if(!hits.length)return;
    var rect=cv.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    var x=(e.clientX-rect.left)*cv.width/rect.width;
    var y=(e.clientY-rect.top)*cv.height/rect.height;
    var hit=null;
    for(var i=hits.length-1;i>=0;i--){if(hitBox(hits[i],x,y)){hit=hits[i];break;}}
    if(!hit)return;
    e.stopPropagation();e.preventDefault();
    openEditor(hit.mark||hit,{x:e.clientX,y:e.clientY});
  },true);
}

try{
  var _r=window.render;
  if(typeof _r==='function'&&!_r.__qmMarkR13){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{window.qmRenderViewMarks();}catch(e){}
      return out;
    };
    window.render.__qmMarkR13=1;
  }
}catch(e){}
try{
  var _rm=window.renderMap;
  if(typeof _rm==='function'&&!_rm.__qmMarkR13){
    window.renderMap=function(){
      var out=_rm.apply(this,arguments);
      try{window.qmRenderViewMarks();}catch(e){}
      return out;
    };
    window.renderMap.__qmMarkR13=1;
  }
}catch(e){}
try{window.addEventListener('resize',scheduleViewMarks);}catch(e){}
try{window.addEventListener('orientationchange',function(){setTimeout(scheduleViewMarks,120);});}catch(e){}
try{
  if(window.ResizeObserver){
    var ro=new ResizeObserver(scheduleViewMarks);
    var mc=document.getElementById('mapCard');if(mc)ro.observe(mc);
    var mg=document.getElementById('mapGrid');if(mg)ro.observe(mg);
    window.__qmMarkRO=ro;
  }
}catch(e){}
try{
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    var el=document.getElementById('qmMarkEditor');
    if(el&&el.style.display!=='none')closeEditor();
  });
}catch(e){}
try{setInterval(function(){try{window.qmRenderViewMarks();}catch(e){}},1000);}catch(e){}
try{bindMiniMarks();}catch(e){}
try{setTimeout(scheduleViewMarks,200);setTimeout(scheduleViewMarks,800);}catch(e){}
})();