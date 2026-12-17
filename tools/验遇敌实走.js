/* 验遇敌实走：不看配置，直接用 engine.encounter 走一遍，确认「踩上这些格子真的会打起来」。
 * 与 tools\查遇敌覆盖.js 互补：
 *   · 查遇敌覆盖 = 静态覆盖（地形有没有登记进 mobTiles）
 *   · 本脚本     = 动态实走（登记之后 encounter 到底会不会命中、命中是不是这个点的怪）
 * 用法：node tools\验遇敌实走.js       （有任一失败 → 退出码 1）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const T = JSON.parse(fs.readFileSync(path.join(ROOT, '历练点怪物表.json'), 'utf8'));
const W = E.WORLD;

function buildMobTiles() {
  const m = {};
  for (const row of T.地点映射.filter(r => r.已挂载)) {
    const P = W.PLACES[row.地图地点];
    if (P && P.类别 === '寨内建筑') continue;
    const a = W.PLACE_AREAS[row.地图地点];
    if (a) { m[a.边缘] = row.怪表点位; m[a.深处] = row.怪表点位; }
    else m[row.地图地点] = row.怪表点位;
  }
  const fb = T.地点映射.find(r => r.已挂载);
  if (fb) for (const [name, a] of Object.entries(W.PLACE_AREAS)) {
    if (a.来源 !== '原青茅山' && !m[a.边缘]) { m[a.边缘] = fb.怪表点位; m[a.深处] = fb.怪表点位; }
  }
  return m;
}
const MOB_TILES = buildMobTiles();
const DEEP = W.DEEP_TILES || {};

/* 确定性伪随机：每次跑都一样，避免「这次刚好没命中」的假绿/假红 */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* 实走一次：从边缘格走到目标格，连续走 N 步（冷却与 miss 会跨步累计，跟线上一致） */
function walk(fromTile, toTile, steps, seed) {
  const rng = makeRng(seed);
  let st = { cd: 0, miss: 0 };
  const hits = { normal: 0, boss: 0 };
  let firstPoint = null, firstTier = null;
  for (let i = 0; i < steps; i++) {
    const r = E.encounter(fromTile, toTile, st, rng, MOB_TILES, DEEP);
    st = { cd: r.cd, miss: r.miss };
    if (r.hit) {
      hits[r.tier]++;
      if (!firstPoint) { firstPoint = r.mobPoint; firstTier = r.tier; }
    }
  }
  return { hits, firstPoint, firstTier };
}

let bad = 0, ok = 0;
const FAIL = msg => { console.log('  ✗ ' + msg); bad++; };
const PASS = msg => { console.log('  ✓ ' + msg); ok++; };

console.log('============ 遇敌实走（engine.encounter 真跑）============');

/* ① 用户报的两个点必须真能打起来；同类补的 4 个点一起验 */
const TARGETS = ['山溪瀑布', '赤炎坡', '毒虫崖', '寒潭', '铁鳞坡', '轰雷山·禁地'];
for (const name of TARGETS) {
  const a = W.PLACE_AREAS[name];
  if (!a) { FAIL(name + '：PLACE_AREAS 里没有这个地点（配置错位）'); continue; }
  const edge = a.边缘, deep = a.深处;
  const inTable = !!MOB_TILES[edge] && !!MOB_TILES[deep];
  const r = walk(edge, deep, 200, 20261212);

  const lines = [];
  if (!inTable) lines.push('地形没登记进 mobTiles');
  if (MOB_TILES[deep] !== name) lines.push('地形挂到了别的点位：' + MOB_TILES[deep]);
  if (r.hits.normal + r.hits.boss === 0) lines.push('走 200 步一次没遇敌');
  if (r.firstPoint !== name) lines.push('遇敌点位不是本点：' + r.firstPoint);
  if (r.hits.boss === 0) lines.push('深处没打到过首领');

  const tag = name + '（边缘 ' + edge + ' / 深处 ' + deep + '）';
  if (lines.length) FAIL(tag + ' → ' + lines.join('；'));
  else PASS(tag + '  200 步：普通 ' + r.hits.normal + ' 次 / 首领 ' + r.hits.boss + ' 次，首遇 ' + r.firstTier);
}

/* ② 边缘格不该出首领（首领只在深处） */
for (const name of ['山溪瀑布', '赤炎坡']) {
  const a = W.PLACE_AREAS[name];
  if (!a) continue;
  const r = walk(a.边缘, a.边缘, 300, 778899);
  if (r.hits.boss > 0) FAIL(name + ' 边缘格出了首领 ' + r.hits.boss + ' 次（应只在深处）');
  else if (r.hits.normal === 0) FAIL(name + ' 边缘格走 300 步没遇敌');
  else PASS(name + ' 边缘格：普通 ' + r.hits.normal + ' 次 / 首领 0 次');
}

/* ③ 从寨内（安全格）直接踩进危险格 → 不该判定（保持原有口径：危险→危险才算） */
{
  const a = W.PLACE_AREAS['山溪瀑布'];
  const r = walk('古月寨', a && a.边缘, 100, 424242);
  if (r.hits.normal + r.hits.boss > 0) FAIL('从安全格踩进危险格就遇敌了（口径被改坏）');
  else PASS('寨内 → 危险格首步不判定（口径未变）');
}

console.log('\n结果：PASS ' + ok + ' / FAIL ' + bad);
process.exit(bad ? 1 : 0);