/* 青岩 vs 原版：几何（格子是否正方）+ 每次重绘的 canvas 调用次数
 * 用法：node tools\查青岩几何.js [卡片宽] [窗口宽,高]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmgeo');
fs.mkdirSync(dir, { recursive: true });
const CARD_W = parseInt(process.argv[2] || '0', 10);
const WIN = process.argv[3] || '800,360';

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

const probe = `
<script>
(function(){
  function emit(h){try{document.title=String(h).slice(0,6000);}catch(e){}}
  var CNT={};
  function hook(){
    var P=CanvasRenderingContext2D.prototype;
    ['drawImage','fillRect','fill','stroke','createPattern','save','restore','translate','arc','beginPath','clip'].forEach(function(k){
      var f=P[k]; if(!f||f.__qmHook)return;
      var w=function(){CNT[k]=(CNT[k]||0)+1;return f.apply(this,arguments);};
      w.__qmHook=1; P[k]=w;
    });
  }
  function mkMe(vp){
    return {accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:1,xiao:0,realm:'一转',
      exp:0,expNeed:100,hp:100,hpMax:100,zhenyuan:10,zhenyuanMax:10,qiaoCap:10,
      speed:10,power:10,stones:0,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:100,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'竹林',players:[],estates:[]}};
  }
  function geo(tag,R){
    var g=document.getElementById('mapGrid');
    var r=g.getBoundingClientRect();
    var cs=getComputedStyle(g);
    var tiles=[].slice.call(g.children).filter(function(el){return el.classList.contains('tile')&&getComputedStyle(el).display!=='none';});
    var t=tiles[0]?tiles[0].getBoundingClientRect():{width:0,height:0};
    R[tag]={
      grid:[Math.round(r.width),Math.round(r.height)],
      cols:String(cs.gridTemplateColumns).split(' ').length,
      rows:String(cs.gridTemplateRows).split(' ').length,
      cell:[Math.round(t.width*10)/10,Math.round(t.height*10)/10],
      ratio:+(t.width/(t.height||1)).toFixed(3),
      tiles:tiles.length, all:g.children.length,
      viewN:getComputedStyle(document.documentElement).getPropertyValue('--qm-view-n').trim()
    };
  }
  function run(){
    var R={};
    if(!(window.E&&window.renderMap)){emit('NO-DEPS');return;}
    document.body.classList.add('qm-mobile');
    var E=window.E, vp=E.viewportOf(120,200);
    var me=mkMe(vp); window.me=me; window.tile=me.tile;
    try{
      var card=document.getElementById('mapCard');
      var p=card.parentNode;
      while(p&&p!==document.body){p.style.display='block';p.style.visibility='visible';p.style.opacity='1';p=p.parentNode;}
      var lg=document.getElementById('login'); if(lg)lg.style.display='none';
      card.style.setProperty('display','block','important');
      card.style.setProperty('visibility','visible','important');
      if(${CARD_W}>0){card.style.setProperty('width','${CARD_W}px','important');}
    }catch(e){}
    window.renderMap();
    setTimeout(function(){
      hook();
      geo('原版',R);
      if(!window.QM_GROUND){emit(JSON.stringify(R));return;}
      try{QM_GROUND.on();QM_GROUND.load();}catch(e){R.err='on:'+e.message;}
      setTimeout(function(){
        CNT={}; try{QM_GROUND.redrawAll();}catch(e){R.err2=e.message;}
        R.opsOnce=JSON.parse(JSON.stringify(CNT));
        var c=document.getElementById('qmGround');
        R.canvas=c?[c.width,c.height,c.style.width||'',c.style.height||'']:null;
        CNT={};
        for(var i=0;i<5;i++){me.tile={r:120+i,c:200,name:'竹林',players:[],estates:[]};window.renderMap();try{QM_GROUND.redrawAll();}catch(e){}}
        R.opsMove5=JSON.parse(JSON.stringify(CNT));
        geo('青岩',R);
        emit(JSON.stringify(R));
      },350);
    },350);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'geo.html');
fs.writeFileSync(p, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');
const r = cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1',
  '--user-data-dir=' + path.join(dir, 'prof'), '--window-size=' + WIN,
  '--virtual-time-budget=20000', '--dump-dom',
  'file:///' + p.replace(/\\/g, '/')], { encoding: 'utf8', timeout: 240000, windowsHide: true });

const m = /<title>([\s\S]*?)<\/title>/.exec(r.stdout || '');
let t = m ? m[1] : '(no title)';
t = t.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
try {
  const o = JSON.parse(t);
  console.log('窗口', WIN, '卡片宽', CARD_W || '自适应');
  for (const k of Object.keys(o)) console.log(k, ':', JSON.stringify(o[k]));
} catch (e) { console.log(t.slice(0, 2000)); }