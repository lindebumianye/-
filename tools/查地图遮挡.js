/* 地图遮挡体检：地图卡 / 网格 / 右侧固定面板（小地图、聊天）的矩形关系
 * 用法：node tools\查地图遮挡.js [窗口宽,高]
 * 只读仓库；产物只在 %TEMP%。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dir = path.join(os.tmpdir(), 'qmcover');
fs.mkdirSync(dir, { recursive: true });
const CW = parseInt(process.argv[3] || '0', 10);
const WIN = process.argv[2] || '1400,630';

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
      aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:3,xiao:0,realm:'三转',
      exp:0,expNeed:100,hp:4359,hpMax:4359,zhenyuan:3686,zhenyuanMax:3686,qiaoCap:10,
      speed:48,power:266,stones:1300,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:64,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'青茅山',players:[],estates:[]}};
  }
  function R(el){ if(!el) return null; var q=el.getBoundingClientRect();
    return {l:Math.round(q.left),t:Math.round(q.top),r:Math.round(q.right),b:Math.round(q.bottom),w:Math.round(q.width),h:Math.round(q.height)}; }
  function snap(tag){
    var g=document.getElementById('mapGrid'), c=document.getElementById('mapCard');
    var mini=document.getElementById('miniWrap'), chat=document.getElementById('chatCard');
    var cs=g?getComputedStyle(g):null;
    var ts=g?[].slice.call(g.children).filter(function(el){return el.classList.contains('tile')&&getComputedStyle(el).display!=='none';}):[];
    var t0=ts[0]?ts[0].getBoundingClientRect():null;
    return {tag:tag, win:[window.innerWidth,window.innerHeight], scrollY:Math.round(window.scrollY||0),
      card:R(c), grid:R(g), mini:R(mini), chat:R(chat),
      cols:cs?String(cs.gridTemplateColumns).trim().split(/\\s+/).length:0,
      fit:(function(){try{var f=window.QM_GROUND&&window.QM_GROUND.get&&window.QM_GROUND.get().fit;return f?{aw:f.aw,ah:f.ah,visW:f.visW,w:f.w,ml:f.ml,cell:f.cell}:null;}catch(e){return 'err';}})(),
      tiles:ts.length, cell:t0?[Math.round(t0.width),Math.round(t0.height)]:null,
      gridOverRight: (g&&mini)?Math.round(g.getBoundingClientRect().right-Math.min(mini.getBoundingClientRect().left,chat?chat.getBoundingClientRect().left:9999)):null,
      gridOverCardBottom: (g&&c)?Math.round(g.getBoundingClientRect().bottom-c.getBoundingClientRect().bottom):null};
  }
  function run(){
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
      if((${CW})>0)card.style.setProperty('width',(${CW})+'px','important');
    }catch(e){}
    window.renderMap();
    setTimeout(function(){
      var out={};
      try{ var c0=document.getElementById('mapCard'); window.scrollTo(0,(c0.getBoundingClientRect().top+(window.scrollY||0))-8); }catch(e){}
      out.首帧=snap('首帧');
      try{ if(window.QM_GROUND&&QM_GROUND.fit) QM_GROUND.fit(); }catch(e){}
      out.收纳后=snap('收纳后');
      emit(JSON.stringify(out));
    },700);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run); else run();
})();
</script>
`;

const p = path.join(dir, 'cover.html');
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
  for (const k of Object.keys(o)) console.log(k, ':', JSON.stringify(o[k]));
} catch (e) { console.log(t.slice(0, 2000)); }