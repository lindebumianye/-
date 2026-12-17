/* 测底图wang.js — v0.5.0 底图（草地 pattern + Wang 4-bit 16 格道路）验收
   跑法：node tools\测底图wang.js        （根目录、runtime 目录都能跑）
   口径：12 条单测 + 2 条集成断言。逻辑函数不重写，直接从 client.html 抽出
   computeMask / getTileIndex 执行，避免「测试和实现各写一套」。 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CLIENT = path.join(ROOT, 'server', 'client.html');
const CLIENTS = [
  'server/client.html',
  'styles/base/client.html',
  'app/src/main/assets/client.html',
  'runtime/android/app/src/main/assets/client.html',
  'runtime/server/client.html'
];
const ENGINES = [
  'engine.js',
  'runtime/engine.js',
  'runtime/android/app/src/main/assets/engine.js',
  'app/src/main/assets/engine.js'
];

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; fails.push(name); console.log('  FAIL  ' + name + (extra ? '  << ' + extra : '')); }
}

/* ---------- 抽客户端实现 ---------- */
const html = fs.readFileSync(CLIENT, 'utf8');
/* 客户端 QM_GROUND 整块源码（多条断言共用） */
const block = html.slice(html.indexOf('var CELL_W=128'), html.indexOf('QM_SETTINGS_JS_END'));
function extract(fnName) {
  const i = html.indexOf('function ' + fnName + '(');
  if (i < 0) throw new Error('client.html 里找不到 function ' + fnName);
  let depth = 0, started = false;
  for (let k = i; k < html.length; k++) {
    const ch = html[k];
    if (ch === '{') { depth++; started = true; }
    else if (ch === '}') { depth--; if (started && depth === 0) return html.slice(i, k + 1); }
  }
  throw new Error('function ' + fnName + ' 括号不闭合');
}
const GROUND_SRC = extract('computeMask') + '\n' + extract('getTileIndex');
function makeImpl(groundFn) {
  return new Function('ground', GROUND_SRC + '\nreturn {computeMask:computeMask,getTileIndex:getTileIndex};')(groundFn);
}

/* 用 3×3 汉字网格造一个「局部世界」，越界按草地 */
function fromMatrix(rows) {
  const h = rows.length, w = rows[0].length;
  return function (r, c) {
    if (r < 0 || c < 0 || r >= h || c >= w) return 0;
    return rows[r][c] ? 1 : 0;
  };
}
const X = 0, O = 1;

/* ---------- 引擎 ---------- */
const E = require(path.join(ROOT, 'engine.js'));
const W = E.WORLD;

/* ================= 单测 1~12 ================= */
console.log('\n[单测] 掩码与查表');

/* 1 全草地 → -1 */
{
  const impl = makeImpl(fromMatrix([[X, X, X], [X, X, X], [X, X, X]]));
  ok('01 全草地中心 computeMask=-1', impl.computeMask(1, 1) === -1, 'got ' + impl.computeMask(1, 1));
}

/* 2 孤立路 → 0 */
{
  const impl = makeImpl(fromMatrix([[X, X, X], [X, O, X], [X, X, X]]));
  ok('02 孤立路掩码=0', impl.computeMask(1, 1) === 0, 'got ' + impl.computeMask(1, 1));
}

/* 3~6 四个端点 1/2/4/8 */
{
  const cases = [
    ['03 北端点=1', [[X, O, X], [X, O, X], [X, X, X]], 1],
    ['04 东端点=2', [[X, X, X], [X, O, O], [X, X, X]], 2],
    ['05 南端点=4', [[X, X, X], [X, O, X], [X, O, X]], 4],
    ['06 西端点=8', [[X, X, X], [O, O, X], [X, X, X]], 8]
  ];
  for (const [name, m, want] of cases) {
    const impl = makeImpl(fromMatrix(m));
    ok(name, impl.computeMask(1, 1) === want, 'got ' + impl.computeMask(1, 1));
  }
}

/* 7 十字 = 15，直路 5 / 10 */
{
  const cross = makeImpl(fromMatrix([[X, O, X], [O, O, O], [X, O, X]]));
  const vert = makeImpl(fromMatrix([[X, O, X], [X, O, X], [X, O, X]]));
  const horz = makeImpl(fromMatrix([[X, X, X], [O, O, O], [X, X, X]]));
  ok('07 十字掩码=15', cross.computeMask(1, 1) === 15, 'got ' + cross.computeMask(1, 1));
  ok('08 竖直直路=5 / 水平直路=10',
    vert.computeMask(1, 1) === 5 && horz.computeMask(1, 1) === 10,
    'got ' + vert.computeMask(1, 1) + '/' + horz.computeMask(1, 1));
}

/* 9 越界按草地：engine.groundOf 越界返 0，且 client 的 ground() 走 groundOf */
{
  const out = [W.groundOf(-1, 0), W.groundOf(0, -1), W.groundOf(W.rows, 0), W.groundOf(0, W.cols)];
  ok('09 groundOf 越界返 0（边界不造假端点）', out.every(v => v === 0), 'got ' + JSON.stringify(out));
}

/* 10 查表：0~15 恒等，-1/16 越界 */
{
  const impl = makeImpl(fromMatrix([[X, X, X], [X, O, X], [X, X, X]]));
  let good = true;
  for (let m = 0; m < 16; m++) if (impl.getTileIndex(m) !== m) good = false;
  ok('10 getTileIndex 0~15 恒等、-1/16 返 -1',
    good && impl.getTileIndex(-1) === -1 && impl.getTileIndex(16) === -1);
}

