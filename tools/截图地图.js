/* 地图实拍：用真实 client.html 的 CSS + JS，塞一个 17×17 视口进世界态，滚到地图卡，截图
 * 用法：node tools\截图地图.js [窗口宽,高] [输出png]
 * 只读仓库；png 默认写 %TEMP%\qmshot.png */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const WIN = process.argv[2] || '1400,630';
const OUT = process.argv[3] || path.join(os.tmpdir(), 'qmshot.png');
const dir = path.join(os.tmpdir(), 'qmshot');
fs.mkdirSync(dir, { recursive: true });

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js'));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

const probe = `
<script>
(function(){
  function mkMe(vp){
    return {accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:3,xiao:0,realm:'三转',
      exp:0,expNeed:100,hp:4359,hpMax:4359,zhenyuan:3686,zhenyuanMax:3686,qiaoCap:10,
      speed:48,power:266,stones:1300,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:64,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'青茅山',players:[],estates:[]}};
  }
  function run(){
    if(!(window.E&&window.renderMap))return;
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
    document.body.classList.add('qm-mobile');
    var vp=window.E.viewportOf(120,200);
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
      try{ if(window.QM_GROUND&&QM_GROUND.fit) QM_GROUND.fit(); }catch(e){}
      setTimeout(function(){
        try{
          var c=document.getElementById('mapCard');
          /* 移动端布局里地图卡可能在滚动容器深处，无头截图抓不到：临时把它钉到左上角，尺寸不变 */
          c.style.setProperty('position','fixed','important');
          c.style.setProperty('left','8px','important');
          c.style.setProperty('top','8px','important');
          c.style.setProperty('z-index','99999','important');
        }catch(e){}
        setTimeout(function(){ document.title='READY'; },300);
      },350);
    },500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'shot.html');
fs.writeFileSync(p, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');
cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1', '--hide-scrollbars',
  '--user-data-dir=' + path.join(dir, 'prof'), '--window-size=' + WIN,
  '--virtual-time-budget=9000', '--screenshot=' + OUT,
  'file:///' + p.replace(/\\/g, '/')], { encoding: 'utf8', timeout: 240000, windowsHide: true });
console.log(fs.existsSync(OUT) ? ('已生成 ' + OUT + ' ' + fs.statSync(OUT).size + 'B') : '截图失败');