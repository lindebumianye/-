/* 复现/回归：个人榜「接什么都被换成榜首」问题
   用法：node 预览\测试_接取替换.js [--fix]   默认跑复现；--fix 后跑 6 卡逐一断言
*/
const URL = 'ws://127.0.0.1:8787';
const AID = 'ceshi_jia', NICK = '测甲', CODE = 'TEST-ONLY', PASS = 'test1234';
const sleep = ms => new Promise(r => setTimeout(r, ms));

class Cli {
  constructor() { this.eid = 0; this.tag = Date.now().toString(36); this.snap = null; this.toasts = []; }
  open() {
    return new Promise((res, rej) => {
      const ws = new WebSocket(URL); this.ws = ws;
      ws.onopen = () => this.send({ type: 'hello', account_id: AID, code: CODE, password: PASS, nick: NICK });
      ws.onerror = () => rej(new Error('ws error'));
      ws.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.type === 'snapshot') { this.snap = m; if (!this._ready) { this._ready = true; res(); } }
        else if (m.type === 'toast') { this.toasts.push(m.msg); console.log('   [toast]', m.msg); }
        else if (m.type === 'error') { this.toasts.push('ERR:' + m.msg); console.log('   [error]', m.msg); }
      };
    });
  }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: this.tag + '#' + (++this.eid) }, o))); }
  tasks() { return (this.snap && this.snap.player && this.snap.player.tasks) || []; }
  board() { return (this.snap && this.snap.player && this.snap.player.board) || { items: [] }; }
  async until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (this.snap && fn(this.snap)) return true; await sleep(150); } return false; }
}

(async () => {
  const fixMode = process.argv.includes('--fix');
  const c = new Cli(); await c.open(); await sleep(600);
  const b = c.board();
  console.log('榜转数', b.转数档, '共', b.items.length, '张');
  b.items.forEach(x => console.log('  slot', x.slot, x.id, x.辑, '寨', x.发榜寨, '|', x.委托名, '| 地点', x.地点));

  const before = c.tasks().filter(x => !x.多人).map(x => [x.id, x.name]);
  console.log('在身(改前)', JSON.stringify(before));

  if (!fixMode) {
    // 复现：挑一张「第二辑 且 发榜寨 != 本寨 且 不是榜首」的卡（榜首会被兜底掩盖）
    const first = (b.items[0] || {}).id;
    const pick = b.items.find(x => x.辑 === '第二辑' && x.发榜寨 !== '古月寨' && x.id !== first) ||
                 b.items.find(x => x.id !== first);
    if (!pick) { console.log('本榜没有可复现的卡'); c.ws.close(); return; }
    console.log('\n接取跨寨卡：', pick.id, pick.委托名, '（发榜寨', pick.发榜寨, '）');
    c.send({ type: 'accept_task', task_id: pick.id });
    await sleep(1500);
    const got = c.tasks().filter(x => !x.多人).slice(-1)[0] || {};
    console.log('结果：在身新增', got.id, got.name, '→', got.id === pick.id ? '✅ 一致' : '❌ 被替换');
    c.ws.close(); return;
  }

  // 回归：逐张接，断言一致；受 TASK_CAP 3 限制，分轮做
  const skip = Number((process.argv.find(a => a.startsWith('--skip=')) || '--skip=0').split('=')[1]) || 0;
  let round = 0;
  for (const x of b.items.slice(skip)) {
    if (c.tasks().filter(t => !t.多人).length >= 3) { console.log('  （在身已满 3，跳过剩余，需要清档再跑）'); break; }
    const t0 = c.tasks().filter(t => !t.多人).length;
    c.send({ type: 'accept_task', task_id: x.id });
    await sleep(1200);
    const list = c.tasks().filter(t => !t.多人);
    const added = list.length > t0 ? list[list.length - 1] : null;
    round++;
    if (!added) { console.log('  ', x.id, x.委托名, '→ 未生成（可能被拒）', c.toasts.slice(-2)); continue; }
    const ok = added.id === x.id;
    console.log('  ', ok ? '✅' : '❌', x.id, x.委托名, '→ 在身', added.id, added.name);
  }

  // 负例：不在榜、也不存在的 id
  const offBoard = 'T9-99';
  if (c.tasks().filter(t => !t.多人).length < 3) {
    console.log('\n负例：接不存在的', offBoard);
    const n0 = c.tasks().length;
    c.send({ type: 'accept_task', task_id: offBoard });
    await sleep(1200);
    console.log('  在身数量', n0, '→', c.tasks().length, '；toast', JSON.stringify(c.toasts.slice(-2)));
  }
  c.ws.close();
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });