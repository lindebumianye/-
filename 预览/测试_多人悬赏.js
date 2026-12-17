/* 蛊仙传 · 多人悬赏榜 协议级联调脚本（预览服 8787）
   用法：
     node 预览\测试_多人悬赏.js create   # 建两个测试号并退出（之后外部改档加血）
     node 预览\测试_多人悬赏.js run      # 跑完整抢单流程
*/
const E = require('E:/安卓工程/runtime/engine.js');
const path = require('path');
const DB = 'E:/安卓工程/runtime/server/data/qingmao.db';
const URL = 'ws://127.0.0.1:8787';
const CODE = 'TEST-ONLY', PASS = 'test1234';
const G = E.WORLD.grid;
const H = G.length, W = G[0].length;
const VIEW = Number(E.WORLD.VIEW_RADIUS) || 6;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);

function pass(r, c) {
  if (r < 0 || c < 0 || r >= H || c >= W) return false;
  if (!G[r][c]) return false;
  try { return !!E.passableWorld(r, c, false); } catch (e) { return false; }
}
function bfs(sr, sc, tr, tc) {
  if (sr === tr && sc === tc) return [];
  const prev = new Int32Array(H * W).fill(-2);
  const q = [sr * W + sc]; prev[sr * W + sc] = -1;
  for (let head = 0; head < q.length; head++) {
    const k = q[head], r = Math.floor(k / W), c = k % W;
    if (r === tr && c === tc) {
      const out = []; let cur = k;
      while (cur !== sr * W + sc) { out.push([Math.floor(cur / W), cur % W]); cur = prev[cur]; }
      return out.reverse();
    }
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (!pass(nr, nc)) continue;
      const nk = nr * W + nc;
      if (prev[nk] !== -2) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  return null;
}
function nearestTile(name, r, c) {
  let best = null, bd = 1e9;
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) {
    if (G[i][j] !== name) continue;
    const d = Math.abs(i - r) + Math.abs(j - c);
    if (d < bd) { bd = d; best = { r: i, c: j }; }
  }
  return best;
}

class Cli {
  constructor(id, nick) { this.id = id; this.nick = nick; this.eid = 0; this.tag = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); this.snap = null; this.toasts = []; this.shared = null; this.others = {}; }
  open() {
    return new Promise((res, rej) => {
      const ws = new WebSocket(URL); this.ws = ws;
      ws.onopen = () => {
        this.send({ type: 'hello', account_id: this.id, code: CODE, password: PASS, nick: this.nick });
      };
      ws.onerror = e => rej(new Error('ws error'));
      ws.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.type === 'snapshot') { this.snap = m; if (!this._ready) { this._ready = true; res(); } }
        else if (m.type === 'shared_board') this.shared = m;
        else if (m.type === 'toast') { this.toasts.push(m.msg); log('  [' + this.nick + ' toast] ' + m.msg); }
        else if (m.type === 'error') { this.toasts.push('ERR:' + m.msg); log('  [' + this.nick + ' error] ' + m.msg); }
        else this.others[m.type] = (this.others[m.type] || 0) + 1;
        this.lastMsg = m.type;
      };
    });
  }
  send(o) { this.ws.send(JSON.stringify(Object.assign({ event_id: this.tag + '-' + this.id + '#' + (++this.eid) }, o))); }
  async until(fn, ms) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (this.snap && fn(this.snap)) return true; await sleep(120); }
    return false;
  }
  close() { try { this.ws.close(); } catch (e) { } }
  tasks() { return (this.snap && this.snap.player && this.snap.player.tasks) || []; }
}

async function walkTo(cli, tr, tc, budget = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < budget) {
    const t = cli.snap.tile;
    if (t.r === tr && t.c === tc) return true;
    if (cli.snap.player.fight) { await sleep(600); continue; }
    const p = bfs(t.r, t.c, tr, tc);
    if (!p) throw new Error('无路径 ' + t.r + ',' + t.c + ' → ' + tr + ',' + tc);
    const step = p[Math.min(p.length - 1, VIEW - 1)];
    cli.send({ type: 'move_path', r: step[0], c: step[1] });
    await cli.until(s => s.tile.r === step[0] && s.tile.c === step[1], 5000);
  }
  throw new Error('走路超时 ' + JSON.stringify(cli.snap.tile));
}

async function fightUntilDone(cli, budget = 150000) {
  const t0 = Date.now();
  while (Date.now() - t0 < budget) {
    const p = cli.snap.player;
    const tk = (p.tasks || []).find(x => x.多人);
    if (tk && tk.done) return true;
    if (p.dead) return false;
    if (p.waitingAction) cli.send({ type: 'battle_action', attack: true });
    await sleep(350);
  }
  return false;
}

