/* 青岩底图：统计一帧 redrawAll 里 WORLD.surfaceOf 的调用次数（缓存是否真的挡住穿透）
 * 用法：node tools\查青岩surface调用.js [窗口宽,高]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmsurf');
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
  function emit(h){try{document.title=String(h).slice(0,4000);}catch(e){}}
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
    if(!(window.E&&window.renderMap)){emit('NO-DEPS');return;}
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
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
      if(!window.QM_GROUND||!window.E.WORLD||!E.WORLD.surfaceOf){emit('NO-GROUND');return;}
      var orig=E.WORLD.surfaceOf, cnt=0;
      E.WORLD.surfaceOf=function(){cnt++;return orig.apply(this,arguments);};
      try{QM_GROUND.on();QM_GROUND.load();}catch(e){R.err='on:'+e.message;}
      setTimeout(function(){
        cnt=0; try{QM_GROUND.redrawAll();}catch(e){R.err2=e.message;}
        R.first=cnt;
        /* 同一视口再来一帧：区域没变，缓存应全命中 */
        cnt=0; try{QM_GROUND.redrawAll();}catch(e){}
        R.second=cnt;
        /* 走 5 格：每格视口平移 1，缓存区域随之平移（每帧重建一次 25×25） */
        var arr=[];
        for(var i=0;i<5;i++){
          me.tile={r:120+i,c:200,name:'竹林',players:[],estates:[]};
          window.renderMap();
          cnt=0; try{QM_GROUND.redrawAll();}catch(e){}
          arr.push(cnt);
        }
        R.move5=arr;
        /* 一步一次 refreshTile（局部刷新路径） */
        cnt=0; try{QM_GROUND.refreshTile(120,200);}catch(e){}
        R.refresh=cnt;
        var box=QM_GROUND.get&&QM_GROUND.get();
        R.cached=!!(box&&box.surc);
        emit(JSON.stringify(R));
      },400);
    },350);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'surf.html');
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
  console.log('首帧 surfaceOf 调用 :', o.first);
  console.log('同视口第二帧        :', o.second);
  console.log('连续走 5 格（每帧） :', JSON.stringify(o.move5));
  console.log('单次 refreshTile    :', o.refresh);
  console.log('缓存生效             :', o.cached);
} catch (e) {
  console.log(t.slice(0, 2000));
}