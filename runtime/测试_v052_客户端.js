// v0.5.2 客户端改造回归：最小 DOM 桩跑追加块，覆盖
//  ① 养蛊入口移进空窍面板（跟在「合 炼」后面，与杀招 / 合炼同一竖排）
//  ② 秘境打赢一层 → 直接弹窗（继续深入 / 离开 + 本次已得总奖励），同层不重弹
//  ③ 秘境通关 → 结算弹窗（按 stamp 只弹一次）
//  ④ 玩家面板补「邀请做客」按钮（发 estate_invite）
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const P = path.join(__dirname, '..', 'styles', 'base', 'client.html');
const html = fs.readFileSync(P, 'utf8');
const A = html.indexOf('// ===== 养蛊面板 v0.4.4 补丁');
const B = html.indexOf('// ===== QM_SETTINGS_JS_END =====');
if (A < 0 || B < 0 || B < A) { console.error('FAIL 找不到追加块'); process.exit(1); }
const CODE = html.slice(A, B);
const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '调参.json'), 'utf8'));
const SC = TUNING.秘境.大型['花酒传承'];
const CAP = TUNING.秘境.次数.大型每人每日;

let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + x : '')); } };

/* ---------------- 最小 DOM ---------------- */
const registry = {};
class Node {
  constructor(tag) {
    this.tagName = tag; this.id = ''; this.className = ''; this.title = ''; this.tabIndex = 0;
    this.style = {}; this.children = []; this._html = ''; this.textContent = ''; this.disabled = false;
    this.attrs = {}; this.handlers = {}; this.parentNode = null;
    const self = this;
    this.classList = {
      _s: new Set(),
      add(c) {
      if (!this._s.size && self.className) String(self.className).split(/\s+/).forEach(x => { if (x) this._s.add(x); });
      this._s.add(c); self.className = Array.from(this._s).join(' ');
    },
      remove(c) { this._s.delete(c); self.className = Array.from(this._s).join(' '); },
      contains(c) { return this._s.has(c); },
      toggle(c, on) { if (on) this.add(c); else this.remove(c); }
    };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this.children.length = 0;
    this._html = String(v);
    const re = /id="([^"]+)"/g; let m;
    while ((m = re.exec(this._html))) {
      const id = m[1];
      if (!registry[id]) { const n = new Node('div'); n.id = id; registry[id] = n; }
    }
  }
  addEventListener(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); }
  appendChild(n) {
    const i = this.children.indexOf(n);
    if (i >= 0) this.children.splice(i, 1);
    this.children.push(n);
    n.parentNode = this; if (n.id) registry[n.id] = n; return n;
  }
  removeChild(n) {
    const i = this.children.indexOf(n);
    if (i >= 0) this.children.splice(i, 1);
    n.parentNode = null; if (n.id) delete registry[n.id];
    return n;
  }
  insertBefore(n, ref) {
    const i = ref ? this.children.indexOf(ref) : -1;
    const j = this.children.indexOf(n);
    if (j >= 0) this.children.splice(j, 1);
    if (i < 0) this.children.push(n); else this.children.splice(i, 0, n);
    n.parentNode = this; if (n.id) registry[n.id] = n; return n;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); registry[this.id] = this; } }
  getAttribute(k) { return this.attrs[k] != null ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelector(sel) {
    if (sel && sel[0] === '#') {
      const want = sel.slice(1);
      const walk = n => {
        for (const c of n.children) {
          if (c.id === want) return c;
          const r = walk(c); if (r) return r;
        }
        return null;
      };
      return walk(this);
    }
    const m = /^\[([^\]]+)\]$/.exec(sel);
    if (!m) return null;
    for (const c of this.children) if (c.attrs && c.attrs[m[1]] != null) return c;
    return null;
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
}

const body = new Node('body');
/* 空窍面板：杀招 / 合炼 的竖排容器 */
const mBody = new Node('div'); mBody.id = 'mBody'; registry['mBody'] = mBody;
const col = new Node('div');
const u2Kill = new Node('button'); u2Kill.id = 'u2Kill'; u2Kill.textContent = '杀 招';
const craft = new Node('button'); craft.id = 'qm3jCraft'; craft.textContent = '合 炼';
col.appendChild(u2Kill); col.appendChild(craft); mBody.appendChild(col);

