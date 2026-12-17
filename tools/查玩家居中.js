/* 玩家居中体检：玩家格是否落在视口正中（横向/纵向偏移多少像素）
 * 用法：node tools\查玩家居中.js [窗口宽,高] [卡片宽] [卡片高]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmcenter');
fs.mkdirSync(dir, { recursive: true });
const WIN = process.argv[2] || '915,412';
const CARD_W = parseInt(process.argv[3] || '691', 10);
const CARD_H = parseInt(process.argv[4] || '300', 10);
const DR = process.argv[5] || '0';
const DC = process.argv[6] || '0';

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
      viewport:vp,tile:{r:120+(${DR}),c:200+(${DC}),name:'竹林',players:[],estates:[]}};
  }
  function snap(){
    var g=document.getElementById('mapGrid'), card=document.getElementById('mapCard');
    if(!g||!card)return null;
    var gr=g.getBoundingClientRect(), cr=card.getBoundingClientRect(), cs=getComputedStyle(g);
    var ts=[].slice.call(g.children).filter(function(el){return el.classList.contains('tile')&&getComputedStyle(el).display!=='none';});
    var meEl=null,idx=-1;
    for(var i=0;i<ts.length;i++){if(ts[i].classList.contains('me')){meEl=ts[i];idx=i;break;}}
    var cols=String(cs.gridTemplateColumns).trim().split(/\\s+/).filter(function(x){return !!x;}).length;
    var rows=Math.ceil(ts.length/(cols||1));
    var t=ts[0]?ts[0].getBoundingClientRect():{width:0,height:0};
    var mr=meEl?meEl.getBoundingClientRect():null;
    function c(r){return r?[Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]:null;}
    var gc=c(gr), cc=c(cr), mc=c(mr);
    return {
      tiles:ts.length, cols:cols, rows:rows,
      cell:[Math.round(t.width),Math.round(t.height)],
      meIndex:idx, meRow:idx>=0?Math.floor(idx/cols):-1, meCol:idx>=0?idx%cols:-1,
      meCentre:mc, gridCentre:gc, cardCentre:cc,
      dxGrid: mc&&gc ? mc[0]-gc[0] : null, dyGrid: mc&&gc ? mc[1]-gc[1] : null,
      dxCard: mc&&cc ? mc[0]-cc[0] : null, dyCard: mc&&cc ? mc[1]-cc[1] : null,
      idealCell: [Math.floor(mr&&mr.width?0:0)],
      overL:Math.round(cr.left-gr.left), overR:Math.round(gr.right-cr.right),
      overT:Math.round(cr.top-gr.top), overB:Math.round(gr.bottom-cr.bottom)
    };
  }
  function run(){
    var R={};
    if(!(window.E&&window.renderMap)){emit('NO-DEPS');return;}
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
    document.body.classList.add('qm-mobile');
    var E=window.E, vp=E.viewportOf(120,200);
    R.vpGrid=[vp.grid.length, (vp.grid[0]||[]).length, vp.r0, vp.c0];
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
      try{if(window.QM_GROUND&&QM_GROUND.invalidateLayout)QM_GROUND.invalidateLayout();}catch(e){}
      R.原版=snap();
      R.R0=[window.QM_VIEW_C,window.QM_VIEW_R,window.QM_VIEW_N];
      try{ R.fitCall=window.QM_GROUND&&QM_GROUND.fit?String(QM_GROUND.fit()):'no-fit'; }catch(e){ R.fitCall='throw:'+e.message; }
      try{ R.fit=window.QM_GROUND&&QM_GROUND.get?QM_GROUND.get().fit:null; }catch(e){ R.fit='throw:'+e.message; }
      R.风后=snap();
      /* 压测：把网格高度临时撑大 120px（模拟卡片更高 / 行轨道被 stretch 拉伸），看玩家是否还在正中 */
      try{
        var g=document.getElementById('mapGrid');
        var hh=g.getBoundingClientRect().height;
        g.style.setProperty('height',(hh+120)+'px','important');
        R.撑高=snap();
        g.style.setProperty('height',hh+'px','important');
      }catch(e){ R.撑高='throw:'+e.message; }
      emit(JSON.stringify(R));
    },600);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'center.html');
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
  console.log('窗口', WIN, '卡片', CARD_W + '×' + CARD_H, '玩家偏移', 'r+' + DR + ' c' + DC);
  for (const k of Object.keys(o)) console.log(k, ':', JSON.stringify(o[k]));
} catch (e) { console.log(t.slice(0, 2000)); }