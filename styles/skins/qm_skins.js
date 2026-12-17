
(function(){
  'use strict';
  var R=document.documentElement;
  var SKINS={
    dark:    document.getElementById('qmSkinDark').textContent,
    pixel_a: document.getElementById('qmSkinPixelA').textContent
  };
  var st=document.createElement('style'); st.id='qmTileArtActive';
  document.head.appendChild(st);
  /* 第 15 批：点位整体贴图 · place 态通用规则（不套 mountain/water 的伪元素动效；
     不另建 style 节点——契约要求全注册表只有 1 个 active style，随 SKINS[id] 同块注入） */
  var PLACE_CSS=[
    'html[data-qm-tile-art-style="dark"] #mapGrid .tile[data-qm-art="place"]{background-color:#0d1411!important;border-color:#1f2b26!important;}',
    'html[data-qm-tile-art-style="pixel_a"] #mapGrid .tile[data-qm-art="place"]{border-color:#222a24!important;box-shadow:inset 0 0 4px rgba(0,0,0,.85)!important;}'
  ].join('\n');
  var MOUNTAIN=new Set(["山岩", "凤凰山", "剑断山谷", "玄冥山", "西部群山", "黄果山", "百炼山", "百兽山", "花果山", "蜈蚣峡谷", "弑魂大凹地", "顽石滩", "悲风山脉", "栖凰顶", "云竹山脉", "紫竹山", "火炭山", "悬磁山·雷磁山", "腐臭烂泥山", "人烟山脉", "白骨山", "雷流山", "东南群山", "黄果山·深处", "玄冥山·深处", "悲风山脉·深处", "剑断山谷·深处", "百炼山·深处", "栖凰顶·深处", "人烟山脉·深处", "云竹山脉·深处", "凤凰山·深处", "西部群山·深处", "百兽山·深处", "白骨山·深处", "雷流山·深处", "花果山·深处", "紫竹山·深处", "火炭山·深处", "东南群山·深处", "悬磁山·雷磁山·深处", "腐臭烂泥山·深处", "蜈蚣峡谷·深处", "弑魂大凹地·深处", "顽石滩·深处", "赤炎坡", "毒虫崖", "龟背山", "狮子岭", "轰雷山·禁地", "猴群石林", "铁鳞坡", "狗熊岭", "黄金山", "赤炎坡·深处", "毒虫崖·深处", "龟背山·深处", "狮子岭·深处", "轰雷山·禁地·深处", "猴群石林·深处", "铁鳞坡·深处", "狗熊岭·深处", "黄金山·深处", "紫幽山", "纯白雪山", "铁牙山", "三叉山", "飞猴山", "义天山", "紫幽山·深处", "纯白雪山·深处", "铁牙山·深处", "三叉山·深处", "飞猴山·深处", "义天山·深处"]), WATER=new Set(["赤龙江", "黄龙江", "碧龙江", "黄龙江入海口", "江心大漩涡·尸皇芋顶天", "江心大漩涡·尸皇芋顶天·深处", "黄龙江入海口·深处", "大瀑布", "山溪瀑布", "地下溶洞·灵泉", "深潭·苦贝", "寒潭", "溪流分支", "大瀑布·深处", "山溪瀑布·深处", "地下溶洞·灵泉·深处", "深潭·苦贝·深处", "寒潭·深处", "溪流分支·深处", "浅滩", "毒水瀑布", "毒水瀑布·深处", "碧口", "深水", "碧湾", "江湾", "深潭", "黄口", "黄湾", "深淤", "江口", "黄龙江支流"]);
  /* 第 3 批「细分」：路 / 白骨原各自独立贴图，不再混进草地底或过渡格。 */
  var ROAD_NAME=new Set(['路']);
  var BONE_NAME=new Set(['白骨原','白骨原·深处']);
  /* 第 4 批：平原剩余 8 名。草甸 4 名 / 花海 4 名各共用一套模板。 */
  var MEADOW_NAME=new Set(['豺狼领地','山鹿草甸','豺狼领地·深处','山鹿草甸·深处']);
  var ORCHID_NAME=new Set(['月兰花海','月兰花田','月兰花海·深处','月兰花田·深处']);
  /* 第 5 批：树林剩余 8 名，4 组各 2 名（普通 + 深处）。 */
  var BLACKTHORN_NAME=new Set(['黑棘林','黑棘林·深处']);
  var WILDPINE_NAME  =new Set(['野松林','野松林·深处']);
  var MOONBAMBOO_NAME=new Set(['月下竹林','月下竹林·深处']);
  var THORN_NAME     =new Set(['刺棘林','刺棘林·深处']);
  var DEEP_NAME=new Set(['豺狼领地·深处','山鹿草甸·深处','月兰花海·深处',
                         '月兰花田·深处','白骨原·深处','黑棘林·深处',
                         '野松林·深处','月下竹林·深处','刺棘林·深处']);
  /* 第 6 批：小寨 20 名。青茅山归山组（复用 22..24 深棕连绵山形），
     寨墙沿用既有 wood_tile 15..17，其余 18 名分 6 组。 */
  var QINGMAO_NAME=new Set(['青茅山']);
  var BUILDING_NAME=new Set(['蛊室','酒肆','学堂','客栈','商铺','家主阁',
      '花酒行商','熊家聚材坊','熊家酒场','醉肆','东坡养鱼鳞盘','东坡蜂箱','白家聚材坊']);
  var GATE_NAME=new Set(['寨门']);
  var ARENA_NAME=new Set(['演武广场']);
  var BOARD_NAME=new Set(['悬赏榜']);
  var FALL_NAME=new Set(['后山瀑布']);
  var CAVE_NAME=new Set(['花酒传承']);
  /* 第 10 批：桥 / 渡口 改名适配。
     「桥」= 原「渡口」的过江木桥（横/竖两槽 185/186，桥底是水）；
     「渡口」= 新机制（成对乘船过江）的木栈码头 187，不再画贯通木桥。 */
  var BRIDGE_NAME=new Set(['桥']);
  var DOCK_NAME=new Set(['渡口']);
  function bridgeDir(p){
    var W=window.E&&window.E.WORLD; if(!W||!W.grid)return 'v';
    var g=W.grid, RN=W.RIVER_NAMES||[];      /* RIVER_NAMES 在引擎里是数组，不是 Set */
    function nb(r,c){var row=g[r];return row?row[c]:'';}
    function isB(r,c){return nb(r,c)==='桥';}
    function isW(r,c){var t=nb(r,c);return t==='桥'||RN.indexOf(t)>=0;}
    if(isB(p.r,p.c-1)||isB(p.r,p.c+1))return 'h';   /* 左右接桥 → 桥走东西(横) */
    if(isB(p.r-1,p.c)||isB(p.r+1,p.c))return 'v';   /* 上下接桥 → 桥走南北(竖) */
    /* 单格桥：看水在哪边——左右是水=江横穿→桥南北向(竖)；上下是水=江纵穿→桥东西向(横) */
    var lr=isW(p.r,p.c-1)&&isW(p.r,p.c+1), ud=isW(p.r-1,p.c)&&isW(p.r+1,p.c);
    if(lr&&!ud)return 'v';
    if(ud&&!lr)return 'h';
    return (!isW(p.r-1,p.c)||!isW(p.r+1,p.c))?'v':'h';
  }
  /* 第 6 批把 EDGE_ROAD 里 11 个功能格全部分出独立贴图，石板过渡格
     不再有人用；正则置空保留变量，避免改动兜底分支结构。 */
  var EDGE_ROAD=/^$/;
/* ── 第 9 批：大城贴图查表 ─────────────────────────────────────────── */
var CITY_BASE={"石路":0,"城墙":1,"黑石城墙":1,"城门":2,"巷道":3,"石阶":3,"城外郊野":3,"城外山道":3,"民居":4,"破败民居":4,"石屋铁楼":4,"破败石屋":4,"高墙深院":4,"绿树假山":5,"铁松林":5,"山岩绿化":5,"山体":6,"山体边界":6,"树荫地摊":7,"街边小摊":7,"商队棚户":7,"黑区":8,"销赃黑市":8,"阵法光幕":9,"巡逻队":9};
var CITY_BLD={"一城·令牌查验处":[0,1,3],"一城·城主府·家主阁":[0,3,4],"一城·家主园林":[0,1,4],"一城·藏蛊楼":[0,3,4],"一城·议事堂":[0,2,3],"一城·阵法光幕":[0,1,3],"一城·顶级商铺·仙材":[0,2,3],"一城·顶级商铺·高转蛊":[0,2,3],"三城·三转蛊虫商铺":[2,3,4],"三城·假山名木":[2,1,4],"三城·园林客舍·楠秋苑":[2,2,4],"三城·寄养区":[2,3,2],"三城·拍卖场":[2,3,4],"三城·竞买登记处":[2,1,3],"三城·竹林":[2,1,5],"三城·荷塘":[2,2,2],"三城·蛊材商铺":[2,2,3],"二城·代练司":[1,2,3],"二城·元石钱庄":[1,2,3],"二城·绸庄":[1,1,4],"二城·蛊材商铺":[1,1,3],"二城·贵客园林":[1,1,3],"二城·雅楼":[1,2,3],"二城·风雨楼·情报":[1,3,4],"二城·高转蛊虫商铺":[1,3,3],"五城·一转蛊虫商铺":[4,1,3],"五城·兵器铺":[4,1,3],"五城·客栈":[4,1,3],"五城·演武场·擂台":[4,4,5],"五城·演武报名接待处":[4,2,3],"五城·美食区·早点铺":[4,2,3],"五城·胜场榜":[4,1,3],"五城·蛊材商铺":[4,2,3],"五城·解石台":[4,1,3],"五城·赌石商铺":[4,2,3],"五城·赌石坊":[4,3,4],"四城·二转蛊虫商铺":[3,3,4],"四城·寄养区":[3,1,3],"四城·杂货商铺":[3,1,3],"四城·演武场·小场":[3,3,4],"四城·演武报名处":[3,1,3],"四城·美食区":[3,2,4],"四城·蛊材商铺":[3,2,3],"四城·酒肆":[3,1,4],"四城·风月区":[3,1,4],"外城·低转蛊虫商铺":[5,2,4],"外城·凡人商铺":[5,2,4],"外城·商队棚户":[5,2,3],"外城·商队货栈":[5,3,5],"外城·城门税卡":[5,1,3],"外城·客栈":[5,2,4],"外城·巡城卫":[5,2,3],"外城·杂货商铺":[5,2,4],"外城·树荫地摊":[5,1,4],"外城·破败民居":[5,2,4],"外城·蛊材商铺":[5,2,4],"外城·贫民窟黑区":[5,2,4],"外城·车马行":[5,2,4],"外城·通缉悬赏榜":[5,2,3],"外城·酒肆":[5,2,4],"外城·销赃黑市":[5,1,5],"内务堂·审案":[7,2,2],"客栈":[7,2,2],"家主阁":[6,2,3],"巡守营":[6,2,2],"杂货商铺":[7,1,3],"治疗蛊师庐":[7,1,2],"演武场·擂台":[7,3,3],"看守司·押囚口":[6,2,2],"缉魔榜·悬赏":[7,1,3],"蛊虫商铺":[7,2,3],"酒肆":[7,2,2],"金道商铺·铁材":[7,1,3],"铁匠铺·铸器":[7,3,2],"铁家十三堂·议事堂":[6,2,3],"镇魔塔":[6,3,3]};
function citySlot(n,r,c){
  var v=(r*31+c*17+n.length*11)%3;
  if(CITY_BASE[n]!==undefined)return CITY_BASE[n]*3+v;
  var m=n.match(/·(\d+)$/),k=m?n.slice(0,m.index):n,b=CITY_BLD[k];
  if(!b)return -1;
  var H=b[1],W=b[2],num=m?+m[1]:1,i=Math.floor((num-1)/W),j=(num-1)%W,pos;
  if(H<=1||W<=1)pos=9;
  else{var row=i===0?0:(i===H-1?2:1),col=j===0?0:(j===W-1?2:1);pos=row*3+col;}
  return 30+b[0]*10+pos;
}

  /* ── 第 15 批：点位整体贴图（B1 水系 11 名）────────────────────────────
     一个点位 = 点位名 + 点位名·深处 的全部格（一个 blob），整块共用一张范围图
     place_art/<skin>/<slug>.png；每格只显示自己那一格切片：
       background-size = w*100% h*100%
       background-position = col/(w-1) · row/(h-1)（百分比定位，与格子像素无关）
     青岩底图 QM_GROUND.placeAt 用同一张表、同一套 blob 算法按格 drawImage。 */
  var PLACE_ART={'毒水瀑布':'w01','碧口':'w02','深水':'w03','碧湾':'w04','江湾':'w05','深潭':'w06','黄口':'w07','黄湾':'w08','深淤':'w09','江口':'w10','黄龙江支流':'w11','凤凰山':'w12','百炼山':'w13','花果山':'w14','黄果山':'w15','云竹山脉':'w16','紫竹山':'w17','火炭山':'w18','栖凰顶':'w19','腐臭烂泥山':'w20','顽石滩':'w21','悲风山脉':'w22','龟背山':'w23','白骨原':'w24','黄金山':'w25','月兰花海':'w26','地下溶洞·灵泉':'w27','月兰花田':'w28','大瀑布':'w29','深潭·苦贝':'w30','溪流分支':'w31','野松林':'w32','狗熊岭':'w33','月下竹林':'w34','山鹿草甸':'w35','山溪瀑布':'w36','猴群石林':'w37','毒虫崖':'w38','狮子岭':'w39','黑棘林':'w40','寒潭':'w41','铁鳞坡':'w42','刺棘林':'w43','豺狼领地':'w44','赤炎坡':'w45','义天山':'w46','悬磁山·雷磁山':'w47','雷流山':'w48','百兽山':'w49','三叉山':'w50','飞猴山':'w51','蜈蚣峡谷':'w52','铁牙山':'w53','玄冥山':'w54','剑断山谷':'w55','白骨山':'w56','紫幽山':'w57','巴家':'w58','乔家':'w59','蟾鸣山·贾家':'w60','罗家·天蓝山':'w61','武家·武仪山':'w62','侯家':'w63','影宗':'w64','夏家':'w65','柴家·人烟山':'w66','池家':'w67','翼家':'w68','羊家·鬼手山':'w69','五毒教':'w70','姚家':'w71','飞家':'w72','西部群山':'w73','东南群山':'w74','人烟山脉':'w75','轰雷山·禁地':'w76','弑魂大凹地':'w77','江心大漩涡·尸皇芋顶天':'w78'};
  var _pBlob={grid:null,box:{}};
  function placeBase(n){return n.length>1&&n.slice(-3)==='·深处'?n.slice(0,-3):n;}
  function placeBox(b){
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return null;
    if(_pBlob.grid!==g){_pBlob.grid=g;_pBlob.box={};}
    if(Object.prototype.hasOwnProperty.call(_pBlob.box,b))return _pBlob.box[b];
    var deep=b+'·深处',r0=1e9,r1=-1,c0=1e9,c1=-1,n=0;
    for(var r=0;r<g.length;r++){var row=g[r];for(var c=0;c<row.length;c++){var t=row[c];if(t===b||t===deep){n++;if(r<r0)r0=r;if(r>r1)r1=r;if(c<c0)c0=c;if(c>c1)c1=c;}}}
    var o=n?{r0:r0,c0:c0,w:c1-c0+1,h:r1-r0+1}:null;
    _pBlob.box[b]=o;return o;
  }
  function placeAt(p){
    var b=placeBase(p.name),slug=PLACE_ART[b]; if(!slug)return null;
    var W=window.E&&window.E.WORLD,g=W&&W.grid; if(!g)return null;
    var row=g[p.r]; if(!row)return null;
    var t=row[p.c]; if(t!==b&&t!==b+'·深处')return null;
    var bx=placeBox(b); if(!bx)return null;
    return {slug:slug,row:p.r-bx.r0,col:p.c-bx.c0,w:bx.w,h:bx.h};
  }
  function applyPlaceBg(el,pa){
    var skin=(cur==='pixel_a')?'pixel_a':'dark';
    var key=skin+'|'+pa.slug+'|'+pa.row+','+pa.col;
    if(el.dataset.qmPlaceKey===key)return;
    el.dataset.qmPlaceKey=key;
    el.style.setProperty('background-image','url("place_art_'+skin+'_'+pa.slug+'.png")','important');
    el.style.setProperty('background-size',(pa.w*100)+'% '+(pa.h*100)+'%','important');
    el.style.setProperty('background-position',(pa.w>1?(pa.col/(pa.w-1)*100).toFixed(4):'0')+'% '+(pa.h>1?(pa.row/(pa.h-1)*100).toFixed(4):'0')+'%','important');
    el.style.setProperty('background-repeat','no-repeat','important');
  }
  function clearPlaceBg(el){
    if(!el||!el.style)return;
    if(el.dataset&&el.dataset.qmPlaceKey){
      el.style.removeProperty('background-image');
      el.style.removeProperty('background-size');
      el.style.removeProperty('background-position');
      el.style.removeProperty('background-repeat');
      delete el.dataset.qmPlaceKey;
    }
  }
  var grid=null,obs=null,timer=null,on=false,cur=null;
  /* ============================================================================
   月光粒子注入 · 第 4 批（2026-12-08）· 单一事实源
   ============================================================================
   qm_skins.js（统一注册表）与 qm_tile_art_pixel_a.js（A 档独立运行时）
   都把本段文本拼进自己的 IIFE 作用域，保证两份运行时粒子行为一致。

   逐条对应需求：
     淡蓝色小粒子         → .qm-mote 2×2px / #a8d8f0 / 冷蓝辉光（见 qm_motes.css）
     渐隐渐显             → @keyframes qmMote opacity 0 → .95 → .7 → 0
     每图格 1~2 个        → n = 1 + (hash % 2)
     可能飘出图格         → tile overflow:visible + z-index:2（CSS），
                            粒子 transform 位移不受格子边界裁剪
     出现到消失 ≤5 秒     → --dur = 2.80~4.20s；用**负 delay** 错开相位，
                            不产生「等待出现」的空档，单次循环即完整生命周期
     最多飘行 64px        → rad = 24~56，hypot(dx,dy) ≈ rad ≤ 57 < 64
     出现位置不固定       → 由 (r,c,k) 确定性哈希决定 left/top/dx/dy/dur/delay

   ⚠ 用格坐标哈希而不是 Math.random：sweep 每 900ms 跑一次、renderMap 还会
     整批重建 DOM，真随机会导致粒子每次刷新都跳位（闪）。哈希让「不同格
     位置不同」但「同一格永远稳定」，既不闪也满足『位置不固定』的观感。
   ========================================================================== */
function _mHash(r,c,i,salt){
  var x=(r*73856093 ^ c*19349663 ^ i*83492791 ^ salt*2654435761)>>>0;
  x ^= x>>>13; x=(x*1274126177)>>>0; x ^= x>>>16;
  return x>>>0;
}
function installMotes(el,p){
  if(el.querySelector('.qm-mote'))return 0;      /* 已注入：sweep 不重复叠加 */
  var h=_mHash(p.r,p.c,0,11);
  var n=1+(h%2);                                 /* 1~2 个 */
  for(var k=0;k<n;k++){
    var q=_mHash(p.r,p.c,k+1,29);
    var mx=8+(q%48), my=8+((q>>>7)%48);         /* 8..55，位置不固定 */
    var rad=24+((q>>>13)%33);                    /* 24..56 */
    var ang=-1.5707963 + ((((q>>>19)%100)/100)-.5)*1.1;  /* 偏上 ±0.55rad */
    var dx=Math.round(rad*Math.cos(ang));
    var dy=Math.round(rad*Math.sin(ang));
    var dur=(2.8+((q>>>23)%15)/10);              /* 2.80..4.20s */
    var delay=-(((q>>>27)%100)/100)*dur;         /* 负相位，无等待空档 */
    var m=document.createElement('i');
    m.className='qm-mote';
    m.style.setProperty('--mx',mx+'px');
    m.style.setProperty('--my',my+'px');
    m.style.setProperty('--dx',dx+'px');
    m.style.setProperty('--dy',dy+'px');
    m.style.setProperty('--dur',dur.toFixed(2)+'s');
    m.style.setProperty('--delay',delay.toFixed(2)+'s');
    el.appendChild(m);
  }
  return n;
}
function clearMotes(el){
  if(!el||!el.querySelectorAll)return;
  var a=el.querySelectorAll('.qm-mote');
  for(var i=0;i<a.length;i++)a[i].remove();
}


  function parse(el){
    var t=el.getAttribute('title')||'';
    var m=t.match(/^r(\d+)c(\d+)\s+(.+?)(?:\s*｜.*)?$/);
    return m?{r:+m[1],c:+m[2],name:m[3]}:null;
  }
  function gmode(p){var h=(p.r*7+p.c*13)%10;return h<3?'light':(h<7?'normal':'dark');}
  function spOf(p,v){
    var n=p.name;
    var cs=citySlot(n,p.r,p.c); if(cs>=0)return 75+cs;
    if(n==='草地')return {'light':0,'normal':3,'dark':6}[gmode(p)]+v;
    if(n==='竹林')return 9+v;
    if(n==='竹林深处')return 12+v;
    if(n==='寨墙')return 15+v;
    if(MOUNTAIN.has(n)||QINGMAO_NAME.has(n))return 22+v; /* 深棕山峦 22..24（青茅山归山） */
    if(WATER.has(n))return 25;             /* 水波首帧 25，动效由 CSS 逐帧 */
    if(ROAD_NAME.has(n))return 29+v;       /* 黄棕路 29..31 */
    if(BONE_NAME.has(n))return 32+v;       /* 灰白白骨原 32..34 */
    if(MEADOW_NAME.has(n))return 35+v;     /* 棕绿草甸 35..37 */
    if(ORCHID_NAME.has(n))return 38+v;     /* 月兰花海 38..40 */
    if(BLACKTHORN_NAME.has(n))return 41+v; /* 黑棘林 41..43 */
    if(WILDPINE_NAME.has(n))return 44+v;   /* 野松林 44..46 */
    if(MOONBAMBOO_NAME.has(n))return 47+v; /* 月下竹林 47..49 */
    if(THORN_NAME.has(n))return 50+v;      /* 刺棘林 50..52 */
    if(BUILDING_NAME.has(n))return 53+v;   /* 橙色阁楼 53..55 */
    if(GATE_NAME.has(n))return 56+v;       /* 寨门 56..58 */
    if(ARENA_NAME.has(n))return 59+v;      /* 擂台 59..61 */
    if(BOARD_NAME.has(n))return 62+v;      /* 悬赏榜 62..64 */
    if(FALL_NAME.has(n))return 65;         /* 瀑布首帧 65（4 帧动效由 CSS 逐帧） */
    if(CAVE_NAME.has(n))return 69+v;
    if(n==='石墙')return 72+v;      /* 大寨外层石墙 72..74 */       /* 山洞 69..71 */
    if(BRIDGE_NAME.has(n))return bridgeDir(p)==='h'?185:186; /* 过江木桥 横/竖 */
    if(DOCK_NAME.has(n))return 187;                          /* 木栈码头 */
    if(EDGE_ROAD.test(n))return 18;
    return 3;                              /* 全图暗黑草地底（模块四步骤1） */
  }
  function deco(el){
    if(!on||!el||el.nodeType!==1||!el.classList||!el.classList.contains('tile'))return;
    var p=parse(el); if(!p)return;
    var v=(p.r*31+p.c*17+p.name.length*11)%3;
    var n=p.name, art='other';
    if(MOUNTAIN.has(n)||QINGMAO_NAME.has(n))art='mountain';
    else if(WATER.has(n))art='water';
    else if(ROAD_NAME.has(n))art='road';
    else if(BONE_NAME.has(n))art='bone';
    else if(MEADOW_NAME.has(n))art='meadow';
    else if(ORCHID_NAME.has(n))art='orchid';
    else if(BLACKTHORN_NAME.has(n))art='blackthorn';
    else if(WILDPINE_NAME.has(n))art='wildpine';
    else if(MOONBAMBOO_NAME.has(n))art='bamboo_moon';
    else if(THORN_NAME.has(n))art='thorn';
    else if(BUILDING_NAME.has(n))art='building';
    else if(GATE_NAME.has(n))art='gate';
    else if(ARENA_NAME.has(n))art='arena';
    else if(BOARD_NAME.has(n))art='board';
    else if(FALL_NAME.has(n))art='waterfall';
    else if(CAVE_NAME.has(n))art='cave';
    else if(n==='石墙')art='stone_wall';
    else if(BRIDGE_NAME.has(n))art='bridge';
    else if(DOCK_NAME.has(n))art='dock';
    var cs=citySlot(n,p.r,p.c);
    if(cs>=0){art='city';if(el.dataset.qmCs!==String(cs))el.dataset.qmCs=String(cs);}
    else if(el.dataset.qmCs)delete el.dataset.qmCs;
    var pa=placeAt(p);
    if(pa){art='place';if(el.dataset.qmPlace!==pa.slug)el.dataset.qmPlace=pa.slug;applyPlaceBg(el,pa);}
    else{if(el.dataset.qmPlace)delete el.dataset.qmPlace;if(el.dataset.qmPlaceKey)clearPlaceBg(el);}
    if(el.dataset.qmTile!==p.name)el.dataset.qmTile=p.name;
    if(el.dataset.qmArt!==art)el.dataset.qmArt=art;
    if(String(v)!==el.dataset.qmVar)el.dataset.qmVar=String(v);
    if(DEEP_NAME.has(p.name))el.dataset.qmDeep='1';
    else if(el.dataset.qmDeep)delete el.dataset.qmDeep;
    if(art==='bridge'){var bd=bridgeDir(p);if(el.dataset.qmBdir!==bd)el.dataset.qmBdir=bd;}
    else if(el.dataset.qmBdir)delete el.dataset.qmBdir;
    if(p.name==='草地'){
      if(el.dataset.qmGrass!==gmode(p))el.dataset.qmGrass=gmode(p);
    }else if(el.dataset.qmGrass){delete el.dataset.qmGrass;}
    if(cur==='pixel_a')el.style.setProperty('--qm-sp',String(spOf(p,v)));
    else el.style.removeProperty('--qm-sp');
    /* 月光两类共用粒子层：月兰花海 + 月下竹林（「跟月兰花海差不多」）。
       ⚠ 推断口径：用户只说了剪影换竹子、线条蓝色，未明说粒子是否保留；
       不认可就把 'bamboo_moon' 从这行去掉，CSS 规则可留着不生效。 */
    if(art==='orchid'||art==='bamboo_moon')installMotes(el,p);
    else clearMotes(el);
  }
  function sweep(){
    if(!grid)grid=document.getElementById('mapGrid');
    if(!grid)return 0;
    var a=grid.querySelectorAll('.tile'),n=0;
    for(var i=0;i<a.length;i++){deco(a[i]);n++;}
    return n;
  }
  function start(){
    if(obs)return true;
    grid=document.getElementById('mapGrid'); if(!grid)return false;
    obs=new MutationObserver(function(recs){
      for(var i=0;i<recs.length;i++){
        var ns=recs[i].addedNodes;
        for(var j=0;j<ns.length;j++)deco(ns[j]);
      }
    });
    obs.observe(grid,{childList:true});sweep();return true;
  }
  function clear(){
    if(!grid)return;
    var a=grid.querySelectorAll('.tile');
    for(var i=0;i<a.length;i++){
      a[i].style.removeProperty('--qm-sp');
      clearPlaceBg(a[i]);delete a[i].dataset.qmPlace;
      delete a[i].dataset.qmTile;delete a[i].dataset.qmGrass;
      delete a[i].dataset.qmArt;delete a[i].dataset.qmVar;
      delete a[i].dataset.qmDeep;delete a[i].dataset.qmBdir;
      clearMotes(a[i]);
    }
  }
  function apply(id){
    if(!SKINS[id])return false;
    cur=id;on=true;st.textContent=SKINS[id]+'\n'+PLACE_CSS;
    R.setAttribute('data-qm-tile-art','1');
    R.setAttribute('data-qm-tile-art-style',id);
    if(!start()){var k=0,t=setInterval(function(){k++;if(start()||k>200)clearInterval(t);},100);}
    sweep();
    if(!timer)timer=setInterval(sweep,900);
    try{localStorage.setItem('qm_tile_art_style',id);
        localStorage.setItem('qm_tile_art_on','1');}catch(e){}
    return true;
  }
  function off(){
    on=false;cur=null;st.textContent='';
    R.removeAttribute('data-qm-tile-art');
    R.removeAttribute('data-qm-tile-art-style');
    clear();
    try{localStorage.setItem('qm_tile_art_on','0');}catch(e){}
    return true;
  }
  window.QM_TILE_ART={
    VERSION:'qm-tile-art/skins-2.0',
    styles:Object.keys(SKINS),apply:apply,off:off,get:function(){return cur;},
    sweep:sweep,
    audit:function(){
      var g=document.getElementById('mapGrid');if(!g)return{gridFound:false};
      var pl=0;
      var a=g.querySelectorAll('.tile'),m=0,w=0,rd=0,bn=0,md=0,oc=0,
          bt=0,wp=0,mb=0,th=0,bld=0,gt=0,ar=0,bd=0,fl=0,cv=0,
          br=0,dk=0,o=0,sp=0,anim=0,motes=0,deep=0;
      for(var i=0;i<a.length;i++){
        var k=a[i].dataset.qmArt;
        if(k==='mountain')m++;else if(k==='water')w++;
        else if(k==='road')rd++;else if(k==='bone')bn++;
        else if(k==='meadow')md++;else if(k==='orchid')oc++;
        else if(k==='blackthorn')bt++;else if(k==='wildpine')wp++;
        else if(k==='bamboo_moon')mb++;else if(k==='thorn')th++;
        else if(k==='building')bld++;else if(k==='gate')gt++;
        else if(k==='arena')ar++;else if(k==='board')bd++;
        else if(k==='waterfall')fl++;else if(k==='cave')cv++;
        else if(k==='bridge')br++;else if(k==='dock')dk++;else o++;
        if(a[i].style.getPropertyValue('--qm-sp')!=='')sp++;
        if(a[i].dataset.qmDeep==='1')deep++;
        if(a[i].dataset.qmPlace)pl++;
        motes+=a[i].querySelectorAll('.qm-mote').length;
        var aft=getComputedStyle(a[i],'::after');
        if(aft&&aft.animationName&&aft.animationName!=='none')anim++;
      }
      return {style:cur,on:on,mountain:m,water:w,road:rd,bone:bn,
              meadow:md,orchid:oc,blackthorn:bt,wildpine:wp,
              bamboo_moon:mb,thorn:th,building:bld,gate:gt,arena:ar,
              place:pl,
              board:bd,waterfall:fl,cave:cv,bridge:br,dock:dk,other:o,spCount:sp,deep:deep,motes:motes,
              animatedWater:anim,
              activeStyleTags:document.querySelectorAll('style[id="qmTileArtActive"][style*=""], style#qmTileArtActive').length,
              cssBytes:st.textContent.length};
    }
  };
  /* 第 10 批：基线仍把 bridge 类挂在「渡口」上（旧命名），「桥」反而无类。
     基线一行不动，用常开 observer 把两类名的 class 纠正过来：
     桥→bridge（棕金木桥），渡口→dock（木栈码头，见 qmBridgeCss 块）。
     与皮肤开关无关：原版 / dark / pixel_a 三态都生效。 */
  function fixClass(el){
    if(!el||el.nodeType!==1||!el.classList||!el.classList.contains('tile'))return;
    var p=parse(el); if(!p)return;
    if(p.name==='桥'){
      if(!el.classList.contains('bridge'))el.classList.add('bridge');
      if(el.classList.contains('dock'))el.classList.remove('dock');
    }else if(p.name==='渡口'){
      if(!el.classList.contains('dock'))el.classList.add('dock');
      if(el.classList.contains('bridge'))el.classList.remove('bridge');
    }
  }
  function classSweep(){
    var g=document.getElementById('mapGrid'); if(!g)return;
    var a=g.querySelectorAll('.tile');
    for(var i=0;i<a.length;i++)fixClass(a[i]);
  }
  (function(){
    function boot(){
      var g=document.getElementById('mapGrid'); if(!g)return false;
      new MutationObserver(function(recs){
        for(var i=0;i<recs.length;i++){
          var ns=recs[i].addedNodes;
          for(var j=0;j<ns.length;j++)fixClass(ns[j]);
        }
      }).observe(g,{childList:true});
      classSweep();return true;
    }
    if(!boot()){var k=0,t=setInterval(function(){k++;if(boot()||k>200)clearInterval(t);},100);}
    setInterval(classSweep,1200);
  })();
  /* 默认 = 原版：没有显式 on=1 + 合法 style 就什么都不启用。
     切换入口「最后做」，本轮不提供任何 UI 按钮。 */
  var s=null;
  try{s=localStorage.getItem('qm_tile_art_on')==='1'?
        localStorage.getItem('qm_tile_art_style'):null;}catch(e){}
  if(s&&SKINS[s])apply(s);else off();
})();
