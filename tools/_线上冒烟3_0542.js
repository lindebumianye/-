// v0.5.42 线上冒烟3：先替测试号走完开窍，再逐处建筑验证
const WS_URL = 'ws://8.138.91.66:8787';
const id = 'smoke0542', pass = 'test1234', nick = '冒烟0542', code = 'TEST-ONLY';
let ev = 0; const evid = () => 'e' + Date.now() + '_' + (++ev);
const log = (...a) => console.log(a.join(' '));
const ws = new WebSocket(WS_URL);
let snap = null, lastLine = null; const toasts = [], errs = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: id, code, password: pass, nick, event_id: evid() }));
ws.onmessage = e => {
  let m; try { m = JSON.parse(e.data); } catch (_) { return; }
  if (m.world) snap = m;
  if (m.type === 'npc_line') lastLine = m;
  if (m.type === 'toast') toasts.push(m.msg);
  if (m.type === 'error') errs.push(m.msg);
};
const P = () => (snap && snap.player) || {};
const W = () => (snap && snap.world) || {};
const V = () => (snap && snap.viewport) || {};
const at = () => V().r + ',' + V().c;
const dump = t => log('[' + t + '] ' + at() + ' ' + (W().bld ? W().bld['标签'] + '/' + W().bld.k + ' NPC=' + W().bld.npc.n + '(' + W().bld.npc.t + ') 好感' + W().bld.fv + ' 动作=' + W().bld.acts.map(a => a.id).join(',') : 'bld=无'));

async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(200); } return false; }

(async () => {
  await wait(2200);
  if (!snap) return log('✗ 无快照');
  log('阶段=' + P().phase + ' 转数' + P().zhuan + ' 元石' + P().stones + ' @ ' + at());

  if (P().phase === 'kaiqiao') {
    for (let i = 0; i < 3; i++) {
      const before = P().kai.round;
      ws.send(JSON.stringify({ type: 'kaiqiao_hold', on: true, event_id: evid() }));
      const ok = await until(() => P().kai.round > before, 20000);
      log('开窍第 ' + (i + 1) + ' 轮：' + (ok ? (P().kai.results[i] ? P().kai.results[i].name + '/' + P().kai.results[i].steps + '步' : '完成') : '超时'));
      if (!ok) break;
    }
    if (P().kai.done) {
      ws.send(JSON.stringify({ type: 'kaiqiao_pick', index: 0, event_id: evid() }));
      await until(() => P().phase === 'world', 6000);
      log('选天赋后：阶段=' + P().phase + ' 天赋=' + P().aptitude + ' 元海=' + P().seaRatio);
    }
  }

  if (P().phase !== 'world') { log('✗ 仍不在世界阶段，结束'); ws.close(); return process.exit(1); }
  dump('起点');
  ws.send(JSON.stringify({ type: 'building', act: 'rest', event_id: evid() })); await wait(700);
  log('  蛊室点住店 → ' + JSON.stringify(errs.slice(-1)));

  async function goto(r, c) {
    for (let i = 0; i < 12; i++) {
      if (V().r === r && V().c === c) return true;
      ws.send(JSON.stringify({ type: 'move_path', r, c, event_id: evid() }));
      await until(() => V().r === r && V().c === c, 6000);
      if (V().r === r && V().c === c) return true;
    }
    return false;
  }

  for (const b of [
    { n: '酒肆', r: 68, c: 121, test: 'drink' },
    { n: '客栈', r: 69, c: 121, test: 'news' },
    { n: '悬赏榜', r: 70, c: 120, test: null },
    { n: '商铺', r: 71, c: 119, test: 'buy' },
    { n: '家主阁', r: 72, c: 118, test: null }
  ]) {
    if (!(await goto(b.r, b.c))) { log('✗ 走不到' + b.n + '（当前 ' + at() + '）err=' + JSON.stringify(errs.slice(-1))); continue; }
    dump(b.n);
    const st = W().bldStock;
    if (st) log('  进货 kind=' + st.kind + ' 蛊' + (st.gu || []).length + ' 料' + (st.mat || []).length + (st.gu && st.gu[0] ? ' 首件' + JSON.stringify(st.gu[0]) : ''));
    ws.send(JSON.stringify({ type: 'npc_talk', event_id: evid() })); await wait(700);
    log('  对话 → ' + (lastLine ? lastLine.npc.n + '：' + lastLine.line + (lastLine.info ? ' ｜情报：' + lastLine.info : '') + ' 好感' + lastLine.fv : '无回包'));
    if (b.test === 'drink') { ws.send(JSON.stringify({ type: 'building', act: 'drink', event_id: evid() })); await wait(900); log('  喝酒 → ' + JSON.stringify(toasts.slice(-1)) + ' / ' + JSON.stringify(errs.slice(-1))); }
    if (b.test === 'news') { ws.send(JSON.stringify({ type: 'building', act: 'news', event_id: evid() })); await wait(900); log('  打听 → ' + JSON.stringify(toasts.slice(-1))); }
    if (b.test === 'buy') {
      const g = (st && st.gu || [])[0];
      if (g) { ws.send(JSON.stringify({ type: 'bld_buy', item: g['名称'], qty: 1, event_id: evid() })); await wait(1000); log('  买【' + g['名称'] + '（' + g['价'] + '元石）】 → ' + JSON.stringify(toasts.slice(-1)) + ' / ' + JSON.stringify(errs.slice(-1))); }
      else log('  ✗ 蛊铺没货');
    }
  }
  log('元石=' + P().stones + ' 错误汇总=' + JSON.stringify(errs.slice(-8)));
  try { ws.close(); } catch (_) {}
  process.exit(0);
})().catch(e => { log('异常 ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { log('（总超时）'); process.exit(0); }, 240000);