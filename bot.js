// 压测机器人：模拟真实玩家（登录 → 持续在地图上走动 / 或只挂机站着）
// 用法：node bot.js --n 50 --mode walk --sec 30 --prefix benchA
const E = require('./run/engine.js');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1]]); return a; }, []));
const N = Number(args.n || 10), MODE = args.mode || 'idle', SEC = Number(args.sec || 20);
const PORT = Number(args.port || 8799), PREFIX = args.prefix || 'bench';
const CODE = 'QINGMAO-2026';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const bots = [];
const agg = { ok: 0, fail: 0, frames: 0, bytes: 0, firstMs: [], errs: {} };

function nowMs() { return Date.now(); }

function mkBot(i) {
  const id = PREFIX + String(i).padStart(4, '0');
  const b = { id, ws: null, t0: nowMs(), firstAt: 0, frames: 0, bytes: 0,
    snapTs: [], pos: null, timer: null, dead: false };
  const ws = new WebSocket('ws://127.0.0.1:' + PORT);
  b.ws = ws;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', account_id: id, code: CODE,
    password: 'bench1234', nick: id, caps: { patch: 1 } }));
  ws.onmessage = (ev) => {
    b.frames++; b.bytes += ev.data.length;
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.type === 'error') { agg.errs[m.msg] = (agg.errs[m.msg] || 0) + 1; return; }
    if (m.type === 'hello_ack') { agg.ok++; return; }
    if (m.type !== 'patch' && m.type !== 'snapshot') return;
    const t = nowMs();
    if (!b.firstAt) { b.firstAt = t - b.t0; agg.firstMs.push(b.firstAt); }
    b.snapTs.push(t);
    const s = m.full || m;
    if (s.tile) b.pos = { r: s.tile.r, c: s.tile.c };
    if (MODE === 'walk' && b.pos && !b.walkTimer) {
      // 真实玩家节奏：每 1.2~2.2 秒点一次目的地，走完再点下一次
      const tick = () => {
        if (!b.pos || b.dead) return;
        tryStep(b);
        b.walkTimer = setTimeout(tick, 1200 + Math.random() * 1000);
      };
      b.walkTimer = setTimeout(tick, 300);
    }
  };
  ws.onerror = () => { agg.fail++; b.dead = true; };
  ws.onclose = () => { b.dead = true; };
  return b;
}

// 真实玩家：目标点选 3~6 格远，服务端自动寻路连走；走到位再点下一个
function tryStep(b) {
  const { r, c } = b.pos;
  const R = 6;
  for (let tries = 0; tries < 12; tries++) {
    const dr = (Math.random() * (R * 2 + 1) | 0) - R;
    const dc = (Math.random() * (R * 2 + 1) | 0) - R;
    const dist = Math.abs(dr) + Math.abs(dc);
    if (dist < 3 || dist > R) continue;
    const tr = r + dr, tc = c + dc;
    if (!E.passableWorld(tr, tc, false)) continue;
    if (!E.findPathWorld(r, c, tr, tc, false)) continue;
    b.ev = (b.ev || 0) + 1;
    b.lastSend = Date.now();
    b.ws.send(JSON.stringify({ type: 'move_path', r: tr, c: tc, event_id: b.id + ':' + b.ev }));
    return;
  }
}

for (let i = 0; i < N; i++) bots.push(mkBot(i));

function stats(arr) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const p = q => s[Math.min(s.length - 1, Math.floor(s.length * q))];
  return { min: s[0], p50: p(0.5), p95: p(0.95), max: s[s.length - 1], avg: Math.round(s.reduce((a, b) => a + b, 0) / s.length) };
}

setTimeout(() => {
  const gaps = [];
  for (const b of bots) for (let i = 1; i < b.snapTs.length; i++) gaps.push(b.snapTs[i] - b.snapTs[i - 1]);
  const out = {
    mode: MODE, bots: N, sec: SEC,
    loginOk: agg.ok, loginFail: agg.fail,
    frames: bots.reduce((a, b) => a + b.frames, 0),
    bytes: bots.reduce((a, b) => a + b.bytes, 0),
    firstFrameMs: stats(agg.firstMs),
    snapGapMs: stats(gaps),
    gapsOver1_5s: gaps.filter(g => g > 1500).length,
    gapsOver3s: gaps.filter(g => g > 3000).length,
    perBotBytesPerSec: Math.round(bots.reduce((a, b) => a + b.bytes, 0) / N / (SEC || 1)),
    errs: agg.errs
  };
  console.log(JSON.stringify(out));
  for (const b of bots) try { b.ws.close(); } catch (e) {}
  setTimeout(() => process.exit(0), 300);
}, SEC * 1000);