(async () => {
  const phase = process.argv[2] || 'run';
  const accs = [['ceshi_jia', '测甲'], ['ceshi_yi', '测乙']];

  if (phase === 'create') {
    for (const [id, nick] of accs) {
      const c = new Cli(id, nick); await c.open();
      log('create', id, 'spawn', JSON.stringify(c.snap.tile), 'zhuan', c.snap.player.zhuan, c.snap.player.xiao, 'hp', c.snap.player.hp + '/' + c.snap.player.hpMax, 'power', c.snap.player.power);
      c.close(); await sleep(600);
    }
    return;
  }

  const A = new Cli(accs[0][0], accs[0][1]);
  const B = new Cli(accs[1][0], accs[1][1]);
  await A.open(); await B.open();
  await sleep(500);

  if (phase === 'mat') {
    // 提交物校验：草甸拾骨需要 鹿角×3，未带材料应被拒且委托仍在身
    const spot = nearestTile('悬赏榜', A.snap.tile.r, A.snap.tile.c);
    await walkTo(A, spot.r, spot.c);
    A.send({ type: 'shared_board' }); await A.until(s => !!A.shared, 4000);
    const slot = A.shared.items.find(x => x.state === 'open' && (x.提交物 || []).length).slot;
    A.send({ type: 'accept_shared', slot });
    await sleep(900);
    const tk = A.tasks().filter(x => x.多人).find(x => x.slot === slot) || A.tasks().filter(x => x.多人)[0];
    log('[mat] 接 ' + tk.id + ' 提交物=' + JSON.stringify(tk.提交物));
    await walkTo(A, tk.event.r, tk.event.c);
    A.send({ type: 'task_event_start', task_id: tk.id, task_slot: tk.slot });
    await A.until(s => !!s.player.fight, 6000);
    const ok = await fightUntilDone(A);
    log('[mat] 打赢=' + ok);
    await walkTo(A, spot.r, spot.c);
    const s0 = A.snap.player.stones;
    const inv = JSON.stringify(A.snap.player.inventory);
    log('[mat] 背包=' + inv.slice(0, 200));
    A.send({ type: 'submit_task', task_id: tk.id, task_slot: tk.slot });
    await sleep(1400);
    log('[mat] 无材料提交后 元石 ' + s0 + ' → ' + A.snap.player.stones + '；在身多人=' + A.tasks().filter(x => x.多人).length + '（应仍 1）');
    log('[mat] toast: ' + JSON.stringify(A.toasts.slice(-3)));
    A.close(); B.close(); await sleep(300); process.exit(0);
  }

  if (phase === 'race') {
    // 双人同时打完同一条，先提交者得奖，后提交者走「已被抢下」幂等分支
    const spot = nearestTile('悬赏榜', A.snap.tile.r, A.snap.tile.c);
    A.send({ type: 'shared_board' }); await A.until(s => !!A.shared, 4000);
    const slot = A.shared.items.find(x => x.state === 'open').slot;
    await walkTo(A, spot.r, spot.c); await walkTo(B, spot.r, spot.c);
    A.send({ type: 'accept_shared', slot }); B.send({ type: 'accept_shared', slot });
    await A.until(s => (s.player.tasks || []).some(x => x.多人), 5000);
    await B.until(s => (s.player.tasks || []).some(x => x.多人), 5000);
    log('[race] slot ' + slot + ' A/B 都已接单；A=' + A.tasks().filter(x => x.多人).length + ' B=' + B.tasks().filter(x => x.多人).length);
    for (const C of [A, B]) {
      const tk = C.tasks().filter(x => x.多人)[0];
      await walkTo(C, tk.event.r, tk.event.c);
      C.send({ type: 'task_event_start', task_id: tk.id, task_slot: tk.slot });
      await C.until(s => !!s.player.fight, 6000);
      const ok = await fightUntilDone(C);
      log('[race] ' + C.nick + ' 打赢=' + ok + ' done=' + JSON.stringify(C.tasks().filter(x => x.多人).map(x => [x.id, x.done])));
    }
    const s0 = A.snap.player.stones;
    await walkTo(A, spot.r, spot.c);
    A.send({ type: 'submit_task', task_id: A.tasks().filter(x => x.多人)[0].id, task_slot: A.tasks().filter(x => x.多人)[0].slot });
    await sleep(1500);
    log('[race] A 提交后 元石 ' + s0 + ' → ' + A.snap.player.stones + '；A 在身=' + A.tasks().filter(x => x.多人).length);
    log('[race] B 在身=' + B.tasks().filter(x => x.多人).length + '（应保留：B 已打完但输在提交晚）');
    const bt = B.tasks().filter(x => x.多人)[0];
    if (bt) {
      await walkTo(B, spot.r, spot.c);
      const sB = B.snap.player.stones;
      B.send({ type: 'submit_task', task_id: bt.id, task_slot: bt.slot });
      await sleep(1500);
      log('[race] B 后提交 元石 ' + sB + ' → ' + B.snap.player.stones + '；B 在身=' + B.tasks().filter(x => x.多人).length + '（应 0，且不加元石）');
    }
    A.close(); B.close(); await sleep(300); process.exit(0);
  }

  // ---- 1. 榜面一致性 ----
  A.send({ type: 'shared_board' }); B.send({ type: 'shared_board' });
  await A.until(s => !!A.shared, 4000); await B.until(s => !!B.shared, 4000);
  const ia = A.shared.items, ib = B.shared.items;
  log('\n[1] 多人榜 items=' + ia.length + ' / ' + ib.length + '  key=' + A.shared.key);
  ia.forEach(x => log('   slot' + x.slot, x.id, x.难度档, x.极难 ? '极难' : '', x.委托名, '奖励元石', x.奖励元石, '参与', x.参与, x.state));
  const sameIds = ia.length === ib.length && ia.every((x, i) => x.id === ib[i].id);
  const hardCount = ia.filter(x => x.极难).length;
  log('   两号同榜=' + sameIds + '  极难数=' + hardCount + '  转数档=' + A.shared.转数档 + '  上限=' + A.shared.cap);

  // ---- 2. 个人榜不越级 ----
  const board = A.snap.player.board;
  const ranks = board.items.map(x => x.转数档);
  log('\n[2] 个人榜 转数档=' + board.转数档 + ' 各条=' + JSON.stringify(ranks) + ' 越级=' + ranks.some(z => Number(z) !== Number(board.转数档)));

  // ---- 3. 站位 + 接单 ----
  const spot = nearestTile('悬赏榜', A.snap.tile.r, A.snap.tile.c);
  log('\n[3] 悬赏榜坐标 r' + spot.r + 'c' + spot.c);
  await walkTo(A, spot.r, spot.c); log('   A 到位', JSON.stringify(A.snap.tile.r + ',' + A.snap.tile.c));
  await walkTo(B, spot.r, spot.c); log('   B 到位', JSON.stringify(B.snap.tile.r + ',' + B.snap.tile.c));

  // 未站位时应被拒（用越界 slot 之外的检查跳过，这里直接验重复接单）
  A.send({ type: 'accept_shared', slot: 0 });
  await A.until(s => (s.player.tasks || []).some(x => x.多人), 5000);
  const ta = A.tasks().filter(x => x.多人);
  log('   A 接单后多人委托=' + ta.length + ' ' + JSON.stringify(ta.map(x => ({ id: x.id, slot: x.slot, 难度: x.难度档, event: x.event }))));

  B.send({ type: 'accept_shared', slot: 0 });
  await B.until(s => (s.player.tasks || []).some(x => x.多人), 5000);
  log('   B 抢同一槽，多人委托=' + B.tasks().filter(x => x.多人).length);

  // 上限 2 条：A 再接两条应被拒
  A.send({ type: 'accept_shared', slot: 1 });
  await sleep(600);
  A.send({ type: 'accept_shared', slot: 2 });
  await sleep(600);
  log('   A 接 3 条后多人委托=' + A.tasks().filter(x => x.多人).length + '（上限应 ' + A.shared.cap + '）');

  // ---- 4. 打怪 ----
  const tsk = A.tasks().filter(x => x.多人)[0];
  const ev = tsk.event;
  log('\n[4] 事件点 r' + ev.r + 'c' + ev.c + ' tile=' + ev.tile + ' 怪=' + ev.战斗怪);
  await walkTo(A, ev.r, ev.c);
  log('   A 到事件点', A.snap.tile.r + ',' + A.snap.tile.c);
  A.send({ type: 'task_event_start', task_id: tsk.id, task_slot: tsk.slot });
  const gotFight = await A.until(s => !!s.player.fight, 6000);
  log('   开战=' + gotFight + (A.snap.player.fight ? ' 敌方=' + JSON.stringify((A.snap.player.fight.units || []).map(u => u.name + ' ' + u.hp)) : ''));
  const won = await fightUntilDone(A);
  log('   打赢=' + won + ' hp=' + A.snap.player.hp + ' 任务done=' + JSON.stringify(A.tasks().filter(x => x.多人).map(x => [x.id, x.done])));

  // ---- 5. 回榜抢单 ----
  const stones0 = A.snap.player.stones;
  await walkTo(A, spot.r, spot.c);
  A.send({ type: 'submit_task', task_id: tsk.id, task_slot: tsk.slot });
  await sleep(1500);
  log('\n[5] 提交后 A 元石 ' + stones0 + ' → ' + A.snap.player.stones + '；A 在身多人=' + A.tasks().filter(x => x.多人).length);
  const bTasks = B.tasks().filter(x => x.多人);
  log('   B 在身多人=' + bTasks.length + '（应 0，被抢自动失败）');
  A.send({ type: 'shared_board' }); await sleep(800);
  log('   榜面 slot0 = ' + JSON.stringify(A.shared.items[0] && { state: A.shared.items[0].state, winner: A.shared.items[0].winner }));

  // ---- 6. 被抢后再提交要幂等失败 ----
  B.send({ type: 'submit_task', task_id: tsk.id, task_slot: tsk.slot });
  await sleep(1200);
  log('\n[6] B 重复提交后（无 done 应被拒）B 在身=' + B.tasks().filter(x => x.多人).length);

  log('\n完成。其他消息类型：' + JSON.stringify(A.others));
  A.close(); B.close();
  await sleep(300);
  process.exit(0);
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });