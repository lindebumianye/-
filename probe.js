// 最小连通性验证：1 个机器人登录 + 收 snapshot
const url = 'ws://127.0.0.1:8799';
const ws = new WebSocket(url);
let t0 = Date.now(), frames = 0, bytes = 0, firstAt = 0;
const tss = [];
ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'hello', account_id: 'probe01', code: 'QINGMAO-2026',
    password: 'bench1234', nick: 'probe01', caps: { patch: 1 } }));
};
ws.onmessage = (ev) => {
  frames++; bytes += ev.data.length;
  let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
  const now = Date.now();
  if (!firstAt) { firstAt = now - t0; console.log('首帧', firstAt, 'ms  type=', m.type); }
  if (m.type === 'patch' || m.type === 'snapshot') {
    tss.push(now);
    const s = m.full || (m.type === 'snapshot' ? m : null);
    if (s && s.player && frames < 4)
      console.log('  r,c=', s.tile && s.tile.r, s.tile && s.tile.c, 'moving=', s.player.moving,
        'name=', s.tile && s.tile.name, 'bytes=', ev.data.length);
  }
  if (m.type === 'error') console.log('  ERR', m.msg);
  if (m.type === 'snapshot' || (m.type === 'patch' && frames > 1)) {
    if (frames > 6) {
      const gaps = []; for (let i = 1; i < tss.length; i++) gaps.push(tss[i] - tss[i - 1]);
      console.log('帧数', frames, '字节', bytes, '间隔', gaps.join(','));
      ws.close(); process.exit(0);
    }
  }
};
ws.onerror = (e) => { console.log('WSERR', e.message || e); process.exit(2); };
setTimeout(() => { console.log('超时 frames=', frames, 'bytes=', bytes); process.exit(3); }, 12000);