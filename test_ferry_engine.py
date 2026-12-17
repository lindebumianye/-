# -*- coding: utf-8 -*-
"""引擎侧自检：桥可走、渡口可站、江不可走、渡口成对"""
import subprocess, json, textwrap, os

js = r'''
const E = require('E:/安卓工程/runtime/engine.js');
const W = E.WORLD;
console.log('rows/cols', W.rows, W.cols, 'BRIDGE', W.BRIDGE, 'FERRY pairs', (W.FERRY_PAIRS||[]).length);
let bad = [];
for (const f of (W.FERRY_PAIRS||[])) {
  for (const [r,c] of [f.a, f.b]) {
    if (E.tileWorld(r,c) !== '渡口') bad.push(['tile', r, c, E.tileWorld(r,c)]);
    if (!E.passableWorld(r,c)) bad.push(['blocked', r, c]);
  }
  const o = E.ferryOf(f.a[0], f.a[1]);
  if (!o || o.to[0] !== f.b[0] || o.to[1] !== f.b[1]) bad.push(['pair', f.id]);
  const o2 = E.ferryOf(f.b[0], f.b[1]);
  if (!o2 || o2.to[0] !== f.a[0] || o2.to[1] !== f.a[1]) bad.push(['pair2', f.id]);
}
let bridgeCells = 0, riverCells = 0, riverWalkable = 0, bridgeWalkable = 0;
for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) {
  const t = E.tileWorld(r, c);
  if (t === '桥') { bridgeCells++; if (E.passableWorld(r,c)) bridgeWalkable++; }
  if (W.RIVER_NAMES.indexOf(t) >= 0) { riverCells++; if (E.passableWorld(r,c)) riverWalkable++; }
}
console.log('桥格', bridgeCells, '可走', bridgeWalkable, '| 江格', riverCells, '可走', riverWalkable);
console.log('bad', JSON.stringify(bad.slice(0, 8)));
'''

open(r'E:\压测\_t.js', 'w', encoding='utf-8').write(js)
print(subprocess.run(['node', r'E:\压测\_t.js'], capture_output=True, text=True, encoding='utf-8').stdout)