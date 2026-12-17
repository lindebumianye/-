/* 青岩格子变长方形的成因定位：gridSquare 是否执行、算了多少、style 有没有写进去 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmgeo2');
fs.mkdirSync(dir, { recursive: true });
const WIN = process.argv[2] || '800,360';

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

const probe = `
<script>
(function(){
  function emit(h){try{document.title=String(h).slice(0,6000);}catch(e){}}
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
  function snap(R,tag){
    var g=document.getElementById('mapGrid'), card=document.getElementById('mapCard');
    var r=g.getBoundingClientRect();
    var tiles=[].slice.call(g.children).filter(function(el){return el.classList.contains('tile')&&getComputedStyle(el).display!=='none';});
    var t=tiles[0]?tiles[0].getBoundingClientRect():{width:0,height:0};
    R[tag]={
      attr:document.documentElement.getAttribute('data-qm-ground'),
      grid:[Math.round(r.width),Math.round(r.height)],
      styleW:g.style.width, styleH:g.style.height,
      card:[card.clientWidth,card.clientHeight],
      innerH:window.innerHeight,
      cell:[Math.round(t.width*10)/10,Math.round(t.height*10)/10],
      ratio:+(t.width/(t.height||1)).toFixed(2),
      gridCS:{h:getComputedStyle(g).height, ar:getComputedStyle(g).aspectRatio, disp:getComputedStyle(g).display,
              rows:getComputedStyle(g).gridTemplateRows.slice(0,40)},
      cardCS:{h:getComputedStyle(card).height, ar:getComputedStyle(card).aspectRatio},
      hasFn:typeof window.__qmSqDbg,
      sq:window.__qmSqDbg||null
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
    }catch(e){}
    window.renderMap();
    setTimeout(function(){
      snap(R,'beforeOn');
      try{QM_GROUND.on();QM_GROUND.load();}catch(e){R.err='on:'+e.message;}
      setTimeout(function(){
        snap(R,'afterOn');
        try{ QM_GROUND.redrawAll(); }catch(e){R.err2=e.message;}
        snap(R,'afterRedraw');
        /* 手动跑一次 gridSquare 的等效逻辑，看算出来该是多少 */
        var g=document.getElementById('mapGrid'), card=document.getElementById('mapCard');
        var cw=card.clientWidth-16, ch=Math.max(140,Math.round((window.innerHeight||0)*0.55));
        R.manual={cw:cw,ch:ch,side:Math.round(Math.min(cw,ch,760))};
        emit(JSON.stringify(R));
      },500);
    },400);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'geo2.html');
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
  console.log('窗口', WIN);
  for (const k of Object.keys(o)) console.log(k, ':', JSON.stringify(o[k], null, 1));
} catch (e) { console.log(t.slice(0, 2500)); }