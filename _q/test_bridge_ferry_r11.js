const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
const out = [];
const ok = (name, cond, extra) => { out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); };
ok('ROAD_NAMES 含桥不含渡口', W.ROAD_NAMES.has('桥') && !W.ROAD_NAMES.has('渡口'), JSON.stringify([...W.ROAD_NAMES]));
const bridge = W.BRIDGE_TILES[0];
const ferry = W.FERRY_PAIRS[0];
const bR = bridge[0], bC = bridge[1];
const fR = ferry.a[0], fC = ferry.a[1];
ok('桥格 surfaceOf=1(水)', W.surfaceOf(bR, bC) === 1, `r${bR}c${bC} t=${E.tileWorld(bR, bC)} surf=${W.surfaceOf(bR, bC)}`);
ok('桥格 groundOf=1(路层)', W.groundOf(bR, bC) === 1, `ground=${W.groundOf(bR, bC)}`);
ok('桥格可通行 passableWorld', E.passableWorld(bR, bC) === true);
ok('渡口格 surfaceOf=1(水)', W.surfaceOf(fR, fC) === 1, `r${fR}c${fC} t=${E.tileWorld(fR, fC)} surf=${W.surfaceOf(fR, fC)}`);
ok('渡口格 groundOf=0(不铺路)', W.groundOf(fR, fC) === 0, `ground=${W.groundOf(fR, fC)}`);
ok('渡口格可站立 passableWorld', E.passableWorld(fR, fC) === true);
// 全部桥/渡口逐格复核
let bad = 0;
for (const [r, c] of W.BRIDGE_TILES) if (E.tileWorld(r, c) !== '桥' || W.surfaceOf(r, c) !== 1 || W.groundOf(r, c) !== 1 || !E.passableWorld(r, c)) bad++;
ok('全部 ' + W.BRIDGE_TILES.length + ' 格桥一致', bad === 0, 'bad=' + bad);
let fbad = 0, fcnt = 0;
for (const f of W.FERRY_PAIRS) {
  for (const [r, c] of [f.a, f.b]) {
    fcnt++;
    const o = E.ferryOf(r, c);
    const tgt = E.ferryTarget(r, c);
    const other = (r === f.a[0] && c === f.a[1]) ? f.b : f.a;
    if (E.tileWorld(r, c) !== '渡口' || W.surfaceOf(r, c) !== 1 || W.groundOf(r, c) !== 0 || !E.passableWorld(r, c)) fbad++;
    if (!o || !o.to || o.to[0] !== other[0] || o.to[1] !== other[1] || !tgt || tgt[0] !== other[0] || tgt[1] !== other[1] || o.pair.name !== f.name) fbad++;
  }
}
ok(W.FERRY_PAIRS.length + ' 对渡口(' + fcnt + '格) 成对互指一致', fbad === 0, 'bad=' + fbad);
ok('非渡口格 ferryOf=null', E.ferryOf(0, 0) === null && E.ferryTarget(0, 0) === null);
ok('export ferryOf/ferryTarget', typeof E.ferryOf === 'function' && typeof E.ferryTarget === 'function');
ok('江格仍不可走', E.passableWorld(...(() => { for (let r = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++) if (W.RIVER_NAMES.indexOf(W.grid[r][c]) >= 0) return [r, c]; return [0, 0]; })()) === false);
// 找一座桥：左右两侧能在 7 步内互达（验证桥真的连通）
let foundPath = null, crossCnt = 0;
for (const [r, c] of W.BRIDGE_TILES) {
  const nbs = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([rr, cc]) =>
    E.passableWorld(rr, cc) && E.tileWorld(rr, cc) !== '桥');
  for (const a of nbs) for (const b of nbs) {
    if (a === b || foundPath) continue;
    const q = E.findPathWorld(a[0], a[1], b[0], b[1], false);
    if (q && q.length && q.some(([qr, qc]) => qr === r && qc === c)) {
      foundPath = { br: r, bc: c, from: [a[0], a[1], E.tileWorld(a[0], a[1])], to: [b[0], b[1], E.tileWorld(b[0], b[1])], steps: q.length };
      crossCnt++;
    }
  }
}
ok('存在经桥的 findPathWorld 寻路连通（路径确实过桥格）', !!foundPath, JSON.stringify(foundPath));
// 大地图.json meta 文案核对
const j = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
ok('大地图 meta.大江.通行 已重锚', /桥可步行过江/.test(j.meta.大江.通行) && /ferry_cross/.test(j.meta.大江.通行), j.meta.大江.通行);
ok('大地图 meta.桥渡机制 已写入', !!j.meta.桥渡机制 && j.meta.桥格数 === 50 && j.meta.渡口对数 === 7, j.meta.桥渡机制.slice(0, 40));
ok('大地图 meta.说明 已更新为 360×480', /360×480/.test(j.meta.说明), j.meta.说明.slice(0, 50));
// 服务端静态校验
const srv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
ok('server INTENTS 含 ferry_cross', /INTENTS\.add\('ferry_cross'\)/.test(srv));
ok('server 有 ferry_cross 分支', /case 'ferry_cross': \{/.test(srv));
ok('server 江格提示新文案', srv.includes('走桥，或到两岸渡口乘船过江') && !srv.includes('只能在渡口过江'));
ok('server 旧文案已清', !srv.includes('只能在渡口过江'));
// 客户端五份静态校验
const cfiles = ['E:/安卓工程/styles/base/client.html', 'E:/安卓工程/server/client.html', 'E:/安卓工程/runtime/server/client.html', 'E:/安卓工程/app/src/main/assets/client.html', 'E:/安卓工程/runtime/android/app/src/main/assets/client.html'];
let cb = 0;
for (const f of cfiles) {
  const s = fs.readFileSync(f, 'utf8');
  const checks = [
    s.split("else if(t==='桥')cl+='bridge';").length - 1 === 2,
    s.split("else if(t==='渡口')cl+='dock';").length - 1 === 2,
    !s.includes("t==='渡口')cl+='bridge'"),
    s.includes('走桥或到两岸渡口乘船过江'),
    s.includes("桥 · 横跨江面的木桥，可直接走过去"),
    s.includes("渡口 · 木栈码头：站在这里可乘船到对岸"),
    s.includes("乘船过江 → 对岸 r'+_f.to[0]+'c'+_f.to[1]"),
    s.includes("{type:'ferry_cross'}"),
    s.includes("'桥':'#c8a45a','渡口':'#e08a4a'"),
    !s.includes("渡口':'#c8a45a")
  ];
  if (checks.every(Boolean)) cb++; else out.push('FAIL client checks ' + f + ' ' + JSON.stringify(checks));
}
ok('五份 client 基线桥渡补丁齐全', cb === cfiles.length, cb + '/' + cfiles.length);
// engine 同源 4 份
const efiles = ['E:/安卓工程/engine.js', 'E:/安卓工程/runtime/engine.js', 'E:/安卓工程/app/src/main/assets/engine.js', 'E:/安卓工程/runtime/android/app/src/main/assets/engine.js'];
const hashes = efiles.map(f => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex'));
ok('四份 engine.js 逐字节同源', hashes.every(h => h === hashes[0]), hashes[0].slice(0, 12));
// 大地图 root/runtime 同源
const m1 = fs.readFileSync('E:/安卓工程/大地图.json'), m2 = fs.readFileSync('E:/安卓工程/runtime/大地图.json');
ok('大地图.json 两份同源', m1.equals(m2));
const fails = out.filter(x => x.startsWith('FAIL'));
console.log(out.join('\n'));
console.log('SUMMARY PASS ' + (out.length - fails.length - (out.length - out.filter(x => /^(PASS|FAIL)/.test(x)).length)) + ' / FAIL ' + fails.length);
if (fails.length) process.exit(1);