// v0.4.4 客户端「养蛊面板」回归：用最小 DOM 桩把追加块跑起来，
// 验证 open→render→点击喂养 的整条链路（不打浏览器，也能抓 JS 运行时错误）。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const P = path.join(__dirname, '..', 'styles', 'base', 'client.html');
const html = fs.readFileSync(P, 'utf8');
const MARK = '// ===== 养蛊面板 v0.4.4 补丁';
const A = html.indexOf(MARK);
const B = html.indexOf('// ===== QM_SETTINGS_JS_END =====');
if (A < 0 || B < 0 || B < A) { console.error('FAIL 找不到养蛊补丁块'); process.exit(1); }
const CODE = html.slice(A, B);
// v0.4.5：面板数值口径来自快照 cfg.tuning，桩里按主表注入
const TUNING = JSON.parse(fs.readFileSync(path.join(__dirname, '调参.json'), 'utf8'));

let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + x : '')); } };

// ---- 最小 DOM ----
const registry = {};
class Node {
  constructor(tag) {
    this.tagName = tag; this.id = ''; this.className = ''; this.title = ''; this.tabIndex = 0;
    this.style = {}; this.children = []; this._html = ''; this.textContent = '';
    this.attrs = {}; this.handlers = {};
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
    // 记住 DOM 里出现的 id，供 getElementById 取用（桩不做真正解析）
    const re = /id="([^"]+)"/g; let m;
    while ((m = re.exec(this._html))) {
      const id = m[1];
      if (!registry[id]) { const n = new Node('div'); n.id = id; registry[id] = n; }
    }
  }
  addEventListener(t, fn) { this.handlers[t] = fn; }
  appendChild(n) { this.children.push(n); if (n.id) registry[n.id] = n; return n; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); registry[this.id] = this; } }
  getAttribute(k) { return this.attrs[k] != null ? this.attrs[k] : null; }
}
const body = new Node('body');
const document = {
  body,
  createElement: t => new Node(t),
  getElementById: id => registry[id] || null,
  addEventListener: () => {},
  querySelector: () => null,
  querySelectorAll: () => []
};
const sent = [];
let tick = () => {};                      // 面板每 1 秒自刷的定时器（桩里手动触发）
const sandbox = {
  document,
  window: { send: o => sent.push(o), me: null, cfg: { tuning: TUNING } },
  setInterval: (fn) => { tick = fn; return 1; }, clearInterval: () => {},
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; },
  console, String, Number, Object, Array, Math, JSON, Date, RegExp
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(CODE, sandbox);

const btn = registry['qmCareBtn'];
const mask = registry['qmCareMask'];
const closeBtn = registry['qmCareClose'];
const bodyBox = registry['qmCareBody'];
ok(!!btn && !!mask && !!closeBtn && !!bodyBox, '按钮 / 遮罩 / 关闭键 / 内容区都建出来了',
  Object.keys(registry).join(','));
ok(btn && btn.textContent === '养 蛊', '按钮文案是「养 蛊」（v0.5.2 起挂在空窍面板里）');
ok(btn && btn.handlers.click, '按钮绑了 click');

// 未登录：空态
btn.handlers.click();
ok(mask.classList.contains('on'), '点击后遮罩打开');
ok(/还没连上服务端/.test(bodyBox.innerHTML), '没连上玩家档 → 空态文案', bodyBox.innerHTML.slice(0, 60));

// 有玩家档但没有蛊
sandbox.window.me = { accountId: 'a1', zhenyuan: 600, zhenyuanMax: 600, inventory: {}, guCare: {} };
btn.handlers.click(); // 关
btn.handlers.click(); // 再开 → 触发 render
ok(/空窍里还没有蛊/.test(bodyBox.innerHTML), '没有蛊 → 提示去蛊室炼化', bodyBox.innerHTML.slice(0, 60));

// 有蛊
function ensureOpen() { if (!mask.classList.contains('on')) btn.handlers.click(); }   // 开着就不再点，避免被切掉
sandbox.window.me = {
  accountId: 'a1', zhenyuan: 420, zhenyuanMax: 600,
  inventory: { '月光': 2, '兽皮': 0 },
  guCare: {
    '月光蛊': { 饱食: 72.5, 成长: 12, 上限: 100, 转数: 1, 真元: 45, 虚弱: false,
      喜食: [{ 材料: '月光', 匹配: 0.97, 档位: 1, 持有: 2 }, { 材料: '兽皮', 匹配: 0.94, 档位: 1, 持有: 0 }] },
    '二星辉映蛊': { 饱食: 12, 成长: 0, 上限: 140, 转数: 2, 真元: 180, 虚弱: true,
      喜食: [{ 材料: '星砂', 匹配: 0.91, 档位: 2, 持有: 5 }] }
  }
};
ensureOpen();
tick();                                   // 模拟面板的自刷（真机每 1 秒一次）
const H = bodyBox.innerHTML;
ok(/真元 420 \/ 600/.test(H), '顶部显示真元', H.slice(0, 80));
ok(/月光蛊/.test(H) && /二星辉映蛊/.test(H), '两只蛊都列出来');
ok(/T1/.test(H) && /T2/.test(H), '转数徽标 T1 / T2');
ok(/饱食/.test(H) && /成长/.test(H) && /12\/100/.test(H), '饱食 / 成长刻度（12/100）');
ok(/虚弱 · 伤害 −15%/.test(H), '饱食不足标虚弱');
ok(/匹配 97%/.test(H) && /持有 2/.test(H), '喜食按钮带匹配与持有数');
ok(/class="qmCareFood off"/.test(H), '没有库存的喜食按钮置灰');
ok(/释放耗真元 180/.test(H), '每只蛊标释放真元');
ok(/饱食每小时 −2/.test(H), '底部规则提示');
ok(!/undefined/.test(H), '渲染结果里没有 undefined');

// 点「月光」喂养
const fakeTarget = new Node('button');
fakeTarget.className = 'qmCareFood';
fakeTarget.attrs['data-gu'] = '月光蛊';
fakeTarget.attrs['data-mat'] = '月光';
fakeTarget.parentNode = bodyBox;
bodyBox.handlers.click.call(bodyBox, { target: fakeTarget });
ok(sent.length === 1 && sent[0].type === 'gu_feed' && sent[0].gu === '月光蛊' && sent[0].mat === '月光',
  '点喜食按钮 → 发出 gu_feed 意图', JSON.stringify(sent));

// 关闭
closeBtn.handlers.click();
ok(!mask.classList.contains('on'), '关闭键收起面板');

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);