/* 11 客户端接的是 groundOf，不是地名比对 */
ok('11 客户端 computeMask 走 GROUND.groundOf',
  /function ground\(r,c\)\{\s*var W=window\.E&&window\.E\.WORLD;\s*return \(W&&W\.groundOf\)\?W\.groundOf\(r,c\):0;/.test(html));

/* 12 资源与引用口径：扁平文件名 + 五张图规格 + json 元数据 */
{
  const hasTilesDir = /IMG_ROAD\s*=\s*'tiles\//.test(html) || /IMG_GRASS\s*=\s*'tiles\//.test(html);
  const flat = /IMG_ROAD='road_wang16\.png'/.test(html) && /IMG_GRASS='grass_tile\.png'/.test(html) &&
    /IMG_PAT='pat_terrain\.png'/.test(html) && /IMG_WALL='wall_wang16\.png'/.test(html) &&
    /IMG_EDGE='edge_wang16\.png'/.test(html);
  const dim = f => {
    const b = fs.readFileSync(path.join(ROOT, f));
    return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20);
  };
  const jsonP = path.join(ROOT, 'road_wang16.json');
  const meta = fs.existsSync(jsonP) ? JSON.parse(fs.readFileSync(jsonP, 'utf8')) : {};
  const got = {
    road: fs.existsSync(path.join(ROOT, 'road_wang16.png')) ? dim('road_wang16.png') : 'missing',
    wall: fs.existsSync(path.join(ROOT, 'wall_wang16.png')) ? dim('wall_wang16.png') : 'missing',
    edge: fs.existsSync(path.join(ROOT, 'edge_wang16.png')) ? dim('edge_wang16.png') : 'missing',
    grass: fs.existsSync(path.join(ROOT, 'grass_tile.png')) ? dim('grass_tile.png') : 'missing',
    pat: fs.existsSync(path.join(ROOT, 'pat_terrain.png')) ? dim('pat_terrain.png') : 'missing'
  };
  ok('12 五张图规格 + json 一致 + 扁平文件名',
    !hasTilesDir && flat &&
    got.road === '512x340' && got.wall === '512x544' && got.edge === '256x256' &&
    got.grass === '256x256' && got.pat === '1024x1024' &&
    meta.cellW === 128 && meta.cellH === 68 && meta.cols === 4 && meta.rows === 5 &&
    meta.order === 'row-major' && meta.surface && meta.surface.cols === 4 && meta.surface.rows === 4 &&
    meta.surface.order.length === 16 &&
    meta.bridge && meta.bridge['16'] && meta.wall && meta.wall.rows === 8 && meta.edge,
    JSON.stringify(got) + ' flat=' + flat + ' tilesDir=' + hasTilesDir);
}

/* ================= 集成断言 A/B ================= */
console.log('\n[集成] 真实地图口径');

const implReal = makeImpl(function (r, c) { return W.groundOf(r, c); });

/* A：17×17 视口内圈逐格算掩码，凡「某方向邻居越界」的位必须为 0 —— 用真实边界路格验证 */
{
  let bad = [];
  let checked = 0;
  for (let r = 0; r < W.rows; r++) {
    for (let c = 0; c < W.cols; c++) {
      if (W.groundOf(r, c) !== 1) continue;
      const m = implReal.computeMask(r, c);
      if (m < 0 || m > 15) { bad.push('range@' + r + ',' + c); continue; }
      if (r === 0 && (m & 1)) bad.push('N@' + r + ',' + c);
      if (c === W.cols - 1 && (m & 2)) bad.push('E@' + r + ',' + c);
      if (r === W.rows - 1 && (m & 4)) bad.push('S@' + r + ',' + c);
      if (c === 0 && (m & 8)) bad.push('W@' + r + ',' + c);
      checked++;
    }
  }
  ok('A 全图路格掩码 0~15 且边界不置位（checked=' + checked + '）', bad.length === 0,
    bad.slice(0, 5).join(' '));
}

/* B：groundOf 路格计数 == grid 里 ROAD_NAMES 计数 */
{
  const names = W.ROAD_NAMES;
  const set = names instanceof Set ? names : new Set(names);
  let byGrid = 0, byGround = 0;
  for (let r = 0; r < W.rows; r++) {
    for (let c = 0; c < W.cols; c++) {
      if (set.has(W.grid[r][c])) byGrid++;
      byGround += W.groundOf(r, c) ? 1 : 0;
    }
  }
  ok('B groundOf 路格 ' + byGround + ' == ROAD_NAMES 计数 ' + byGrid,
    byGround === byGrid && byGrid > 0, byGrid + ' vs ' + byGround);
}

