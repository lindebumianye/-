// v0.5.0 客户端「洞府面板」回归：最小 DOM 桩跑追加块，
// 验证 建府 / 灵田 / 打坐 / 搬家 / 拜访 / 灵植白名单 / 洞府默认隐藏 的整条交互链路。
// v0.5.2 起：地图不再挂「府」角标（洞府默认隐藏），地图格子的点击不再被吞。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const P = path.join(__dirname, '..', 'styles', 'base', 'client.html');
const html = fs.readFileSync(P, 'utf8');
const MARK = '// ===== 洞府面板 v0.5.0 补丁';
const A = html.indexOf(MARK);
const STOP = html.indexOf('// ===== 秘境入口 v0.5.1 补丁');
const B = STOP > A ? STOP : html.indexOf('// ===== QM_SETTINGS_JS_END =====');
if (A < 0 || B < 0 || B < A) { console.error('FAIL 找不到洞府补丁块'); process.exit(1); }
const CODE = html.slice(A, B);
const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '调参.json'), 'utf8'));
const D = TUNING.洞府;

let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + x : '')); } };

// ---- 最小 DOM ----
const registry = {};
class Node {
  constructor(tag) {
    this.tagName = tag; this.id = ''; this.className = ''; this.title = ''; this.tabIndex = 0;
    this.style = {}; this.children = []; this._html = ''; this.textContent = '';
    this.attrs = {}; this.handlers = {}; this.parentNode = null;
    const self = this;
    this.classList = {
      _s: new Set(),
      add(c) { this._s.add(c); self.className = Array.from(this._s).join(' '); },
      remove(c) { this._s.delete(c); self.className = Array.from(this._s).join(' '); },
      contains(c) { return this._s.has(c); }
    };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this._html = String(v);
    const re = /id="([^"]+)"/g; let m;
    while ((m = re.exec(this._html))) {
      const id = m[1];
      if (!registry[id]) { const n = new Node('div'); n.id = id; registry[id] = n; }
    }
  }
  addEventListener(t, fn) { this.handlers[t] = fn; }
  appendChild(n) { this.children.push(n); n.parentNode = this; if (n.id) registry[n.id] = n; return n; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); registry[this.id] = this; } }
  getAttribute(k) { return this.attrs[k] != null ? this.attrs[k] : null; }
}
const body = new Node('body');
const mapGrid = new Node('div'); mapGrid.id = 'mapGrid'; registry['mapGrid'] = mapGrid;
const tilebar = new Node('div'); tilebar.id = 'tilebar'; registry['tilebar'] = tilebar;
const tbCell = new Node('div'); tilebar.appendChild(tbCell);
const document = {
  body,
  createElement: t => new Node(t),
  getElementById: id => registry[id] || null,
  addEventListener: () => {},
  querySelector: () => null,
  querySelectorAll: () => []
};
let moCb = null;
class MutationObserverStub { constructor(cb) { moCb = cb; } observe() {} }
const sent = [];
const timers = [];
let tick = () => {};
function flush() { timers.forEach(f => { try { f(); } catch (e) {} }); }
const PLANTABLE = ['九叶生机草', '知心草'];
const sandbox = {
  document,
  MutationObserver: MutationObserverStub,
  window: {
    send: o => sent.push(o), me: null, cfg: { tuning: TUNING, estatePlantable: PLANTABLE },
    GU_CRAFT_DATA: { 材料: { '兽皮': { T: 1 }, '星砂': { T: 2 }, '元石': { T: 3 }, '九叶生机草': { T: 1 } } }
  },
  setInterval: (fn) => { timers.push(fn); tick = fn; return 1; }, clearInterval: () => {},
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; },
  console, String, Number, Object, Array, Math, JSON, Date, RegExp, Boolean
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(CODE, sandbox);

const btn = registry['qmEstateBtn'];
const mask = registry['qmEstateMask'];
const closeBtn = registry['qmEstateClose'];
const bodyBox = registry['qmEstateBody'];
ok(!!btn && !!mask && !!closeBtn && !!bodyBox, '按钮 / 遮罩 / 关闭键 / 内容区都建出来了', Object.keys(registry).join(','));
ok(btn && btn.textContent === '洞 府', '按钮文案是「洞 府」');
ok(btn && btn.handlers.click, '按钮绑了 click');
ok(btn && btn.parentNode === tbCell, '府按钮挂在「本格地形」一列里（不再左侧悬浮）');
ok(!!registry['qmEstateHere'], '本格地形旁建了洞府提示行');

