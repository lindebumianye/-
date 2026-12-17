/* 主界面实拍 / 几何探针（真实 client.html + 真实 CSS，世界态）
 * 用法：
 *   node tools\截图主界面.js "2800,1260" C:\temp\qm.png         → 截图
 *   node tools\截图主界面.js "2800,1260" - geo                  → 打印分区几何 JSON
 *   node tools\截图主界面.js "2800,1260" C:\temp\qm.png chat    → 展开聊天后截图
 * 只读仓库，产物写临时目录 + 指定输出。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const WIN = process.argv[2] || '2800,1260';
const OUT = process.argv[3] || path.join(os.tmpdir(), 'qmMain.png');
const MODE = (process.argv[4] || '').toLowerCase();   // '' | 'chat'
const GEO = OUT === '-' || OUT === 'geo';
const dir = path.join(os.tmpdir(), 'qmmain');
fs.mkdirSync(dir, { recursive: true });

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  try { fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f)); } catch (e) {}
}

const probe = `
<script>
(function(){
  function mkMe(vp){
    return {accountId:'t',nick:'古月方源',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'乙等',aptitudeTag:'',seaRatio:.761,talentRate:1.06,zhuan:3,xiao:0,realm:'三转·巅峰',
      exp:33139,expNeed:33139,hp:4359,hpMax:4359,zhenyuan:3686,zhenyuanMax:3686,qiaoCap:10,
      speed:48,power:266,stones:1315,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:63,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'青茅山',players:[],estates:[]}};
  }
  function run(){
    if(!(window.E&&window.renderMap))return;
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
    var b=document.body;
    b.classList.add('qm-mobile'); b.classList.add('qm-phase-world');
    b.classList.remove('qm-phase-login','qm-phase-kai');
    var lg=document.getElementById('login'); if(lg)lg.style.display='none';
    var w=document.getElementById('world'); if(w)w.style.display='block';
    var vp=window.E.viewportOf(120,200);
    var me=mkMe(vp); window.me=me; window.tile=me.tile;
    try{ window.cfg=window.cfg||{places:{}}; }catch(e){}
    try{ if(window.renderChat||window.renderPm){} }catch(e){}
    /* 造一个真实长度的日期，检查标题行是否被日期压住 */
    var ck=document.getElementById('clock'); if(ck)ck.textContent='第 218 年 6 月 26 日';
    var mt=document.getElementById('moonTag'); if(mt)mt.textContent='月相 蛾眉月';
    try{ if(typeof window.syncDate==='function')window.syncDate(); }catch(e){}
    window.renderMap();
    try{ if(typeof window.renderTilebar==='function')window.renderTilebar(); }catch(e){}
    setTimeout(function(){
      try{ if(window.QM_DOCK&&QM_DOCK.apply)QM_DOCK.apply(); }catch(e){}
      try{ if(typeof window.fitTilebar==='function')window.fitTilebar(); }catch(e){}
      /* 探针里没有洞府/御兽数据，这两颗按钮停在隐藏模板里；按真机的落点挪进 #tbName，
         这样截图能照到它们真实的样子（32×32、并排） */
      try{
        var tn=document.getElementById('tbName');
        ['qmEstateBtn','qmPetBtn'].forEach(function(id){
          var e=document.getElementById(id);
          if(tn&&e&&e.parentNode!==tn){ e.style.display=''; tn.appendChild(e); }
        });
      }catch(e){}
      setTimeout(function(){
        if('${MODE}'==='chat'){ try{ QM_DOCK.openChat(true); }catch(e){} }
        if('${MODE}'==='mini'){ try{ var mw0=document.getElementById('miniWrap');
          if(mw0){mw0.style.setProperty('background','#ff0033','important');} }catch(e){} }
        if('${MODE}'==='battle'){
          try{ document.body.classList.add('qm-battle');
            var ret=QM_DOCK.apply();
            var pcx=document.getElementById('playerCard');
            window.__bt={ret:!!ret, cls:document.body.className, styled:pcx.style.cssText.length};
          }catch(e){ window.__bt={err:e.message}; }
        }
        setTimeout(function(){
          try{
            try{ var sk=document.getElementById('qgSkip'); if(sk)sk.click(); }catch(e){}
            function R(id){ var e=document.getElementById(id); if(!e)return null;
              var r=e.getBoundingClientRect();
              var cs=getComputedStyle(e);
              return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),
                      disp:cs.display,pos:cs.position,t:cs.top,b:cs.bottom,
                      st:(e.getAttribute('style')||'').slice(0,260)}; }
            var g=document.getElementById('mapGrid');
            var t0=g&&g.children&&g.children[0]?g.children[0].getBoundingClientRect():null;
            var tl=g&&g.children&&g.children.length?g.children[g.children.length-1].getBoundingClientRect():null;
            function R0(e){ if(!e)return null; var r=e.getBoundingClientRect(); var cs=getComputedStyle(e);
              return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),fs:cs.fontSize,lh:cs.lineHeight}; }
            function CS(id){ var e=document.getElementById(id); if(!e)return null; var c=getComputedStyle(e);
              var par=e.parentNode||{};
              return {bg:c.backgroundColor,op:c.opacity,z:c.zIndex,vis:c.visibility,tr:c.transform,
                      pos:c.position,ov:c.overflow,disp:c.display,par:(par.id||par.className||par.nodeName||'')}; }
            function kids(id){ var e=document.getElementById(id); if(!e)return null;
              var out=[],ks=e.children||[];
              for(var i=0;i<ks.length&&i<8;i++)out.push((ks[i].id||ks[i].tagName)+':'+(ks[i].className||''));
              return out; }
            function tree(id,depth,max){ var root=document.getElementById(id); if(!root)return null;
              var out=[]; (function walk(e,d,pre){
                if(out.length>=max)return;
                var r=e.getBoundingClientRect(), c=getComputedStyle(e);
                out.push(pre+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+
                  (e.tagName==='CANVAS'?'[cvs]':'')+' '+Math.round(r.width)+'x'+Math.round(r.height)+
                  ' '+c.display+(r.width===0?' ZERO':''));
                if(d>=depth)return;
                var ks=e.children||[];
                for(var i=0;i<ks.length;i++)walk(ks[i],d+1,pre+'  ');
              })(root,0,'');
              return out; }
            var gc=g?getComputedStyle(g):null;
            var o={win:[innerWidth,innerHeight],cls:document.body.className,
              pc:R('playerCard'),card:R('mapCard'),grid:R('mapGrid'),mini:R('miniWrap'),
              chat:R('chatCard'),tb:R('tilebar'),rail:R('qmChatRail'),
              h2:R0(document.querySelector('#mapCard>h2')),date:R0(document.getElementById('qm018Date')),
              gaps:gc?[gc.rowGap,gc.columnGap]:null,pad:gc?[gc.paddingTop,gc.paddingLeft]:null,
              tileLast:tl?[Math.round(tl.right),Math.round(tl.bottom)]:null,
              tiles:g?g.children.length:0,
              tile0:t0?[Math.round(t0.width),Math.round(t0.height)]:null,
              dock:window.QM_DOCK?JSON.parse(JSON.stringify(QM_DOCK.get())):null,
              vR:window.QM_VIEW_R,vC:window.QM_VIEW_C,bt:window.__bt||null,
              miniX:CS('miniWrap'),cardX:CS('mapCard'),tbKids:kids('tilebar'),tbNest:kids('tbName'),
              tbTree:tree('qm018TileWrap',3,60),
              topAt:(function(){
                function who(x,y){ var e=document.elementFromPoint(x,y); if(!e)return 'nil';
                  var p=e,out=[]; for(var i=0;i<4&&p;i++){ out.push((p.id?'#'+p.id:'')+(p.className&&typeof p.className==='string'&&p.className?'.'+p.className.split(' ')[0]:'')||p.tagName); p=p.parentNode; }
                  return out.join('<'); }
                return {a:who(1000,100),b:who(1000,240),c:who(1145,300),d:who(1000,450)};
              })(),
              btns:(function(){ var out={}; ['qmEstateBtn','qmPetBtn'].forEach(function(id){
                  var e=document.getElementById(id); if(!e){out[id]='none';return;}
                  var r=e.getBoundingClientRect(), c=getComputedStyle(e), p=e.parentNode;
                  out[id]={x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),
                    disp:c.display,pos:c.position,par:(p&&(p.id||p.className||p.tagName))||'',
                    parDisp:p?getComputedStyle(p).display:'', parW:p?Math.round(p.getBoundingClientRect().width):0};
                }); return out; })()};
            var d=document.createElement('div'); d.id='qmProbe';
            d.setAttribute('data-geo',encodeURIComponent(JSON.stringify(o)));
            document.body.appendChild(d);
            document.title='READY';
          }catch(e){ document.title='ERR:'+e.message; }
        },320);
      },420);
    },520);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'main.html');
