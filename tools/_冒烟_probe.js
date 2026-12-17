// 线上冒烟：连 WS，发 codex_query / 一条世界频道消息，看服务端是否异常
const WebSocket = require('/usr/lib/node_modules/pm2/node_modules/ws');
const url = 'ws://127.0.0.1:8787';
const ws = new WebSocket(url);
let got = 0;
const timer = setTimeout(() => { console.log('超时结束，收到 ' + got + ' 条消息'); ws.close(); process.exit(0); }, 6000);
ws.on('open', () => {
  console.log('已连接');
  ws.send(JSON.stringify({ type: 'codex_query', kind: '蛊虫', page: 1 }));
  ws.send(JSON.stringify({ type: 'world_chat', text: '__smoke_test__' }));
});
ws.on('message', d => {
  got++;
  const s = d.toString();
  let o = null; try { o = JSON.parse(s); } catch (e) {}
  if (o) {
    if (o.type === 'codex') console.log('codex: total=' + o.total + ' count=' + (o.list ? o.list.length : '?') + ' 首条=' + (o.list && o.list[0] && o.list[0].名称));
    else console.log('消息 type=' + o.type + ' ' + s.slice(0, 120));
  } else console.log('非 JSON ' + s.slice(0, 80));
});
ws.on('error', e => { console.log('WS 错误: ' + e.message); clearTimeout(timer); process.exit(1); });
ws.on('close', () => { clearTimeout(timer); console.log('关闭，共收到 ' + got + ' 条'); process.exit(0); });