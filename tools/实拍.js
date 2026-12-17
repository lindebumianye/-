/* 真机尺寸实拍（CDP 版）
 * 背景：--screenshot + --virtual-time-budget 会在页面空闲的瞬间就抓图，
 *       我们这种「定时器不停重排」的页面会抓到很早的一帧（小地图还没画、rail 还在旧位置）。
 *       这里改用 --remote-debugging-port + CDP：先让页面真跑够 waitMs，再 Page.captureScreenshot。
 *
 * 用法：
 *   node tools\实拍.js "1191,664" E:\安卓工程\hotfix\x.png [waitMs] [chat|battle|mini]
 * 只读仓库，产物写指定路径。 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const WIN = process.argv[2] || '1191,664';
const OUT = process.argv[3] || path.join(os.tmpdir(), 'qmShot.png');
const WAIT = parseInt(process.argv[4] || '4000', 10);
const MODE = (process.argv[5] || '').toLowerCase();

const dir = path.join(os.tmpdir(), 'qmshot');

/* geo 模式：直接读实时几何（比 dump-dom 更可信，跑在页面真稳定之后） */
const GEO = `(function(){
  function R(id){ var e=document.getElementById(id); if(!e)return null; var r=e.getBoundingClientRect();
    return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }
  function CS(id){ var e=document.getElementById(id); if(!e)return null; var c=getComputedStyle(e);
    return {disp:c.display,pos:c.position,z:c.zIndex,bg:c.backgroundColor,op:c.opacity,
            par:(e.parentNode&&(e.parentNode.id||e.parentNode.className||e.parentNode.nodeName))||''}; }
  function BTN(id){ var e=document.getElementById(id); if(!e)return 'none';
    var r=e.getBoundingClientRect(), p=e.parentNode;
    return {xywh:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
            par:(p&&(p.id||p.className||p.tagName))||'', parDisp:p?getComputedStyle(p).display:''}; }
  var g=document.getElementById('mapGrid'), gc=g?getComputedStyle(g):null;
  var kids=g?g.children:null, last=kids&&kids.length?kids[kids.length-1].getBoundingClientRect():null;
  return JSON.stringify({win:[innerWidth,innerHeight],cls:document.body.className,
    pc:R('playerCard'),card:R('mapCard'),grid:R('mapGrid'),mini:R('miniWrap'),chat:R('chatCard'),
    tb:R('tilebar'),rail:R('qmChatRail'),
    miniCS:CS('miniWrap'),railCS:CS('qmChatRail'),
    date:R('qm018Date'),tbName:R('tbName'),estBTN:BTN('qmEstateBtn'),petBTN:BTN('qmPetBtn'),
    h2:(function(){ var e=document.querySelector('#mapCard>h2'); if(!e)return 'none';
      var r=e.getBoundingClientRect(), c=getComputedStyle(e);
      return {xywh:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
              pos:c.position,h:c.height,m:c.margin,disp:c.display,
              st:(e.getAttribute('style')||'').slice(0,200),
              par:(e.parentNode&&e.parentNode.id)||''}; })(),
    gaps:gc?[gc.rowGap,gc.columnGap]:null,tiles:kids?kids.length:0,
    last:[last?Math.round(last.right):0,last?Math.round(last.bottom):0],
    dock:(function(){try{
      var d=window.QM_DOCK; if(!d)return 'noQM_DOCK';
      var s=(d.get&&d.get())||null;
      return {hasG:!!d.g, g:s?s.g:null, hasApply:typeof d.apply};
    }catch(e){ return 'err:'+e.message; }})(),
    btnBox:(function(){ var p=document.querySelector('#playerCard>div:last-child'); if(!p)return null;
      var c=getComputedStyle(p), r=p.getBoundingClientRect();
      return {xywh:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
              disp:c.display,gtc:c.gridTemplateColumns,gap:c.gap}; })(),
    btn:(function(){ var out={}, ids=['btnBag','btnCodex','btnStone','btnLevel','btnFriends2w','u2Stall','qiaoBtn','qiaoCap'];
      ids.forEach(function(id){ var e=document.getElementById(id); if(!e){out[id]='none';return;}
        var r=e.getBoundingClientRect(), c=getComputedStyle(e);
        out[id]=[Math.round(r.width),Math.round(r.height),c.fontSize,c.whiteSpace,c.display,c.letterSpacing]; });
      return out; })(),
    viewR:window.QM_VIEW_R,viewC:window.QM_VIEW_C,
    dot:(function(){var b=document.getElementById('qmChatRail');return b?b.className:'';})(),
    panelBtn2:(function(){
      var p=document.querySelector('#playerCard>div:last-child'); if(!p)return 'none';
      var out=[], el=p.querySelectorAll('button');
      for(var i=0;i<el.length;i++){ var e=el[i], r=e.getBoundingClientRect(), c=getComputedStyle(e);
        out.push({id:e.id||'(no id)',t:(e.textContent||'').trim().slice(0,8),
          disp:c.display,v:c.visibility,w:Math.round(r.width),h:Math.round(r.height),
          par:e.parentNode.className||e.parentNode.id||''}); }
      return out;
    })(),
    panelScroll:(function(){ var p=document.getElementById('playerCard'); if(!p)return null;
      return {ch:p.clientHeight,sh:p.scrollHeight,ow:getComputedStyle(p).overflowY,
              top:p.scrollTop, canScroll:getComputedStyle(p).overflowY!=='visible'&&p.scrollHeight>p.clientHeight}; })(),
    panelParts:(function(){ var p=document.getElementById('playerCard'); if(!p)return null;
      var out=[], i, r;
      for(i=0;i<p.children.length;i++){ r=p.children[i].getBoundingClientRect();
        out.push([p.children[i].id||p.children[i].className.slice(0,14),Math.round(r.height)]); }
      return out; })(),
    ov:(function(){
      /* 图格错位 / 重叠体检：两两判 rect 有没有交叠，并给出网格轨道实际值 */
      var g=document.getElementById('mapGrid'); if(!g)return 'nogrid';
      var ts=g.querySelectorAll('.tile'), rs=[], i, j;
      for(i=0;i<ts.length;i++){ var r=ts[i].getBoundingClientRect();
        if(r.width<1||r.height<1)continue; rs.push([r.left,r.top,r.right,r.bottom,ts[i].className]); }
      var bad=[], n=Math.min(rs.length,220);
      for(i=0;i<n;i++)for(j=i+1;j<n;j++){
        var A=rs[i],B=rs[j];
        var w=Math.min(A[2],B[2])-Math.max(A[0],B[0]);
        var h=Math.min(A[3],B[3])-Math.max(A[1],B[1]);
        if(w>1&&h>1&&bad.length<5)bad.push([i,j,Math.round(w),Math.round(h),A[4].slice(0,24),B[4].slice(0,24)]);
      }
      var gc=getComputedStyle(g);
      return {n:rs.length,disp:gc.display,direction:gc.flexDirection,gap:gc.gap,
              gtc:gc.gridTemplateColumns,gtr:gc.gridTemplateRows,
              pos:gc.position, t0:rs.length?[Math.round(rs[0][0]),Math.round(rs[0][1]),Math.round(rs[0][2]-rs[0][0])]:null,
              tLast:rs.length?[Math.round(rs[rs.length-1][0]),Math.round(rs[rs.length-1][1])]:null,
              overlap:bad};
    })()});
})()`;
fs.mkdirSync(dir, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
try { fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(dir, 'engine.js')); } catch (e) {}
for (const f of ['road_wang16.png', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png', 'deco_atlas.png', 'qm_tiles_pixel.png']) {
  try { fs.copyFileSync(path.join(ROOT, 'server', f), path.join(dir, f)); } catch (e) {}
}

/* 与 截图主界面.js 同一套造态探针 */
const probe = `
<script>
var MODEIDX=function(k){ return ('${MODE}'||'').indexOf(k)>=0; };
(function(){
  function mkMe(vp){
    return {accountId:'t',nick:'古月方源',gender:'男',birth:'古月寨',village:'古月寨',phase:'world',
      aptitude:'乙等',aptitudeTag:'',seaRatio:.761,talentRate:1.06,zhuan:3,xiao:0,realm:'三转·巅峰',
      exp:33139,expNeed:33139,hp:4359,hpMax:4359,zhenyuan:3686,zhenyuanMax:3686,qiaoCap:10,
      speed:48,power:266,stones:1315,merit:{},inventory:{},equipped:[],bag:[],codexSeen:[],
      logs:[],task:null,spar:null,fight:null,dead:false,leftYears:63,canLevel:false,
      moving:false,pathQueue:[],dao:'正道',permits:[],gatePass:{},marks:[],
      kai:{step:0,round:0,results:[],picked:-1,done:false,settled:false,holding:false},
      viewport:vp,tile:{r:120,c:200,name:'青茅山',players:[],estates:[]}};
  }
  function run(){
    if(!(window.E&&window.renderMap)){return setTimeout(run,120);}
    try{localStorage.removeItem('qm_ground_on');}catch(e){}
    var b=document.body;
    b.classList.add('qm-mobile'); b.classList.add('qm-phase-world');
    b.classList.remove('qm-phase-login','qm-phase-kai');
    var lg=document.getElementById('login'); if(lg)lg.style.display='none';
    var w=document.getElementById('world'); if(w)w.style.display='block';
    var vp=window.E.viewportOf(120,200);
    var me=mkMe(vp); window.me=me; window.tile=me.tile;
    try{ window.cfg=window.cfg||{places:{}}; }catch(e){}
    var ck=document.getElementById('clock'); if(ck)ck.textContent='第 218 年 6 月 26 日';
    var mt=document.getElementById('moonTag'); if(mt)mt.textContent='月相 蛾眉月';
    try{ if(typeof window.syncDate==='function')window.syncDate(); }catch(e){}
    window.renderMap();
    try{ if(typeof window.renderTilebar==='function')window.renderTilebar(); }catch(e){}
    setTimeout(function(){
      try{ if(window.QM_DOCK&&QM_DOCK.apply)QM_DOCK.apply(); }catch(e){}
      try{ if(typeof window.fitTilebar==='function')window.fitTilebar(); }catch(e){}
      try{
        var tn=document.getElementById('tbName');
        ['qmEstateBtn','qmPetBtn'].forEach(function(id){
          var e=document.getElementById(id);
          if(tn&&e&&e.parentNode!==tn){ e.style.display=''; tn.appendChild(e); }
        });
      }catch(e){}
      setTimeout(function(){
        if(MODEIDX('chat')){ try{ QM_DOCK.openChat(true);
          /* 客户端 poll 会整体重写 body.className，把 qm-chat-open 抹掉；探针里按住它 */
          setInterval(function(){ try{ document.body.classList.add('qm-chat-open'); }catch(e){} },100);
        }catch(e){} }
        if(MODEIDX('battle')){ try{ document.body.classList.add('qm-battle');
          setInterval(function(){ try{ document.body.classList.add('qm-battle'); }catch(e){} },100);
          QM_DOCK.apply(); }catch(e){} }
        if(MODEIDX('mini')){ try{ document.getElementById('miniWrap').style.setProperty('background','#ff0033','important'); }catch(e){} }
        if(MODEIDX('dot')){
          /* 红点自检三段：
             ① 启动灌历史（arm 之前）不许亮；
             ② 之后来 1 条新消息 → 必须亮；
             ③ 一次补 4 条（重连灌历史）→ 不许亮。 */
          var rail=function(){ var b=document.getElementById('qmChatRail'); return b?b.className:'none'; };
          var add=function(n){ var l=document.getElementById('chatList'); if(!l)return;
            for(var i=0;i<n;i++){ var d=document.createElement('div'); d.textContent='探针消息'+(i+1); l.appendChild(d); } };
          var t1='', t2='', t3='';
          setTimeout(function(){ t1=rail(); add(1); },5200);
          setTimeout(function(){ t2=rail();
            var b=document.getElementById('qmChatRail');
            if(b)b.classList.remove('qm-dot');           /* 清掉上一步的点，单独验批量 */
            add(4); },6300);
          setTimeout(function(){ t3=rail();
            document.title='DOT|arm前='+t1+'|单条='+t2+'|批量4条='+t3; },7500);
        }
        try{ var sk=document.getElementById('qgSkip'); if(sk)sk.click(); }catch(e){}
        try{ QM_DOCK.apply(); }catch(e){}
        document.title='READY';
      },500);
    },500);
  }
  run();
})();
</script>
`;

const page = path.join(dir, 'shot.html');
fs.writeFileSync(page, SRC.replace(/<\/body>/i, probe + '</body>'), 'utf8');
const URL = 'file:///' + page.replace(/\\/g, '/');

function getJSON(port, p) {
  return new Promise((res, rej) => {
    const req = http.get({ host: '127.0.0.1', port, path: p, timeout: 1500 }, (r) => {
      let d = '';
      r.on('data', (c) => d += c);
      r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
    });
    req.on('error', rej);
    req.on('timeout', () => { req.destroy(); rej(new Error('timeout')); });
  });
}

(async function main() {
  const port = 9400 + Math.floor(Math.random() * 400);
  const LOGS = [];
  const proc = cp.spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port,
    '--disable-gpu', '--no-sandbox', '--no-first-run', '--allow-file-access-from-files',
    '--force-device-scale-factor=' + (MODE.indexOf('dpr3') >= 0 ? '3' : '1'), '--hide-scrollbars',
    '--user-data-dir=' + path.join(dir, 'prof'), '--window-size=' + WIN, URL],
    { windowsHide: true, stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const list = await getJSON(port, '/json/list');
      target = (list || []).find((t) => t.type === 'page' && /file:/.test(t.url || '')) || null;
    } catch (e) {}
  }
  if (!target) { try { proc.kill(); } catch (e) {} console.log('未连上浏览器'); process.exit(1); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0; const pend = new Map();
  function cmd(method, params) {
    return new Promise((res, rej) => {
      const mid = ++id; pend.set(mid, res);
      ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
      setTimeout(() => { if (pend.has(mid)) { pend.delete(mid); rej(new Error(method + ' timeout')); } }, 15000);
    });
  }
  ws.addEventListener('message', (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.method === 'Runtime.consoleAPICalled' || m.method === 'Runtime.exceptionThrown') {
      try {
        const a = (m.params && m.params.args || []).map((x) => x.value !== undefined ? String(x.value) : (x.description || x.type));
        LOGS.push((m.method === 'Runtime.exceptionThrown'
          ? 'EXC ' + ((m.params.exceptionDetails && m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || '')
          : 'LOG ' + a.join(' ')).slice(0, 400));
      } catch (e) {}
    }
    if (m.id && pend.has(m.id)) { const r = pend.get(m.id); pend.delete(m.id); r(m.result || m.error || {}); }
  });

  await new Promise((r) => ws.addEventListener('open', r, { once: true }));

  /* 等页面把世界态造好并稳定下来 */
  for (let i = 0; i < 40; i++) {
    const r = await cmd('Runtime.evaluate', { expression: "document.title==='READY'", returnByValue: true });
    if (r && r.result && r.result.value) break;
    await new Promise((res) => setTimeout(res, 200));
  }
  await new Promise((r) => setTimeout(r, WAIT));

  if (MODE.indexOf('thr') >= 0 && MODE.indexOf('thr4') >= 0) {
    await cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
    console.log('CPU 降速 4x');
  }

  if (MODE.indexOf('dbg') >= 0) {
    /* 开好日志，再现场跑一次 apply，把返回值 / 抛错 / 日志一起打出来 */
    await cmd('Runtime.enable', {});
    const expr = `JSON.stringify((function(){var o={};
      /* 造一份「真机那种信息量」的 #panel（6 行 + 2 条进度条），再量是否需要滚动 */
      var pn=document.getElementById('panel');
      if(pn)pn.innerHTML='天赋 <em>甲等</em>　境界 <b>三转·初阶</b><br>力量 <b>820</b>　速度 <b>75</b><br>'+
        '<div class="pf-row"><span>经验 <b>1200/2400</b></span><span class="pf-buff">天赋日增 <b>2.0%</b> · 元石加成 <b>无</b></span></div>'+
        '<div class="bar exp"><i style="width:50%"></i></div>气血 <b>300/300</b><div class="bar hp"><i style="width:100%"></i></div>'+
        '真元 <b>990/990</b> · 空窍 <b>1000</b><br>元石 <b>188</b>　本寨功绩 <b>21</b>　当前寨功绩 <b>21</b><br>'+
        '蛊虫袋 <b>6</b> · 图鉴 <b>12</b> · 剩余寿元 <b>312</b> 年<br>'+
        (function(){var s='',i;for(i=0;i<${MODE.indexOf('tall') >= 0 ? 3 : 0};i++)s+='危险度 <b>安全</b>　疲劳 <b>0</b>　青竹酒 <b>未生效</b><br>';return s;})();
      try{ o.ret=QM_DOCK.apply(); }catch(e){ o.err=e.message; o.stack=String(e.stack||'').split('\\n').slice(0,4).join(' | '); }
      var p2=document.getElementById('playerCard');
      o.scroll={ch:p2?p2.clientHeight:0,sh:p2?p2.scrollHeight:0,
                need:p2?Math.max(0,p2.scrollHeight-p2.clientHeight):0};
      o.g=!!QM_DOCK.g; o.cls=document.body.className;
      o.viewC=window.QM_VIEW_C; o.viewR=window.QM_VIEW_R; o.tiles=(document.querySelectorAll('#mapGrid .tile')||[]).length;
      o.gtc=getComputedStyle(document.getElementById('mapGrid')).gridTemplateColumns.slice(0,120);
      o.mailBtn=(function(){var b=document.getElementById('qmMailBtn2');
        return b?getComputedStyle(b).display:'noneId';})();
      o.panelH=pn?Math.round(pn.getBoundingClientRect().height):0;
      o.head=(function(){ if(!p2)return null; var i,sum=0,h;
        for(i=0;i<p2.children.length;i++){ h=p2.children[i].getBoundingClientRect().height; sum+=parseFloat(getComputedStyle(p2.children[i]).marginTop||0)+h+parseFloat(getComputedStyle(p2.children[i]).marginBottom||0); }
        return Math.round(p2.clientHeight-sum); })();
      return o;})())`;
    const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true });
    console.log(String(r && r.result ? r.result.value : 'noresult'));
    await new Promise((res) => setTimeout(res, 900));
    console.log('LOGS:\n' + (LOGS.length ? LOGS.join('\n') : '(空)'));
    try { ws.close(); } catch (e) {}
    try { proc.kill(); } catch (e) {}
    process.exit(0);
  }

  if (MODE.indexOf('geo') >= 0 || MODE.indexOf('dot') >= 0) {
    if (MODE.indexOf('dot') >= 0) {
      for (let i = 0; i < 40; i++) {
        const t = await cmd('Runtime.evaluate', { expression: 'document.title', returnByValue: true });
        const s = t && t.result ? String(t.result.value) : '';
        if (s.indexOf('DOT|') === 0) { console.log(s); break; }
        await new Promise((r) => setTimeout(r, 250));
      }
      try { ws.close(); } catch (e) {}
      try { proc.kill(); } catch (e) {}
      process.exit(0);
    }
    const r = await cmd('Runtime.evaluate', { expression: GEO, returnByValue: true });
    const v = r && r.result ? r.result.value : null;
    console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
    try { ws.close(); } catch (e) {}
    try { proc.kill(); } catch (e) {}
    process.exit(0);
  }

  if (MODE.indexOf('ev') >= 0) {
    /* 通用现场取值：把 C:\temp\ev.js 的内容作为表达式跑一次，打印返回值 */
    await cmd('Runtime.enable', {});
    const src = fs.readFileSync('C:\\temp\\ev.js', 'utf8');
    const rr = await cmd('Runtime.evaluate', { expression: src, returnByValue: true, awaitPromise: true });
    console.log(String(rr && rr.result ? (typeof rr.result.value === 'string' ? rr.result.value : JSON.stringify(rr.result.value)) : JSON.stringify(rr)));
    await new Promise((r) => setTimeout(r, 600));
    console.log('LOGS:\n' + (LOGS.length ? LOGS.join('\n') : '(空)'));
    if (MODE.indexOf('evonly') >= 0) {
      try { ws.close(); } catch (e) {}
      try { proc.kill(); } catch (e) {}
      process.exit(0);
    }
  }

  if (MODE.indexOf('skin') >= 0) {
    /* 皮肤实拍：dark / pixel_a 走 QM_TILE_ART.apply，qingyan 走 QM_GROUND.on */
    const which = MODE.indexOf('skinqing') >= 0 ? 'qingyan'
      : (MODE.indexOf('skinpixel') >= 0 ? 'pixel_a' : 'dark');
    const e = which === 'qingyan'
      ? `(function(){try{if(window.QM_TILE_ART)QM_TILE_ART.off();}catch(e){}
          try{QM_GROUND.on();return 'qingyan-on';}catch(e){return 'err:'+e.message}})()`
      : `(function(){try{if(window.QM_GROUND)QM_GROUND.off();}catch(e){}
          try{QM_TILE_ART.apply('${which}');if(window.QM_TILE_ART.sweep)QM_TILE_ART.sweep();
          return 'on:'+QM_TILE_ART.get();}catch(e){return 'err:'+e.message}})()`;
    await cmd('Runtime.enable', {});
    const rs = await cmd('Runtime.evaluate', { expression: e, returnByValue: true });
    console.log('SKIN ' + which + ' → ' + String(rs && rs.result ? rs.result.value : '?'));
    await new Promise((r) => setTimeout(r, 1200));
  }

  const shot = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (!shot || !shot.data) { console.log('截图失败'); try { proc.kill(); } catch (e) {} process.exit(1); }
  fs.writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
  console.log('已生成 ' + OUT + ' ' + fs.statSync(OUT).size + 'B');
  try { ws.close(); } catch (e) {}
  try { proc.kill(); } catch (e) {}
  process.exit(0);
})();