// 未登录
btn.handlers.click();
ok(mask.classList.contains('on'), '点击后遮罩打开');
ok(/还没连上服务端/.test(bodyBox.innerHTML), '没连上玩家档 → 空态文案', bodyBox.innerHTML.slice(0, 60));

// 无府：可建
sandbox.window.me = {
  accountId: 'a1', nick: '甲', mapR: 5, mapC: 5, inventory: {},
  estate: null, nearEstates: [], estateSite: { ok: true, why: '', 地块: '草地', r: 5, c: 5 }
};
btn.handlers.click(); btn.handlers.click();   // 关再开 → 触发 render
let H = bodyBox.innerHTML;
ok(/可建洞府/.test(H) && /在 此 建 府/.test(H), '可建地块 → 显示建府按钮', H.slice(0, 100));
ok(/草地/.test(H) && /r5c5/.test(H), '显示脚下地块与坐标');

// 无府：不可建
sandbox.window.me.estateSite = { ok: false, why: '寨内功能区不能建府', 地块: '寨门', r: 66, c: 120 };
btn.handlers.click(); btn.handlers.click();
H = bodyBox.innerHTML;
ok(/不可建府/.test(H) && /寨内功能区不能建府/.test(H), '不可建地块 → 显示原因');

// 有府：灵田 / 打坐 / 搬家
sandbox.window.me.estate = {
  r: 5, c: 5, name: '青茅小筑', 主人: '甲', 地块: '草地',
  灵田: [
    { i: 0, 空: false, 材料: '兽皮', 档位: 1, 剩余分钟: 12, 成熟: false },
    { i: 1, 空: false, 材料: '星砂', 档位: 2, 剩余分钟: 0, 成熟: true }
  ],
  今日已收: 1, 每日上限: D.每日收获上限, 搬迁冷却天: D.搬迁冷却天,
  可搬家: false, 搬家剩余小时: 100
};
sandbox.window.me.inventory = { '兽皮': 3, '星砂': 1, '元石': 5, '九叶生机草': 2 };
sandbox.window.me.nearEstates = [
  { r: 9, c: 9, name: '乙的洞府', nick: '乙', id8: 'b1', 我的: true },
  { r: 6, c: 6, name: '丙的洞府', nick: '丙', id8: 'c1', 我的: false, 受邀: true }
];
btn.handlers.click(); btn.handlers.click();
H = bodyBox.innerHTML;
ok(/青茅小筑/.test(H) && /草地/.test(H) && /主人 甲/.test(H), '府信息：名 / 地块 / 主人');
ok(/第 1 格 · 兽皮/.test(H) && /T1/.test(H), '灵田第 1 格显示材料与档位');
ok(/约 12 分钟/.test(H), '未成熟显示剩余分钟');
ok(/已成熟/.test(H) && /收 获/.test(H), '成熟格显示「收获」');
ok(/今日已收 1 \/ 2/.test(H), '今日已收 / 上限', H.match(/今日已收[^<]*/) && H.match(/今日已收[^<]*/)[0]);
ok(/搬家冷却 100h/.test(H), '冷却中按钮文案带剩余小时');
ok(/搬 家<\/button>|disabled/.test(H), '冷却中搬家按钮 disabled');
ok(/灵田按现实时间生长/.test(H) && /30/.test(H) && /90/.test(H), '底部提示读调参生长时间');
ok(/打坐/.test(H), '有打坐入口');
ok(/受邀的洞府/.test(H), '附近列表改成「受邀的洞府」口径');
ok(/丙的洞府/.test(H) && !/乙的洞府/.test(H), '附近洞府只列别人的（不含自己）');
ok(!/undefined/.test(H), '渲染结果里没有 undefined');

// 点打坐
function clickAct(attrs) {
  const t = new Node('button');
  t.className = 'qmEtBtn';
  for (const k in attrs) t.attrs[k] = attrs[k];
  t.parentNode = bodyBox;
  bodyBox.handlers.click.call(bodyBox, { target: t, stopPropagation() {}, preventDefault() {} });
  return t;
}
sent.length = 0;
clickAct({ 'data-act': 'meditate' });
ok(sent.length === 1 && sent[0].type === 'estate_meditate', '点打坐 → estate_meditate', JSON.stringify(sent));