fs.writeFileSync(p, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');

const base = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  /* 虚拟时间下截图会早于最后一次布局/绘制（rail 停在旧位置、小地图还没画出来），
     这两个开关让合成器把各阶段跑完再出图 */
  '--run-all-compositor-stages-before-draw', '--disable-new-content-rendering-timeout',
  '--allow-file-access-from-files', '--force-device-scale-factor=1', '--hide-scrollbars',
  '--user-data-dir=' + path.join(dir, 'prof'), '--window-size=' + WIN,
  '--virtual-time-budget=12000'];

if (GEO) {
  const r = cp.spawnSync(EDGE, base.concat(['--dump-dom', 'file:///' + p.replace(/\\/g, '/')]),
    { encoding: 'utf8', timeout: 240000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  const m = /data-geo="([^"]+)"/.exec(r.stdout || '');
  if (!m) { console.log('未取到几何（可能页面报错）'); process.exit(1); }
  console.log(JSON.stringify(JSON.parse(decodeURIComponent(m[1])), null, 1));
} else {
  cp.spawnSync(EDGE, base.concat(['--screenshot=' + OUT, 'file:///' + p.replace(/\\/g, '/')]),
    { encoding: 'utf8', timeout: 240000, windowsHide: true });
  console.log(fs.existsSync(OUT) ? ('已生成 ' + OUT + ' ' + fs.statSync(OUT).size + 'B') : '截图失败');
}