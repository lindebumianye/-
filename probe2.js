const E = require('./run/engine.js');
const ws = new WebSocket('ws://127.0.0.1:8799');
let pos = null, sends = 0, ev = 0, moved = 0, frames = 0, toasts = {}, lastSend = 0;
const trail = [];
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: 'dg01', code: 'QINGMAO-2026',
  password: 'bench1234', nick: 'dg01', caps: { patch: 1 } }));
ws.onmessage = (ev2) => {
  const m = JSON.parse(ev2.data);
  if (m.type === 'toast') { toasts[m.msg] = (toasts[m.msg] || 0) + 1; return; }
  if (m.type === 'error') { toasts['ERR:' + m.msg] = (toasts['ERR:' + m.msg] || 0) + 1; return; }
  if (m.type !== 'patch' && m.type !== 'snapshot') return;
  frames++;
  const s = m.full || m;
  if (!s.tile) return;
  const cur = { r: s.tile.r, c: s.tile.c };
  const changed = !pos || pos.r !== cur.r || pos.c !== cur.c;
  if (changed) { moved++; trail.push(cur.r + ',' + cur.c); }
  pos = cur;
  if (!changed && Date.now() - lastSend > 450) {
    for (let t = 0; t < 12; t++) {
      const dr = (Math.random() * 13 | 0) - 6, dc = (Math.random() * 13 | 0) - 6;
      const d = Math.abs(dr) + Math.abs(dc); if (d < 3 || d > 6) continue;
      const tr = pos.r + dr, tc = pos.c + dc;
      if (!E.passableWorld(tr, tc, false)) continue;
      const f = E.findPathWorld(pos.r, pos.c, tr, tc, false);
      if (!f) continue;
      lastSend = Date.now(); sends++;
      ws.send(JSON.stringify({ type: 'move_path', r: tr, c: tc, event_id: 'dg01:' + (++ev) }));
      return;
    }
  }
};
setTimeout(() => {
  console.log(JSON.stringify({ frames, sends, moved, pos, trail: trail.join(' | '), toasts }));
  process.exit(0);
}, 12000);