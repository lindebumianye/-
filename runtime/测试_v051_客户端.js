// v0.5.1 客户端「地块开启秘境 + 进度浮条」回归：最小 DOM 桩跑追加块，
// 验证 入口按钮注入 / 文案与禁用态 / 离开地块复原 / 两个动作 / 浮条显隐。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const P = path.join(__dirname, '..', 'styles', 'base', 'client.html');
const html = fs.readFileSync(P, 'utf8');
const MARK = '// ===== 秘境入口 v0.5.1 补丁';
const A = html.indexOf(MARK);
const B = html.indexOf('// ===== QM_SETTINGS_JS_END =====');
if (A < 0 || B < 0 || B < A) { console.error('FAIL 找不到秘境补丁块'); process.exit(1); }
const CODE = html.slice(A, B);
const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '调参.json'), 'utf8'));
const SC = TUNING.秘境.大型['花酒传承'];
const CAP = TUNING.秘境.次数.大型每人每日;

let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + x : '')); } };

// ---- 最小 DOM ----
const registry = {};
class Node {
  constructor(tag) {
    this.tagName = tag; this.id = ''; this.className = ''; this.title = ''; this.tabIndex = 0;
    this.style = {}; this.children = []; this._html = ''; this.textContent = ''; this.disabled = false;
    this.attrs = {}; this.handlers = {}; this.parentNode = null;
    const self = this;
    this.classList = {
      _s: new Set(),
      add(c) { this._s.add(c); self.className = Array.from(this._s).join(' '); },
      remove(c) { this._s.delete(c); self.className = Array.from(this._s).join(' '); },
      contains(c) { return this._s.has(c); },
      toggle(c, on) { if (on) this.add(c); else this.remove(c); }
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
  appendChild(n) {
    const i = this.children.indexOf(n);
    if (i < 0) this.children.push(n);
    n.parentNode = this; if (n.id) registry[n.id] = n; return n;
  }
  removeChild(n) {
    const i = this.children.indexOf(n);
    if (i >= 0) this.children.splice(i, 1);
    n.parentNode = null; if (n.id) delete registry[n.id];
    return n;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); registry[this.id] = this; } }
  getAttribute(k) { return this.attrs[k] != null ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelector(sel) {
    const m = /^\[([^\]]+)\]$/.exec(sel);
    if (!m) return null;
    for (const c of this.children) if (c.attrs && c.attrs[m[1]] != null) return c;
    return null;
  }
}

const body = new Node('body');
const tbActs = new Node('div'); tbActs.id = 'tbActs'; registry['tbActs'] = tbActs;
const tbName = new Node('div'); tbName.id = 'tbName'; registry['tbName'] = tbName;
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
/* v0.4.12：追加块里现在有多个 setInterval（秘境浮条 500ms / 御兽按钮 1500ms / 名单同步 800ms）。
   真实浏览器里它们各自独立跑，桩里必须全部回调一遍，否则最后一个注册的会把 tick 顶掉。 */
let intervals = [];
let tick = () => {};
const sandbox = {
  document,
  MutationObserver: MutationObserverStub,
  window: { send: o => sent.push(o), me: null, cfg: { tuning: TUNING } },
  setInterval: (fn) => { intervals.push(fn); tick = () => { for (const f of intervals) { try { f(); } catch (e) {} } }; return intervals.length; },
  clearInterval: () => {},
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; },
  console, String, Number, Object, Array, Math, JSON, Date, RegExp, Boolean, Set
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(CODE, sandbox);

const bar = registry['qmSecBar'];
const sub = registry['qmSecSub'];
ok(!!bar && !!sub, '浮条 / 副标题节点建出来了', Object.keys(registry).join(','));
ok(bar && !bar.classList.contains('on'), '没登录时浮条隐藏');
ok(!!moCb, '地块栏挂了 MutationObserver');

/* ---------- 地块栏 ---------- */
const hung = new Node('button');
hung.className = 'mini'; hung.textContent = '（功能挂起）';
tbActs.appendChild(hung);
tbName.textContent = '草地';
tick();
ok(!registry['qmSecretOpen'], '不在花酒传承格时不注入按钮');
ok(hung.style.display !== 'none', '不在该格时 base 按钮保持原样');

tbName.textContent = '花酒传承';
tick();
let btn = registry['qmSecretOpen'];
ok(!!btn, '站上花酒传承 → 注入「开启秘境」按钮');
ok(hung.style.display === 'none' && hung.getAttribute('data-qm-hung') === '1',
  'base 的「（功能挂起）」被藏起来');
ok(btn && btn.tagName === 'button' && btn.className === 'mini', '按钮与 base 同款 button.mini');
ok(btn && /待连接/.test(btn.textContent) && btn.disabled, '未连服时显示「待连接」并禁用', btn && btn.textContent);

// 已连服、今日 1/2
sandbox.window.me = {
  accountId: 'a1', nick: '甲', fight: null,
  secret: { 今日已进: 1, 每日上限: CAP, 首通: false, 入口: true, 入口名: '花酒传承秘境',
    层数: SC.层数, 进行中: null }
};
tick();
btn = registry['qmSecretOpen'];
ok(/开启秘境 · 1\/2/.test(btn.textContent), '按钮显示今日进度 1/2', btn.textContent);
ok(btn.disabled === false, '还有次数时按钮可用');
ok(/花酒传承秘境/.test(btn.title) && /连战/.test(btn.title), '悬停说明写明清秘名称与层数', btn.title);

// 点按钮 → secret_open
sent.length = 0;
btn.handlers.click();
ok(sent.length === 1 && sent[0].type === 'secret_open', '点「开启秘境」→ secret_open', JSON.stringify(sent));

// 次数用满
sandbox.window.me.secret.今日已进 = CAP;
tick();
btn = registry['qmSecretOpen'];
ok(/今日秘境已满 2\/2/.test(btn.textContent) && btn.disabled, '次数用满 → 文案与禁用', btn.textContent);

// 战斗中
sandbox.window.me.secret.今日已进 = 0;
sandbox.window.me.fight = { kind: 'secret' };
tick();
btn = registry['qmSecretOpen'];
ok(/战斗中/.test(btn.textContent) && btn.disabled, '战斗中按钮变「秘境 · 战斗中」并禁用', btn.textContent);

// 秘境进行中（无战斗）
sandbox.window.me.fight = null;
sandbox.window.me.secret.进行中 = { 秘境: '花酒传承', 当前层: 2, 已过层: 1 };
tick();
btn = registry['qmSecretOpen'];
ok(/第 2\/3 层/.test(btn.textContent) && btn.disabled, '进行中按钮显示当前层并禁用', btn.textContent);

/* ---------- 浮条 ---------- */
ok(bar.classList.contains('on'), '进行中且不在战斗 → 浮条显示');
ok(/第 2 \/ 3 层/.test(sub.textContent), '浮条写第 2 / 3 层', sub.textContent);
ok(/今日 0\/2/.test(sub.textContent), '浮条写今日次数', sub.textContent);
ok(/首通必得同转蛊/.test(sub.textContent), '未首通时提示首通必得蛊', sub.textContent);

sandbox.window.me.secret.首通 = true;
tick();
ok(/已首通/.test(sub.textContent), '首通后文案改为「已首通」', sub.textContent);

// 战斗中浮条收起
sandbox.window.me.fight = { kind: 'secret' };
tick();
ok(!bar.classList.contains('on'), '战斗中浮条自动收起');
sandbox.window.me.fight = null;
tick();
ok(bar.classList.contains('on'), '战斗结束后浮条回到屏幕');

// 浮条两个动作
function clickBar(act) {
  const t = new Node('button'); t.attrs['data-act'] = act;
  bar.handlers.click({ target: t });
  return t;
}
sent.length = 0;
clickBar('next');
ok(sent.length === 1 && sent[0].type === 'secret_next', '点「继续深入」→ secret_next', JSON.stringify(sent));
sent.length = 0;
clickBar('leave');
ok(sent.length === 1 && sent[0].type === 'secret_leave', '点「离开」→ secret_leave', JSON.stringify(sent));

// 通关后浮条收起
sandbox.window.me.secret.进行中 = null;
tick();
ok(!bar.classList.contains('on'), '秘境结束后浮条收起');

/* ---------- 离开地块 ---------- */
tbName.textContent = '草地';
tick();
ok(!registry['qmSecretOpen'], '离开花酒传承格 → 按钮撤掉');
ok(hung.style.display !== 'none' && hung.getAttribute('data-qm-hung') === null,
  'base 的「（功能挂起）」恢复显示');

// 回到该格再离开 —— 反复进出不留残留
tbName.textContent = '花酒传承'; tick();
tbName.textContent = '后山瀑布'; tick();
ok(!registry['qmSecretOpen'], '切到「后山瀑布」也不残留秘境按钮');
const opens = (tbActs.children || []).filter(c => c.id === 'qmSecretOpen').length;
ok(opens === 0, '地块栏里没有重复的秘境按钮（' + opens + ' 个）');

// 渲染里不出现 undefined / NaN
tbName.textContent = '花酒传承'; tick();
ok(!/undefined|NaN/.test(registry['qmSecretOpen'].textContent), '按钮文案无 undefined / NaN',
  registry['qmSecretOpen'].textContent);

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);