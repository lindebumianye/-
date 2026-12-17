/* 第 16 批：战斗特效层（第 0 批）静态 + 纯逻辑断言
 * 用法：node runtime\测试_特效.js
 * 不连网、不起服务：静态查结构，动态用假 DOM 跑一遍查表函数。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
}

const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const i0 = H.indexOf('// ===== 第 16 批：战斗特效层');
const i1 = H.indexOf('// ===== QM_SETTINGS_JS_END =====');
const code = H.slice(i0, i1);

console.log('【1】结构与护栏');
ok('第 16 批 JS 块存在', i0 > 0 && i1 > i0, 'i0=' + i0 + ' i1=' + i1);
ok('特效层 CSS 存在', /#btFxLayer\{position:fixed/.test(H));
ok('三档强度选择器', /data-qm-fx="ink"/.test(H) && /data-qm-fx="vivid"/.test(H));
ok('reduced-motion 关层', /prefers-reduced-motion: reduce\)\{#btFxLayer\{display:none!important/.test(H));
ok('基线 .bt-float.miss 未破坏', /\.bt-float\.miss\{color:#a9c2df!important/.test(H));
ok('基线 btFloat 定义仍在', /function btFloat\(id,text,kind\)\{/.test(H));
ok('基线 renderBattleStage 仍在', /function renderBattleStage\(\)\{/.test(H));
ok('IIFE 防重入标记唯一', (H.split('__qmFx16').length - 1) === 2);
ok('轮询间隔 400ms（v0.5.1 兜底降频）', /setInterval\(poll,400\)/.test(code));
ok('日志喂入统一走 feedLogs', /function feedLogs\(a\)\{/.test(code));
ok('patch：渲染日志即喂特效（btLogHTML 包装）', /__qmFxFeed/.test(code));
ok('patch：poll 回落 me.logs（f.logs 常空）', /\(\(typeof me!=='undefined'&&me&&me\.logs/.test(code));
ok('patch：parseLine 剥服务端「> 」前缀', /replace\(\/\^>\+\\s\*\/,''\)/.test(code));
ok('patch：特效层挂 html（绕开 body 的 MutationObserver）', /var host=doc\.documentElement\|\|doc\.body/.test(code));
ok('飘字包装有兜底定时', /setTimeout\(flushHeld,900\)/.test(code));
/* 第 16 批 B：粒子质感层 */
ok('粒子画布 CSS 存在', /#btFxLayer canvas\.fx-canvas\{position:absolute/.test(H));
ok('画布 blend=screen', /mix-blend-mode:screen/.test(H));
ok('画布也受 reduced-motion 关闭', /prefers-reduced-motion: reduce\)\{#btFxLayer canvas\.fx-canvas\{display:none/.test(H));
ok('飞行体有 CSS 拖尾伪元素', /\.fx-jet>i::after\{content:''/.test(H));
ok('箭头尖朝右（clip-path 100% 50% 起点）', /clip-path:polygon\(100% 50%,11% 0,0 50%,11% 100%\)/.test(H));
ok('火焰粒子竖直拉长（flat）', /flat:1/.test(code));
ok('粒子预设 ≥ 16 类', (code.match(/^\s{4}[a-z]+:\{life:\[/gm) || []).length >= 16,
  (code.match(/^\s{4}[a-z]+:\{life:\[/gm) || []).length);
ok('粒子上限有钳制', /PMax\s*=\s*760/.test(code) && /PT\.length>PMax/.test(code));
ok('造型→粒子族表存在', /var FXKIND=\{arrow:'metal'/.test(code));
ok('拖尾用计数推进（不依赖时钟）', /var steps=Math\.max\(6,Math\.round\(dur\/14\)\),k=0/.test(code));
ok('闪烁环用计数推进', /var steps=Math\.max\(10,Math\.round\(Math\.max\(200,dur\)\/22\)\),k=0;/.test(code));
ok('所有粒子定时器都有兜底 clear', (code.match(/setTimeout\(function\(\)\{clearInterval\(iv\);\}/g) || []).length >= 4,
  (code.match(/setTimeout\(function\(\)\{clearInterval\(iv\);\}/g) || []).length);
ok('火焰环走粒子而非纯描边', /flameRing\(r,c1,c2,dur\|\|760\)/.test(code));
ok('面板含密度/速度滑杆', /id="qmFxDen"/.test(code) && /id="qmFxSpd"/.test(code));
ok('面板含四系演示', /data-act="d-fire"/.test(code) && /data-act="d-bolt"/.test(code));
ok('面板可收起', /data-act="fold"/.test(code));
/* 第 16 批 第 1 批：攻击形态细分 */
ok('新增五族 CSS 齐全', ['ball', 'wave', 'serpent', 'strike', 'vortex'].every(c => H.includes('.g-' + c + '>i')));
ok('旋涡原地形态 fx-spin', /#btFxLayer \.fx-spin>i\{/.test(H));
ok('蛇行有摆动关键帧', /@keyframes fxSnake\{/.test(H));
ok('天降雷柱窄而高', /\.g-strike>i\{width:calc\(var\(--w,22px\) \* \.66\)/.test(H));
ok('造型表 strike 排在 bolt 之前', code.indexOf('/霹雳|雷罚') < code.indexOf('雷|电|霆'));
ok('造型表 vortex 排在 serpent 之前', code.indexOf('/旋|卷|涡/') < code.indexOf('/龙|蛟|蛇|蟒/'));
ok('GEO 覆盖 orb → ball', /orb:'ball'/.test(code));
ok('流派兜底粒子表 SCHKIND', /var SCHKIND=\{/.test(code));
ok('trace 支持蛇行法向摆动（第 19 批起与 snakePath 共用 snkWave）', /var sway=amp\?snkWave\(t,amp\)/.test(code) && /function snkWave\(t,amp\)/.test(code));
ok('jetTo 有天降分支', /if\(shape==='strike'\)\{/.test(code));
ok('旋涡形态接入 ring 分流', /shape==='vortex'\)\?spinAt/.test(code));
/* 第 16 批 第 2 批：自身增益 / 护盾 */
ok('新增 auraGlow（按粒子族绕圈）', /function auraGlow\(r,c1,c2,dur,kind\)/.test(code));
ok('新增 edgeSweep（沿边扫光）', /function edgeSweep\(r,c1,c2,dur,kind\)/.test(code));
ok('ring 带 k- 质感 class', /fx-ring k-'\+kind/.test(code));
ok('edge 带 k- 质感 class', /fx-edge k-'\+kind/.test(code));
ok('CSS ring 质感变体 ≥6', (H.match(/\.fx-ring\.k-[a-z]+ rect\{/g) || []).length >= 6,
  (H.match(/\.fx-ring\.k-[a-z]+ rect\{/g) || []).length);
ok('CSS edge 质感变体 ≥6', (H.match(/\.fx-edge\.k-[a-z]+>i\{/g) || []).length >= 6,
  (H.match(/\.fx-edge\.k-[a-z]+>i\{/g) || []).length);
ok('SCHKIND 补了力道/变化道/奴道',
  /'力道':'dust'/.test(code) && /'变化道':'ink'/.test(code) && /'奴道':'soul'/.test(code));
ok('pulse 也走粒子族', /function pulseAt\(r,c1,c2,n\)/.test(code));
ok('rise 也走粒子族', /function riseGlow\(r,c1,c2,dur,kind\)/.test(code));
/* 第 16 批 第 3 批：状态类 */
ok('状态名→质感表 STK', /var STK=\{'灼烧':'flame'/.test(code));
ok('statusOf 从 effects 直读状态名', /function statusOf\(n\)/.test(code));
ok('status 改走 dot 形态', /status:'dot'/.test(code));
ok('dotAt 存在（状态挂身）', /function dotAt\(r,st,c1,c2,dur\)/.test(code));
ok('状态徽章 CSS + 关键帧', /#btFxLayer \.fx-badge\{/.test(H) && /@keyframes fxBadge/.test(H));
/* 第 16 批 第 4 批：特殊机制 */
ok('净化/侦测/反震 有专属形态', ['cleanseAt', 'scanAt', 'reflectAt'].every(f => code.includes('function ' + f + '(')));
ok('召唤魂柱 / 驭兽锁链', /function summonAt\(/.test(code) && /function tameAt\(/.test(code));
ok('链/收束/扫光/扫线 CSS 齐全', ['fx-chain2', 'fx-grip', 'fx-clean', 'fx-scan'].every(c => H.includes('.' + c + '>i')));
/* 第 16 批 第 5 批：名字语义 + 打击感 */
ok('名字语义表 SEM', /var SEM=\[/.test(code));
ok('orb 时语义优先于流派', /if\(sh==='orb'\)\{ var sk=semKind/.test(code));
ok('命中闪白只动 filter（不碰基线 transform）', /@keyframes fxHit16/.test(H) && /fxHit16 \.32s/.test(H));
ok('高转（≥5）补二次爆散', /if\(rk>=5\)setTimeout/.test(code));
/* 第 16 批 第 6 批：打磨（多敌 / 开关 / 上限 / 面板） */
ok('多敌按日志单位名定位卡片', /function pickCard\(side,raw\)/.test(code));
ok('play 用 pickCard 取卡（不再写死第一张）', /pickCard\('ally',ev\.raw\)/.test(code));
ok('总开关有本地记忆', /localStorage\.getItem\('qmFxOn'\)/.test(code));
ok('关掉后不入队也不播', (code.match(/if\(!ON\)return/g) || []).length >= 2,
  (code.match(/if\(!ON\)return/g) || []).length);
ok('DOM 节点有上限（56）', /childNodes\.length>56/.test(code));
ok('面板含特效开关与覆盖统计', /data-act="onoff"/.test(code) && /data-act="stat"/.test(code));
ok('QM_FX 导出 on/off/isOn/stat',
    code.indexOf("on:function(){return setOn(true);}") >= 0 &&
    code.indexOf("off:function(){return setOn(false);}") >= 0 &&
    code.indexOf("isOn:function(){return ON;}") >= 0 &&
    code.indexOf("stat:showStat") >= 0);

console.log('\n【2】三张表的完整性');
ok('流派色板含火/水/冰/雷/风/土/木/金', ["'火道'", "'水道'", "'冰道'", "'雷道'", "'风道'", "'土道'", "'木道'", "'金道'"].every(s => code.includes(s)));
ok('色板条数 ≥ 33', (code.match(/'[^']+道':\['#/g) || []).length >= 33, (code.match(/'[^']+道':\['#/g) || []).length);
ok('造型规则含 箭/刃/火/冰/雷', [/\[\/箭\|炮/, /\[\/刃\|刀\|剑\|锋\|斧/, /\[\/火\|焰\|炎/, /\[\/冰\|霜\|雪/, /\[\/雷\|电\|霆\//].every(r => r.test(code)));
ok('几何族齐全（point/crystal/ring/line/liquid/leaf + 5 新族）',
    ['point', 'crystal', 'ring', 'line', 'liquid', 'leaf', 'ball', 'wave', 'serpent', 'strike', 'vortex']
      .every(g => new RegExp("g-" + g + ">i").test(H)), '');
ok('效果映射 damage→jet', /damage:'jet'/.test(code));
ok('效果映射 buff→ring', /buff:'ring'/.test(code));
ok('效果映射 shield→edge', /shield:'edge'/.test(code));
ok('效果映射 eat_burn→ring', /eat_burn:'ring'/.test(code));
ok('手工覆盖含吞火蛊热环', /'吞火蛊':\{form:'ring',hot:1\}/.test(code));

console.log('\n【3】纯逻辑（假 DOM 跑一遍）');
const E = require(path.join(ROOT, 'engine.js'));
global.window = global;
window.E = E;
const nodes = [];
function mkNode(tag) {
  const n = {
    tagName: tag, id: '', className: '', innerHTML: '', parentNode: null, firstChild: null, _kids: [],
    style: { props: {}, setProperty(k, v) { this.props[k] = String(v); }, left: '', top: '' },
    appendChild(c) { nodes.push(c); c.parentNode = this; this._kids.push(c); if (!this.firstChild) this.firstChild = c; return c; },
    /* 必须维护 _kids / firstChild，否则 clearLayer 的 while(firstChild) 会死循环 */
    removeChild(c) {
      const i = nodes.indexOf(c); if (i >= 0) nodes.splice(i, 1);
      const j = this._kids.indexOf(c); if (j >= 0) this._kids.splice(j, 1);
      this.firstChild = this._kids[0] || null; c.parentNode = null; return c;
    },
    addEventListener() {}, getAttribute() { return null; }, setAttribute() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 60 }; },
  };
  return n;
}
global.document = {
  createElement: mkNode,
  getElementById() { return null; },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  addEventListener() {},
  body: mkNode('body'),
  documentElement: mkNode('html'),
};
try { new Function(code)(); } catch (e) { ok('IIFE 可执行', false, e.message); }
const FX = window.QM_FX;
ok('window.QM_FX 暴露', !!FX);
ok('版本号', FX && /^qm-fx\//.test(FX.VERSION));

if (FX) {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok('色：水箭蛊 → 水道蓝', FX.colorOf('水箭蛊')[0] === '#3a9bff', FX.colorOf('水箭蛊')[0]);
  ok('色：冰锥蛊 → 冰道', FX.colorOf('冰锥蛊')[0] === '#9fe8ff', FX.colorOf('冰锥蛊')[0]);
  ok('色：吞火蛊 → 火道', FX.colorOf('吞火蛊')[0] === '#ff5a3c', FX.colorOf('吞火蛊')[0]);
  ok('色：熊力蛊（无流派）→ 兜底', FX.colorOf('熊力蛊')[0] === '#b8c6d4', FX.colorOf('熊力蛊')[0]);
  ok('色：未知蛊 → 兜底', FX.colorOf('不存在的蛊')[0] === '#b8c6d4');
  ok('形：水箭蛊 → arrow', FX.shapeOf('水箭蛊') === 'arrow', FX.shapeOf('水箭蛊'));
  ok('形：冰锥蛊 → ice', FX.shapeOf('冰锥蛊') === 'ice', FX.shapeOf('冰锥蛊'));
  ok('形：吞火蛊 → flame', FX.shapeOf('吞火蛊') === 'flame', FX.shapeOf('吞火蛊'));
  ok('形：熊力蛊 → punch（第 17 批「力」新族，原为 orb）', FX.shapeOf('熊力蛊') === 'punch', FX.shapeOf('熊力蛊'));
  ok('形：星辉叠影蛊 → star（手工覆盖）', FX.shapeOf('星辉叠影蛊') === 'star');
  /* 第 17 批：兜底球精分 —— 5 个新几何族 + 3 条补充分类 */
  ok('形：天青狼皮蛊 → plate（皮 > 狼，甲皮优先）', FX.shapeOf('天青狼皮蛊') === 'plate', FX.shapeOf('天青狼皮蛊'));
  ok('形：驭狐蛊 → beast', FX.shapeOf('驭狐蛊') === 'beast', FX.shapeOf('驭狐蛊'));
  ok('形：空念蛊 → mind', FX.shapeOf('空念蛊') === 'mind', FX.shapeOf('空念蛊'));
  ok('形：屙屎蛊 → mud', FX.shapeOf('屙屎蛊') === 'mud', FX.shapeOf('屙屎蛊'));
  ok('形：大力屙屎蛊 → punch（力 比 屎 先命中）', FX.shapeOf('大力屙屎蛊') === 'punch', FX.shapeOf('大力屙屎蛊'));
  ok('形：修罗尸蛊 → soul（尸 不落 orb）', FX.shapeOf('修罗尸蛊') === 'soul', FX.shapeOf('修罗尸蛊'));
  ok('形：白象元力蛊 → punch（力 先于 元）', FX.shapeOf('白象元力蛊') === 'punch', FX.shapeOf('白象元力蛊'));
  ok('形：金背蛊 → rock', FX.shapeOf('金背蛊') === 'rock', FX.shapeOf('金背蛊'));
  ok('新族不比既有映射抢名字：龙/雷/箭 仍走原造型',
    FX.shapeOf('水龙蛊') === 'serpent' && FX.shapeOf('炸雷蛊') === 'strike' && FX.shapeOf('水箭蛊') === 'arrow');
  ok('新族几何齐全（CSS 五族都写了 >i 规则）',
    ['punch', 'plate', 'beast', 'mind', 'mud'].every(k => H.indexOf('.fx-jet.g-' + k + '>i{') >= 0));
  ok('新族不碰拖尾伪元素（>i::after 未被新族改写）',
    ['punch', 'plate', 'beast', 'mind', 'mud'].every(k => H.indexOf('.fx-jet.g-' + k + '>i::after') < 0));
  ok('型：水箭蛊 → damage', FX.mainType('水箭蛊') === 'damage', FX.mainType('水箭蛊'));

  /* 第 18 批：形态细节精修（形状类 s-xxx + 蛇尾带 / 双股火焰 / 双波峰） */
  ok('飞行体同时挂几何族与形状类（s-<shape>）', H.indexOf("+' s-'+shape") >= 0);
  ok('蛇行：摆动加大（fxSnake18）+ 尾带延迟反摆（fxSway18）',
    H.indexOf('@keyframes fxSnake18') >= 0 && H.indexOf('@keyframes fxSway18') >= 0 &&
    H.indexOf('.fx-jet.s-serpent>i::after{display:block') >= 0);
  ok('火焰：第二股副舌（s-flame >i::before + fxLick）',
    H.indexOf('.fx-jet.s-flame>i::before{') >= 0 && H.indexOf('@keyframes fxLick') >= 0);
  ok('波：第二道错位波峰（s-wave >i::before + fxCrest）',
    H.indexOf('.fx-jet.s-wave>i::before{') >= 0 && H.indexOf('@keyframes fxCrest') >= 0);
  ok('精修不碰 vortex 的第二环（.g-vortex>i::before 仍在）',
    H.indexOf('.fx-jet.g-vortex>i::before{') >= 0);

  /* 第 19 批：蛇行真曲线 / 状态粒子加密 / 扬尘抬高 */
  ok('蛇行：按点生成 keyframes（snakePath + @keyframes fxSnk）',
    code.indexOf('function snakePath(') >= 0 && code.indexOf("'@keyframes '+id") >= 0);
  ok('蛇行：弹体走曲线（jetTo 里对 serpent 调 snakePath）',
    /shape==='serpent'&&dur>=180\)snakePath\(/.test(code));
  ok('蛇行：粒子与弹体共用 snkWave（同一条线）',
    /function snkWave\(t,amp\)\{return Math\.sin\(t\*Math\.PI\*3\.1\)\*amp\*\(1-t\*\.35\);?\}/.test(code));
  ok('蛇行：摆幅按距离收（min(30, 距离×0.36)）', /Math\.min\(30,Math\.sqrt\(/.test(code));
  ok('蛇行：机头跟切线转（atan2 差分求角）',
    code.indexOf('ang=Math.atan2(pr[1]-p[1],pr[0]-p[0])*180/Math.PI') >= 0);
  ok('蛇行：动态 style 飞完即删（不留 DOM 垃圾）', /st\.parentNode\)st\.parentNode\.removeChild\(st\)/.test(code));
  ok('状态蛊：每跳 8 → 12 颗', /Math\.round\(12\*PDENS\)/.test(code));
  ok('状态蛊：发点摊到卡面 92%×80%', /\*r\.width\*\.92/.test(code) && /\*r\.height\*\.8,/.test(code));
  ok('扬尘：土单独抬高（og -70 / vb -186）', /og=kind==='dust'\?-70:-40;vb=kind==='dust'\?-186:-118/.test(code));
  ok('命中爆点按流派分化（雷/水/风/金/土/魂各补一手）',
    ["kind==='bolt'", "kind==='water'", "kind==='wind'", "kind==='metal'", "kind==='dust'", "kind==='soul'"]
      .every(k => code.indexOf('if(' + k + ')') >= 0));
  ok('型：吞火蛊 → eat_burn', FX.mainType('吞火蛊') === 'eat_burn', FX.mainType('吞火蛊'));
  ok('型：炎瞳蛊 → detect（无伤害）', FX.mainType('炎瞳蛊') === 'detect', FX.mainType('炎瞳蛊'));

  /* 第 20 批：拖尾永远在正后方 + 命中冲击浪按流派分化 */
  var flyKF = (H.match(/@keyframes fxFly\{[\s\S]*?\}\}/) || [''])[0];
  ok('拖尾：容器只位移，不再在 keyframes 里转身（否则居中偏移会被甩歪）',
    flyKF.length > 0 && flyKF.indexOf('translate3d') >= 0 && flyKF.indexOf('rotate(') < 0);
  ok('拖尾：转身挪到弹体自己身上（>i 的 translate + rotate(--rot)）',
    /\.fx-jet>i\{[^}]*transform:translate\(-50%,-50%\) rotate\(var\(--rot,0deg\)\)/.test(H));
  ok('拖尾：波族不再靠反向旋转抵消（旋转已不在容器上）',
    H.indexOf('rotate(calc(0deg - var(--rot,0deg)))') < 0);
  ok('拖尾：漩涡族保留居中旋转（fxSpin 起止都带 translate）',
    /@keyframes fxSpin\{\s*from\{transform:translate\(-50%,-50%\) rotate\(0deg\)\}/.test(H));
  ok('蛇行：容器与弹体拆两条动画（位移 / 转身各管一段）',
    code.indexOf("idB=id+'b'") >= 0 && /body\.style\.animation=idB\+/.test(code));
  ok('冲击浪：有 shockRing 生成函数', code.indexOf('function shockRing(x,y,kind,c1,c2)') >= 0);
  ok('冲击浪：命中时调用（impact 里跟着粒子一起出）',
    /shockRing\(x,y,kind,c1,c2\)/.test(code));
  ok('冲击浪：尺寸/时长跟特效强度 PPOW 走',
    /Math\.round\(78\*\(\.8\+\.4\*PPOW\)\)/.test(code) && /Math\.round\(360\/\(\.85\+\.25\*PPOW\)\)/.test(code));
  ok('冲击浪：CSS 有扩散动画 fxShockIn', H.indexOf('@keyframes fxShockIn{') >= 0);
  ['flame','blood','bolt','ice','water','wind','dust','metal','soul','venom']
    .forEach(k => ok('冲击浪：' + k + ' 有独立形状（.fx-shock.k-' + k + '）',
      H.indexOf('.fx-shock.k-' + k + '>i{') >= 0 || H.indexOf('.fx-shock.k-' + k + '>i,') >= 0));

  /* 第 20 批精修：冰棱 / 雷枝 / 火飘距 */
  var iceCss = (H.match(/\.fx-shock\.k-ice>i\{[\s\S]*?\}/) || [''])[0];
  ok('精修：冰环用 conic 扇区做长短不一的冰棱（不再是均匀点线）',
    iceCss.indexOf('conic-gradient') >= 0 && iceCss.indexOf('mask:radial-gradient') >= 0 &&
    iceCss.indexOf('border:0') >= 0);
  var bi = H.indexOf('.fx-shock.k-bolt>i{'), bi2 = H.indexOf('.fx-shock.k-bolt>i::after{');
  var boltMain = bi >= 0 && bi2 > bi ? H.slice(bi, bi2) : '';
  var boltIn = bi2 >= 0 ? H.slice(bi2, bi2 + 900) : '';
  ok('精修：雷环内外两层放射枝（>i 长枝 + ::after 短枝）',
    boltMain.indexOf('conic-gradient') >= 0 && boltIn.indexOf('conic-gradient') >= 0 &&
    boltMain.indexOf('mask') >= 0);
  ok('精修：火环上飘距离按环尺寸走（--w × .34）',
    H.indexOf('calc(-50% - var(--w,82px) * .34)') >= 0);

  /* 第 21 批精修：随机初相 / 火舌双层 / 冰刺断层 */
  ok('第21批：冲击浪每次命中随机初相 --rot0（同一只蛊连打不长一个样）',
    /'--rot0':Math\.round\(Math\.random\(\)\*360\)\+'deg'/.test(code));
  ok('第21批：雷环两层电枝的 from 角度都吃 --rot0',
    boltMain.indexOf('from var(--rot0,4deg)') >= 0 &&
    boltIn.indexOf('calc(var(--rot0,4deg) + 33deg)') >= 0);
  ok('第21批：冰环扇区起点吃 --rot0',
    iceCss.indexOf('from var(--rot0,0deg)') >= 0);
  var lick2 = H.indexOf('.fx-shock.k-flame>i::before');
  ok('第21批：火/血环叠第二道火舌（延迟 100ms 错相位）',
    lick2 >= 0 && H.indexOf('@keyframes fxShockLick2{') >= 0 &&
    H.slice(lick2, lick2 + 520).indexOf('100ms') >= 0);
  var iceB = H.indexOf('.fx-shock.k-ice>i::before');
  ok('第21批：冰环外缘叠更亮的冰刺层（伸出主环外缘，mask 89%~97%）',
    iceB >= 0 && H.slice(iceB, iceB + 900).indexOf('#000 89% 97%') >= 0);
  ok('第21批：雷环中心有亮核（电枝从亮芯炸出）',
    H.indexOf('.fx-shock.k-bolt>i::before') >= 0 &&
    H.slice(H.indexOf('.fx-shock.k-bolt>i::before'), H.indexOf('.fx-shock.k-bolt>i::before') + 400)
      .indexOf('radial-gradient(circle,rgba(255,255,255,.5)') >= 0);

  /* 第 1 批：五行攻击形态细分 */
  ok('形：炸雷蛊 → strike（不被 /雷/ 抢走）', FX.shapeOf('炸雷蛊') === 'strike', FX.shapeOf('炸雷蛊'));
  ok('形：龙卷蛊 → vortex（不被 /龙/ 抢走）', FX.shapeOf('龙卷蛊') === 'vortex', FX.shapeOf('龙卷蛊'));
  ok('形：火蛟蛊 → serpent', FX.shapeOf('火蛟蛊') === 'serpent', FX.shapeOf('火蛟蛊'));
  ok('形：水龙蛊 → serpent', FX.shapeOf('水龙蛊') === 'serpent', FX.shapeOf('水龙蛊'));
  ok('形：风障蛊 → wave', FX.shapeOf('风障蛊') === 'wave', FX.shapeOf('风障蛊'));
  ok('形：爆蛋蛊 → ball', FX.shapeOf('爆蛋蛊') === 'ball', FX.shapeOf('爆蛋蛊'));
  ok('质：爆蛋蛊（火道球）→ flame', FX.kindOf('爆蛋蛊') === 'flame', FX.kindOf('爆蛋蛊'));
  ok('质：雪球蛊（冰道球）→ ice', FX.kindOf('雪球蛊') === 'ice', FX.kindOf('雪球蛊'));
  ok('质：爆燃蛊（火道兜底）→ flame', FX.kindOf('爆燃蛊') === 'flame', FX.kindOf('爆燃蛊'));
  ok('质：大洞蟾蛊（水道兜底）→ water', FX.kindOf('大洞蟾蛊') === 'water', FX.kindOf('大洞蟾蛊'));
  // 流派质感优先于「形状材质」：水道的箭是水箭（不是金属碎屑）
  ok('质：水箭蛊（水道箭）→ water', FX.kindOf('水箭蛊') === 'water', FX.kindOf('水箭蛊'));

  /* 第 2 批：自身增益 / 护盾的粒子族 */
  ok('质：一钧之力蛊（力道）→ dust', FX.kindOf('一钧之力蛊') === 'dust', FX.kindOf('一钧之力蛊'));
  ok('质：雪女蛊（冰道 buff）→ ice', FX.kindOf('雪女蛊') === 'ice', FX.kindOf('雪女蛊'));
  ok('质：雷翼蛊（雷道 buff）→ bolt', FX.kindOf('雷翼蛊') === 'bolt', FX.kindOf('雷翼蛊'));
  ok('质：清风轮蛊（风道 buff）→ wind', FX.kindOf('清风轮蛊') === 'wind', FX.kindOf('清风轮蛊'));
  ok('质：水迹蛊（水道 buff）→ water', FX.kindOf('水迹蛊') === 'water', FX.kindOf('水迹蛊'));
  ok('质：金钟罩（金道 orb 盾）→ metal', FX.kindOf('金钟罩') === 'metal', FX.kindOf('金钟罩'));
  /* 碧空蛊在「2t+新分类」校正里已从木道改判宇道，木道样本改用青藤蛊 */
  ok('质：青藤蛊（木道）→ leaf', FX.kindOf('青藤蛊') === 'leaf', FX.kindOf('青藤蛊'));
  ok('质：碧空蛊（校正后宇道）→ ink', FX.kindOf('碧空蛊') === 'ink', FX.kindOf('碧空蛊'));
  ok('型：水壳蛊 → shield', FX.mainType('水壳蛊') === 'shield', FX.mainType('水壳蛊'));
  ok('型：清风轮蛊 → buff', FX.mainType('清风轮蛊') === 'buff', FX.mainType('清风轮蛊'));

  /* 第 3 批：状态名（从 effects 直读）决定质感 */
  ok('态：焚身蛊 → 灼烧', FX.statusOf('焚身蛊') === '灼烧', FX.statusOf('焚身蛊'));
  ok('质：焚身蛊（灼烧）→ flame', FX.kindOf('焚身蛊') === 'flame', FX.kindOf('焚身蛊'));
  ok('质：虎毒蛊（中毒）→ venom', FX.kindOf('虎毒蛊') === 'venom', FX.kindOf('虎毒蛊'));
  ok('质：霜息蛊（冻伤）→ ice', FX.kindOf('霜息蛊') === 'ice', FX.kindOf('霜息蛊'));
  ok('质：沉没蛊（沉默）→ ink', FX.kindOf('沉没蛊') === 'ink', FX.kindOf('沉没蛊'));
  ok('质：麻木蛊（定身）→ dust', FX.kindOf('麻木蛊') === 'dust', FX.kindOf('麻木蛊'));
  ok('质：匿息蛊（隐身）→ smoke', FX.kindOf('匿息蛊') === 'smoke', FX.kindOf('匿息蛊'));
  ok('隐身蛊打在自己身上（sideOf 读 target=self）', FX.formOf('匿息蛊') === 'dot', FX.formOf('匿息蛊'));

  /* 第 5 批：名字语义（只在没有形状时接管） */
  ok('义：青鬃蛊（鬃）→ dust', FX.semKind('青鬃蛊') === 'dust', FX.semKind('青鬃蛊'));
  ok('义：草傀蛊（傀）→ soul', FX.semKind('草傀蛊') === 'soul', FX.semKind('草傀蛊'));
  ok('义：白玉蛊（玉）→ metal', FX.semKind('白玉蛊') === 'metal', FX.semKind('白玉蛊'));
  ok('流派质感覆盖形状材质（水箭蛊→water 而非 metal）', FX.kindOf('水箭蛊') === 'water', FX.kindOf('水箭蛊'));

  /* 第 17 批：局内设置（风格三档 + 三滑杆，默认艳丽） */
  ok('设置块：风格三按钮', /data-fx-style="ink"/.test(code) && /data-fx-style="glow"/.test(code) && /data-fx-style="vivid"/.test(code));
  ok('设置块：三滑杆（密度/速度/强度）', /id="qmFxSetDen"/.test(code) && /id="qmFxSetSpd"/.test(code) && /id="qmFxSetPow"/.test(code));
  ok('设置块：特效开关按钮', /id="qmFxSetOn"/.test(code));
  ok('默认主题改为艳丽', /t==='ink'\|\|t==='glow'\|\|t==='vivid'\)\?t:'vivid'/.test(code) &&
    /getItem\('qmFxTheme'\)\|\|'vivid'/.test(code));
  ok('设置块插到「账 号」小节之前', /\/账\\s\*号\/\.test/.test(code) && /insertBefore\(wrap,anchor\)/.test(code));
  ok('强度变量 PPOW + 缩放函数 PWR', /var PDENS=1,PSPEED=1,PPOW=1/.test(code) && /function PWR\(n\)/.test(code));
  ok('强度作用于粒子数', /n=PWR\(Math\.max\(1,Math\.round\(n\*PDENS\)\)\)/.test(code));
  ok('强度<1 时单点按概率丢弃', /PPOW<\.999&&Math\.random\(\)>PPOW/.test(code));
  ok('强度作用于粒子尺寸', /\(\.82\+\.18\*PPOW\)/.test(code));
  ok('图层透明度受 --fxglow 控制', /#btFxLayer\{opacity:var\(--fxglow,1\)\}/.test(H) && /setProperty\('--fxglow'/.test(code));
  ok('写意档也乘 --fxglow', /opacity:calc\(\.82 \* var\(--fxglow,1\)\)/.test(H));
  ok('设置块 CSS 齐全', /#qmFxSetWrap \.qmFxSt button\.on/.test(H) &&
    /#qmFxSetWrap \.qmFxSl input\[type=range\]/.test(H) && /#qmFxSetWrap #qmFxSetOn\.on/.test(H));
  ok('同步函数 syncFxUI 存在', /function syncFxUI\(\)/.test(code));
  if (FX.pow) {
    ok('pow 下限钳到 .6', FX.pow(0.2) === 0.6, FX.pow(0.2));
    ok('pow 上限钳到 1.6', FX.pow(9) === 1.6, FX.pow(9));
    FX.pow(1);
    ok('pow 复原 1.0', FX.powValue() === 1);
  }

  /* 第 6 批：覆盖统计 + 开关 */
  const st1 = FX.stat();
  ok('stat() 给出总数/兜底 orb/带状态', !!st1 && st1.total >= 500 && st1.orbOnly >= 0 && st1.status >= 20,
    st1 && ('total ' + st1.total + ' orb ' + st1.orbOnly + ' status ' + st1.status));
  ok('stat() 带形态分布', !!st1 && !!st1.forms && (st1.forms.jet || 0) > 0 && (st1.forms.ring || 0) > 0);
  FX.off();
  ok('FX.off() 关掉开关', FX.isOn() === false);
  FX.on();
  ok('FX.on() 恢复开关', FX.isOn() === true);

  /* 覆盖度：全量蛊里有几只拿得到流派色 / 名字关键字造型 */
  const all = Object.keys(E.GU_BATTLE.gu);
  /* v0.5.6 流派校正：11 个新流派配色 + 复合流派（木道／奴道）按主道取色 */
  ok('新流派配色已补（阴阳道 有专用色）', !!FX.colorTable['阴阳道'] && !!FX.colorTable['魅道'],
    Object.keys(FX.colorTable || {}).length + ' 键');
  ok('复合流派按主道取色（草傀蛊 木道／奴道）', FX.colorOf('草傀蛊')[0] === FX.colorTable['木道'][0],
    FX.colorOf('草傀蛊')[0] + ' vs ' + FX.colorTable['木道'][0]);
  let hasColor = 0, hasShape = 0, noColor = [];
  all.forEach(n => {
    if (FX.colorOf(n)[0] !== '#b8c6d4') hasColor++;
    else noColor.push(n);
    if (FX.shapeOf(n) !== 'orb') hasShape++;
  });
  ok('色板覆盖率 ≥ 90%', hasColor / all.length >= 0.9,
    (hasColor + '/' + all.length + ' = ' + (hasColor / all.length * 100).toFixed(1) + '%; 无流派 ' + noColor.length + ' 只'));
  ok('名字造型命中率 ≥ 55%', hasShape / all.length >= 0.55,
    (hasShape + '/' + all.length + ' = ' + (hasShape / all.length * 100).toFixed(1) + '%'));
  console.log('    色板覆盖 ' + hasColor + '/' + all.length + '，名字造型 ' + hasShape + '/' + all.length);
  if (noColor.length) console.log('    无流派（兜底灰蓝）：' + noColor.slice(0, 12).join('、') + (noColor.length > 12 ? ' …共' + noColor.length + '只' : ''));
}

console.log('\n【4】日志解析（含真引擎真实日志）');
if (FX && FX.parse) {
  const p1 = FX.parse('【水箭蛊】对敌方单体造成50点伤害 → 50 伤害，敌剩 120');
  ok('解析【】格式', !!p1 && p1.gu === '水箭蛊' && p1.type === 'damage' && !p1.miss, JSON.stringify(p1));
  const p2 = FX.parse('【水箭蛊】对敌方单体造成50点伤害 闪避了这次攻击 miss');
  ok('解析 miss 标记', !!p2 && p2.miss === true);
  const p3 = FX.parse('熊力蛊 → 力量 +30，持续 5 回合');
  ok('解析无【】的旧蛊（熊力蛊）', !!p3 && p3.gu === '熊力蛊', JSON.stringify(p3));
  const p4 = FX.parse('月光蛊 → 80 伤害，敌剩 100');
  ok('解析旧蛊（月光蛊）', !!p4 && p4.gu === '月光蛊');
  ok('普攻不触发特效', FX.parse('你 普攻 → 25 伤害') === null);
  ok('非日志文本不触发', FX.parse('真元 +10') === null);
  /* v0.5.1：服务端 log() 落盘加的是「> 」前缀，真机日志就是这个形状 */
  const p5 = FX.parse('> 【月光蛊】→ 80 伤害，敌剩 100');
  ok('剥「> 」前缀后能解析（月光蛊）', !!p5 && p5.gu === '月光蛊' && p5.type === 'damage', JSON.stringify(p5));
  const p6 = FX.parse('> 【爆燃蛊】→ 灼烧 3 层，敌剩 100');
  ok('剥「> 」前缀后能解析（爆燃蛊）', !!p6 && p6.gu === '爆燃蛊', JSON.stringify(p6));
  ok('多重前缀也剥', !!FX.parse('>> 【水箭蛊】→ 50 伤害，敌剩 120'));

  const prof = E.makeSecretProfile('花酒传承', 3, 6000);
  const mu = { id: 'me', me: true, name: '我', hp: 6000, max: 6000, atk: 40, speed: 16, statuses: {} };
  const en = E.makeEnemy('boss', 6000, prof, 'e1'); en.name = '野猪'; en.id = 'e1'; en.speed = 9; en.statuses = {};
  const pl = { equipped: ['水箭蛊', '熊力蛊'], zhenyuan: 9999, zhenyuanMax: 9999, power: 40, dmgMul: 1,
    cooldowns: {}, buffs: {}, hots: {}, level: 4, zhuan: 8, fight: {} };
  const cx = { units: [mu, en], player: pl, target: 'e1', worldDays: 100, rng: () => 0.5, logs: [] };
  const logs = [].concat(
    E.resolvePlayerAction(cx, ['水箭蛊'], false, false).logs || [],
    E.resolvePlayerAction(cx, ['熊力蛊'], false, false).logs || []);
  const parsed = logs.map(FX.parse).filter(Boolean).map(x => x.gu);
  ok('真引擎日志可解析出水箭蛊', parsed.includes('水箭蛊'), logs.join(' ｜ '));
  ok('真引擎日志可解析出熊力蛊', parsed.includes('熊力蛊'), parsed.join('|'));
  console.log('    真实日志 ' + logs.length + ' 条 → 可播 ' + parsed.length + ' 条');
}

console.log('\n【5】渲染落点（假卡片，异步）');
const allyCard = mkNode('div');
allyCard.getBoundingClientRect = () => ({ left: 250, top: 300, width: 200, height: 70 });
const foeCard = mkNode('div');
foeCard.getBoundingClientRect = () => ({ left: 250, top: 80, width: 200, height: 70 });
document.querySelector = (sel) => (String(sel).indexOf('Ally') >= 0 ? allyCard : foeCard);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  if (!FX) { console.log('\n===== 特效 ' + pass + ' PASS / ' + fail + ' FAIL ====='); process.exit(1); }
  FX.clear();
  await sleep(80);
  const n0 = nodes.length;
  FX.play('水箭蛊');
  await sleep(150);
  const mine = nodes.slice(n0);
  const jet = mine.find(x => /fx-jet/.test(x.className || ''));
  ok('水箭蛊渲染出 fx-jet 元素', !!jet, mine.map(x => x.className).join(','));
  if (jet) {
    const pr = jet.style.props || {};
    ok('飞行起点=我的卡中心 (350,335)', pr['--x0'] === '350px' && pr['--y0'] === '335px', pr['--x0'] + ',' + pr['--y0']);
    ok('飞行终点=敌方卡中心 (350,115)', pr['--x1'] === '350px' && pr['--y1'] === '115px', pr['--x1'] + ',' + pr['--y1']);
    ok('朝上飞行 rot≈-90deg', parseFloat(pr['--rot']) < -80, pr['--rot']);
    ok('主色=水蓝', pr['--c1'] === '#3a9bff', pr['--c1']);
    ok('造型族=point（箭）', /g-point/.test(jet.className), jet.className);
    ok('同时挂了形状类 s-arrow（第 18 批）', /s-arrow/.test(jet.className), jet.className);
  }

  /* 队列是串行的：每个用例先清队列并等一拍，否则上一个的 pump 会把本次挤到后面 */
  FX.clear();
  await sleep(80);
  const n1 = nodes.length;
  FX.play('吞火蛊');
  await sleep(150);
  const ring = nodes.slice(n1).find(x => /fx-ring/.test(x.className || ''));
  ok('吞火蛊渲染出 fx-ring（绕自身一圈）', !!ring, nodes.slice(n1).map(x => x.className).join(','));

  FX.clear();
  await sleep(80);
  const n2 = nodes.length;
  FX.miss('水箭蛊');
  await sleep(150);
  const missEl = nodes.slice(n2).find(x => /fx-jet/.test(x.className || ''));
  ok('miss 仍走飞行（带偏折）', !!missEl);

  /* 第 1 批：新族落地渲染（每个用例先清队列，否则上一个的 pump 会把本次挤到后面） */
  FX.clear();
  await sleep(80);
  const n3 = nodes.length;
  FX.play('炸雷蛊');
  await sleep(170);
  const st = nodes.slice(n3).find(x => /fx-jet/.test(x.className || ''));
  ok('炸雷蛊渲染成 g-strike', !!st && /g-strike/.test(st.className), st && st.className);
  if (st) {
    const pr = st.style.props || {};
    ok('天降：起点压在目标上方 ≥100px', parseFloat(pr['--y0']) < parseFloat(pr['--y1']) - 100, pr['--y0'] + ' vs ' + pr['--y1']);
    ok('天降：雷柱不旋转（本身竖着）rot≈0', Math.abs(parseFloat(pr['--rot'])) < 1, pr['--rot']);
  }
  FX.clear();
  await sleep(80);
  const n4 = nodes.length;
  FX.play('水龙蛊');
  await sleep(170);
  const sp = nodes.slice(n4).find(x => /fx-jet/.test(x.className || ''));
  ok('水龙蛊渲染成 g-serpent', !!sp && /g-serpent/.test(sp.className), sp && sp.className);
  FX.clear();
  await sleep(80);
  const n5 = nodes.length;
  FX.play('爆蛋蛊');
  await sleep(170);
  const bl = nodes.slice(n5).find(x => /fx-jet/.test(x.className || ''));
  ok('爆蛋蛊渲染成 g-ball', !!bl && /g-ball/.test(bl.className), bl && bl.className);

  /* 第 2 批：增益环 / 护盾的质感 class */
  FX.clear();
  await sleep(80);
  const m1 = nodes.length;
  FX.play('清风轮蛊');
  await sleep(170);
  const rg = nodes.slice(m1).find(x => /fx-ring/.test(x.className || ''));
  ok('清风轮蛊渲染成 fx-ring k-wind', !!rg && /k-wind/.test(rg.className), rg && rg.className);
  FX.clear();
  await sleep(80);
  const m2 = nodes.length;
  FX.play('水壳蛊');
  await sleep(170);
  const eg = nodes.slice(m2).find(x => /fx-edge/.test(x.className || ''));
  ok('水壳蛊渲染成 fx-edge k-water', !!eg && /k-water/.test(eg.className), eg && eg.className);
  FX.clear();
  await sleep(80);
  const m3 = nodes.length;
  FX.play('炎心蛊');
  await sleep(170);
  const rf = nodes.slice(m3).find(x => /fx-ring/.test(x.className || ''));
  ok('炎心蛊（火道 buff）走火焰环', !!rf && /k-flame/.test(rf.className), rf && rf.className);

  /* 第 3 批：状态挂身（焚身蛊 = 灼烧） */
  FX.clear();
  await sleep(80);
  const p1 = nodes.length;
  FX.play('焚身蛊');
  await sleep(140);
  const dt = nodes.slice(p1).find(x => /fx-dot/.test(x.className || ''));
  ok('焚身蛊渲染成 fx-dot st-flame', !!dt && /st-flame/.test(dt.className), dt && dt.className);
  const badge = nodes.slice(p1).find(x => /fx-badge/.test(x.className || ''));
  ok('状态徽章带出「灼烧」', !!badge && badge.textContent === '灼烧', badge && badge.textContent);

  /* 第 4 批：召唤 / 驭兽 / 净化 / 侦测 */
  FX.clear();
  await sleep(80);
  const q2 = nodes.length;
  FX.play('草傀蛊');
  await sleep(140);
  ok('草傀蛊渲染成 fx-summon（魂柱）',
    !!nodes.slice(q2).find(x => /fx-summon/.test(x.className || '')),
    nodes.slice(q2).map(x => x.className).join(','));
  FX.clear();
  await sleep(80);
  const q3 = nodes.length;
  FX.play('驭兽蛊');
  await sleep(140);
  const ch2 = nodes.slice(q3).find(x => /fx-chain2/.test(x.className || ''));
  ok('驭兽蛊渲染成 fx-chain2（锁链）', !!ch2, nodes.slice(q3).map(x => x.className).join(','));
  if (ch2) ok('锁链长度=两卡距离（≥100px）', parseFloat(ch2.style.props['--w']) >= 100, ch2.style.props['--w']);
  FX.clear();
  await sleep(80);
  const q4 = nodes.length;
  FX.play('净水蛊');
  await sleep(140);
  ok('净水蛊渲染成 fx-clean（净化扫光）',
    !!nodes.slice(q4).find(x => /fx-clean/.test(x.className || '')),
    nodes.slice(q4).map(x => x.className).join(','));
  FX.clear();
  await sleep(80);
  const q5 = nodes.length;
  FX.play('蛇信蛊');
  await sleep(140);
  ok('蛇信蛊渲染成 fx-scan（侦测扫线）',
    !!nodes.slice(q5).find(x => /fx-scan/.test(x.className || '')),
    nodes.slice(q5).map(x => x.className).join(','));

  console.log('\n===== 特效 ' + pass + ' PASS / ' + fail + ' FAIL =====');
  process.exit(fail ? 1 : 0);
})();