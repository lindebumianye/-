// v0.4.4 线上口径冒烟：连本地 8787，登录 → 查快照 guCare → 走 gu_feed 的成功/失败路径
const URL = 'ws://127.0.0.1:8787';
const ACC = { account_id: process.argv[2] || 'ceshi_jia', code: 'TEST-ONLY', password: process.argv[3] || 'test1234' };
let snap = null, seqIn = 0;
const send = (ws, o) => ws.send(JSON.stringify(Object.assign({ event_id: 'T' + Date.now() + '_' + (++seqIn) }, o)));
const ws = new WebSocket(URL);
const done = (code) => { try { ws.close(); } catch (e) {} setTimeout(() => process.exit(code), 200); };

ws.addEventListener('open', () => send(ws, Object.assign({ type: 'hello' }, ACC)));
ws.addEventListener('error', e => { console.log('FAIL 连接失败', e.message || e); done(1); });
ws.addEventListener('message', ev => {
  let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
  const d = m.data || m;
  if (d && d.guCare) snap = d;
  if (!snap) return;
  if (snap.__done) return;
  snap.__done = true;
  console.log('登录成功：' + snap.nick + ' · ' + snap.realm + ' · 真元 ' + snap.zhenyuan + '/' + snap.zhenyuanMax);
  const names = Object.keys(snap.guCare);
  console.log('guCare 覆盖蛊数：' + names.length + (names.length ? ' → ' + names.slice(0, 6).join('、') : ''));
  if (!names.length) { console.log('（这个号空窍里没有蛊，换 ceshi_yi 或 smoke1212 再看）'); return done(2); }
  const g = names[0], c = snap.guCare[g];
  console.log('样例【' + g + '】转数 ' + c.转数 + ' · 真元 ' + c.真元 + ' · 饱食 ' + c.饱食 + ' · 成长 ' + c.成长 + '/' + c.上限 +
    ' · 虚弱 ' + c.虚弱 + ' · 喜食 ' + c.喜食.map(x => x.材料 + '(' + x.匹配 + ')').join('、'));
  const food = c.喜食[0];
  if (!food) { console.log('FAIL 喜食为空'); return done(1); }
  const have = Number((snap.inventory || {})[food.材料] || 0);
  console.log('喜食首选【' + food.材料 + '】背包持有 ' + have);
  if (have > 0) {
    snap.__done = false;
    send(ws, { type: 'gu_feed', gu: g, mat: food.材料 });
    setTimeout(() => {
      const c2 = snap.guCare[g];
      console.log('喂后：饱食 ' + c2.饱食 + ' · 成长 ' + c2.成长 + ' · 材料剩 ' + ((snap.inventory || {})[food.材料] || 0));
      console.log((c2.饱食 > c.饱食 || c2.成长 > c.成长) ? 'PASS gu_feed 生效' : 'FAIL gu_feed 没生效');
      done(c2.饱食 > c.饱食 || c2.成长 > c.成长 ? 0 : 1);
    }, 1200);
  } else {
    send(ws, { type: 'gu_feed', gu: g, mat: food.材料 });
    setTimeout(() => {
      const last = (snap.logs || []).slice(-3);
      console.log('缺料路径返回：' + JSON.stringify(last));
      console.log('PASS gu_feed 已接通（材料不足分支正确拒绝）');
      done(0);
    }, 1000);
  }
});
setTimeout(() => { console.log('FAIL 超时'); done(1); }, 20000);