const tbActs = new Node('div'); tbActs.id = 'tbActs'; registry['tbActs'] = tbActs;
const tbName = new Node('div'); tbName.id = 'tbName'; registry['tbName'] = tbName;
const tilebar = new Node('div'); tilebar.id = 'tilebar'; registry['tilebar'] = tilebar;
const tbCell = new Node('div'); tilebar.appendChild(tbCell);
const mapGrid = new Node('div'); mapGrid.id = 'mapGrid'; registry['mapGrid'] = mapGrid;

const document = {
  body,
  createElement: t => new Node(t),
  getElementById: id => registry[id] || null,
  addEventListener: () => {},
  querySelector: () => null,
  querySelectorAll: () => []
};
const moCbs = [];
class MutationObserverStub { constructor(cb) { moCbs.push(cb); } observe() {} }
function fireMO() { moCbs.forEach(f => { try { f(); } catch (e) {} }); }

const sent = [];
const timers = [];
class FakeWS {
  constructor(u) { this.u = u; this.handlers = {}; FakeWS.last = this; }
  addEventListener(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); }
}
const sandbox = {
  document,
  MutationObserver: MutationObserverStub,
  window: { send: o => sent.push(o), me: null, cfg: { tuning: TUNING }, WebSocket: FakeWS },
  setInterval: (fn) => { timers.push(fn); return 1; }, clearInterval: () => {},
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; },
  console, String, Number, Object, Array, Math, JSON, Date, RegExp, Boolean, Set
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(CODE, sandbox);
function flush() { timers.forEach(f => { try { f(); } catch (e) {} }); }

/* ---------------- ① 养蛊入口 ---------------- */
const careBtn = registry['qmCareBtn'];
ok(!!careBtn, '养蛊按钮建出来了');
ok(careBtn && careBtn.tagName === 'button' && /mini/.test(careBtn.className),
  '养蛊按钮是 button.mini（与杀招 / 合炼同款）');
ok(careBtn && careBtn.parentNode === col, '养蛊按钮插进了空窍面板的按钮竖排');
const order = col.children.map(c => c.id);
ok(order.join('>') === 'u2Kill>qm3jCraft>qmCareBtn',
  '顺序：杀招 → 合炼 → 养蛊（养蛊在合炼下方）', order.join('>'));
ok(careBtn && /养 蛊/.test(careBtn.textContent), '文案是「养 蛊」');

/* ---------------- ② 秘境弹窗 ---------------- */
const dlg = registry['qmSecDlg'];
ok(!!dlg && !dlg.classList.contains('on'), '弹窗节点建出来了，默认收起');
ok(registry['qmSecDlgHd'] && registry['qmSecDlgLoot'] && registry['qmSecDlgActs'],
  '弹窗含 标题 / 奖励 / 按钮区');

function secretMe(run, extra) {
  return Object.assign({
    accountId: 'a1', nick: '甲', fight: null, dead: false,
    secret: Object.assign({ 今日已进: 1, 每日上限: CAP, 首通: false, 层数: SC.层数,
      进行中: run, 结算: null }, extra || {})
  }, {});
}
const LOOT = { 元石: 13, 材料: [{ 名称: '九叶生机草', 数量: 3 }], 蛊: [], 材料份数: 3, 蛊数: 0 };

sandbox.window.me = secretMe({ 秘境: '花酒传承', 当前层: 2, 已过层: 1, 已得: LOOT });
tbName.textContent = '花酒传承';
flush();
ok(dlg.classList.contains('on'), '打赢第 1 层且不在战斗 → 直接弹窗');
const hd = registry['qmSecDlgHd'].textContent;
ok(/第 1 \/ 3 层已破/.test(hd), '标题写明已破层数（' + hd + '）');
ok(/下一层：第 2 层/.test(registry['qmSecDlgSub'].textContent), '副标题写明下一层');
const lootTxt = registry['qmSecDlgLoot'].innerHTML;
ok(/本次秘境已获得/.test(lootTxt), '奖励区标题「本次秘境已获得」');
ok(/元石 <b>×13/.test(lootTxt), '奖励区列出元石总数（' + lootTxt.slice(0, 40) + '）');
ok(/3 份/.test(lootTxt) && /九叶生机草×3/.test(lootTxt), '奖励区列出材料份数与明细');

