/* 合炼投料下限回归（协议级）：
   node 预览\测试_合炼门槛.js
   ① 1 份 → 服务端拒绝「至少要投 3 份」 ② 3 份 → 建炼制任务成功 */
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
  p() { return (this.snap && this.snap.player) || {}; }
  inv() { return (this.p().inventory) || {}; }
  jobs() { return (this.p().craftJobs) || []; }
  async until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (this.snap && fn(this.snap)) return true; await sleep(200); } return false; }
}

(async () => {
  const c = new Cli(); await c.open(); await sleep(800);
  const p = c.p();
  console.log('玩家', p.name || p.id, '阶段', p.phase, '真元', p.zhenyuan, '元石', p.stones, '在炼', c.jobs().length);
  const mats = Object.keys(c.inv()).filter(n => Number(c.inv()[n]) > 0).slice(0, 5);
  console.log('可用材料', mats.map(n => n + '×' + c.inv()[n]).join('、') || '（无）');
  if (!mats.length) { console.log('测试号没有材料，先补材料再跑'); c.ws.close(); return; }

  const j0 = c.jobs().length, t0 = c.toasts.length;
  c.send({ type: 'gu_craft', mode: 'create', items: [{ 名称: mats[0], 数量: 1 }], recipe_id: null });
  await sleep(1200);
  const t1 = c.toasts.slice(t0);
  const blocked = t1.some(x => x.indexOf('3 份') >= 0);
  console.log('① 投 1 份 →', blocked ? '✅ 被拦' : '❌ 没拦住', JSON.stringify(t1));

  const j1 = c.jobs().length, t1n = c.toasts.length;
  const items = [{ 名称: mats[0], 数量: 1 }];
  if (mats[1]) items.push({ 名称: mats[1], 数量: 1 });
  if (mats[2]) items.push({ 名称: mats[2], 数量: 1 });
  else items[0].数量 = 3;
  c.send({ type: 'gu_craft', mode: 'create', items, recipe_id: null });
  await sleep(1500);
  const t2 = c.toasts.slice(t1n);
  const made = c.jobs().length > j1;
  console.log('② 投 ' + items.reduce((a, x) => a + x.数量, 0) + ' 份 →', made ? '✅ 建任务' : '❌ 未建任务', JSON.stringify(t2));
  if (made) {
    const j = c.jobs()[c.jobs().length - 1];
    console.log('   任务', j.名称, '产物', JSON.stringify(j.result && j.result.产物), '转数', j.result && (j.result.产物转数 || j.result.产出转数), '结果', j.result && j.result.结果);
  }
  console.log(blocked && made ? '\n✅ 门槛回归通过' : '\n❌ 门槛回归未通过');
  c.ws.close();
})();