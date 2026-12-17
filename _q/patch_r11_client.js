const fs = require('fs');
function rep(s, old, neu, label, expect = 1) {
  const n = s.split(old).length - 1;
  if (n !== expect) throw new Error('[' + label + '] expect ' + expect + ' got ' + n + ' :: ' + old.slice(0, 60));
  return s.split(old).join(neu);
}
const files = [
  'E:/安卓工程/styles/base/client.html',
  'E:/安卓工程/server/client.html',
  'E:/安卓工程/runtime/server/client.html',
  'E:/安卓工程/app/src/main/assets/client.html',
  'E:/安卓工程/runtime/android/app/src/main/assets/client.html',
];
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const crlf = (s.match(/\r\n/g) || []).length, lf = (s.match(/\n/g) || []).length;
  const eol = crlf > lf / 2 ? '\r\n' : '\n';
  console.log(f.split('/').slice(-3).join('/'), 'crlf=' + crlf, 'lf=' + lf, 'use=' + JSON.stringify(eol));
  // 1) tile class：桥→bridge、渡口→dock（两套渲染器各一处）
  let n = 0;
  s = s.replace(/([ \t]*)else if\(t==='渡口'\)cl\+='bridge';/g, (m, ind) => {
    n++;
    return ind + "else if(t==='桥')cl+='bridge';" + eol + ind + "else if(t==='渡口')cl+='dock';";
  });
  if (n !== 2) throw new Error('tile class count ' + n + ' in ' + f);
  // 2) 详情描述
  s = rep(s, "'大江 '+t+'：不可移动、不可涉水，只能在渡口过江'", "'大江 '+t+'：不可移动、不可涉水，走桥或到两岸渡口乘船过江'", 'river-desc');
  s = rep(s, ":(t==='渡口')?'渡口 · 唯一可过江的通道，可通行'",
    ":(t==='桥')?'桥 · 横跨江面的木桥，可直接走过去'" + eol + "    :(t==='渡口')?'渡口 · 木栈码头：站在这里可乘船到对岸（江面本身不可走）'", 'dock-desc');
  // 3) 动作栏：站在渡口显示乘船过江按钮
  const anc = "  if(t==='寨门')a.appendChild(btn('出寨窜门'";
  const blk = [
    "  if(t==='渡口'&&E&&E.ferryOf){",
    "    const _f=E.ferryOf(tile.r,tile.c);",
    "    if(_f)a.appendChild(btn('乘船过江 → 对岸 r'+_f.to[0]+'c'+_f.to[1],()=>send({type:'ferry_cross'})));",
    "  }",
    ""
  ].join(eol);
  s = rep(s, anc, blk + anc, 'ferry-btn');
  // 4) 小地图固定色：桥=#c8a45a（原渡口色）、渡口=#e08a4a
  s = rep(s, "'碧龙江':'#2f6a86','渡口':'#c8a45a','浅滩':'#3a7ca5'",
    "'碧龙江':'#2f6a86','桥':'#c8a45a','渡口':'#e08a4a','浅滩':'#3a7ca5'", 'minimap');
  fs.writeFileSync(f, s, 'utf8');
  console.log('  OK ->', s.length);
}