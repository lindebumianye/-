# -*- coding: utf-8 -*-
"""v4：服务端 —— ferry_cross 意图 + 文案"""
import io
from pathlib import Path

p = Path(r'E:\安卓工程\server\index.js')
s = io.open(p, encoding='utf-8', newline='').read()

old = "          ? '大江不可移动、不可涉水，只能在渡口过江'"
new = "          ? '大江不可移动、不可涉水：走桥，或到两岸渡口乘船过江'"
assert old in s
s = s.replace(old, new, 1)

anchor = "    case 'hidden_task': {"
add = """    // ===== v0.5.56：渡口乘船 —— 两岸成对，直接到对岸渡口，江面仍不可走 =====
    case 'ferry_cross': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.koPending && !p.moving && !p.fight,
        '当前不能乘船')) break;
      const f = E.ferryOf(p.mapR, p.mapC);
      if (!need(client, !!f, '需站在渡口才能乘船')) break;
      const now = Date.now();
      if (p.ferryAt && now - p.ferryAt < (E.WORLD.FERRY_CD || 1200)) {
        client.send({ type: 'toast', msg: '船还没靠岸，稍等片刻', warn: true, ms: 800 }); break;
      }
      const tr = f.to[0], tc = f.to[1];
      if (!need(client, E.passableWorld(tr, tc), '对岸渡口暂时无法靠岸')) break;
      const fee = E.WORLD.FERRY_FEE || 0;
      if (fee > 0 && (p.stones || 0) < fee) {
        client.send({ type: 'toast', msg: '船资不足：需 ' + fee + ' 枚元石', warn: true, ms: 1200 }); break;
      }
      if (fee > 0) p.stones -= fee;
      p.ferryAt = now;
      p.mapR = tr; p.mapC = tc; p.pathQueue = []; p.moving = false;
      exploreAround(p, tr, tc);
      log(p, '乘船过江【' + (f.pair.name || '渡口') + '】→ r' + tr + 'c' + tc +
        (fee > 0 ? '（船资 ' + fee + ' 元石）' : ''));
      savePlayer(p); push(p); break;
    }
    case 'hidden_task': {"""
assert anchor in s
s = s.replace(anchor, add, 1)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('server patched')