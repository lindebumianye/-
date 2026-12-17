/* 网格收纳体检：整块 #mapGrid 是否完整落在 #mapCard 里（原版 / 青岩两态）
 * 用法：node tools\查网格收纳.js [窗口宽,高] [视口格数N]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmfit');
fs.mkdirSync(dir, { recursive: true });
const WIN = process.argv[2] || '800,360';
const NV = parseInt(process.argv[3] || '13', 10);
const CARD_W = parseInt(process.argv[4] || '0', 10);
const CARD_H = parseInt(process.argv[5] || '0', 10);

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
  function snap(){
    var g=document.getElementById('mapGrid'), card=document.getElementById('mapCard');
    if(!g||!card)return null;
    var gr=g.getBoundingClientRect(), cr=card.getBoundingClientRect(), cs=getComputedStyle(g);
    var ts=[].slice.call(g.children).filter(function(el){return el.classList.contains('tile')&&getComputedStyle(el).display!=='none';});
    var t=ts[0]?ts[0].getBoundingClientRect():{width:0,height:0};
    var cols=String(cs.gridTemplateColumns).trim().split(/\\s+/).filter(function(x){return !!x;}).length;
    return {
      tiles:ts.length, cols:cols, rows:Math.ceil(ts.length/(cols||1)),
      cell:[Math.round(t.width*10)/10, Math.round(t.height*10)/10],
      ratio:+(t.width/(t.height||1)).toFixed(3),
      grid:[Math.round(gr.width),Math.round(gr.height)],
      card:[Math.round(cr.width),Math.round(cr.height)],
      overL:Math.round(cr.left-gr.left), overR:Math.round(gr.right-cr.right),
      overB:Math.round(gr.bottom-cr.bottom), overT:Math.round(cr.top-gr.top),
      sty:[g.style.width||'', g.style.height||''],
      csH:cs.height, csMaxH:cs.maxHeight
    };
  }
  function align(){
    try{
      window.scrollTo(0,0);
      var card=document.getElementById('mapCard');
      if(card){var t=card.getBoundingClientRect().top; if(t>4)window.scrollBy(0,t-2);}
    }catch(e){}
  }
  function run(){
    var R={};
    if(!(window.E&&window.renderMap)){emit('NO-DEPS');return;}
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
    window.QM_VIEW_N=${NV};
    document.documentElement.style.setProperty('--qm-view-n',String(${NV}));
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
      if(${CARD_W}>0)card.style.setProperty('width','${CARD_W}px','important');
      if(${CARD_H}>0)card.style.setProperty('height','${CARD_H}px','important');
      if(${CARD_H}>0)card.style.setProperty('overflow','hidden','important');
    }catch(e){}
    window.renderMap();
    setTimeout(function(){
      align();
      try{if(window.QM_GROUND&&QM_GROUND.invalidateLayout)QM_GROUND.invalidateLayout();}catch(e){}
      R['原版']=snap();
      R.diag={
        hasGround:!!window.QM_GROUND, fitType:typeof (window.QM_GROUND&&window.QM_GROUND.fit),
        errs:(window.__qmErr||[]).slice(0,4)
      };
      try{ R.fitCall=window.QM_GROUND&&window.QM_GROUND.fit?String(window.QM_GROUND.fit()):'no-fit'; }catch(e){ R.fitCall='throw:'+e.message; }
      try{ R.fitState=window.QM_GROUND.get().fit; }catch(e){}
      R.afterFit=snap();
      if(!window.QM_GROUND){emit(JSON.stringify(R));return;}
      try{QM_GROUND.on();QM_GROUND.load();}catch(e){R.err='on:'+e.message;}
      setTimeout(function(){
        try{QM_GROUND.invalidateLayout();align();QM_GROUND.fit();QM_GROUND.redrawAll();}catch(e){}
        R['青岩']=snap();
        emit(JSON.stringify(R));
      },500);
    },500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'fit.html');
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
  console.log('窗口', WIN, '视口格数', NV, '卡片', (CARD_W||'自适应') + '×' + (CARD_H||'自适应'));
  for (const k of Object.keys(o)) console.log(k, ':', JSON.stringify(o[k]));
} catch (e) { console.log(t.slice(0, 2000)); }