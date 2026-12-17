/* 青岩底图「走一步」耗时拆分：renderMap / QM_GROUND.redrawAll / 一帧合成
 * 用法：node tools\测青岩每步耗时.js [mapCard宽度] [窗口尺寸]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmperf2');
fs.mkdirSync(dir, { recursive: true });
const CARD_W = parseInt(process.argv[2] || '560', 10);
const WIN = process.argv[3] || '900,430';

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

const probe = `
<script>
(function(){
  function emit(h){try{document.title=String(h).slice(0,3000);}catch(e){}}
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
  function run(){
    var R={};
    if(!(window.E&&window.renderMap&&window.QM_GROUND)){emit('NO-DEPS');return;}
    var E=window.E, vp=E.viewportOf(120,200);
    var me=mkMe(vp); window.me=me; window.tile=me.tile;
    try{
      var card=document.getElementById('mapCard');
      var p=card.parentNode;
      while(p&&p!==document.body){p.style.display='block';p.style.visibility='visible';p.style.opacity='1';p=p.parentNode;}
      var lg=document.getElementById('login'); if(lg)lg.style.display='none';
      card.style.setProperty('position','fixed','important');
      card.style.setProperty('left','8px','important');
      card.style.setProperty('top','8px','important');
      card.style.setProperty('width','${CARD_W}px','important');
      card.style.setProperty('z-index','99999','important');
    }catch(e){}
    window.renderMap();
    QM_GROUND.on();
    try{QM_GROUND.load();}catch(e){}
    setTimeout(function(){
      QM_GROUND.redrawAll();
      var g=document.getElementById('mapGrid');
      var r=g.getBoundingClientRect();
      R.grid=[Math.round(r.width),Math.round(r.height)];
      R.cols=getComputedStyle(g).gridTemplateColumns.slice(0,40);
      R.cell=(function(){var t=g.children[0].getBoundingClientRect();return [Math.round(t.width),Math.round(t.height)];})();
      R.dpr=window.devicePixelRatio;
      R.canvas=(function(){var c=document.getElementById('qmGround');return c?[c.width,c.height]:null;})();

      /* 1) 只 renderMap（移动一步） */
      var t0=performance.now();
      for(var i=0;i<30;i++){ me.tile={r:120,c:200+i%3,name:'竹林',players:[],estates:[]}; window.renderMap(); }
      R.renderMap=(performance.now()-t0)/30;

      /* 2) 只重绘底图 */
      t0=performance.now();
      for(i=0;i<10;i++)QM_GROUND.redrawAll();
      R.redrawAll=(performance.now()-t0)/10;

      /* 3) 一步完整：renderMap + redrawAll */
      t0=performance.now();
      for(i=0;i<10;i++){ me.tile={r:120+i%2,c:200+i%3,name:'竹林',players:[],estates:[]}; window.renderMap(); QM_GROUND.redrawAll(); }
      R.stepTotal=(performance.now()-t0)/10;
      emit(JSON.stringify(R));
    },600);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'perf.html');
fs.writeFileSync(p, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');
const r = cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1',
  '--user-data-dir=' + path.join(dir, 'prof'), '--window-size=' + WIN,
  '--virtual-time-budget=25000', '--dump-dom',
  'file:///' + p.replace(/\\/g, '/')], { encoding: 'utf8', timeout: 240000, windowsHide: true });

const m = /<title>([\s\S]*?)<\/title>/.exec(r.stdout || '');
let t = m ? m[1] : '(no title)';
t = t.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
try {
  const o = JSON.parse(t);
  console.log('窗口', WIN, '卡片宽', CARD_W);
  for (const k of Object.keys(o)) console.log('  ' + k + ' : ' + JSON.stringify(o[k]));
} catch (e) { console.log(t); }