/* 移动卡顿性能探针：把 client.html 整页（含全部 <style>/<script>）复制到临时目录，
 * 在 </body> 前追加一段同步测量脚本，用无头 Edge 打开并 --dump-dom 读回数字。
 * 因为测量在同步脚本里跑完，dump-dom 一定能拿到结果。
 * 用法：node tools\测移动性能.js
 * 只读仓库：client.html 只是被读取，不改动。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const tmp = os.tmpdir();

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');

const probe = `
<pre id="qmperf" style="position:fixed;left:0;top:0;z-index:99999;background:#000;color:#8ff;font:12px monospace;padding:6px;margin:0">BOOT</pre>
<script>
(function(){
  var L=[],OUT=document.getElementById('qmperf');
  function log(s){L.push(s);OUT.textContent=L.join('\\n');}
  function now(){return performance.now();}
  function fmt(n){return n.toFixed(2)+'ms';}
  try{
    if(!(window.E&&window.renderMap)){log('renderMap 不是全局，探针跳过');return;}
    var E=window.E, R={}, i, a, t;
    var vp=E.viewportOf(120,200);
    var me={accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:1,xiao:0,realm:'一转',
      exp:0,expNeed:100,hp:100,hpMax:100,zhenyuan:10,zhenyuanMax:10,qiaoCap:10,
      speed:10,power:10,stones:0,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:100,canLevel:false,
      moving:true,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'竹林',players:[],estates:[]}};
    window.me=me; window.tile=me.tile;

    /* 1) 地图网格 */
    try{
      renderMap();
      t=0; for(i=0;i<22;i++){ a=now(); renderMap(); t+=now()-a; }
      R.map=t/22; R.tiles=document.querySelectorAll('#mapGrid .tile').length;
      log('renderMap        平均 '+fmt(R.map)+'   格子 '+R.tiles);
    }catch(e){ log('renderMap 失败 '+e.message); }

    /* 2) 地名条 */
    try{ t=0; for(i=0;i<22;i++){ a=now(); renderTilebar(); t+=now()-a; } R.bar=t/22; log('renderTilebar    平均 '+fmt(R.bar)); }
    catch(e){ log('renderTilebar 失败 '+e.message); }

    /* 3) 小地图 */
    try{ t=0; for(i=0;i<22;i++){ a=now(); drawMini(); t+=now()-a; } R.mini=t/22; log('drawMini         平均 '+fmt(R.mini)); }
    catch(e){ log('drawMini 失败 '+e.message); }

    /* 4) 战斗舞台（非战斗应早退） */
    try{ t=0; for(i=0;i<22;i++){ a=now(); renderBattleStage(); t+=now()-a; } R.stage=t/22; log('renderBattleStage 平均 '+fmt(R.stage)); }
    catch(e){ log('renderBattleStage 失败 '+e.message); }

    /* 5) 玩家面板 innerHTML 全量重写 + 日志区 textContent 全量 */
    try{
      var el=document.getElementById('panel');
      if(el){ t=0; for(i=0;i<22;i++){ a=now(); el.innerHTML='<b>面板重写</b> 力量 40 速度 10 元石 0'; t+=now()-a; } R.panel=t/22; log('panel 重写        平均 '+fmt(R.panel)); }
      var lg=document.getElementById('log');
      me.logs=[];for(i=0;i<60;i++)me.logs.push('> 测试日志第 '+i+' 条，长度若干字符若干字符');
      if(lg){ t=0; for(i=0;i<22;i++){ a=now(); lg.textContent=me.logs.join('\\n'); lg.scrollTop=lg.scrollHeight; t+=now()-a; } R.log=t/22; log('#log 全量重写     平均 '+fmt(R.log)); }
    }catch(e){ log('panel/log 失败 '+e.message); }

    var sum=(R.map||0)+(R.bar||0)+(R.mini||0)+(R.stage||0)+(R.panel||0)+(R.log||0);
    log('');
    log('一步合计 ' + fmt(sum) + ' → 服务端 200ms 一步，主线程占用 ' + (sum/200*100).toFixed(1) + '%');
    log('其中地图占 ' + ((R.map||0)/sum*100).toFixed(0) + '%');
    log('DONE');
  }catch(e){ log('探针异常 '+e.message); }
})();
</script>
`;

/* engine.js 必须与页面同目录，否则 ENGINE 未定义 → E=null → 探针取不到视口 */
const dir = path.join(tmp, 'qmperf_page');
fs.mkdirSync(dir, { recursive: true });
const engSrc = path.join(ROOT, 'engine.js');
const engDst = path.join(dir, 'engine.js');
if (!fs.existsSync(engDst) || fs.statSync(engDst).size !== fs.statSync(engSrc).size) {
  fs.copyFileSync(engSrc, engDst);
}
const html = SRC.replace(/<\/body>/i, probe + '</body>');
const htmlPath = path.join(dir, 'client.html');
fs.writeFileSync(htmlPath, html, 'utf8');

const prof = path.join(tmp, 'edgeprof_perf');
const outFile = path.join(tmp, 'qmperf_out.txt');
try { fs.unlinkSync(outFile); } catch (e) {}

const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1',
  '--user-data-dir=' + prof, '--window-size=1400,900',
  '--virtual-time-budget=8000', '--dump-dom', 'file:///' + htmlPath.replace(/\\/g, '/')];
const fd = fs.openSync(outFile, 'w');
cp.spawnSync(EDGE, args, { stdio: ['ignore', fd, 'ignore'], windowsHide: true, timeout: 120000 });
try { fs.closeSync(fd); } catch (e) {}

const dom = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
const m = /<pre id="qmperf"[^>]*>([\s\S]*?)<\/pre>/.exec(dom);
if (m) {
  console.log(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
} else {
  console.log('没拿到测量结果（dump 长度 ' + dom.length + '）');
  console.log(dom.slice(0, 300));
}