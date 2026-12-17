/* 青岩底图视口诊断：整页复制到 %TEMP%（带 engine.js 与图集），注最小 me，
 * 开青岩底图后把「视口尺寸 / DOM 格数 / 每格尺寸 / 格内文字 / canvas 尺寸」全部打出来。
 * 用法：node tools\诊断青岩视口.js [mapCard宽度]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const tmp = os.tmpdir();
const dir = path.join(tmp, 'qmshot2');
fs.mkdirSync(dir, { recursive: true });
const CARD_W = parseInt(process.argv[2] || '620', 10);

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

const probe = `
<script>
(function(){
  document.title='P1';
  function emit(html){
    try{document.title=String(html).slice(0,3000);}catch(e){}
    var pre=document.createElement('pre');
    pre.id='diagout'; pre.textContent=html;
    document.body.appendChild(pre);
  }
  function boot(){
    var R = {};
    try{
      if(!(window.E&&window.renderMap)){document.title='NO-E';return;}
      var E=window.E;
      var vp=E.viewportOf(120,200);
      R.vpRows=vp.grid?vp.grid.length:-1;
      R.vpCols=vp.grid&&vp.grid[0]?vp.grid[0].length:-1;
      R.r0=vp.r0; R.c0=vp.c0;
      var me={accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
        aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:1,xiao:0,realm:'一转',
        exp:0,expNeed:100,hp:100,hpMax:100,zhenyuan:10,zhenyuanMax:10,qiaoCap:10,
        speed:10,power:10,stones:0,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
        logs:[],task:null,spar:null,fight:null,dead:false,leftYears:100,canLevel:false,
        moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
        kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
        viewport:vp,tile:{r:120,c:200,name:'竹林',players:[],estates:[]}};
      window.me=me; window.tile=me.tile;

      R.VIEW_N=window.QM_VIEW_N;
      R.cssVar=getComputedStyle(document.documentElement).getPropertyValue('--qm-view-n');
      R.oldFast=!!window.__qmRmFast;

      window.renderMap();
      R.fastOn=!!window.__qmRmFast;
      var g=document.getElementById('mapGrid');
      R.kids=g.children.length;
      R.gridCols=getComputedStyle(g).gridTemplateColumns.slice(0,60);
      R.gridRows=getComputedStyle(g).gridTemplateRows.slice(0,60);
      R.gridRect=[Math.round(g.getBoundingClientRect().width),Math.round(g.getBoundingClientRect().height)];
      var first=g.children[0], mid=g.children[Math.floor(g.children.length/2)], meEl=g.querySelector('.tile.me');
      function info(el,tag){
        if(!el)return tag+':NONE';
        var r=el.getBoundingClientRect(), cs=getComputedStyle(el);
        return tag+'['+Math.round(r.width)+'x'+Math.round(r.height)+'] cls="'+el.className.replace('tile ','')+
          '" txt="'+(el.textContent||'').slice(0,6)+'" color='+cs.color+' fs='+cs.fontSize+
          ' ov='+cs.overflow+' disp='+cs.display+' vis='+cs.visibility+' op='+cs.opacity;
      }
      R.els=[info(first,'first'),info(mid,'mid'),info(meEl,'me')];
      R.texts=Array.prototype.slice.call(g.children,0,6).map(function(e){return e.textContent;}).join('|');

      /* 开青岩底图，看 canvas 与格子是否对齐 */
      if(window.QM_GROUND){
        QM_GROUND.on();
        try{QM_GROUND.load();}catch(e){}
        setTimeout(function(){
          try{
            QM_GROUND.redrawAll();
            /*REMAP2*/ try{window.me.tile={r:120,c:201,name:'竹林',players:[],estates:[]};window.tile=window.me.tile;window.renderMap();}catch(e){}
            var cv=document.getElementById('qmGround');
            R.canvas=cv?[cv.width,cv.height,cv.style.cssText.slice(0,90)]:'NONE';
            R.canvasRect=cv?[Math.round(cv.getBoundingClientRect().width),Math.round(cv.getBoundingClientRect().height)]:null;
            var g2=document.getElementById('mapGrid');
            R.kids2=g2.children.length;
            R.gridCount=document.querySelectorAll('#mapGrid').length;
            R.gridParent=g2.parentNode.id||g2.parentNode.className;
            R.stat=JSON.stringify(window.__qmRenderMapStat||{});
            R.clsHead=Array.prototype.slice.call(g2.children,0,14).map(function(e){return e.className.replace('tile','').trim()||'-';}).join(',');
            R.clsTail=Array.prototype.slice.call(g2.children,-14).map(function(e){return e.className.replace('tile','').trim()||'-';}).join(',');
            R.sqHit=window.__qmSqHit||0; R.attrOn=document.documentElement.getAttribute('data-qm-ground');
            R.viewN2=window.QM_VIEW_N;
            R.vpNow=window.me&&window.me.viewport?[window.me.viewport.grid.length,window.me.viewport.grid[0].length]:null;
            R.meEl2=info(g2.querySelector('.tile.me'),'me-after');
            var r2=g2.children[0]?g2.children[0].getBoundingClientRect():null;
            R.first2=r2?[Math.round(r2.width),Math.round(r2.height)]:null;
            R.groundAttr=document.documentElement.getAttribute('data-qm-ground');
            var card=document.getElementById('mapCard');
            function R2(e){if(!e)return null;var r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];}
            R.cardRect=R2(card);
            R.gridRect2=R2(g2);
            R.canvasRect2=cv?R2(cv):null;
            var t0=g2.children[0],t1=g2.children[1]||t0, me2=g2.querySelector('.tile.me');
            R.tile0=R2(t0); R.tile1=R2(t1); R.tileMeRect=R2(me2);
            R.gridPos=getComputedStyle(g2).position+' z='+getComputedStyle(g2).zIndex;
            R.cvZ= cv?getComputedStyle(cv).zIndex+' pos='+getComputedStyle(cv).position:'-';
            R.gridContain=getComputedStyle(g2).contain;
            R.cardZ=getComputedStyle(card).zIndex+' pos='+getComputedStyle(card).position;
            /* 层叠命中：取中间格中心点，看最上层元素是谁 */
            var hit=[];
            [0, Math.floor(g2.children.length/2), g2.children.length-1].forEach(function(idx){
              var e=g2.children[idx]; if(!e)return;
              var r=e.getBoundingClientRect();
              var el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
              hit.push(idx+':'+(el?(el.id||el.tagName)+'.'+(el.className||'').toString().slice(0,20):'null'));
            });
            R.hitTest=hit.join(' ');
            R.nTiles=g2.getElementsByClassName('tile').length;
            R.nRows=Math.round(Math.sqrt(g2.children.length));
            R.inlineGrid=g2.style.cssText.slice(0,160);
            R.cssCols=getComputedStyle(g2).gridTemplateColumns;
            R.cssRows=getComputedStyle(g2).gridTemplateRows;
            emit(JSON.stringify(R));
          }catch(e){emit('ERR2 '+e.message+' '+JSON.stringify(R));}
        },400);
      }else{
        R.canvas='NO-QM_GROUND';
        emit(JSON.stringify(R));
      }
    }catch(e){emit('ERR '+e.message+' | '+JSON.stringify(R));}
  }
  function layout(){
    try{
      /* 不清空 body（会连带删掉 canvas 与其它节点）：把 mapCard 的祖先链强制显形，
         再把卡片浮到左上角固定宽度，等效于手机上地图卡的真实宽度 */
      var card=document.getElementById('mapCard');
      if(!card)return;
      var p=card.parentNode;
      while(p&&p!==document.body){p.style.display='block';p.style.visibility='visible';p.style.opacity='1';p=p.parentNode;}
      try{var lg=document.getElementById('login');if(lg)lg.style.display='none';}catch(e){}
      document.body.appendChild(card);
      card.style.setProperty('position','fixed','important');
      card.style.setProperty('left','8px','important');card.style.setProperty('top','8px','important');
      card.style.width='${CARD_W}px';card.style.zIndex='99999';card.style.transform='none';
    }catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){layout();boot();});
  else {layout();boot();}
})();
</script>
`;

const p = path.join(dir, 'diag.html');
fs.writeFileSync(p, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');
const prof = path.join(dir, 'prof');
const r = cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1', '--user-data-dir=' + prof,
  '--window-size='+(process.env.QMWIN||'1400,900'), '--virtual-time-budget=25000', (process.env.QMSHOT?'--screenshot=' + path.join(dir,'shot.png'):'--dump-dom'),
  'file:///' + p.replace(/\\/g, '/')], { encoding: 'utf8', timeout: 180000, windowsHide: true });

const m = /<title>([\s\S]*?)<\/title>/.exec(r.stdout || '');
fs.writeFileSync(path.join(dir, 'dom.txt'), r.stdout || '', 'utf8');
console.log('stderr:', (r.stderr || '').slice(0, 300));
console.log('domBytes:', (r.stdout || '').length, 'hasProbeText:', (r.stdout || '').includes('diagout'));
let t = m ? m[1] : '(取不到 title)';
t = t.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
try {
  const o = JSON.parse(t);
  console.log('mapCard 宽度 =', CARD_W + 'px');
  for (const k of Object.keys(o)) console.log('  ' + k + ' : ' + JSON.stringify(o[k]));
} catch (e) {
  console.log(t);
}