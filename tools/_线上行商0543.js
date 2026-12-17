// v0.5.43：行商 4~5 转材料抽查（古月寨行商 67,120）
const ws = new WebSocket('ws://8.138.91.66:8787');
let ev = 0; const evid = () => 'e' + Date.now() + '_' + (++ev);
let snap = null; const errs = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: 'smoke0543', code: 'TEST-ONLY', password: 'test1234', nick: '烟测0543', event_id: evid() }));
ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m.world) snap = m; if (m.type === 'error') errs.push(m.msg); };
const V = () => (snap && snap.viewport) || {}, W = () => (snap && snap.world) || {};
async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(200); } return false; }
(async () => {
  await wait(2400);
  if (!snap) { console.log('无快照'); process.exit(1); }
  console.log('起点 ' + V().r + ',' + V().c + ' 阶段=' + snap.player.phase);
  for (let i = 0; i < 10; i++) {
    if (V().r === 67 && V().c === 120) break;
    ws.send(JSON.stringify({ type: 'move_path', r: 67, c: 120, event_id: evid() }));
    await until(() => V().r === 67 && V().c === 120, 6000);
  }
  console.log('到达 ' + V().r + ',' + V().c + ' err=' + JSON.stringify(errs.slice(-2)));
  const pd = W().peddler;
  if (!pd) { console.log('✗ 没拿到行商数据'); process.exit(0); }
  const mats = pd.mats || [];
  const byT = {}; mats.forEach(m => byT[m.转数 || '?'] = (byT[m.转数 || '?'] || 0) + 1);
  console.log('行商 ' + (pd.名 || pd.id || '') + ' 材料 ' + mats.length + ' 件，转分布 ' + JSON.stringify(byT));
  mats.forEach(m => console.log('  ' + m['名称'] + ' ' + (m.转数 || '?') + '转 ×' + m['数量'] + ' @' + m['价']));
  process.exit(0);
})().catch(e => { console.log('异常 ' + e.message); process.exit(1); });
setTimeout(() => { console.log('超时'); process.exit(0); }, 90000);