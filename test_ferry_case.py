# -*- coding: utf-8 -*-
"""把 server/index.js 里真实的 ferry_cross 分支抽出来，在假环境里跑三种情形"""
import io, subprocess, json

src = io.open(r'E:\安卓工程\server\index.js', encoding='utf-8', newline='').read()
i = src.index("case 'ferry_cross': {")
j = src.index("case 'hidden_task':", i)
block = src[i:j].rstrip()

harness = r'''
const E = require('E:/安卓工程/runtime/engine.js');
const pair = E.WORLD.FERRY_PAIRS[0];
function mkP(r, c) { return { phase: 'world', dead: false, koPending: false, moving: false, fight: null,
  mapR: r, mapC: c, stones: 0, pathQueue: [1, 2], name: '测试' }; }
function run(p, toasts) {
  const ev = [];
  const client = { send: (m) => { toasts.push(m); } };
  const need = (cl, cond, msg) => { if (!cond) { cl.send({ type: 'toast', msg }); return false; } return true; };
  const exploreAround = (pp, r, c) => ev.push(['explore', r, c]);
  const log = (pp, m) => ev.push(['log', m]);
  const savePlayer = () => ev.push(['save']);
  const push = () => ev.push(['push']);
  (function () {
    switch ('ferry_cross') {
    __BLOCK__
    }
  })();
  return { p, ev };
}
let t = [];
// 1) 站在岸上（非渡口）
let a = run(mkP(pair.a[0] + 3, pair.a[1]), t);
console.log('岸上：', JSON.stringify(a.p.mapR + ',' + a.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
// 2) 站在渡口
t = [];
let b = run(mkP(pair.a[0], pair.a[1]), t);
console.log('渡口：', JSON.stringify(b.p.mapR + ',' + b.p.mapC), '期望', JSON.stringify(pair.b.join(',')),
  '事件=', JSON.stringify(b.ev));
// 3) 冷却内立刻再来一次（复用刚过江的同一个玩家对象）
t = [];
let c = run(b.p, t);
console.log('冷却：', JSON.stringify(c.p.mapR + ',' + c.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
// 4) 战斗状态
t = [];
let p4 = mkP(pair.a[0], pair.a[1]); p4.fight = { on: true };
let d = run(p4, t);
console.log('战斗中：', JSON.stringify(d.p.mapR + ',' + d.p.mapC), 'toast=', t.map(x => x.msg).join('/'));
'''

js = harness.replace('__BLOCK__', block)
open(r'E:\压测\_ferry_case.js', 'w', encoding='utf-8').write(js)
r = subprocess.run(['node', r'E:\压测\_ferry_case.js'], capture_output=True, text=True, encoding='utf-8')
print(r.stdout)
print(r.stderr[:1200])