/* ================= 结构护栏 ================= */
console.log('\n[结构护栏] 渲染器与同源');
{
  ok('C1 草地走 createPattern 整屏铺', /createPattern\(grass,'repeat'\)/.test(block) &&
    /fillGrass\(0,0,BOX\.w,BOX\.h\)/.test(block));
  ok('C2 clearRect 只在离屏切片里出现（绘制路径无 clearRect）',
    (block.match(/clearRect/g) || []).length === 1 &&
    /oc\.clearRect\(0,0,PAT_PERIOD,PAT_PERIOD\)/.test(block));
  ok('C3 ensure() 先判开关再建节点', /function ensure\(\)\{[^}]*if\(!onFlag\(\)\)return null;/.test(block));
  ok('C4 gapX/gapY 分开取', /columnGap/.test(block) && /rowGap/.test(block) &&
    /BOX\.cw\+BOX\.gapX/.test(block) && /BOX\.ch\+BOX\.gapY/.test(block));
  ok('C5 renderMap 零改动（视口从 .tile title 反推）',
    !/QM_GROUND\.setViewport/.test(html) &&
    /exec\(ts\[0\]\.title/.test(block) &&
    /TOP\.r=parseInt\(m\[1\]/.test(block) &&
    /new MutationObserver\(schedule\)/.test(block) &&
    /observe\(g,\{childList:true\}\)/.test(block));
  ok('C6 皮肤互斥：qingyan 先关 art 再开底图',
    /if\(v==='qingyan'\)\{[\s\S]{0,200}QM_TILE_ART\.off\(\)[\s\S]{0,120}QM_GROUND\.on\(\)/.test(html));
  ok('C7 启动恢复避开 art 皮肤', /qm_tile_art_on'\)!=='1'\)on\(\)/.test(html));
  ok('C7b 反向互斥：art 一开底图让位（不动 baseline 的 apply/off）',
    /function guard\(\)\{[\s\S]{0,220}data-qm-tile-art[\s\S]{0,200}off\(\);/.test(block) &&
    /attributeFilter:\['data-qm-tile-art'\]/.test(block));
  ok('C7c baseline 的 QM_TILE_ART.apply/off 零改动',
    /function apply\(id\)\{\n    if\(!SKINS\[id\]\)return false;\n    cur=id;on=true;/.test(html) &&
    /function off\(\)\{\n    on=false;cur=null;st\.textContent='';\n    R\.removeAttribute\('data-qm-tile-art'\)/.test(html));

  const h = f => require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
  const cs = CLIENTS.map(f => h(f));
  const es = ENGINES.map(f => h(f));
  ok('C8 5 份 client.html 同源', cs.every(x => x === cs[0]), cs.map(x => x.slice(0, 8)).join(','));
  ok('C9 4 份 engine.js 同源', es.every(x => x === es[0]), es.map(x => x.slice(0, 8)).join(','));
  ok('C10 资源 6 处落盘且内容一致', (function () {
    const dirs = ['', 'server', 'runtime', 'runtime/server', 'app/src/main/assets', 'runtime/android/app/src/main/assets'];
    for (const f of ['road_wang16.png', 'road_wang16.json', 'grass_tile.png', 'pat_terrain.png', 'wall_wang16.png', 'edge_wang16.png']) {
      const base = fs.readFileSync(path.join(ROOT, f));
      for (const d of dirs) {
        const p = path.join(ROOT, d, f);
        if (!fs.existsSync(p) || !fs.readFileSync(p).equals(base)) return false;
      }
    }
    return true;
  })());
}

/* ================= 第 8 批：全套地形分层 ================= */
console.log('\n[单测] 地表材质与墙/桥');
{
  /* D1~D8：surfaceOf 的类别映射（逐类断言，不重写实现，直接读 engine） */
  const S = W.SURFACE_NAMES;
  ok('D1 材质码表 16 档且名字对得上',
    S.length === 16 && S[0] === '草' && S[1] === '水' && S[2] === '竹' && S[3] === '岩' &&
    S[4] === '山体' && S[5] === '夯土' && S[6] === '石地' && S[7] === '暗土' && S[8] === '墙' &&
    S[9] === '竹深' && S[10] === '花' && S[11] === '林' && S[12] === '花深' && S[13] === '林深' &&
    S[14] === '青山' && S[15] === '木地');

  const sample = (pred) => {
    for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) if (pred(W.grid[r][c])) return [r, c];
    return null;
  };
  const cases = [
    ['D2 草地→0', '草地', 0],
    ['D3 黄龙江→1 水', '黄龙江', 1],
    ['D4a 桥→1 水（桥底是水）', '桥', 1],
    ['D4b 渡口→1 水（临水木栈码头）', '渡口', 1],
    ['D5 竹林→2 竹', '竹林', 2],
    ['D6 山岩→3 岩', '山岩', 3],
    ['D7 石墙→8 墙', '石墙', 8],
    ['D8 路→按邻居铺面（第 9 批：不再一律落草）', '路', null]
  ];
  for (const [name, tile, want] of cases) {
    const p = sample(t => t === tile);
    const got = p ? W.surfaceOf(p[0], p[1]) : 'no-cell';
    /* want=null：路格的铺面随所处街区变化，只要求是实心材质（3 岩 ~ 7 暗土） */
    if (want === null) ok(name, typeof got === 'number' && got >= 3 && got <= 7, 'got ' + got + ' @' + JSON.stringify(p));
    else ok(name, got === want, 'got ' + got + ' @' + JSON.stringify(p));
  }

  /* D9 类别映射：势力→5 夯土，禁地/危险→7 暗土，群山→4 山体，寨内建筑→15 木地 */
  ok('D9 类别映射（势力→5 / 禁地→7 / 群山→4 / 寨内建筑→15）',
    W.SURFACE_BY_CAT['势力'] === 5 && W.SURFACE_BY_CAT['禁地'] === 7 &&
    W.SURFACE_BY_CAT['危险'] === 7 && W.SURFACE_BY_CAT['群山'] === 4 &&
    W.SURFACE_BY_CAT['寨内建筑'] === 15);

  /* D9b 关键字映射：园林/竹林/荷塘/假山/摊棚/屋内各有落点，青茅山是青山不是灰山 */
  ok('D9b 关键字映射落地（青茅山→14 / 三城·竹林→2 / 荷塘→1 / 假山→3 / 棚户→5 / 家主阁→15）',
    W.surfaceOf(...(() => { for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) if (W.grid[r][c] === '青茅山') return [r, c]; return [0, 0]; })()) === 14 &&
    (() => {
      const probe = { '三城·竹林·01': 2, '三城·荷塘·01': 1, '绿树假山': 3, '商队棚户': 5, '家主阁': 15, '民居': 15 };
      for (const name in probe) {
        let got = -1;
        for (let r = 0; r < W.rows && got < 0; r++) for (let c = 0; c < W.cols; c++) {
          if (W.grid[r][c] === name) { got = W.surfaceOf(r, c); break; }
        }
        if (got !== probe[name]) { console.log('   D9b 失配 ' + name + ' 期望' + probe[name] + ' 实得' + got); return false; }
      }
      return true;
    })());

  /* D10 越界按草；三面同类的墙掩码正确 */
  ok('D10 surfaceOf 越界=0', W.surfaceOf(-1, 0) === 0 && W.surfaceOf(0, -1) === 0 &&
    W.surfaceOf(W.rows, 0) === 0 && W.surfaceOf(0, W.cols) === 0);

  /* D11~D12 墙/材质掩码（抽客户端实现来跑，避免两套逻辑） */
  const wsrc = extract('wallMask') + '\n' + extract('surfMask') +
    '\nreturn {wallMask:wallMask,surfMask:surfMask};';
  const impl2 = new Function('surface', wsrc)(function (r, c) {
    if (r < 0 || c < 0 || r >= 3 || c >= 3) return 8;
    return (r === 1 || c === 1) ? 8 : 0;
  });
  ok('D11 墙掩码=十字 15', impl2.wallMask(1, 1) === 15);
  const impl3 = new Function('surface', wsrc)(function (r, c) {
    if (r < 0 || c < 0 || r >= 3 || c >= 3) return 1;
    return (r === 0 && c === 1) ? 1 : 0;
  });
  ok('D12 材质边缘掩码：只有北侧同类 → 1', impl3.surfMask(0, 1, 1) === 1,
    'got ' + impl3.surfMask(0, 1, 1));

  /* D13 第 10 批：桥=原渡口木桥（横=东西=16，竖=南北=17；接桥定走向，单格桥看水向）；
     渡口→木栈码头 dockAt。RIVER_NAMES 是数组（不得写 .has）。 */
  ok('D13 桥木桥索引（横/东西=16，竖/南北=17）+ 渡口走 dockAt 不画贯通桥',
    /var bi=bd==='h'\?16:17;/.test(block) && /RN\.indexOf\(t\)>=0/.test(block) &&
    !/RIVER_NAMES(\.has|&&\s*W\.RIVER_NAMES\.has)/.test(block) &&
    /if\(nm==='渡口'\)\{\s*\/\*[^\n]*\n\s*dockAt\(P,r,c\);/.test(block));

  /* D14 图层顺序：地表→过渡→边→墙→路 */
  const order = ['surfAt(', 'edgeAt(', 'wallAt(', 'roadAt('].map(f => block.indexOf('    ' + f));
  ok('D14 drawCell 图层顺序 地表→边→墙→路',
    /function drawCell[\s\S]{0,220}surfAt[\s\S]{0,120}depthAt[\s\S]{0,110}edgeAt[\s\S]{0,80}wallAt[\s\S]{0,80}roadAt/.test(block));

  /* D15 材质 pattern 由 4 列 × 4 行的 256 材质图集切出来 */
  ok('D15 材质 pattern 4 列×4 行切片（256）',
    /PAT_CELL=256,PAT_COLS=4,PAT_ROWS=4/.test(block) &&
    /for\(var s=0;s<n;s\+\+\)/.test(block) &&
    /var sx=\(s%PAT_COLS\)\*PAT_CELL, sy=Math\.floor\(s\/PAT_COLS\)\*PAT_CELL/.test(block) &&
    /oc\.drawImage\(patImg,sx,sy,PAT_CELL,PAT_CELL,0,0,PAT_CELL,PAT_CELL\)/.test(block));

  /* D16 真实地图材质分布：16 类都有格子；墙 1004 = 石墙 528 + 城墙 265 + 寨墙 147 + 黑石城墙 64，
     青茅山 4365 落青山、寨内建筑 412 落木地，石地只剩街巷。
     第 13 批：地图布局恢复后青茅山 2076→4365、竹 1559→2151、竹深 117→99、花深 42→22、林深 118→88，期望值随之更新。 */
  const cnt = new Array(16).fill(0);
  for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) cnt[W.surfaceOf(r, c)]++;
  ok('D16 真实地图 16 档材质都有落点（墙 1004 / 青茅山 4365 / 木地 412 / 竹 2151 / 竹深 99 / 花深 22 / 林深 88）',
    cnt.every(v => v > 0) && cnt[8] === 1004 && cnt[14] === 4365 && cnt[15] === 412 &&
    cnt[2] === 2151 && cnt[9] === 99 && cnt[12] === 22 && cnt[13] === 88 &&
    cnt[1] + cnt[2] + cnt[3] + cnt[4] + cnt[5] + cnt[6] + cnt[7] + cnt[8] > 10000,
    cnt.join('/'));
}

console.log('\n[护栏] E 步：视口暗角与小地图口径');
{
  const vigRule = (html.match(/html\[data-qm-ground="1"\] #mapCard::after\{[\s\S]{0,320}?\}/) || [''])[0];
  ok('E1a 暗角只挂 data-qm-ground=1 且不吃事件',
    /data-qm-ground="1"\] #mapCard::after/.test(vigRule) && /pointer-events:none/.test(vigRule),
    vigRule.slice(0, 60));
  ok('E1b 暗角不进 #mapGrid（grid 元素自身不加伪元素）',
    !/#mapGrid::?(after|before)/.test(html) && !/#mapGrid::?(after|before)/.test(block),
    '（baseline 本就给 #mapGrid 设 position:relative 供装饰半格，非暗角所需）');
  ok('E1c 叠层在格子之上且随圆角裁切', /z-index:2/.test(vigRule) && /border-radius:inherit/.test(vigRule));
  const m = html.match(/data-qm-ground="1"\]\{--qm-vig:([\d.]+)\}/);
  const vig = m ? parseFloat(m[1]) : NaN;
  ok('E1d 强度用变量且不超过 0.14', vig > 0 && vig <= 0.14, 'vig=' + (m ? m[1] : 'missing'));
  const cssBlock = html.slice(html.indexOf('id="qmSettingsCss"'), html.indexOf('QM_SETTINGS_CSS_END'));
  ok('E1e 暗角 CSS 写在 qmSettingsCss 块内（不新增 style id）',
    cssBlock.indexOf('#mapCard::after') > 0);

  ok('E2 小地图仍是 baseline：mmColor 未改、无 QM_GROUND.COLORS 引用',
    /function mmColor\(t,ex\)\{[\s\S]{0,900}?return '#1b241d';/.test(html) &&
    !/QM_GROUND\.COLORS/.test(html) && !/MM_CACHE\.(base)?\s*=\s*null;\s*\/\/\s*qm/.test(html));

  /* E3：canvas 已用 CSS 定位到 content box，绘制必须用画布本地坐标。
     再叠 BOX.x/BOX.y 会让整层右下平移（实测半格宽 + 一格高），实景截图才能看出来。 */
  const cr = (block.match(/function cellRect\(i,j\)\{[\s\S]{0,400}?\n  \}/) || [''])[0];
  const crCode = cr.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok('E3 绘制用画布本地坐标（cellRect 不叠 BOX.x/BOX.y）',
    cr.length > 0 && !/BOX\.[xy]\s*\+/.test(crCode) &&
    /x:j\*\(BOX\.cw\+BOX\.gapX\)/.test(crCode) && /y:i\*\(BOX\.ch\+BOX\.gapY\)/.test(crCode),
    crCode.replace(/\s+/g, ' ').slice(0, 90));
}

/* ---------- 极简 PNG 解码（8bit RGBA，非隔行）：G/H 共用，只为取像素做回归 ---------- */
const zlib = require('zlib');
function readPNG(file) {
    const b = fs.readFileSync(path.join(ROOT, file));
    let i = 8, w = 0, h = 0, idat = [];
    while (i < b.length) {
      const len = b.readUInt32BE(i), type = b.toString('ascii', i + 4, i + 8);
      const data = b.slice(i + 8, i + 8 + len);
      if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); }
      else if (type === 'IDAT') idat.push(data);
      else if (type === 'IEND') break;
      i += 12 + len;
    }
    const raw = zlib.inflateSync(Buffer.concat(idat));
    const stride = w * 4, out = Buffer.alloc(stride * h);
    let prev = Buffer.alloc(stride);
    for (let y = 0; y < h; y++) {
      const ft = raw[y * (stride + 1)];
      const line = raw.slice(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
      const cur = Buffer.alloc(stride);
      for (let x = 0; x < stride; x++) {
        const a = x >= 4 ? cur[x - 4] : 0, bb = prev[x], c = x >= 4 ? prev[x - 4] : 0;
        let v = line[x];
        if (ft === 1) v += a;
        else if (ft === 2) v += bb;
        else if (ft === 3) v += (a + bb) >> 1;
        else if (ft === 4) {
          const pp = a + bb - c, pa = Math.abs(pp - a), pb = Math.abs(pp - bb), pc = Math.abs(pp - c);
          v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? bb : c);
        }
        cur[x] = v & 255;
      }
      cur.copy(out, y * stride); prev = cur;
    }
    return { w, h, px: (x, y) => { const o = (y * w + x) * 4; return [out[o], out[o + 1], out[o + 2], out[o + 3]]; } };
}

/* ---------- G：正方形图格 / 石板路 / 城墙细节 / 贴图层 ---------- */
(function () {
  /* G1：正方形 —— CSS 覆盖 + 自适应方形盒子 */
  const sq = (html.match(/data-qm-ground="1"\] #mapGrid \.tile\{[\s\S]{0,700}?\n  aspect-ratio/) || [''])[0] +
    (html.match(/data-qm-ground="1"\] #mapGrid \.tile\{[\s\S]{0,900}?\}/) || [''])[0];
  ok('G1a .tile 在底图作用域内被压成 1:1', /aspect-ratio:1\/1!important/.test(sq), sq.replace(/\s+/g, ' ').slice(0, 80));
  const fit = (block.match(/function fitSquare\(g\)\{[\s\S]{0,14000}?\n  \}/) || [''])[0];
  ok('G1b fitSquare 按真实行列把整块收进卡片且等分',
    /Math\.min\(/.test(fit) &&
    /setProperty\('width',(?:w\+'px'|'100%'),'important'\)/.test(fit) &&
    /setProperty\('height',h\+'px','important'\)/.test(fit) &&
    /grid-template-columns','repeat\('\+(cols|n)\+','\+(cell|side)\+'px\)'/.test(fit) &&
    /grid-template-rows','repeat\('\+(rows|n)\+','\+(cell|side)\+'px\)'/.test(fit), fit.replace(/\s+/g, ' ').slice(0, 90));
  /* G1c：layout 里必须先收敛方形、再读 getComputedStyle/getBoundingClientRect 量几何。
     v0.5.7 在两者之间插了「尺寸没变就走缓存」的快路径，所以不再按相邻两行断言。 */
  ok('G1c layout 先做方形收敛再量几何',
    /function layout\(\)\{[\s\S]{0,900}?fitSquare\(g\);[\s\S]{0,900}?getComputedStyle\(/.test(block));
  /* G1d：v0.5.7 起只能有一套方形实现。文件尾部若再自己写 width/height，
     就会和模块内 fitSquare 互相覆盖 → 图格变长方形 + 每步重排（真机实测卡顿根因）。 */
  const tailSq = (html.match(/function gridSquare\([^)]*\)\{[\s\S]{0,600}?\n  \}/) || [''])[0];
  ok('G1d 尾部 gridSquare 不再自己写宽高（单一方形实现）',
    tailSq.length > 0 &&
    !/style\.(setProperty\('width'|width\s*=)/.test(tailSq) &&
    !/grid-template-columns/.test(tailSq) &&
    /fitSquare/.test(tailSq), tailSq.replace(/\s+/g, ' ').slice(0, 90));

  /* G2：石板路 —— 路面取色必须中性灰（旧土路 r-b≈12），且能数出板缝明暗差 */
  const road = readPNG('road_wang16.png');
  const cw = 128, ch = 68;
  function cellPix(atlas, idx, out) {
    const cx = (idx % 4) * cw, cy = Math.floor(idx / 4) * ch;
    for (let y = 4; y < ch - 4; y++) for (let x = cx + 34; x < cx + cw - 34; x++) {
      const p = atlas.px(x, cy + y);
      if (p[3] > 200) out.push(p);
    }
    return out;
  }
  const rp = cellPix(road, 15, []);
  const avg = k => Math.round(rp.reduce((s, p) => s + p[k], 0) / rp.length);
  const rAvg = avg(0), bAvg = avg(2);
  ok('G2a 路面是石板灰（|R-B|<=8 且 86<=R<=124）',
    Math.abs(rAvg - bAvg) <= 8 && rAvg >= 86 && rAvg <= 124, 'R=' + rAvg + ' B=' + bAvg);
  let lo = 255, hi = 0;
  for (const p of rp) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
  ok('G2b 石板明暗有层次（R 极差>=16，能看出板与缝）', hi - lo >= 16, 'lo=' + lo + ' hi=' + hi);

  /* G3：城墙 —— 整格铺面后，垛口暗齿长在外沿（y 6~13 的齿带），沿一段横墙顶边数明暗交替 */
  const wall = readPNG('wall_wang16.png');
  const wm = 10;                                   /* 东西向连通墙：南北两侧闭合 */
  const wx = (wm % 4) * cw, wy = Math.floor(wm / 4) * ch;
  const band = [];
  for (let x = wx + 46; x < wx + 82; x++) band.push(wall.px(x, wy + 6)[0]);
  let runs = 1;
  for (let k = 1; k < band.length; k++) if (Math.abs(band[k] - band[k - 1]) > 40) runs++;
  ok('G3 城墙外沿有垛口明暗齿（>=3 段明暗交替）', runs >= 3, 'runs=' + runs);

  /* G4：贴图层 —— 图集齐全、精灵有内容、绘制顺序在路之后 */
  const deco = readPNG('deco_atlas.png');
  let filled = 0;
  for (let c = 0; c < 8; c++) {
    let a = 0;
    for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) if (deco.px(c * 64 + x, y)[3] > 40) a++;
    if (a > 40) filled++;
  }
  ok('G4a 装饰图集 8 格里至少 7 格有实体', deco.w === 512 && deco.h === 64 && filled >= 7, 'filled=' + filled);
  ok('G4b drawCell 顺序 路→贴图（贴图压在最上）',
    /roadAt\(i,j,r,c\);\n    decoAt\(i,j,r,c\);/.test(block));
  ok('G4c 贴图选择有材质与地名两条来源',
    /nm\.indexOf\('竹'\)>=0\|\|s===2\|\|s===9/.test(block) &&
    /nm\.indexOf\('林'\)>=0\|\|s===11\|\|s===13/.test(block) && /return p<45\?5:-1;/.test(block));
  ok('G4d deco_atlas.png 6 处落盘且一致', (function () {
    const dirs = ['', 'server', 'runtime', 'runtime/server', 'app/src/main/assets', 'runtime/android/app/src/main/assets'];
    const base = fs.readFileSync(path.join(ROOT, 'deco_atlas.png'));
    for (const d of dirs) {
      const q = path.join(ROOT, d, 'deco_atlas.png');
      if (!fs.existsSync(q) || !fs.readFileSync(q).equals(base)) return false;
    }
    return true;
  })());
  /* G5：浅/深过渡层（第 12 批，按格距压暗） */
  ok('G5a 浅深过渡认三族深档（竹深9 / 花深12 / 林深13）',
    /return s===9\|\|s===12\|\|s===13;/.test(block) &&
    /if\(s===2\)return '12,26,12';/.test(block) &&
    /if\(s===10\)return '8,16,34';/.test(block) && /if\(s===11\)return '10,20,8';/.test(block));
  ok('G5b drawCell 顺序 地表→过渡→压边', /surfAt\(i,j,r,c\);\n    depthAt\(i,j,r,c\);[\s\S]{0,90}edgeAt\(i,j,r,c\);/.test(block));
  ok('G5c 过渡只覆盖两格、近处浓远处淡、深处不再叠',
    /if\(m>3\)return false;/.test(block) && /\(m===1\)\?0\.30:\(\(m===2\)\?0\.19:0\.09\)/.test(block) &&
    /if\(isDeepSurf\(s\)\)return false;/.test(block) && /function bleedAt\(/.test(block));
})();

/* ---------- H：地名短名 / 路格铺面 / 墙体连续（第 9 批） ---------- */
(function () {
  /* 短名：直接从 client.html 抽出 EXACT + shortName 执行，避免测试另写一套 */
  const si = html.indexOf('var EXACT={');
  const sj = html.indexOf('function applyShortNames');
  ok('H0 客户端有短名块（导出 QM_SHORTNAME）', si > 0 && sj > si && /window\.QM_SHORTNAME=\{/.test(html));
  const shortName = new Function(html.slice(si, sj) + '\nreturn shortName;')();

  /* H1a：全量地名短名都 ≤5 字、不带中点、不为空 */
  const names = new Set();
  for (const row of W.grid) for (const t of row) if (t) names.add(t);
  const bad = [];
  for (const n of names) {
    const s = shortName(n);
    if (!s || [...s].length > 5 || s.indexOf('·') >= 0) bad.push(n + '->' + s);
  }
  ok('H1a 全量 ' + names.size + ' 个地名短名都 ≤5 字且无中点', bad.length === 0, bad.slice(0, 4).join(' '));

  /* H1b：用户点名的几条 */
  ok('H1b 四城·风月区·01→风月区 / 黄龙江入海口·深处→入海口深处 / 高转蛊虫商铺→高转蛊铺',
    shortName('四城·风月区·01') === '风月区' &&
    shortName('黄龙江入海口·深处') === '入海口深处' &&
    shortName('二城·高转蛊虫商铺·01') === '高转蛊铺' &&
    shortName('罗家·天蓝山·深处') === '天蓝山深处' &&
    shortName('草地') === '草地',
    [shortName('四城·风月区·01'), shortName('黄龙江入海口·深处'), shortName('二城·高转蛊虫商铺·01')].join(' '));

  /* H1c：只改文字，title 与数据一个字不动 —— 装饰选图与 art 皮肤都靠 title 认图 */
  const snBlock = html.slice(si, html.indexOf('QM_SETTINGS_JS_END'));
  ok('H1c 短名只写 textContent，不碰 title/NAMES/grid',
    /el\.textContent=s/.test(snBlock) && !/\.title\s*=/.test(snBlock) && !/NAMES/.test(snBlock) &&
    !/WORLD\.grid/.test(snBlock) &&
    /d\.title='r'\+r\+'c'\+c\+' '\+\(t\|\|'空白'\)/.test(html));

  /* H2：路格一定拿到实心铺面（不再一律草）——「石板路中间夹半个草」的根因 */
  let roadAll = 0, roadZero = 0, cityRoad = 0, cityBad = 0;
  for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) {
    if (!W.groundOf(r, c)) continue;
    roadAll++;
    const s = W.surfaceOf(r, c);
    if (s === 0) roadZero++;
    /* 第 13 批：商家城 32×32 矩形恢复后位于 r229..260 × c356..387（此前旧坐标 r181..189 / c88..96 已空） */
    if (r >= 229 && r <= 260 && c >= 356 && c <= 387) { cityRoad++; if (s < 5) cityBad++; }
  }
  ok('H2 全图 ' + roadAll + ' 个路格都有铺面（不再落回草）', roadAll > 0 && roadZero === 0, 'zero=' + roadZero);
  ok('H2b 商家城街巷铺的是石地(6)', cityRoad > 0 && cityBad === 0, cityRoad + ' 格 bad=' + cityBad);

  /* H3：墙体整格铺面 —— mask=0 的四角必须有实体（旧版只画中间 43×43 小方块，零散墙成小方点） */
  const wa = readPNG('wall_wang16.png');
  const solid = (x, y) => wa.px(x, y)[3] > 200;
  ok('H3 墙体整格铺满（mask=0 四角都有实体）',
    wa.w === 512 && wa.h === 544 &&
    solid(2, 2) && solid(125, 2) && solid(2, 65) && solid(125, 65) &&
    solid(2, 4 * 68 + 2) && solid(125, 7 * 68 + 65));

  /* H4：两组墙分得开 —— 行 0~3 城墙带垛口（明暗交替 ≥3），行 4~7 山野石墙不加齿 */
  const runsOf = (row, x0, x1, y) => {
    let n = 1, prev = wa.px(x0, row * 68 + y)[0];
    for (let x = x0 + 1; x < x1; x++) {
      const v = wa.px(x, row * 68 + y)[0];
      if (Math.abs(v - prev) > 40) n++;
      prev = v;
    }
    return n;
  };
  const cityRuns = runsOf(2, 46, 82, 6);          /* 行 2 = 城墙组 mask 10（南北闭合） */
  const fieldRuns = runsOf(6, 46, 82, 6);         /* 行 6 = 石墙组 mask 10 */
  ok('H4 城墙有垛口、石墙无垛口（靠垛口区分两类墙）',
    cityRuns >= 3 && fieldRuns < 3, 'city=' + cityRuns + ' field=' + fieldRuns);

  /* H5：客户端按地名分组取墙，且路格有兜底铺面（第 10 批：s<0 判定，草也走 texture） */
  ok('H5 客户端按「石墙」选行组 + surfAt 有路格兜底',
    /var grp=\(nm==='石墙'\)\?4:0;/.test(block) &&
    /sy=\(grp\+Math\.floor\(m\/4\)\)\*CELL_H/.test(block) &&
    /if\(s<0&&ground\(r,c\)===1\)s=roadBed\(r,c\);/.test(block));

  /* H6：只走对角的墙格（全图 83 格）必须补三角桥，否则阶梯段看着断 */
  let diagOnly = 0;
  for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) {
    if (W.surfaceOf(r, c) !== 8) continue;
    const around = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    const cross = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    if (cross.some(([dr, dc]) => W.surfaceOf(r + dr, c + dc) === 8)) continue;
    if (around.some(([dr, dc]) => W.surfaceOf(r + dr, c + dc) === 8)) diagOnly++;
  }
  ok('H6 全图 ' + diagOnly + ' 个只走对角的墙格都有三角桥',
    diagOnly > 0 &&
    /if\(m===0\)\{/.test(block) && /diagBridge\(P,grp,dm\)/.test(block) &&
    /function wallDiag\(r,c\)/.test(block) && /ctx\.clip\(\)/.test(block));

  /* H7：base 的 12px 格间隙会把底图拆成一块块，缝里露草 —— 底图作用域必须归零 */
  ok('H7 底图作用域内 #mapGrid 格间隙归零（缝里不再露草）',
    /html\[data-qm-ground="1"\] #mapGrid\{[^}]*gap:0!important[^}]*column-gap:0!important/.test(html));
/* H8：植被按名点名（第 10 批）—— 竹/竹深/花/林 各走各的码，不靠类别笼统兜底 */
  {
    const byName = W.SURFACE_BY_NAME || {};
    const bad = [];
    for (const [nm, want] of Object.entries(byName)) {
      let hit = null;
      for (let r = 0; r < W.rows && !hit; r++) for (let c = 0; c < W.cols; c++) {
        if (W.grid[r][c] === nm) { hit = [r, c]; break; }
      }
      if (!hit) continue;                       /* 地名不在图上就跳过 */
      const got = W.surfaceOf(hit[0], hit[1]);
      if (got !== want) bad.push(nm + ':' + got + '≠' + want);
    }
    ok('H8 名点材质映射全对（竹2/竹深9/花10/花深12/林11/林深13/石林3/草甸0）',
      bad.length === 0 && byName['竹林'] === 2 && byName['竹林深处'] === 9 &&
      byName['月兰花海'] === 10 && byName['月兰花海·深处'] === 12 &&
      byName['野松林'] === 11 && byName['野松林·深处'] === 13, bad.join(','));
  }

  /* H9：材质纹理按世界坐标锚定 —— 竹竿/树冠跟着地图走，不糊成屏幕壁纸 */
  ok('H9 材质取样按世界坐标定相位（视口平移量取模）',
    /var pw=BOX\.cw\+BOX\.gapX, ph=BOX\.ch\+BOX\.gapY;/.test(block) &&
    /var dx=\(\(TOP\.c\*pw\)%PAT_PERIOD\+PAT_PERIOD\)%PAT_PERIOD;/.test(block) &&
    /ctx\.translate\(dx,dy\);\n    ctx\.fillStyle=p;\n    ctx\.fillRect\(P\.x-1-dx,P\.y-1-dy,BOX\.cw\+2,BOX\.ch\+2\);/.test(block));

  /* H10：竹子贴图降密（连片纹理打底，竹丛只零星点），深处比浅处密 */
  ok('H10 竹丛贴图降为 26% / 竹林深处 38%',
    /return p<\(\(s===9\)\?38:26\)\?0:-1;/.test(block) &&
    !/if\(s===2\)return p<70\?0:-1;/.test(block));

  /* H11：256 单块拼成 2×2 镜像周期块（512），重复周期从 7 格翻到 14 格，消除可见格纹 */
  ok('H11 材质周期块 512 走 2×2 镜像拼接',
    /var PAT_PERIOD=512;/.test(block) &&
    /oc\.setTransform\(-1,0,0,1,PAT_CELL\*2,0\)/.test(block) &&
    /oc\.setTransform\(1,0,0,-1,0,PAT_CELL\*2\)/.test(block) &&
    /oc\.setTransform\(-1,0,0,-1,PAT_CELL\*2,PAT_CELL\*2\)/.test(block) &&
    /off\.width=PAT_PERIOD; off\.height=PAT_PERIOD;/.test(block));
})();
if (fail) { console.log('失败项：' + fails.join(' | ')); process.exit(1); }