/* 青岩底图「玩家所在格看不见」取证：整页复制到 %TEMP%（连同 engine.js 与 6 张图集），
 * 注入最小 me 并开青岩底图，分别截「底图关」与「底图开」两张图做对照。
 * 用法：node tools\截图青岩玩家格.js
 * 产物：%TEMP%\qmshot\on.png / off.png（临时，验完即可删）
 * 只读仓库。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const tmp = os.tmpdir();
const dir = path.join(tmp, 'qmshot');
fs.mkdirSync(dir, { recursive: true });

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
for (const f of ['engine.js']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png']) {
  fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f));
}

function makePage(groundOn) {
  const probe = `
<script>
(function(){
  function boot(){
    try{
      if(!(window.E&&window.renderMap)){document.title='NO-E';return;}
      var E=window.E;
      var me={accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
        aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:1,xiao:0,realm:'一转',
        exp:0,expNeed:100,hp:100,hpMax:100,zhenyuan:10,zhenyuanMax:10,qiaoCap:10,
        speed:10,power:10,stones:0,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
        logs:[],task:null,spar:null,fight:null,dead:false,leftYears:100,canLevel:false,
        moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
        kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
        viewport:E.viewportOf(120,200),tile:{r:120,c:200,name:'竹林',players:[],estates:[]}};
      window.me=me; window.tile=me.tile;
      window.renderMap();
      ${groundOn ? "if(window.QM_GROUND){QM_GROUND.on();QM_GROUND.load().then(function(){QM_GROUND.redrawAll();},function(){});QM_GROUND.redrawAll();}" : ''}
      var m=document.querySelector('#mapGrid .tile.me');
      document.title = 'ME=' + (m? (m.className+
        '|outline='+getComputedStyle(m).outline+
        '|bgImg='+getComputedStyle(m).backgroundImage.slice(0,60)+
        '|bg='+getComputedStyle(m).backgroundColor+
        '|box='+getComputedStyle(m).boxShadow.slice(0,50)+
        '|z='+getComputedStyle(m).zIndex+
        '|fs='+getComputedStyle(m).fontWeight) : 'NONE');
      /* 把地图卡单独拎出来铺满整页：登录态下 #app 整体是 hidden 的，
         靠改 display 不可靠，直接把 mapCard 搬到 body 下（它是 #qmGround 的定位父级，搬完仍对齐） */
      try{
        window.QM_VIEW_N=9;
        document.documentElement.style.setProperty('--qm-view-n','9');
        var card=document.getElementById('mapCard');
        if(card){
          document.body.innerHTML='';
          document.body.style.cssText='margin:0;background:#0b0f12;padding:12px';
          document.body.appendChild(card);
          card.style.cssText='position:relative;width:520px;margin:0;transform:none';
          window.renderMap();
          ${groundOn ? "if(window.QM_GROUND){QM_GROUND.redrawAll&&QM_GROUND.redrawAll();}" : ''}
        }
      }catch(e){document.title=(document.title||'')+' | MOVE-ERR '+e.message;}
    }catch(e){document.title='ERR '+e.message;}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
</script>
`;
  return SRC.replace(/<\/body>/i, probe + '</body>');
}

function shoot(name, on, extraArgs) {
  const p = path.join(dir, name + '.html');
  fs.writeFileSync(p, makePage(on), 'utf8');
  const out = path.join(dir, name + '.png');
  try { fs.unlinkSync(out); } catch (e) {}
  const prof = path.join(dir, 'prof_' + name);
  const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
    '--allow-file-access-from-files', '--force-device-scale-factor=1',
    '--user-data-dir=' + prof, '--window-size=1100,900',
    '--virtual-time-budget=4000', '--screenshot=' + out,
    'file:///' + p.replace(/\\/g, '/')].concat(extraArgs || []);
  cp.spawnSync(EDGE, args, { stdio: 'ignore', windowsHide: true, timeout: 120000 });
  return out;
}

const off = shoot('off', false);
const on = shoot('on', true);
console.log('off.png', fs.existsSync(off) ? fs.statSync(off).size + ' bytes' : '未生成');
console.log('on.png ', fs.existsSync(on) ? fs.statSync(on).size + ' bytes' : '未生成');

// 顺手把两条 .tile.me 的 computed style 打出来（dump-dom 取 title）
function probeStyle(tag, groundOn) {
  const p = path.join(dir, tag + '.html');
  fs.writeFileSync(p, makePage(groundOn), 'utf8');
  const prof = path.join(dir, 'profb_' + tag);
  const r = cp.spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
    '--allow-file-access-from-files', '--user-data-dir=' + prof, '--window-size=1100,900',
    '--virtual-time-budget=4000', '--dump-dom', 'file:///' + p.replace(/\\/g, '/')],
    { encoding: 'utf8', timeout: 120000, windowsHide: true });
  const m = /<title>([\s\S]*?)<\/title>/.exec(r.stdout || '');
  console.log(tag + ' => ' + (m ? m[1] : '取不到 title'));
}
probeStyle('styled-off', false);
probeStyle('styled-on', true);