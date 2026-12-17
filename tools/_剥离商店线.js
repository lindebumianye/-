// 从「图鉴版」engine / server 里摘掉 v0.5.35「蛊铺 / 行商 / 赌石」的整段，
// 只留图鉴与蛊虫机制。每处锚点必须唯一命中，否则整脚本失败不写盘。
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
let CRLF = false;
function A(x) { return CRLF ? x.replace(/\n/g, '\r\n') : x; }
function must(s, anchor, tag) {
  anchor = A(anchor);
  const i = s.indexOf(anchor);
  if (i < 0) throw new Error('找不到锚点[' + tag + ']');
  if (s.indexOf(anchor, i + 1) >= 0) throw new Error('锚点不唯一[' + tag + ']');
  return i;
}
function cut(s, startAnchor, endAnchor, tag) {
  const i = must(s, startAnchor, tag + ':start');
  const j = must(s, endAnchor, tag + ':end');
  if (j <= i) throw new Error('锚点顺序不对[' + tag + ']');
  console.log('  剪掉 ' + tag + '：' + (j - i) + ' 字符');
  return s.slice(0, i) + s.slice(j);
}

/* ---------- engine ---------- */
let e = fs.readFileSync(ROOT + '/.backup_v0534_图鉴引擎/engine.v0534.js', 'utf8');
console.log('engine.js');
e = cut(e, '    /* ===== v0.5.35：蛊铺 / 行商 / 赌石（元石口径）=====', "    BAG_CATS: ['材料', '食物', '蛊虫', '配方'], QTY_MAX_BUY: 99,", 'CFG 蛊铺/行商/赌石');
{
  const i = must(e, '  /** v0.5.35：蛊是否属于给定流派组', 'guSchoolMatch 注释');
  const k = e.indexOf('  }\n', e.indexOf('return splitSchools(g && g.流派)', i));
  if (k < 0) throw new Error('guSchoolMatch 函数体没找到结尾');
  console.log('  剪掉 guSchoolMatch 函数：' + (k + 4 - i) + ' 字符');
  e = e.slice(0, i) + e.slice(k + 4);
}
{
  const a = '    guSchoolMatch,\n';
  const i = must(e, a, 'guSchoolMatch 导出');
  console.log('  剪掉 guSchoolMatch 导出');
  e = e.slice(0, i) + e.slice(i + a.length);
}

/* ---------- server ---------- */
let s = fs.readFileSync(ROOT + '/server/index.js', 'utf8');
CRLF = s.includes('\r\n');
console.log('server/index.js  换行=' + (CRLF ? 'CRLF' : 'LF'));
s = cut(s, '/* ===== v0.5.35：蛊铺 / 行商 / 赌石（元石买蛊的第一套口径）=====', '// ===== 阶段2x：摊位元数据 + 统一下发（摆摊面板同源） =====', 'SHOP35 工具段');
s = cut(s, "  peddlers: store.worldGet('peddlers', null),   // v0.5.35：行商货架（按游戏年刷新）\n", '  shared: store.worldGet', 'WORLD.peddlers');
s = cut(s, "  store.worldSet('peddlers', WORLD.peddlers || null);\n", '  store.worldSet(\'worldChat\'', 'persistWorld.peddlers');
s = cut(s, '      // v0.5.35：脚下这格若是行商 / 山寨商铺 / 赌石场，把货架或价目表带过来\n', '      currentFaction: currentFaction(p)', 'snapshot 行商/蛊铺/赌石');
s = cut(s, '      // v0.5.35：元石买蛊价目 / 赌石五档 / 行商点位（口径只在 engine.CFG，客户端不另造）\n', "      markColors: CFG.MARK_COLORS", 'snapshot 价目下发');
s = cut(s, '    // ===== v0.5.35：山寨蛊铺（本寨流派 × 1~3 转，全部上架） =====', '    // ===== 酒肆：买酒在商铺弹窗里走 shop_trade', 'gu_shop_buy/peddler_buy/gamble_open');
s = cut(s, '  // 行商：每游戏年换一次货（world scope）。和功绩商店同频检查，年份不对就整批重生成。', "  // 功绩商店：每游戏月 5 号整月刷新一次（world scope）", 'worldTick 行商换货');

for (const [tag, txt] of [['engine', e], ['server', s]]) {
  for (const bad of ['SHOP35', 'PEDDLER_SITES', 'GAMBLE_TIERS', 'peddler_buy', 'gamble_open', 'gu_shop_buy', 'guSchoolMatch']) {
    if (txt.includes(bad)) throw new Error(tag + ' 仍残留 ' + bad);
  }
}
console.log('残留检查通过（无 SHOP35 / 行商 / 赌石 字样）');

if (WRITE) {
  fs.writeFileSync(ROOT + '/engine.js', e, 'utf8');
  for (const p of ['runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) fs.writeFileSync(ROOT + '/' + p, e, 'utf8');
  fs.writeFileSync(ROOT + '/server/index.js', s, 'utf8');
  fs.writeFileSync(ROOT + '/runtime/server/index.js', s, 'utf8');
  console.log('\n✅ 已写入 engine(4份) + server/index.js(2份)');
} else {
  console.log('\n【试运行】加 --write 落盘');
}
