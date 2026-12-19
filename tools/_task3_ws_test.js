/* Task #3 集成冒烟：WS 登录 → 材料图鉴字段 → 别名归一 → 泛称组份数 */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = 'ws://127.0.0.1:8790';
(async () => {
  const ws = new WebSocket(URL);
  const got = [];
  ws.onmessage = e => { try { got.push(JSON.parse(e.data)); } catch (x) {} };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = o => ws.send(JSON.stringify(Object.assign({ event_id: 't3-' + Date.now() + '-' + Math.random() }, o)));
  const wait = async (type, ms = 5000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = got.findIndex(m => m.type === type);
      if (i >= 0) return got.splice(i, 1)[0];
      await sleep(40);
    }
    throw new Error('timeout waiting ' + type);
  };
  send({ type: 'hello', account_id: 'task3test', password: 'test1234', code: 'QINGMAO-2026', nick: '图鉴测试' });
  await wait('snapshot');
  send({ type: 'codex_query', kind: '材料', cats: [], q: '' });
  const codex = await wait('codex');
  const byName = Object.fromEntries((codex.items || []).map(x => [x.名称, x]));
  const R = {
    codexCount: codex.count,
    hasOldWine: !!byName['酸味美酒'], hasNewWine: !!byName['杨梅酒'],
    xianFeng: byName['凤鸣火'] && {
      仙材: byName['凤鸣火'].仙材, 仙转数: byName['凤鸣火'].仙转数,
      玩法转数: byName['凤鸣火'].玩法转数, 来源: byName['凤鸣火'].获取方式
    },
    xianQi: byName['天气'] && { 仙材: byName['天气'].仙材, 仙转数: byName['天气'].仙转数, 非转数: byName['天气'].非转数材料 },
    fanQuan: byName['天然元泉'] && { 仙材: byName['天然元泉'].仙材, 来源: byName['天然元泉'].获取方式 },
    deleted: ['息壤', '镔铁', '砚石', '鲨魔心', '蛊师心脏'].filter(n => !!byName[n]),
    newHorn: !!byName['万目大明牛角'],
    xianCount: (codex.items || []).filter(x => x.仙材).length
  };
  console.log('CODEX ' + JSON.stringify(R));
  ws.close();
})().catch(e => { console.error('FATAL', e.message); process.exitCode = 1; });