const acts = registry['qmSecDlgActs'].children;
ok(acts.length === 2, '弹窗两个按钮', String(acts.length));
ok(acts[0] && /继 续 深 入/.test(acts[0].textContent), '按钮 1 = 继续深入');
ok(acts[1] && /离 开 秘 境/.test(acts[1].textContent), '按钮 2 = 离开秘境');

sent.length = 0;
acts[0].onclick();
ok(sent.length === 1 && sent[0].type === 'secret_next', '点「继续深入」→ secret_next', JSON.stringify(sent));
ok(!dlg.classList.contains('on'), '点完按钮弹窗收起');

flush();
ok(!dlg.classList.contains('on'), '同一层不重复弹窗');

// 推进到第 2 层后再赢 → 再弹一次
sandbox.window.me = secretMe({ 秘境: '花酒传承', 当前层: 3, 已过层: 2, 已得: LOOT });
flush();
ok(dlg.classList.contains('on') && /第 2 \/ 3 层已破/.test(registry['qmSecDlgHd'].textContent),
  '再赢一层 → 重新弹窗');
sent.length = 0;
registry['qmSecDlgActs'].children[1].onclick();
ok(sent.length === 1 && sent[0].type === 'secret_leave', '点「离开秘境」→ secret_leave', JSON.stringify(sent));

// 战斗中不弹
sandbox.window.me = secretMe({ 秘境: '花酒传承', 当前层: 2, 已过层: 1, 已得: LOOT });
sandbox.window.me.fight = { kind: 'secret' };
flush();
ok(!dlg.classList.contains('on'), '战斗中不弹窗（等打完再问）');

/* 通关结算弹窗 */
sandbox.window.me = secretMe(null, {
  结算: { 秘境: '花酒传承', 层数: SC.层数, 已得: Object.assign({}, LOOT, { 蛊: ['影殇蛊'], 蛊数: 1 }), stamp: 1700000000001 }
});
flush();
ok(dlg.classList.contains('on'), '通关后弹结算窗');
ok(/秘境通关 · 3 层全破/.test(registry['qmSecDlgHd'].textContent), '结算标题写明通关层数',
  registry['qmSecDlgHd'].textContent);
ok(/影殇蛊/.test(registry['qmSecDlgLoot'].innerHTML), '结算窗列出本次所得蛊虫');
ok(registry['qmSecDlgActs'].children.length === 1 &&
  /知 道 了/.test(registry['qmSecDlgActs'].children[0].textContent), '结算窗只有「知道了」');
registry['qmSecDlgActs'].children[0].onclick();
ok(!dlg.classList.contains('on'), '点「知道了」收起结算窗');
flush();
ok(!dlg.classList.contains('on'), '同一 stamp 不重复弹结算窗');

/* ---------------- ③ 玩家面板邀请做客 ---------------- */
const ppKill = new Node('button'); ppKill.id = 'ppKill'; ppKill.textContent = '杀 招';
const ppRow = new Node('div');
ppRow.appendChild(ppKill); mBody.appendChild(ppRow);
ok(!registry['qmEstateInvite'], '没有 player_info 时不乱插按钮');

const ws = new sandbox.window.WebSocket('ws://127.0.0.1/x');
const ev = { data: JSON.stringify({ type: 'player_info', accountId: 'b2', nick: '乙', realm: '炼气', zhuan: 1, xiao: 0, tile: 'r0c0' }) };
(ws.handlers.message || []).forEach(fn => fn(ev));
const inv = registry['qmEstateInvite'];
ok(!!inv, '收到 player_info → 玩家面板多出「邀请做客」');
ok(inv && inv.parentNode === ppRow, '按钮在玩家面板按钮行里');
ok(inv && ppKill.nextSibling === inv, '按钮紧跟在「杀招」之后');
ok(inv && /邀 请 做 客/.test(inv.textContent), '文案「邀 请 做 客」');

sent.length = 0;
inv.onclick();
ok(sent.length === 1 && sent[0].type === 'estate_invite' && sent[0].to === 'b2',
  '点「邀请做客」→ estate_invite（to=对方账号）', JSON.stringify(sent));
ok(inv && inv.disabled === true && /已 邀 请/.test(inv.textContent), '点完置灰并改文案「已 邀 请」');

/* ---------------- ④ 洞府面板：访客名单与「收回」 ---------------- */
sandbox.window.me = {
  accountId: 'a1', nick: '甲', inventory: {}, nearEstates: [],
  estate: {
    r: 0, c: 0, name: '甲府', 主人: '甲', 地块: '草地',
    灵田: [{ i: 0, 空: true }, { i: 1, 空: true }],
    今日已收: 0, 每日上限: 2, 已邀: 2, 访客上限: 8,
    可搬家: true, 搬家剩余小时: 0,
    客人: [{ aid: 'b2', id8: 'b2', nick: '乙', 在线: true },
      { aid: 'c3', id8: 'c3', nick: '丙', 在线: false }]
  }
};
const estBtn = registry['qmEstateBtn'];
ok(!!estBtn && estBtn.handlers.click && estBtn.handlers.click.length === 1, '洞府按钮绑了点击');
estBtn.handlers.click.forEach(fn => fn());
const estBody = registry['qmEstateBody'];
const estHtml = estBody.innerHTML;
ok(/访 客 2 \/ 8/.test(estHtml), '面板显示访客计数「2 / 8」', estHtml.slice(0, 60));
ok(/乙/.test(estHtml) && /丙/.test(estHtml), '客人名单列出昵称');
ok(/在线/.test(estHtml) && /离线/.test(estHtml), '区分在线 / 离线');
ok(/data-act="uninvite" data-aid="b2"/.test(estHtml), '每个客人带「收回」按钮与账号');
ok(/收 回/.test(estHtml), '按钮文案「收 回」');

const fakeBtn = {
  getAttribute: k => (k === 'data-act' ? 'uninvite' : (k === 'data-aid' ? 'b2' : null)),
  disabled: false, textContent: '收 回', style: {}
};
sent.length = 0;
estBody.handlers.click.forEach(fn => fn.call(estBody, { target: fakeBtn }));
ok(sent.length === 1 && sent[0].type === 'estate_uninvite' && sent[0].to === 'b2',
  '点「收回」→ estate_uninvite（to=对方账号）', JSON.stringify(sent));
ok(fakeBtn.disabled === true && /已收回/.test(fakeBtn.textContent), '点完置灰并改文案「已收回」');
ok(/访 客 2 \/ 8/.test(estBody.innerHTML), '收回后 700ms 重新渲染面板（不报错）');

/* 同格多府：附近洞府按钮必须带 id8，否则点了永远只拜访到第一座 */
sandbox.window.me.nearEstates = [
  { r: 0, c: 0, name: '乙府', nick: '乙', id8: 'b2', 我的: false, 受邀: true },
  { r: 0, c: 0, name: '丙府', nick: '丙', id8: 'c3', 我的: false, 受邀: true }
];
estBtn.handlers.click.forEach(fn => fn());   // 关
estBtn.handlers.click.forEach(fn => fn());   // 再开 → 重新渲染
const nearHtml = estBody.innerHTML;
ok(/data-act="visit" data-aid="b2"/.test(nearHtml) && /data-act="visit" data-aid="c3"/.test(nearHtml),
  '同格两座府各带自己的 id8（点得到第二座）');
ok(/乙府/.test(nearHtml) && /丙府/.test(nearHtml), '两座府都在「受邀的洞府」里列出');

const visitBtn = {
  getAttribute: k => (k === 'data-act' ? 'visit' : (k === 'data-aid' ? 'c3'
    : (k === 'data-r' ? '0' : (k === 'data-c' ? '0' : null)))),
  disabled: false, textContent: '丙府', style: {}
};
sent.length = 0;
estBody.handlers.click.forEach(fn => fn.call(estBody, { target: visitBtn }));
ok(sent.length === 1 && sent[0].type === 'estate_visit' && sent[0].account_id === 'c3',
  '点第二座府 → estate_visit 带 account_id（不是笼统的 r/c）', JSON.stringify(sent));

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);