// 点收获（第 2 格）
sent.length = 0;
clickAct({ 'data-act': 'harvest', 'data-slot': '1' });
ok(sent.length === 1 && sent[0].type === 'estate_harvest' && sent[0].slot === 1,
  '点收获 → estate_harvest slot=1', JSON.stringify(sent));

// 点播种 → 种子选择只列「灵植白名单」里的材料
sent.length = 0;
clickAct({ 'data-act': 'seed', 'data-slot': '0' });
H = bodyBox.innerHTML;
ok(/选种子/.test(H) && /第 1 格/.test(H), '点播种 → 进入种子选择');
ok(/九叶生机草/.test(H), '种子列表列出白名单里的灵植');
ok(!/data-mat="兽皮"/.test(H), '兽皮不进种子列表（不是灵植）');
ok(!/data-mat="星砂"/.test(H), '矿砂不进种子列表');
ok(/灵植/.test(H), '文案标明只收灵植');

// 点种子 → estate_plant
sent.length = 0;
clickAct({ 'data-act': 'plant', 'data-mat': '九叶生机草' });
ok(sent.length === 1 && sent[0].type === 'estate_plant' && sent[0].mat === '九叶生机草' && sent[0].slot === 0,
  '点种子 → estate_plant slot/mat', JSON.stringify(sent));

// 点拜访
sent.length = 0;
clickAct({ 'data-act': 'visit', 'data-r': '6', 'data-c': '6' });
ok(sent.length === 1 && sent[0].type === 'estate_visit' && sent[0].r === 6 && sent[0].c === 6,
  '点附近洞府 → estate_visit r/c', JSON.stringify(sent));

// ---- v0.5.3：地图角标改回「纯 class」口径（自己的 + 受邀的才标）----
const t1 = new Node('div'); t1.className = 'tile grass'; t1.title = 'r6c6 草地';
const t2 = new Node('div'); t2.className = 'tile grass'; t2.title = 'r1c1 草地';
mapGrid.children = [t1, t2];
ok(!!moCb, '地图容器挂了 MutationObserver（只做 class 增删，不 append 节点）');

sandbox.window.me = Object.assign({}, sandbox.window.me, {
  viewport: { r0: 6, c0: 6, grid: [['草地', '草地'], ['草地', '草地']] },
  nearEstates: [{ r: 6, c: 6, name: '我的府', nick: '我', id8: 'a1', 我的: true, 受邀: false }]
});
if (moCb) moCb();   /* 模拟 renderMap 重建后触发 */
ok(t1.classList.contains('qm-est'), 'r6c6 的格子打上了洞府标记类');
ok(t1.classList.contains('qm-est-mine'), '自己的府用「我的」高亮（qm-est-mine）');
ok(!t2.classList.contains('qm-est'), '视野外的格子没有标记');
ok(!t1.children.length, '没有往格子里塞任何子节点（角标是 CSS ::after）');
ok(t1.title === 'r6c6 草地', '格子 title 保持 base 原样', t1.title);

// 未受邀者的 nearEstates 为空 → 一个角标都不该有
sandbox.window.me.nearEstates = [];
if (moCb) moCb();
ok(!t1.classList.contains('qm-est'), '没有可见的府时旧标记会被清掉');

// 站在自己 / 受邀的府格 → 本格地形显示洞府
sandbox.window.tile = { r: 6, c: 6, estateHere: [
  { name: '丙的洞府', nick: '丙', id8: 'c1', 我的: false, 受邀: true }
] };
const here = registry['qmEstateHere'];
// 触发一次同步（补丁里用 setInterval 轮询；这里直接调最后一次注册的定时器）
flush();
ok(here && /丙的洞府/.test(here.textContent), '本格地形显示「丙的洞府」', here && here.textContent);
ok(here && /受邀做客/.test(here.textContent), '标明是受邀做客');
sandbox.window.tile = { r: 5, c: 5, estateHere: [
  { name: '我的小筑', nick: '甲', id8: 'a1', 我的: true, 受邀: false }
] };
flush();
ok(here && /我的洞府/.test(here.textContent) && /我的小筑/.test(here.textContent),
  '站在自己府格显示「我的洞府」', here && here.textContent);
sandbox.window.tile = { r: 1, c: 1, estateHere: [] };
flush();
ok(here && here.textContent === '' && here.style.display === 'none', '普通地块不显示任何洞府字样');

// 关闭
closeBtn.handlers.click();
ok(!mask.classList.contains('on'), '关闭键收起面板');

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);