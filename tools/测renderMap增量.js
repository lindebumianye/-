/* renderMap 增量版验收：一致性（逐格对照原算法）+ 性能（重建 vs 增量）。
 * 做法：把 client.html 整页复制到临时目录（engine.js 一并复制），
 * 在 </body> 前追加探针，探针里内联一份「原实现」的纯计算 + DOM 版本，
 * 与线上实际的增量版逐格比对，并分别计时。
 * 用法：node tools\测renderMap增量.js
 * 只读仓库：不改动任何源文件。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const tmp = os.tmpdir();

const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');

const probe = `
<pre id="qmperf" style="position:fixed;left:0;top:0;z-index:99999;background:#000;color:#9f9;font:12px monospace;padding:6px;margin:0">BOOT</pre>
<script>
(function(){
  var L=[],OUT=document.getElementById('qmperf'),PF=0,FF=0;
  function log(s){L.push(s);OUT.textContent=L.join('\\n');}
  function now(){return performance.now();}
  function fmt(n){return n.toFixed(2)+'ms';}
  function ok(c,msg){if(c)PF++;else{FF++;log('  FAIL '+msg);}}

  var E=window.E, N=(window.QM_VIEW_N||15);

  /* ---------- 原实现的纯计算版（照抄基线 renderMap 的判定链，只是不写 DOM） ---------- */
  function calc(me,tile,vp){
    var PI=(window.cfg&&window.cfg.places)||(E&&E.WORLD&&E.WORLD.PLACES)||{};
    var half=Math.floor(N/2);
    var grid=vp.grid||[],vr=vp.r0||0,vc=vp.c0||0;
    var cr=Math.floor(grid.length/2),cc=Math.floor((grid[0]||[]).length/2);
    var sr=Math.max(0,cr-half),sc=Math.max(0,cc-half);
    var ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
    var out=[];
    for(var ri=0;ri<N;ri++){
      var row=grid[sr+ri]||[];
      for(var ci=0;ci<N;ci++){
        var t=row[sc+ci],r=vr+sr+ri,c=vc+sc+ci,cl='tile ';
        if(!t)cl+='blank';
        else if(t==='寨墙')cl+='wall';
        else if(t==='山岩')cl+='rock';
        else if(t==='草地')cl+='grass';
        else if(t==='竹林')cl+='danger';
        else if(t==='竹林深处')cl+='deep';
        else if(t==='路')cl+='road';
        else if(E&&E.WORLD&&E.WORLD.RIVER_NAMES&&E.WORLD.RIVER_NAMES.indexOf(t)>=0)cl+='river';
        else if(t==='渡口')cl+='bridge';
        else if(t==='浅滩')cl+='wade';
        else if((E&&E.placeInfo?E.placeInfo(t):null)||PI[t]){
          var PINFO=(E&&E.placeInfo?E.placeInfo(t):null)||PI[t];
          cl+=(E&&E.isDeepTile&&E.isDeepTile(t))?'deep'
            :(PINFO.类别==='寨内建筑'?'func'
            :(PINFO.类别==='禁地'?'deep':(PINFO.危险?'danger':'place')));
        }
        else if(/寨门|商铺|悬赏榜|演武广场|学堂|蛊室|酒肆|客栈|家主阁|瀑布|传承/.test(t))cl+='func';
        if(r===tile.r&&c===tile.c)cl+=' me';
        var onEv=!!(ev&&r===ev.r&&c===ev.c);
        if(onEv)cl+=' task-event';
        var isWade=!!(E&&E.WORLD&&t===E.WORLD.WADE);
        var wadeOK=!!(isWade&&E.canWade&&E.canWade(me,r,c));
        var moveOK=!!(t&&E&&E.passableWorldFor&&(E.passableWorldFor(me,r,c,wadeOK)||(isWade&&wadeOK)));
        var layerOK=moveOK?0:(!!(t&&E&&E.passableWorld&&(E.passableWorld(r,c,wadeOK)||wadeOK))?1:-1);
        out.push({cl:cl,text:onEv?'◆':(t||'·'),
          title:'r'+r+'c'+c+' '+(t||'空白')+(onEv?' ｜ 委托事件：'+me.task.name+'（打赢即完成）':''),
          click:moveOK?1:(layerOK===1?2:0)});
      }
    }
    return out;
  }

  /* ---------- 原实现的 DOM 版（用于耗时对照，真建真删） ---------- */
  function renderOriginal(){
    var g=document.getElementById('mapGrid');g.innerHTML='';
    var me=window.me,tile=window.tile;
    var vp=me.viewport;
    var exp=calc(me,tile,vp);
    document.getElementById('mapTitle').textContent=(me.regionFaction||'蛊仙传 · 野外')+' · 地 图（以玩家为中心）';
    var N2=N;
    var half=Math.floor(N2/2);
    var grid=vp.grid||[],vr=vp.r0||0,vc=vp.c0||0;
    var cr=Math.floor(grid.length/2),cc=Math.floor((grid[0]||[]).length/2);
    var sr=Math.max(0,cr-half),sc=Math.max(0,cc-half);
    var ev=(me.task&&me.task.event&&!me.task.event.done)?me.task.event:null;
    for(var ri=0;ri<N2;ri++){
      var row=grid[sr+ri]||[];
      for(var ci=0;ci<N2;ci++){
        var t=row[sc+ci],r=vr+sr+ri,c=vc+sc+ci;
        var x=exp[ri*N2+ci];
        var d=document.createElement('div');
        d.className=x.cl;d.textContent=x.text;d.title=x.title;
        var wadeOK=!!(E&&E.WORLD&&t===E.WORLD.WADE&&E.canWade&&E.canWade(me,r,c));
        if(t&&E&&E.passableWorldFor&&(E.passableWorldFor(me,r,c,wadeOK)||(t===E.WORLD.WADE&&wadeOK)))
          d.onclick=(function(rr,cc){return function(){window.send({type:'move_path',r:rr,c:cc});};})(r,c);
        else if(t&&E&&E.passableWorld&&(E.passableWorld(r,c,wadeOK)||wadeOK))
          d.onclick=function(){window.toast('该层需身份 / 令牌，已被守卫拦下');};
        g.appendChild(d);
      }
    }
  }

  try{
    if(!(E&&window.renderMap)){log('E 或 renderMap 缺失，跳过');return;}
    var me={accountId:'t',nick:'测试',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'甲',aptitudeTag:'',seaRatio:.5,talentRate:1,zhuan:1,xiao:0,realm:'一转',
      exp:0,expNeed:100,hp:100,hpMax:100,zhenyuan:10,zhenyuanMax:10,qiaoCap:10,
      speed:10,power:10,stones:0,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:100,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:null,tile:null};
    window.me=me;

    /* ---------- 一致性：8 个不同视口，包装版 DOM 必须等于原算法结果 ---------- */
    log('== 一致性（增量版 DOM vs 原算法计算）==');
    var pts=[[120,200],[60,60],[200,300],[10,10],[300,50],[150,150],[80,220],[250,270]],i,j;
    for(i=0;i<pts.length;i++){
      var pr=pts[i][0],pc=pts[i][1];
      me.viewport=E.viewportOf(pr,pc);
      me.tile={r:pr,c:pc,name:'测试地',players:[],estates:[]};
      window.tile=me.tile;
      window.__qmRmFastReset&&window.__qmRmFastReset();
      window.renderMap();
      var exp=calc(me,me.tile,me.viewport);
      var kids=document.getElementById('mapGrid').children;
      var bad=0,why='';
      if(kids.length!==N*N){bad++;why='节点数 '+kids.length+'≠'+N*N;}
      for(j=0;j<N*N&&!bad;j++){
        var d=kids[j],x=exp[j];
        if(d.className!==x.cl){bad++;why='#'+j+' class 「'+d.className+'」≠「'+x.cl+'」';}
        else if(d.textContent!==x.text){bad++;why='#'+j+' text 「'+d.textContent+'」≠「'+x.text+'」';}
        else if(d.title!==x.title){bad++;why='#'+j+' title 不一致';}
        else if((d.onclick?1:0)!==(x.click?1:0)){bad++;why='#'+j+' 点击绑定时有时无';}
      }
      ok(!bad,'视口('+pr+','+pc+') '+why);
    }
    log('  一致性 '+(FF?'有失败':'8/8 通过'));

    /* ---------- 性能：重建 vs 增量（同视口 / 走一格 / 大跳） ---------- */
    me.viewport=E.viewportOf(120,200);me.tile={r:120,c:200,name:'测试地',players:[],estates:[]};window.tile=me.tile;
    window.__qmRmFastReset&&window.__qmRmFastReset();
    window.renderMap();

    var t,a,k;
    t=0;for(k=0;k<20;k++){a=now();renderOriginal();t+=now()-a;}var A=t/20;
    t=0;for(k=0;k<20;k++){a=now();window.renderMap();t+=now()-a;}var B=t/20;
    t=0;
    for(k=0;k<20;k++){
      me.viewport=E.viewportOf(120+(k%2),200);me.tile={r:120+(k%2),c:200,name:'测试地',players:[],estates:[]};window.tile=me.tile;
      a=now();window.renderMap();t+=now()-a;
    }
    var C=t/20;
    t=0;
    for(k=0;k<20;k++){
      me.viewport=E.viewportOf(120+k,200+k);me.tile={r:120+k,c:200+k,name:'测试地',players:[],estates:[]};window.tile=me.tile;
      a=now();window.renderMap();t+=now()-a;
    }
    var D=t/20;

    log('');
    log('== 每步耗时（桌面 Edge，安卓 WebView 约 3~5 倍）==');
    log('原实现整表重建          '+fmt(A));
    log('增量·同视口(纯日志推送) '+fmt(B)+'  写入 '+window.__qmRenderMapStat.wrote+' 格');
    log('增量·走一格             '+fmt(C));
    log('增量·大跳视口           '+fmt(D));
    log('提速：走一格 '+(A/C).toFixed(1)+'×，同视口 '+(A/Math.max(B,0.001)).toFixed(0)+'×');
    log('');
    log('== 强制布局成本（含排版的真实代价）==');
    var g2=document.getElementById('mapGrid');
    a=now();renderOriginal();void g2.offsetHeight;var E1=now()-a;
    a=now();window.renderMap();void g2.offsetHeight;var E2=now()-a;
    log('重建+布局 '+fmt(E1)+'   增量+布局 '+fmt(E2)+'   提速 '+(E1/Math.max(E2,.001)).toFixed(1)+'×');
    log('');
    log('结果 PASS '+PF+' / FAIL '+FF);
    log('DONE');
  }catch(e){log('探针异常 '+e.message+'\\n'+(e.stack||''));}
})();
</script>
`;

const dir = path.join(tmp, 'qmperf_page');
fs.mkdirSync(dir, { recursive: true });
const engSrc = path.join(ROOT, 'engine.js');
const engDst = path.join(dir, 'engine.js');
if (!fs.existsSync(engDst) || fs.statSync(engDst).size !== fs.statSync(engSrc).size) {
  fs.copyFileSync(engSrc, engDst);
}
const htmlPath = path.join(dir, 'client.html');
fs.writeFileSync(htmlPath, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');

const prof = path.join(tmp, 'edgeprof_perf');
const outFile = path.join(tmp, 'qmperf_out2.txt');
try { fs.unlinkSync(outFile); } catch (e) {}

const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--allow-file-access-from-files', '--force-device-scale-factor=1',
  '--user-data-dir=' + prof, '--window-size=1400,900',
  '--virtual-time-budget=15000', '--dump-dom', 'file:///' + htmlPath.replace(/\\/g, '/')];
const fd = fs.openSync(outFile, 'w');
cp.spawnSync(EDGE, args, { stdio: ['ignore', fd, 'ignore'], windowsHide: true, timeout: 180000 });
try { fs.closeSync(fd); } catch (e) {}

const dom = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
const m = /<pre id="qmperf"[^>]*>([\s\S]*?)<\/pre>/.exec(dom);
if (m) {
  console.log(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"'));
} else {
  console.log('没拿到结果（dump 长度 ' + dom.length + '）');
  console.log(dom.slice(0, 300));
}